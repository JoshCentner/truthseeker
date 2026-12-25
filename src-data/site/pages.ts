import { el, escapeText, link, pageLink, join, empty, document as htmlDocument, type Html } from './html.js';
import { renderMarkdown } from './markdown.js';
import { PAGE_STYLE } from './style.js';
import { lookup, has, BANDS, allTerms } from './vocabulary.js';
import type { DataResult, ClaimResult } from '../evaluate.js';
import type { OriginFile } from '../files.js';
import { ENGINE_VERSION } from '../../src/index.js';

/**
 * The site's three page templates: the index, one page per claim, one page per
 * source. Pure functions of the evaluated data, so the same files always build
 * the same bytes (no timestamp anywhere: the commit that built a page is its
 * date).
 *
 * Layout on disk, which every link below assumes:
 *
 *   index.html
 *   claims/<claim-id>.html
 *   origins/<origin-id>.html
 *   data/<table>.jsonl
 *
 * Nothing here decides a band. The verdict on a page is the engine's output for
 * the files as they are, and the build refuses to run when that differs from
 * the committed lock (cli.ts), so the page and the repository always agree.
 */

export interface SiteOptions {
  /** GitHub "owner/name", for the edit-this-record links. */
  repository: string;
  /** Branch the edit links open. */
  branch: string;
}

/** Every page except the index sits one folder down. */
const UP = '../';
const claimHref = (id: string, prefix: string) => `${prefix}claims/${id}.html`;
const originHref = (id: string, prefix: string) => `${prefix}origins/${id}.html`;

/** Collects every protocol term a page renders, so its glossary covers exactly those. */
class Terms {
  readonly used = new Set<string>();

  /** Plain language leads, the exact protocol term follows in brackets (FR-015a). */
  pair(value: string): Html {
    const v = lookup(value);
    this.used.add(v.term);
    return el(
      'span',
      { class: 'term-pair' },
      escapeText(v.plain),
      escapeText(' '),
      el('span', { class: 'term-code' }, escapeText(`(${v.term})`)),
    );
  }

  plain(value: string): string {
    const v = lookup(value);
    this.used.add(v.term);
    return v.plain;
  }

  glossary(): Html {
    const terms = allTerms().filter((t) => this.used.has(t.term));
    if (terms.length === 0) return empty;
    const rows = terms.flatMap((t) => [el('dt', {}, escapeText(`${t.plain} (${t.term})`)), el('dd', {}, escapeText(t.definition))]);
    return join([el('h2', {}, escapeText('What these terms mean')), el('dl', { class: 'glossary' }, join(rows))]);
  }
}

function notice(title: string, body: Html): Html {
  return el('div', { class: 'notice' }, el('strong', {}, escapeText(title)), body);
}

function metaRow(label: string, value: Html): Html {
  return join([el('dt', {}, escapeText(label)), el('dd', {}, value)]);
}

function chip(band: string | null, terms: Terms): Html {
  if (!band) return el('span', { class: 'chip no-band' }, escapeText('No band'));
  return el('span', { class: `chip band-${band}` }, escapeText(terms.plain(band)));
}

const yesNo = (b: boolean) => escapeText(b ? 'Yes' : 'No');

function editLink(options: SiteOptions, repoPath: string, label: string): Html {
  return link(`https://github.com/${options.repository}/blob/${options.branch}/${repoPath}`, label);
}

function page(title: string, body: Html): string {
  return htmlDocument(title, PAGE_STYLE, body);
}

function siteNav(prefix: string): Html {
  return el('nav', { class: 'site' }, pageLink(`${prefix}index.html`, escapeText('← All claims')));
}

/** Claims that need this one, each with the role it plays for them. */
function parentsOf(r: ClaimResult, data: DataResult): { id: string; restatement: string; role: string }[] {
  return r.neededBy.map((parentId) => {
    const parent = data.results.get(parentId)!.claim;
    const role = parent.needs.find((n) => n.id === r.claim.id)!.role;
    return { id: parentId, restatement: parent.restatement, role };
  });
}

// ---------------------------------------------------------------------------
// Claim page
// ---------------------------------------------------------------------------

function renderVerdict(r: ClaimResult, terms: Terms): Html {
  const v = r.verdict;
  if (v.refusalReason || !v.band) {
    return join([
      el('h2', {}, escapeText('Verdict')),
      notice('No band: the engine refused to compute one.', el('p', {}, escapeText(v.refusalReason ?? 'reason not recorded'))),
    ]);
  }
  const band = lookup(v.band);
  terms.plain(v.band);
  const qualifier = v.qualifier && has(v.qualifier) ? terms.plain(v.qualifier) : null;
  return join([
    el('h2', {}, escapeText('Verdict')),
    el(
      'div',
      { class: `verdict band-${v.band}` },
      el('p', { class: 'verdict-band' }, escapeText(band.plain)),
      qualifier ? el('p', { class: 'verdict-qualifier' }, escapeText(qualifier)) : empty,
      el('p', { class: 'verdict-definition' }, escapeText(band.definition)),
    ),
    el(
      'p',
      { class: 'claim-id' },
      escapeText(
        `Computed by the rule engine, version ${v.engineVersion}, from the record below. ` +
          'The engine assigns the band; no model chooses it, and it carries no score or percentage.',
      ),
    ),
  ]);
}

/** A figure with its unit: "0.72%", "62 people". */
function withUnit(n: number, unit: string): string {
  return unit === '%' ? `${n}%` : `${n} ${unit}`;
}

/** An interval in words, either end possibly open. */
export function describeRange(low: number | null, high: number | null, unit: string): string {
  if (low !== null && high !== null) return low === high ? withUnit(low, unit) : `${unit === '%' ? low : withUnit(low, unit)} to ${withUnit(high, unit)}`;
  if (high !== null) return `at most ${withUnit(high, unit)}`;
  if (low !== null) return `at least ${withUnit(low, unit)}`;
  return 'no bound stated';
}

/**
 * ADR 0002: where the claim states a figure, what the surviving evidence says the figure is,
 * directly under the band. A claim can be wrong on its number and right on its point; this is
 * the number half, and renderPoint is the other.
 */
function renderSupported(r: ClaimResult): Html {
  const s = r.supported;
  if (!s) return empty;
  const supported =
    s.counted.length === 0
      ? 'No source that survives grading states this figure.'
      : `${describeRange(s.low, s.high, s.unit)}, across ${s.counted.length} ${s.counted.length === 1 ? 'source' : 'sources'} in ${s.clusterCount} independent ${s.clusterCount === 1 ? 'cluster' : 'clusters'}.`;
  const row = (v: { originId: string; low: number | null; high: number | null; how: string }) =>
    el(
      'li',
      {},
      pageLink(originHref(v.originId, UP), escapeText(v.originId)),
      escapeText(`: ${describeRange(v.low, v.high, s.unit)}. ${v.how}`),
    );
  return join([
    el('h2', {}, escapeText('What the evidence supports')),
    el(
      'dl',
      { class: 'meta' },
      metaRow('Measured', escapeText(s.name)),
      metaRow('The claim says', escapeText(s.claimed === null ? 'no single figure' : withUnit(s.claimed, s.unit))),
      metaRow('The evidence supports', el('strong', {}, escapeText(supported))),
    ),
    s.counted.length ? el('ul', {}, join(s.counted.map(row))) : empty,
    s.excluded.length
      ? join([
          el('p', { class: 'group-note' }, escapeText('Stated a figure but did not survive grading, so it is not counted:')),
          el('ul', {}, join(s.excluded.map(row))),
        ])
      : empty,
    el(
      'p',
      { class: 'group-note' },
      escapeText(
        'Computed from the figures each source states, counting only sources that survive grading, so a bare assertion cannot widen it. It is the spread of the surviving estimates, not a statistical confidence interval. Sources in one cluster share a dataset, method, institution or motive, so they are not independent checks on each other.',
      ),
    ),
  ]);
}

/** ADR 0002: the point the claim was making, with corrected figures, banded on its own evidence. */
function renderPoint(r: ClaimResult, data: DataResult, terms: Terms): Html {
  const parts: Html[] = [];
  if (r.claim.point) {
    const p = data.results.get(r.claim.point)!;
    parts.push(
      el('h2', {}, escapeText('The point it was making')),
      el(
        'p',
        { class: 'group-note' },
        escapeText(
          'The band above is for the claim exactly as worded. This is the point behind it, restated with figures the evidence supports and banded separately on its own evidence. Neither band borrows from the other.',
        ),
      ),
      el(
        'ul',
        { class: 'cards' },
        el(
          'li',
          { class: `card band-${p.verdict.band ?? 'none'}` },
          pageLink(claimHref(p.claim.id, UP), escapeText(p.claim.restatement), { class: 'card-title' }),
          el('p', { class: 'card-meta' }, chip(p.verdict.band, terms), escapeText('Open it for its evidence')),
        ),
      ),
    );
  }
  if (r.pointOf.length) {
    parts.push(
      el(
        'div',
        { class: 'part-of' },
        escapeText('The point behind:'),
        el(
          'ul',
          {},
          join(
            r.pointOf.map((id) => {
              const literal = data.results.get(id)!;
              return el('li', {}, escapeText('← '), pageLink(claimHref(id, UP), escapeText(literal.claim.restatement)), escapeText(' — '), chip(literal.verdict.band, terms));
            }),
          ),
        ),
      ),
    );
  }
  return join(parts);
}

/** "Its point: <band>" on a card, linking to the point claim. */
function pointMeta(r: ClaimResult, data: DataResult, terms: Terms, prefix: string): Html {
  if (!r.claim.point) return empty;
  const p = data.results.get(r.claim.point)!;
  return join([escapeText(' · its point: '), chip(p.verdict.band, terms), escapeText(' '), pageLink(claimHref(p.claim.id, prefix), escapeText('see'))]);
}

function renderProvenance(r: ClaimResult): Html {
  const body = renderMarkdown(r.claim.provenance);
  // SC-005: placed before any evidence and behind no interaction, so nobody
  // reaches the evidence believing a hand-run record was a clean protocol run.
  return r.claim.protocolClean
    ? join([el('h2', {}, escapeText('How this record was produced')), body])
    : notice('This is not a protocol-clean record.', body);
}

function renderRestsOn(r: ClaimResult, data: DataResult, terms: Terms): Html {
  const { claim } = r;
  if (claim.needs.length === 0) return empty;
  const note = claim.aggregated
    ? 'This claim has no evidence of its own. Its band is computed from the bands of these sub-claims, and any load-bearing sub-claim caps it. Open a sub-claim to see its evidence.'
    : 'This causal claim rests on a factual claim, which is assessed on its own evidence. That claim’s band caps this one.';
  const items = claim.needs.map((need) => {
    const child = data.results.get(need.id)!;
    return el(
      'li',
      { class: `card band-${child.verdict.band ?? 'none'}` },
      pageLink(claimHref(need.id, UP), escapeText(child.claim.restatement), { class: 'card-title' }),
      el('p', { class: 'card-meta' }, chip(child.verdict.band, terms), terms.pair(need.role), pointMeta(child, data, terms, UP)),
    );
  });
  return join([
    el('h2', {}, escapeText('What this claim rests on')),
    el('p', { class: 'group-note' }, escapeText(note)),
    el('ul', { class: 'cards' }, join(items)),
  ]);
}

function renderConditions(r: ClaimResult): Html {
  const v = r.verdict;
  if (!v.band) return empty;
  const list = (items: { id: string; protocolClause: string }[]): Html =>
    items.length === 0
      ? el('p', {}, escapeText('None recorded.'))
      : el(
          'ul',
          {},
          join(items.map((c) => el('li', {}, el('span', { class: 'term-code' }, escapeText(`${c.id} `)), escapeText(c.protocolClause)))),
        );
  return join([
    el('h2', {}, escapeText('Why the engine landed here')),
    el('h3', {}, escapeText('Conditions that were met')),
    list(v.conditionsMet),
    el('h3', {}, escapeText('Conditions that held the band down')),
    list(v.cappingConditions),
    el(
      'p',
      { class: 'claim-id' },
      escapeText('Each identifier names a specific rule in the protocol, so a challenge can cite the exact condition it disputes.'),
    ),
  ]);
}

function originFacts(origin: OriginFile, terms: Terms): Html[] {
  const facts: Html[] = [
    el('li', { class: 'fact' }, terms.pair(origin.startingGrade)),
    el('li', { class: 'fact' }, terms.pair(origin.reliability)),
    el('li', { class: 'fact' }, terms.pair(origin.retrievalStatus)),
  ];
  if (origin.status !== 'current') facts.push(el('li', { class: 'fact' }, escapeText(origin.status === 'retracted' ? 'Retracted' : 'Corrected')));
  return facts;
}

function renderEvidence(r: ClaimResult, data: DataResult, terms: Terms): Html {
  const ev = r.claim.evaluated;
  if (!ev || !r.ledger) return empty;

  const groups = [
    { mark: 'consistent', css: 'supports', heading: 'Supports the claim', note: 'What these sources show is what you would expect if the claim were true.' },
    { mark: 'inconsistent', css: 'opposes', heading: 'Contradicts the claim', note: 'What these sources show is not what you would expect if the claim were true.' },
    {
      mark: 'not_applicable',
      css: 'neither',
      heading: 'Bears on neither',
      note: 'These sources do not tell the claim being true apart from it being false, so they count toward nothing in either direction.',
    },
  ] as const;

  const sections = groups.map((g) => {
    const rows = ev.matrix.filter((m) => m.claim === g.mark);
    if (rows.length === 0) return empty;
    terms.plain(g.mark);
    const cards = rows.map((row) => {
      const origin = data.files.origins.get(row.originId)!;
      const line = ev.lines.find((l) => l.originId === row.originId)!;
      const facts = originFacts(origin, terms);
      if (line.interestedParty) facts.push(el('li', { class: 'fact' }, escapeText('Interested party for this claim')));
      if (line.createdByPartyAfterStakesVisible) facts.push(el('li', { class: 'fact' }, escapeText('Created by that party after the stakes were visible')));
      const adjustments: Html[] = [
        ...origin.downgrades.map((d) => el('li', {}, terms.pair('downgrade'), escapeText(` — ${d}`))),
        ...(line.d3Mechanism ? [el('li', {}, terms.pair('downgrade'), escapeText(` — D3 indirectness, for this claim: ${line.d3Mechanism}`))] : []),
        ...origin.upgrades.map((u) => el('li', {}, terms.pair('upgrade'), escapeText(` — ${u}`))),
      ];
      return el(
        'div',
        { class: `origin ${g.css}` },
        el('p', { class: 'card-title' }, pageLink(originHref(origin.id, UP), escapeText(origin.id))),
        el('p', { class: 'origin-url' }, link(origin.url, origin.url)),
        el('ul', { class: 'facts' }, join(facts)),
        adjustments.length > 0 ? join([el('h4', {}, escapeText('Adjustments applied to this source')), el('ul', {}, join(adjustments))]) : empty,
      );
    });
    return join([
      el('p', { class: 'group-label' }, escapeText(`${g.heading} (${rows.length})`)),
      el('p', { class: 'group-note' }, escapeText(g.note)),
      join(cards),
    ]);
  });

  return join([
    el('h2', {}, escapeText('The evidence')),
    el(
      'p',
      {},
      escapeText(
        'Every source this record cites is listed, including any that could not be fetched: a source nobody could read is shown and counted as a bare assertion rather than quietly dropped. Open a source to see every claim that cites it.',
      ),
    ),
    ev.matrix.length === 0 ? el('p', {}, escapeText('This record cites no sources.')) : join(sections),
  ]);
}

function renderIndependence(r: ClaimResult): Html {
  const map = r.verdict.dependenceMap;
  if (!map || map.length === 0) return empty;
  const items = map.map((c) =>
    el(
      'li',
      {},
      join(c.memberLineIds.map((id) => pageLink(originHref(id, UP), escapeText(id))), escapeText(', ')),
      escapeText(c.channels.length ? ` — sharing: ${c.channels.join(', ')}` : ' — shares nothing with any other source'),
    ),
  );
  return join([
    el('h2', {}, escapeText('How independent the sources are')),
    el(
      'p',
      {},
      escapeText(
        `The engine grouped the surviving sources into ${map.length} independent ${map.length === 1 ? 'cluster' : 'clusters'}. ` +
          'Sources that share a dataset, method, institution or motive count once, not once each: repetition is not corroboration.',
      ),
    ),
    el('ul', {}, join(items)),
  ]);
}

function renderRivals(r: ClaimResult, terms: Terms): Html {
  const ev = r.claim.evaluated;
  if (!ev || ev.rivals.length === 0) return empty;
  const rows = ev.rivals.map((rival) => {
    const against = ev.matrix.filter((m) => m.rivals[rival.id] === 'inconsistent').map((m) => m.originId);
    return el(
      'tr',
      {},
      el('td', {}, el('span', { class: 'mono' }, escapeText(rival.id))),
      el('td', {}, escapeText(rival.statement)),
      el('td', {}, rival.plausibility ? terms.pair(rival.plausibility) : escapeText('Not applicable')),
      el(
        'td',
        {},
        rival.plausibility === null
          ? escapeText('—')
          : against.length
            ? join(against.map((id) => pageLink(originHref(id, UP), escapeText(id))), escapeText(', '))
            : escapeText('None'),
      ),
    );
  });
  return join([
    el('h2', {}, escapeText('Alternative explanations')),
    el(
      'p',
      {},
      escapeText(
        'Competing accounts a careful skeptic would raise. The engine treats a rival as ruled out only when a source that survives grading is inconsistent with it.',
      ),
    ),
    el(
      'div',
      { class: 'scroll-x' },
      el(
        'table',
        {},
        el(
          'thead',
          {},
          el(
            'tr',
            {},
            el('th', { scope: 'col' }, escapeText('Rival')),
            el('th', { scope: 'col' }, escapeText('Statement')),
            el('th', { scope: 'col' }, escapeText('Plausibility')),
            el('th', { scope: 'col' }, escapeText('Sources inconsistent with it')),
          ),
        ),
        el('tbody', {}, join(rows)),
      ),
    ),
  ]);
}

function renderScreens(r: ClaimResult, terms: Terms): Html {
  const ev = r.claim.evaluated;
  if (!ev) return empty;
  const rows: Html[] = [
    metaRow('Falsifiable', yesNo(ev.falsifiable)),
    metaRow('Prior plausibility', terms.pair(ev.extraordinary ? 'extraordinary' : 'ordinary')),
    metaRow('Strongest evidence under attack', terms.pair(ev.adversarialStatus)),
    metaRow('Contrary evidence under attack', terms.pair(ev.counterAdversarialStatus)),
    metaRow('Expected evidence missing', escapeText(ev.silenceFinding === 'none' ? 'No' : `Yes, ${ev.silenceFinding}`)),
    metaRow('Steelman written', yesNo(ev.steelmanPerformed)),
    metaRow('Steelman changed the assessment', yesNo(ev.steelmanRevisedAssessment)),
  ];
  const t = r.claim.treeFields;
  if (t?.tree === 'tree2') {
    rows.push(
      metaRow('Cause precedes effect', escapeText(t.temporality === 'established' ? 'Established' : 'Not shown')),
      metaRow('Discriminating criterion met', yesNo(t.discriminatingCriterionMet)),
      metaRow('Supportive criteria met', escapeText(`${t.supportiveCriteriaCount} of 4`)),
    );
  } else if (t?.tree === 'tree3') {
    rows.push(metaRow('Meets the conditions Established would need', yesNo(t.meetsEstablishedShapedConditions)));
  } else if (t?.tree === 'tree4-irreducible') {
    rows.push(metaRow('Why no honest band', escapeText(t.whyNoHonestBand)), metaRow('What would change it', escapeText(t.evidenceThatWouldChangeIt)));
  }
  return join([el('h2', {}, escapeText('Screens and tests')), el('dl', { class: 'meta' }, join(rows))]);
}

/** A source a reader can recognise: the site it is on, and its record's own first sentence about it. */
function describeSource(origin: OriginFile): { site: string; what: string } {
  const site = /^https?:\/\/(?:www\.)?([^/?#]+)/i.exec(origin.url)?.[1] ?? origin.id;
  const authored = /\*\*What it is:\*\*\s*([\s\S]*?)(?:\n\s*\n|\n\*\*|$)/.exec(origin.body)?.[1] ?? '';
  const what = authored.replace(/\s+/g, ' ').replace(/[*`]/g, '').split(/(?<=\.)\s(?=[A-Z])/)[0]!.trim();
  // A one-word note such as "unverified." describes nothing to a reader.
  return { site, what: what.length < 20 ? '' : what };
}

/**
 * F-23: the answer to "why?" on one screen, for a reader on a phone. It restates the evidence
 * marks already in the record, and adds no judgment of its own.
 */
function renderBrief(r: ClaimResult, data: DataResult): Html {
  const ev = r.claim.evaluated;
  if (!ev || ev.matrix.length === 0) return empty;
  const groups = [
    { mark: 'inconsistent', css: 'opposes', heading: 'Against the claim' },
    { mark: 'consistent', css: 'supports', heading: 'For the claim' },
    { mark: 'not_applicable', css: 'neither', heading: 'Does not settle it either way' },
  ] as const;
  return join([
    el('h2', {}, escapeText('Why, in brief')),
    join(
      groups.map((g) => {
        const rows = ev.matrix.filter((m) => m.claim === g.mark);
        // "For" is shown even when empty: that nothing supports a claim is often the answer.
        if (rows.length === 0 && g.mark !== 'consistent') return empty;
        return join([
          el('p', { class: 'group-label' }, escapeText(`${g.heading}: ${rows.length} ${rows.length === 1 ? 'source' : 'sources'}`)),
          join(
            rows.map((row) => {
              const origin = data.files.origins.get(row.originId)!;
              const { site, what } = describeSource(origin);
              return el(
                'div',
                { class: `origin ${g.css}` },
                el('p', { class: 'card-title' }, link(origin.url, site)),
                what ? el('p', { class: 'brief-what' }, escapeText(what)) : empty,
                origin.retrievalStatus === 'could_not_retrieve'
                  ? el('p', { class: 'brief-what' }, escapeText('This page could not be opened, so it counts for nothing.'))
                  : empty,
              );
            }),
          ),
        ]);
      }),
    ),
  ]);
}

/** Folded away, so the page reads as an answer first. A browser opens it without any script. */
function fold(title: string, content: Html): Html {
  return el('details', { class: 'fold' }, el('summary', {}, escapeText(title)), content);
}

export function renderClaimPage(r: ClaimResult, data: DataResult, options: SiteOptions): string {
  const terms = new Terms();
  const { claim } = r;
  const parents = parentsOf(r, data);
  const repoPath = `data/claims/${claim.id}.md`;

  const partOf =
    parents.length === 0
      ? empty
      : el(
          'div',
          { class: 'part-of' },
          escapeText('Part of:'),
          el(
            'ul',
            {},
            join(
              parents.map((p) =>
                el('li', {}, escapeText('↑ '), pageLink(claimHref(p.id, UP), escapeText(p.restatement)), escapeText(` — as ${terms.plain(p.role).toLowerCase()}`)),
              ),
            ),
          ),
        );

  const body = el(
    'main',
    {},
    siteNav(UP),
    partOf,
    el(
      'header',
      {},
      el('p', { class: 'eyebrow' }, escapeText('Truthseeker claim record')),
      el('h1', { class: 'claim-text' }, escapeText(claim.restatement)),
      el('p', { class: 'meta-line' }, terms.pair(claim.type)),
      el('p', { class: 'claim-id' }, escapeText(claim.id)),
    ),
    renderVerdict(r, terms),
    // SC-005: before the supported figure, which already lists sources and what they state.
    renderProvenance(r),
    renderBrief(r, data),
    renderSupported(r),
    renderPoint(r, data, terms),
    renderRestsOn(r, data, terms),
    fold(
      'Show the full working',
      join([
        renderConditions(r),
        renderEvidence(r, data, terms),
        renderIndependence(r),
        renderRivals(r, terms),
        renderScreens(r, terms),
        el('h2', {}, escapeText('The full record, as written')),
        el(
          'div',
          { class: 'authored' },
          el('p', { class: 'provenance-label' }, escapeText(`Written by a contributor · ${repoPath}`)),
          renderMarkdown(claim.body),
        ),
      ]),
    ),
    fold('What these terms mean', terms.glossary()),
    el(
      'footer',
      {},
      el('p', {}, escapeText(`Built from ${repoPath} by rule engine ${ENGINE_VERSION}.`)),
      el('p', {}, editLink(options, repoPath, 'Propose a correction to this record on GitHub')),
    ),
  );
  return page(claim.restatement, body);
}

// ---------------------------------------------------------------------------
// Source page
// ---------------------------------------------------------------------------

export function renderOriginPage(origin: OriginFile, data: DataResult, options: SiteOptions): string {
  const terms = new Terms();
  const repoPath = `data/origins/${origin.id}.md`;

  const citing = [...data.results.values()]
    .filter((r) => r.claim.evaluated?.lines.some((l) => l.originId === origin.id))
    .sort((a, b) => a.claim.id.localeCompare(b.claim.id));

  const citedBy = citing.map((r) => {
    const ev = r.claim.evaluated!;
    const mark = ev.matrix.find((m) => m.originId === origin.id)?.claim ?? 'not_applicable';
    const line = ev.lines.find((l) => l.originId === origin.id)!;
    const notes: Html[] = [terms.pair(mark)];
    if (line.interestedParty) notes.push(escapeText(' · interested party for this claim'));
    if (line.d3Mechanism) notes.push(escapeText(` · D3 indirectness: ${line.d3Mechanism}`));
    return el(
      'li',
      { class: `card band-${r.verdict.band ?? 'none'}` },
      pageLink(claimHref(r.claim.id, UP), escapeText(r.claim.restatement), { class: 'card-title' }),
      el('p', { class: 'card-meta' }, chip(r.verdict.band, terms), join(notes)),
    );
  });

  const channel = (key: string | null) => escapeText(key ?? 'none');
  const adjustments: Html[] = [
    ...origin.downgrades.map((d) => el('li', {}, terms.pair('downgrade'), escapeText(` — ${d}`))),
    ...origin.upgrades.map((u) => el('li', {}, terms.pair('upgrade'), escapeText(` — ${u}`))),
  ];

  const body = el(
    'main',
    {},
    siteNav(UP),
    el(
      'header',
      {},
      el('p', { class: 'eyebrow' }, escapeText('Truthseeker source record')),
      el('h1', { class: 'claim-text' }, escapeText(origin.id)),
      el('p', { class: 'origin-url' }, link(origin.url, origin.url)),
    ),
    el('ul', { class: 'facts' }, join(originFacts(origin, terms))),
    el('h2', {}, escapeText('About this source')),
    el(
      'dl',
      { class: 'meta' },
      metaRow('Retrieved', escapeText(origin.retrieved)),
      metaRow('Starting grade', terms.pair(origin.startingGrade)),
      metaRow('Track record', terms.pair(origin.reliability)),
      metaRow('Underlying data', channel(origin.channels.data)),
      metaRow('Method', channel(origin.channels.method)),
      metaRow('Institution', channel(origin.channels.institution)),
      metaRow('Motive', channel(origin.channels.motive)),
      origin.correctedFormOf
        ? metaRow('Corrected version of', pageLink(originHref(origin.correctedFormOf, UP), escapeText(origin.correctedFormOf)))
        : empty,
    ),
    el(
      'p',
      { class: 'group-note' },
      escapeText('Sources sharing any of the four keys above with another source are counted together, as one line of evidence.'),
    ),
    el('h2', {}, escapeText('Adjustments to its grade')),
    adjustments.length
      ? el('ul', {}, join(adjustments))
      : el('p', {}, escapeText('No downgrade trigger fired and no upgrade was verified.')),
    el('h2', {}, escapeText(`Cited by ${citing.length} ${citing.length === 1 ? 'claim' : 'claims'}`)),
    citing.length
      ? el('ul', { class: 'cards' }, join(citedBy))
      : el('p', {}, escapeText('No claim cites this source.')),
    el('h2', {}, escapeText('The full record, as written')),
    el(
      'div',
      { class: 'authored' },
      el('p', { class: 'provenance-label' }, escapeText(`Written by a contributor · ${repoPath}`)),
      renderMarkdown(origin.body),
    ),
    terms.glossary(),
    el(
      'footer',
      {},
      el('p', {}, escapeText(`Built from ${repoPath}.`)),
      el('p', {}, editLink(options, repoPath, 'Propose a correction to this record on GitHub')),
    ),
  );
  return page(origin.id, body);
}

// ---------------------------------------------------------------------------
// Index
// ---------------------------------------------------------------------------

export const DATASET_TABLES = ['claims', 'origins', 'citations', 'edges', 'verdicts'] as const;

const HOW_STEPS = [
  { icon: '✏️', title: 'Write down the claim', text: 'Say exactly what is being checked. Big claims are split into smaller ones.' },
  { icon: '🔎', title: 'Look for clues', text: 'Find where the information comes from, for and against.' },
  { icon: '⚖️', title: 'Weigh each clue', text: 'A photo or a measurement counts for more than “someone told me”.' },
  { icon: '👯', title: 'Spot the copycats', text: 'Clues from the same place count as one. A rumour repeated ten times is still one rumour.' },
  { icon: '📏', title: 'Follow the rule book', text: 'Fixed rules pick the answer, not an AI. The same clues always give the same answer.' },
  { icon: '👀', title: 'Show the working', text: 'You get a word and the reasons, never a score. Anyone can check it and suggest a fix.' },
] as const;

/** F-24: the method as a picture, in words a child can follow. */
function renderHowItWorks(): Html {
  return el(
    'section',
    { class: 'how' },
    el('h2', {}, escapeText('How it works')),
    el(
      'ol',
      {},
      join(
        HOW_STEPS.map((step) =>
          el(
            'li',
            {},
            el('span', { class: 'how-icon' }, escapeText(step.icon)),
            el('div', {}, el('strong', {}, escapeText(step.title)), el('p', {}, escapeText(step.text))),
          ),
        ),
      ),
    ),
  );
}

export function renderIndexPage(data: DataResult, options: SiteOptions): string {
  const terms = new Terms();
  const all = [...data.results.values()].sort((a, b) => a.claim.id.localeCompare(b.claim.id));
  // A point claim is reached from the claim it corrects, so it is not a separate starting place.
  const roots = all.filter((r) => r.neededBy.length === 0 && r.pointOf.length === 0);

  const rootCards = roots.map((r) => {
    const subs = r.claim.needs.length;
    return el(
      'li',
      { class: `card band-${r.verdict.band ?? 'none'}` },
      pageLink(claimHref(r.claim.id, ''), escapeText(r.claim.restatement), { class: 'card-title' }),
      el(
        'p',
        { class: 'card-meta' },
        chip(r.verdict.band, terms),
        escapeText(terms.plain(r.claim.type)),
        subs ? escapeText(` · rests on ${subs} sub-${subs === 1 ? 'claim' : 'claims'}`) : empty,
        pointMeta(r, data, terms, ''),
        r.claim.protocolClean ? empty : el('span', { class: 'caveat-mark' }, escapeText(' · worked example, not protocol-clean')),
      ),
    );
  });

  const claimRows = all.map((r) => {
    const links = [
      ...parentsOf(r, data).map((p) => pageLink(claimHref(p.id, ''), escapeText(p.restatement))),
      ...r.pointOf.map((id) => join([escapeText('the point behind: '), pageLink(claimHref(id, ''), escapeText(data.results.get(id)!.claim.restatement))])),
    ];
    return el(
      'tr',
      {},
      el('td', {}, pageLink(claimHref(r.claim.id, ''), escapeText(r.claim.restatement))),
      el('td', {}, chip(r.verdict.band, terms)),
      el('td', {}, escapeText(terms.plain(r.claim.type))),
      el('td', {}, links.length ? join(links, el('br', {})) : escapeText('—')),
    );
  });

  const origins = [...data.files.origins.values()].sort((a, b) => a.id.localeCompare(b.id));
  const originRows = origins.map((o) => {
    const count = all.filter((r) => r.claim.evaluated?.lines.some((l) => l.originId === o.id)).length;
    return el(
      'tr',
      {},
      el('td', {}, pageLink(originHref(o.id, ''), escapeText(o.id))),
      el('td', {}, escapeText(terms.plain(o.startingGrade))),
      el('td', {}, escapeText(String(count))),
    );
  });

  const bandRows = [...BANDS.values()].flatMap((b) => [
    el('dt', {}, el('span', { class: `chip band-${b.term}` }, escapeText(b.plain))),
    el('dd', {}, escapeText(b.definition)),
  ]);

  const repoUrl = `https://github.com/${options.repository}`;
  const th = (label: string) => el('th', { scope: 'col' }, escapeText(label));

  const body = el(
    'main',
    {},
    el(
      'header',
      {},
      el('p', { class: 'eyebrow' }, escapeText('Truthseeker')),
      el('h1', {}, escapeText('Don’t just trust the answer. See why.')),
      el('p', {}, escapeText('Truthseeker checks a claim like a careful referee, and shows you everything it looked at.')),
      el('p', {}, pageLink('index.html#claims', escapeText('Skip to the claims ↓'))),
      el('p', {}, link(repoUrl, 'The project on GitHub')),
    ),
    renderHowItWorks(),
    el('h2', { id: 'claims' }, escapeText('Claims')),
    el('p', { class: 'group-note' }, escapeText('Start here. Each one opens its full record, and links to the sub-claims it rests on.')),
    roots.length ? el('ul', { class: 'cards' }, join(rootCards)) : el('p', {}, escapeText('No claims yet.')),
    fold('Every claim, including sub-claims', el(
      'div',
      { class: 'scroll-x' },
      el('table', {}, el('thead', {}, el('tr', {}, th('Claim'), th('Band'), th('Type'), th('Part of, or the point behind'))), el('tbody', {}, join(claimRows))),
    )),
    fold(
      'The sources',
      join([
        el('p', { class: 'group-note' }, escapeText('Each source is graded once and shared by every claim that cites it.')),
        el(
          'div',
          { class: 'scroll-x' },
          el('table', {}, el('thead', {}, el('tr', {}, th('Source'), th('Starting grade'), th('Cited by'))), el('tbody', {}, join(originRows))),
        ),
      ]),
    ),
    el('h2', {}, escapeText('What the bands mean')),
    el('dl', { class: 'glossary' }, join(bandRows)),
    el('h2', {}, escapeText('Download the data')),
    el(
      'p',
      {},
      escapeText('The same records as machine-readable tables, one JSON object per line, rebuilt from the repository on every change. '),
      link(`${repoUrl}/blob/${options.branch}/docs/data-format.md`, 'Field reference'),
      escapeText('.'),
    ),
    el('ul', {}, join(DATASET_TABLES.map((t) => el('li', {}, pageLink(`data/${t}.jsonl`, escapeText(`${t}.jsonl`)))))),
    el('footer', {}, el('p', {}, escapeText(`Built by rule engine ${ENGINE_VERSION} from the data/ folder of the repository.`))),
  );
  return page('Truthseeker claims', body);
}
