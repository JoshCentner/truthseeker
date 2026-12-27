/**
 * The boundary. Every string that reaches a generated page crosses through this
 * module, and every tag on a page is constructed here.
 *
 * The design is deliberate (research.md §2). The conventional approach — render
 * markup with a general-purpose library, then sanitise the result — is a
 * blocklist: it produces arbitrary HTML and then removes the parts currently
 * known to be dangerous, so its failure mode is an unrecognised construct
 * passing through silently. This module inverts that. It can only emit tags
 * whose names appear in ALLOWED_TAGS below, with attributes whose names appear
 * in ALLOWED_ATTRS, and it escapes every piece of text on the way in. To emit a
 * <script> the code would have to contain a line emitting a <script>. There is
 * one, SITE_SCRIPT below: fixed text, on the home page only, with no
 * value from any record in it. el() still cannot make one.
 *
 * That single mechanism covers FR-027a (strip raw HTML), FR-027b (escape
 * run-record strings) and FR-027d (no executable content) at once, rather than
 * three overlapping mechanisms with gaps between them.
 */

/** Text already escaped and safe to concatenate into markup. */
export type Html = string & { readonly __html: unique symbol };

const asHtml = (s: string): Html => s as Html;

/** The complete set of tags a generated page may contain. */
const ALLOWED_TAGS = new Set([
  'details', 'summary',

  'html', 'head', 'meta', 'title', 'style', 'body',
  'header', 'main', 'section', 'article', 'footer', 'nav', 'aside',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'p', 'div', 'span', 'br', 'hr',
  'ul', 'ol', 'li', 'dl', 'dt', 'dd',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'caption',
  'a', 'em', 'strong', 'code', 'pre', 'blockquote', 'small', 'abbr',
]);

/** Attributes a generated page may carry. Note the absence of every `on*`
 * handler, `style`, `src`, and anything else that can execute or fetch. */
const ALLOWED_ATTRS = new Set(['class', 'id', 'href', 'lang', 'charset', 'name', 'content', 'title', 'colspan', 'scope', 'tabindex']);

const VOID_TAGS = new Set(['meta', 'br', 'hr']);

/** Escapes text for a text node. */
export function escapeText(value: string): Html {
  return asHtml(
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;'),
  );
}

/** Escapes a value destined for a double-quoted attribute. Separate from
 * escapeText because the contexts genuinely differ, and conflating them is how
 * attribute-context bugs appear. */
export function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/[\r\n\t]/g, ' ');
}

/**
 * FR-027c: only http and https are rendered as links. Everything else —
 * javascript:, data:, file:, vbscript:, and any scheme invented after this was
 * written — is refused. Parsing is done with the URL constructor rather than a
 * regex so that obfuscations like leading whitespace, embedded newlines or
 * mixed case resolve the same way a browser would resolve them.
 */
export function isSafeHref(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false; // Relative or malformed: not linkable in a standalone file.
  }
}

/**
 * A link between two pages of the generated site: an optional single `../`,
 * at most one folder, a kebab-case file name, and an optional fragment; or a fragment alone. Claim
 * and origin ids are kebab-case by construction (identity.ts, files.ts), so
 * every legitimate internal link matches and nothing a contributor writes can
 * widen it: no scheme, no `//`, no query, no traversal past the site root.
 */
const LOCAL_PAGE = /^((\.\.\/)?([a-z0-9-]+\/)?[a-z0-9-]+\.(html|jsonl)(#[a-z0-9-]+)?|#[a-z0-9-]+)$/;

export function isLocalPageHref(raw: string): boolean {
  return LOCAL_PAGE.test(raw);
}

export type Attrs = Record<string, string | undefined>;

/**
 * Constructs one element. Throws rather than degrading if asked for a tag or
 * attribute outside the allowlist — a silent fallback here would be the exact
 * hole this module exists to close, and it would only be noticed once something
 * dangerous had already shipped.
 */
export function el(tag: string, attrs: Attrs, ...children: Html[]): Html {
  if (!ALLOWED_TAGS.has(tag)) {
    throw new Error(`html.el: tag "${tag}" is not in the allowlist`);
  }
  const rendered = Object.entries(attrs)
    .filter((entry): entry is [string, string] => entry[1] !== undefined)
    .map(([name, value]) => {
      if (!ALLOWED_ATTRS.has(name)) {
        throw new Error(`html.el: attribute "${name}" is not in the allowlist (tag "${tag}")`);
      }
      if (name === 'href' && !isSafeHref(value) && !isLocalPageHref(value)) {
        throw new Error(`html.el: refusing to emit href with unsafe scheme: ${value}`);
      }
      return ` ${name}="${escapeAttr(value)}"`;
    })
    .join('');
  if (VOID_TAGS.has(tag)) {
    return asHtml(`<${tag}${rendered}>`);
  }
  return asHtml(`<${tag}${rendered}>${children.join('')}</${tag}>`);
}

/** Joins already-escaped fragments. */
export function join(parts: Html[], separator = ''): Html {
  return asHtml(parts.join(separator));
}

/** Escapes and wraps plain text as a fragment with no element around it. */
export const text = escapeText;

/** An empty fragment. */
export const empty = asHtml('');

/**
 * Renders a link, or inert escaped text when the scheme is not http(s)
 * (FR-027c). Callers pass raw, unescaped values.
 */
export function link(href: string, label: string, attrs: Attrs = {}): Html {
  if (!isSafeHref(href)) {
    return el('span', { class: 'inert-link', title: 'Link not rendered: unsupported URL scheme' }, escapeText(label));
  }
  return el('a', { ...attrs, href }, escapeText(label));
}

/**
 * A link to another page of this site. Throws on anything that is not a local
 * page path: every caller builds the path from a validated id, so a mismatch is
 * a bug in this code, never contributor input to degrade gracefully.
 */
export function pageLink(href: string, label: Html, attrs: Attrs = {}): Html {
  if (!isLocalPageHref(href)) throw new Error(`html.pageLink: not a local page path: ${href}`);
  return el('a', { ...attrs, href }, label);
}

/**
 * Wraps a finished body in the document shell. The page declares no external
 * resource of any kind: no font, no stylesheet, no script, no image. Opening it
 * makes zero network requests, which is both FR-027d and a privacy property —
 * a page that fetches a font tells whoever serves that font which claim is
 * being read.
 */
export function document(title: string, styleCss: string, body: Html): string {
  const head = join([
    el('meta', { charset: 'utf-8' }),
    el('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1' }),
    el('title', {}, escapeText(title)),
    // The stylesheet is authored by this project, not by any contributor or
    // fetched source, so it is the one string that is not escaped. Nothing
    // outside src-data/site/ can reach it.
    el('style', {}, asHtml(styleCss)),
  ]);
  return `<!doctype html>\n${el('html', { lang: 'en' }, el('head', {}, head), el('body', {}, body))}\n`;
}

/** The complete set of drawing tags. No <image>, <use>, <a>, <foreignObject> or <animate>: none can load or run anything. */
const SVG_TAGS = new Set(['svg', 'g', 'path', 'ellipse', 'circle']);
const SVG_ATTRS = new Set([
  'class', 'viewBox', 'preserveAspectRatio', 'width', 'height', 'd', 'cx', 'cy', 'r', 'rx', 'ry', 'transform',
  'fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'stroke-opacity', 'opacity',
]);
/** Numbers, path letters, names and #colours. No colon, quote or angle bracket, so no URL and no markup. */
const SVG_VALUE = /^[#\w\s.,()-]*$/;

/**
 * Constructs one drawing element. The stones are the only pictures on the site and are drawn by this
 * code, so nothing a contributor writes becomes an attribute here; it throws if that ever changes.
 */
export function svg(tag: string, attrs: Record<string, string | number>, ...children: Html[]): Html {
  if (!SVG_TAGS.has(tag)) throw new Error(`html.svg: tag "${tag}" is not in the allowlist`);
  const rendered = Object.entries(attrs)
    .map(([name, value]) => {
      if (!SVG_ATTRS.has(name)) throw new Error(`html.svg: attribute "${name}" is not in the allowlist`);
      if (!SVG_VALUE.test(String(value))) throw new Error(`html.svg: refusing value for ${name}: ${value}`);
      return ` ${name}="${value}"`;
    })
    .join('');
  // Every picture has its meaning in words beside it, so a screen reader skips the drawing.
  const hide = tag === 'svg' ? ' aria-hidden="true" focusable="false"' : '';
  return asHtml(`<${tag}${rendered}${hide}>${children.join('')}</${tag}>`);
}

const PLAIN_ID = /^[a-z0-9-]+$/;

/** A button that shows one hidden part of the page. It can name that part and nothing else. */
export function tapButton(className: string, controls: string, ...children: Html[]): Html {
  if (!PLAIN_ID.test(controls) || !/^[a-z -]+$/.test(className)) throw new Error(`html.tapButton: bad id or class: ${controls}`);
  return asHtml(`<button type="button" class="${className}" aria-expanded="false" aria-controls="${controls}">${children.join('')}</button>`);
}

/** Puts back what a tapButton replaced. */
export function closeButton(child: Html): Html {
  return asHtml(`<button type="button" class="shut" aria-label="Close">${child}</button>`);
}

/** The switched-off box for a new claim. Fixed markup with no value from any record. */
export const CLOSED_CLAIM_BOX = asHtml(
  '<input class="own" type="text" disabled aria-label="Test your own claim (switched off on this website)" placeholder="Test your own claim">',
);

/** The search field and the list it filters. */
export function claimPicker(list: Html): Html {
  return asHtml(
    '<div class="pick"><input id="claim-search" type="search" autocomplete="off" aria-label="Pick a claim we have checked" aria-controls="claim-list" placeholder="Pick a claim we\u2019ve checked">' +
      list +
      '<p id="claim-none" hidden>No claim matches. Try another word.</p></div>',
  );
}

/**
 * The home page's one script: it filters the claim list as you type, swaps a tapped stone's story in
 * for the reason, and moves to the top when the view changes. It only shows and hides what is already
 * on the page: no network, no storage, and it never writes markup. Which view is showing is the
 * address's #fragment and plain CSS, so without this script every claim still opens and every story
 * is simply on show.
 */
export const SITE_SCRIPT = `(function () {
  document.documentElement.className = 'js';
  var box = document.getElementById('claim-search');
  var list = document.getElementById('claim-list');
  var none = document.getElementById('claim-none');
  var items = Array.prototype.slice.call(list.children);
  function show(open) {
    var words = box.value.toLowerCase().split(' ').filter(Boolean);
    var hits = items.filter(function (item) {
      var text = item.textContent.toLowerCase();
      var hit = words.every(function (word) { return text.indexOf(word) !== -1; });
      item.hidden = !hit;
      return hit;
    });
    list.hidden = !open || hits.length === 0;
    none.hidden = !open || hits.length > 0;
    box.closest('.low').classList.toggle('open', open);
    return hits;
  }
  show(false);
  ['focus', 'click', 'input'].forEach(function (name) { box.addEventListener(name, function () { show(true); }); });
  box.closest('.pick').addEventListener('keydown', function (event) {
    var links = items.filter(function (item) { return !item.hidden; }).map(function (item) { return item.querySelector('a'); });
    var at = links.indexOf(document.activeElement);
    if (event.key === 'Escape') { box.focus(); show(false); }
    if (event.key === 'Enter' && document.activeElement === box && links.length) links[0].click();
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      (links[at + (event.key === 'ArrowDown' ? 1 : -1)] || box).focus();
    }
  });
  function reset(view) {
    view.classList.remove('told');
    Array.prototype.forEach.call(view.querySelectorAll('.stone'), function (stone) { stone.setAttribute('aria-expanded', 'false'); });
    Array.prototype.forEach.call(view.querySelectorAll('.story'), function (story) { story.classList.remove('on'); });
  }
  document.addEventListener('click', function (event) {
    if (!event.target.closest('.pick')) show(false);
    var stone = event.target.closest('.stone');
    var shut = event.target.closest('.shut');
    if (!stone && !shut) return;
    var view = event.target.closest('.view');
    var was = stone && stone.getAttribute('aria-expanded') === 'true';
    var from = view.querySelector('.stone[aria-expanded="true"]');
    reset(view);
    if (shut && from) from.focus();
    if (!stone || was) return;
    var story = document.getElementById(stone.getAttribute('aria-controls'));
    stone.setAttribute('aria-expanded', 'true');
    story.classList.add('on');
    view.classList.add('told');
    var place = story.getBoundingClientRect();
    if (place.bottom > innerHeight) scrollBy(0, Math.min(place.bottom - innerHeight + 16, place.top - 120));
  });
  function arrive() {
    box.value = '';
    show(false);
    var view = document.getElementById(location.hash.slice(1)) || document.getElementById('home');
    if (!view.classList.contains('view')) return;
    reset(view);
    scrollTo(0, 0);
    var title = view.querySelector('h1');
    document.title = view.id === 'home' ? 'Truthseeker: is it true?' : title.textContent + ' - Truthseeker';
    title.focus({ preventScroll: true });
  }
  addEventListener('hashchange', arrive);
  if (location.hash) arrive();
})();`;

export const siteScript = (): Html => asHtml(`<script>${SITE_SCRIPT}</script>`);
