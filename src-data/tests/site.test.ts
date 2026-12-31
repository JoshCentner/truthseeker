import { SITE_SCRIPT, svg, tapButton, text } from '../site/html.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { JSDOM } from 'jsdom';
import { evaluateData, type DataResult } from '../evaluate.js';
import { claimIdFor } from '../identity.js';
import { renderSite } from '../site/build.js';
import { lookup } from '../site/vocabulary.js';
import { DATASET_TABLES } from '../site/pages.js';
import { FRAMING_ASKS, TEMPLATE_VERSION } from '../files.js';
import { STEPS } from '../../src-process/steps.js';
import { RULES } from '../../src-process/rules.js';

const SITE = { repository: 'example/truthseeker', branch: 'main' };
const TOP = 'in-2016-80-of-the-world-s-wealth-was-owned-by-020e0082';
const Y2016 = 'in-2016-80-people-together-owned-80-of-the-e390ee93';
const WALL = 'the-great-wall-of-china-is-visible-from-space-3df4fb19';
const H2016 = 'in-2016-fewer-than-100-of-the-world-s-richest-d619ab8d';
const Y2026 = 'in-2026-8-people-together-own-80-of-the-world-s-bcb97579';

const docOf = (html: string) => new JSDOM(html).window.document;
const hrefs = (html: string) => Array.from(docOf(html).querySelectorAll('a')).map((a) => a.getAttribute('href') ?? '');

describe('the site built from data/', () => {
  let data: DataResult;
  let site: Map<string, string>;
  beforeAll(() => {
    data = evaluateData(path.resolve('data'));
    site = renderSite(data, SITE);
  });

  it('has a home page, a records page, a page per claim, a page per source, and every dataset table', () => {
    expect(site.has('index.html')).toBe(true);
    expect(site.has('records.html')).toBe(true);
    for (const id of data.results.keys()) expect(site.has(`claims/${id}.html`), id).toBe(true);
    for (const id of data.files.origins.keys()) expect(site.has(`origins/${id}.html`), id).toBe(true);
    for (const t of DATASET_TABLES) expect(site.has(`data/${t}.jsonl`), t).toBe(true);
  });

  it('every internal link on every page opens a page that exists', () => {
    const broken: string[] = [];
    for (const [page, html] of site) {
      if (!page.endsWith('.html')) continue;
      for (const href of hrefs(html)) {
        if (/^https?:\/\//.test(href)) continue;
        const [file, fragment] = href.split('#');
        const lands = file ? path.posix.normalize(path.posix.join(path.posix.dirname(page), file)) : page;
        if (fragment && !site.get(lands)?.includes(` id="${fragment}"`)) broken.push(`${page} -> ${href}`);
        if (!file) continue;
        const target = path.posix.normalize(path.posix.join(path.posix.dirname(page), href.split('#')[0]!));
        if (!site.has(target)) broken.push(`${page} -> ${href}`);
      }
    }
    expect(broken).toEqual([]);
  });

  it('a compound claim links down to each sub-claim, and each sub-claim links back up', () => {
    const top = hrefs(site.get(`claims/${TOP}.html`)!);
    expect(top).toContain(`../claims/${Y2016}.html`);
    expect(top).toContain(`../claims/${Y2026}.html`);
    for (const sub of [Y2016, Y2026]) {
      const doc = docOf(site.get(`claims/${sub}.html`)!);
      const partOf = Array.from(doc.querySelectorAll('.part-of a')).map((a) => a.getAttribute('href'));
      expect(partOf).toEqual([`../claims/${TOP}.html`]);
    }
  });

  it('the home page offers every claim to pick from, whole claims first, with the test box off', () => {
    const doc = docOf(site.get('index.html')!);
    const picks = Array.from(doc.querySelectorAll('#claim-list a')).map((a) => a.getAttribute('href'));
    expect(picks.indexOf(`#${TOP}`)).toBeLessThan(picks.indexOf(`#${Y2016}`));
    expect(picks.length).toBe(data.results.size);
    expect(doc.querySelector('input.own')?.hasAttribute('disabled')).toBe(true);
    // Home comes last, so plain CSS can show it only when no other view is asked for.
    expect(Array.from(doc.querySelectorAll('.view')).at(-1)?.id).toBe('home');
    const order = ['input.own', 'a[href$=".zip"]', '#claim-search', 'a[href="#approach"]'].map((q) => doc.querySelector(`#home ${q}`)!);
    for (const [k, next] of order.slice(1).entries()) expect(order[k]!.compareDocumentPosition(next) & 4).toBeTruthy();
    expect(docOf(site.get('records.html')!).querySelector(`table a[href="claims/${Y2016}.html"]`)).not.toBeNull();
  });

  describe('the picture says what the engine found', () => {
    let doc: Document;
    beforeAll(() => {
      doc = docOf(site.get('index.html')!);
    });
    const column = (id: string, k: number) => doc.getElementById(id)!.querySelectorAll('.col')[k]!;
    const names = (el: Element) => Array.from(el.querySelectorAll('.stone span')).map((s) => s.textContent);

    it('gives every claim its answer, its reason and how it was checked, before any clue', () => {
      for (const r of data.results.values()) {
        const view = doc.getElementById(r.claim.id)!;
        expect(view.querySelector('h1')?.textContent).toBe(r.claim.restatement);
        expect(view.querySelector('.answer')?.textContent?.toLowerCase()).toBe(r.verdict.band);
        expect(view.querySelector('.why p')?.textContent).toBe(r.claim.plain!.why);
        const checked = view.querySelector('.checked')!;
        expect(checked.textContent).toBe('An example, checked by hand.');
        const water = view.querySelector('.cols, .parts')!;
        expect(checked.compareDocumentPosition(water) & 4).toBeTruthy();
        expect(doc.getElementById(`${r.claim.id}-deeper`)).not.toBeNull();
      }
    });

    it('keeps the sides equal and says so when a side is empty', () => {
      const sides = Array.from(doc.getElementById(WALL)!.querySelectorAll('.col h2')).map((h) => h.textContent);
      expect(sides).toEqual(['Against', 'Can’t tell', 'For']);
      expect(names(column(WALL, 0)).sort()).toEqual(["Astronaut's photo", 'Eyesight maths']);
      expect(column(WALL, 2).textContent).toContain('None found');
    });

    it('piles up clues that share a root, and tells all their stories', () => {
      expect(names(column(Y2016, 0))).toEqual(['3 clues, same data']);
      const stories = doc.getElementById(`${Y2016}-against-1`)!;
      expect(stories.querySelectorAll('.clue')).toHaveLength(3);
      expect(stories.textContent).toContain('they count once');
    });

    it('sinks clues the engine could not count as support, so Contested does not look like a yes', () => {
      expect(names(column(H2016, 2))).toEqual(['2 clues, same data, too shaky']);
      expect(names(column(Y2016, 0)).join()).not.toContain('shaky');
    });

    it('says why a clue from someone with a stake was set aside', () => {
      const craft = doc.getElementById('a-spacecraft-from-the-apollo-11-mission-landed-04e3af6f')!;
      expect(craft.textContent).toContain('A sceptic\'s measurements, has a stake');
    });

    it('shows what a cause claim leaves out, how people say it, and the pattern it rests on', () => {
      const id = 'smoking-cigarettes-for-years-makes-a-person-f61420be';
      const base = 'people-who-smoke-cigarettes-get-lung-cancer-f282eba6';
      expect(doc.getElementById(id)!.querySelector('.said')?.textContent).toContain('Smoking causes lung cancer');
      expect(doc.querySelector(`#claim-list a[href="#${id}"]`)?.textContent).toContain('Smoking causes lung cancer');
      const deeper = doc.getElementById(`${id}-deeper`)!;
      expect(Array.from(deeper.querySelectorAll('.framed h3')).map((h) => h.textContent)).toEqual(FRAMING_ASKS);
      expect(deeper.querySelector(`a[href="#${base}"]`)).not.toBeNull();
    });

    it('says on the answer itself when it leans on one source', () => {
      const leans = (id: string) => doc.getElementById(id)!.querySelector('.lean')?.textContent;
      expect(leans('people-walked-on-the-surface-of-the-moon-in-1969-846c7cac')).toBe('It leans on one source: Indian orbiter photos, which we’ve only read in part.');
      expect(leans('a-spacecraft-from-the-apollo-11-mission-landed-04e3af6f')).toBeUndefined();
    });

    it('says why it matters one tap from the start, with a link for every figure and quote, and what it cannot do', () => {
      expect(doc.querySelector('#home a[href="#why"]')).not.toBeNull();
      const why = doc.getElementById('why')!;
      for (const para of Array.from(why.querySelectorAll('p')).filter((x) => /1947|researchers tested/.test(x.textContent!))) expect(para.querySelector('a')).not.toBeNull();
      expect(Array.from(why.querySelectorAll('h2')).map((h) => h.textContent)).toContain('What it can’t do');
      expect(Array.from(doc.querySelectorAll('#why, #approach, #process')).map((v) => v.textContent).join(' ')).not.toMatch(/provenance|warrant/i);
    });

    it('sets out the approach, and the process from the same list the pipeline runs', () => {
      expect(Array.from(doc.querySelectorAll('#approach .stone span')).map((s) => s.textContent)).toEqual(['Where it came from', 'How strong it is', 'Who said it']);
      const text = doc.getElementById('process')!.textContent!;
      for (const s of STEPS) for (const part of [s.name, s.say, s.when, s.limit]) expect(text, s.id).toContain(part);
      for (const rule of RULES) {
        expect(text).toContain(rule.say);
        if ('uneven' in rule) expect(text).toContain(rule.uneven);
      }
    });

    it('shows every step for every claim, and never passes hand work off as logged', () => {
      for (const id of data.results.keys()) {
        const tags = Array.from(doc.querySelectorAll(`#${id}-steps .tag`)).map((t) => t.textContent);
        expect(tags).toHaveLength(STEPS.length);
        expect(tags).not.toContain('AI, logged');
      }
    });

    it('marks a side question, so a weak supplementary part does not look like a crack in the answer', () => {
      const moon = doc.getElementById('humans-landed-on-the-moon-in-1969-ba911e9f')!;
      const parts = Array.from(moon.querySelectorAll('.part')).map((part) => part.textContent!.includes('A side question'));
      expect(parts).toEqual([false, false, true]);
    });

    it('draws a pyramid for every claim with smaller claims, and for no other', () => {
      for (const r of data.results.values()) {
        const pyramid = doc.getElementById(`${r.claim.id}-pyramid`);
        expect(pyramid !== null, r.claim.id).toBe(r.claim.needs.length > 0);
        if (!pyramid) continue;
        const answer = (el: Element) => el.querySelector('.part-stone strong')!.textContent;
        expect(answer(pyramid.querySelector('.peak')!)).toBe(lookup(r.verdict.band!).plain);
        const below = Array.from(pyramid.querySelectorAll('.mid a.block'));
        expect(below.map((x) => [x.getAttribute('href'), answer(x)])).toEqual(r.claim.needs.map((x) => [`#${x.id}`, lookup(data.results.get(x.id)!.verdict.band!).plain]));
        expect(doc.getElementById(r.claim.id)!.querySelector(`a[href="#${r.claim.id}-pyramid"]`)).not.toBeNull();
        for (const x of r.claim.needs) expect(doc.getElementById(x.id)!.querySelector(`a[href="#${r.claim.id}-pyramid"]`)).not.toBeNull();
        for (const b of Array.from(pyramid.querySelectorAll('.foot button'))) expect(pyramid.querySelector(`[id="${b.getAttribute('aria-controls')}"].story`)).not.toBeNull();
      }
    });

    it('draws clues shared by a cause and its pattern once, so they do not look like twice the evidence', () => {
      const foot = (id: string) => doc.getElementById(`${id}-pyramid`)!.querySelector('.foot')!;
      expect(foot('getting-the-mmr-vaccine-makes-a-child-more-f22ea257').querySelectorAll('.clues')).toHaveLength(1);
      expect(foot('smoking-cigarettes-for-years-makes-a-person-f61420be').querySelectorAll('.clues')).toHaveLength(2);
    });

    it('shows no score, and no name only the code would know', () => {
      const words = doc.body.textContent!;
      expect(words).not.toMatch(/simple_factual|protocol|T1-|cluster|\bengine\b|\bband\b/i);
    });

    it('opens a step to every source it handled, with a link and three ratings that never become one', () => {
      const id = 'getting-the-mmr-vaccine-makes-a-child-more-f22ea257';
      const r = data.results.get(id)!;
      const steps = Array.from(doc.querySelectorAll(`[id="${id}-steps"] details.step`));
      const step = (name: string) => steps.find((s) => s.querySelector('summary')!.textContent!.startsWith(name))!;
      for (const name of ['Look for sources', 'Go to the original', 'Open every page', 'Grade what it rests on']) {
        expect(step(name).querySelectorAll('.src')).toHaveLength(r.claim.evaluated!.lines.length);
      }
      const cards = Array.from(step('Look for sources').querySelectorAll('.src'));
      const urls = r.claim.evaluated!.lines.map((l) => data.files.origins.get(l.originId)!.url);
      expect(cards.map((c) => c.querySelector('a')!.getAttribute('href')).sort()).toEqual(urls.sort());
      for (const c of cards) expect(Array.from(c.querySelectorAll('.rating strong')).map((x) => x.textContent)).toEqual(['Where from', 'How strong', 'Who said it']);
      // The constitution forbids a score on an answer, so no rating may appear outside a step.
      expect(Array.from(doc.querySelectorAll('.rating')).every((x) => x.closest('.step'))).toBe(true);
      expect(doc.body.textContent).not.toMatch(/of 9\b|overall score|total score/i);
    });
  });

  it('a shared source lists every claim that cites it', () => {
    const doc = docOf(site.get('origins/oxfam-2017-8-men.html')!);
    const citing = Array.from(doc.querySelectorAll('ul.cards a')).map((a) => a.getAttribute('href'));
    const expected = [...data.results.values()]
      .filter((r) => r.claim.evaluated?.lines.some((l) => l.originId === 'oxfam-2017-8-men'))
      .map((r) => `../claims/${r.claim.id}.html`);
    expect(expected).toEqual(expect.arrayContaining([`../claims/${Y2016}.html`, `../claims/${Y2026}.html`]));
    expect(citing.sort()).toEqual(expected.sort());
  });

  it('shows the band the engine computed, and the not-protocol-clean warning before any evidence', () => {
    const doc = docOf(site.get(`claims/${Y2016}.html`)!);
    expect(doc.querySelector('.verdict-band')?.textContent).toBe('Doubtful');
    const warning = Array.from(doc.querySelectorAll('.notice')).find((n) =>
      n.textContent?.startsWith('This is not a protocol-clean record.'),
    )!;
    expect(warning).toBeDefined();
    // Both sections name sources and what they state, so both must come after the warning (SC-005).
    const evidence = Array.from(doc.querySelectorAll('h2')).filter((h) =>
      ['What the evidence supports', 'The evidence'].includes(h.textContent ?? ''),
    );
    expect(evidence).toHaveLength(2);
    for (const h of evidence) {
      expect(warning.compareDocumentPosition(h) & 4 /* DOCUMENT_POSITION_FOLLOWING */, h.textContent!).toBeTruthy();
    }
  });

  it('counts a source that stands alone as its own independent cluster', () => {
    const text = docOf(site.get(`claims/${WALL}.html`)!).body.textContent!;
    expect(text).toContain('into 2 independent clusters');
    expect(text).toContain('visual-acuity-calculation-pmc3972694 — shares nothing with any other source');
  });

  it('renders the authored evidence tables as tables, not as pipe characters', () => {
    const doc = docOf(site.get(`claims/${Y2016}.html`)!);
    expect(doc.querySelectorAll('.authored table').length).toBeGreaterThanOrEqual(3);
    expect(doc.querySelector('.authored')?.textContent).not.toContain('|---|');
  });

  it('the dataset has one row per record and every line is JSON', () => {
    const rows = (t: string) => site.get(`data/${t}.jsonl`)!.trimEnd().split('\n').map((l) => JSON.parse(l));
    expect(rows('claims')).toHaveLength(data.results.size);
    expect(rows('verdicts')).toHaveLength(data.results.size);
    expect(rows('origins')).toHaveLength(data.files.origins.size);
    // One edge per `needs` entry and one per `point`, read back from the files themselves.
    const declared = [...data.results.values()].flatMap(({ claim }) => [
      ...claim.needs.map((n) => `${claim.id}>${n.id}>${n.role}`),
      ...(claim.point ? [`${claim.id}>${claim.point}>point`] : []),
    ]);
    const exported = rows('edges').map((e) => `${e.from}>${e.to}>${e.role}`);
    expect(exported.sort()).toEqual(declared.sort());
    expect(exported).toEqual(expect.arrayContaining([`${TOP}>${Y2016}>load_bearing`, `${TOP}>${Y2026}>load_bearing`]));
    expect(exported.filter((e) => e.endsWith('>point')).length).toBeGreaterThan(0);
    const cited = [...data.results.values()].reduce((n, r) => n + (r.claim.evaluated?.lines.length ?? 0), 0);
    expect(rows('citations')).toHaveLength(cited);
  });
});

/**
 * SC-003a, carried over from the retired corpus renderer. The data is written by
 * contributors, so every field is stuffed with markup and dangerous URLs, and
 * the assertions parse the result with a real HTML parser: the question is what
 * a browser builds from these bytes, not whether the attack text appears (it
 * should, as visible text, so a reviewer can see it).
 */
describe('hostile data renders an inert site', () => {
  const ATTACK = '<script>alert(1)</script>';
  /** Breaks out of an attribute without using angle brackets, which the reader refuses in fields. */
  const BREAKOUT = '" onmouseover="alert(1)';
  const restatement = `A hostile claim ${BREAKOUT} used to exercise escaping.`;
  const id = claimIdFor(restatement);
  let dir: string;
  let pages: [string, Document][];

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hostile-'));
    fs.mkdirSync(path.join(dir, 'claims'));
    fs.mkdirSync(path.join(dir, 'origins'));
    fs.writeFileSync(
      path.join(dir, 'origins', 'evil-source.md'),
      `---
templateVersion: ${TEMPLATE_VERSION}
claimKind: origin
id: evil-source
url: javascript:alert(document.cookie)
retrieved: 2026-01-01
retrievalStatus: could_not_retrieve
opened: no
readFrom: untraced
status: current
correctedFormOf: none
startingGrade: testimony
reliability: unknown
by: none
channelData: none
channelMethod: none
channelInstitution: none
channelMotive: none
---

Origin prose ${ATTACK} with <img src=x onerror=alert(1)> and [a link](javascript:alert(2)).

| Trigger | Fired | Mechanism |
|---|---|---|
| D1a comparison or control | yes | Mechanism containing ${BREAKOUT} |
| D1b blinded, automated or independent measurement | no | x |
| D1c selection method stated and non-arbitrary | no | x |
| D1d outcomes specified before results | no | x |
| D2 imprecision presented as precision | no | x |
| D4 internal inconsistency | no | x |

| Upgrade | Verified | Where verified |
|---|---|---|
| independent replication | no | x |
| pre-registration | no | x |
`,
    );
    fs.writeFileSync(
      path.join(dir, 'claims', `${id}.md`),
      `---
templateVersion: ${TEMPLATE_VERSION}
claimKind: claim
id: ${id}
canonicalRestatement: |
  ${restatement}
protocolClean: no
provenance: |
  Caveat containing ${BREAKOUT} & ampersands.
type: simple_factual
classificationConfidence: high
alternativeType: none
falsifiable: yes
extraordinary: no
adversarialStatus: untested
counterAdversarialStatus: untested
silenceFinding: none
steelmanPerformed: no
steelmanRevisedAssessment: no
extraordinaryClusterSurvived: n/a
needs: none
point: none
quantity: none
---

Inline script: ${ATTACK}

<iframe src="https://evil.example/frame"></iframe>

| Origin | Interested party | Created by party after stakes visible | D3 indirectness |
|---|---|---|---|
| evil-source | no | n/a | D3 mechanism ${BREAKOUT} |

| Origin | claim | rival-x |
|---|---|---|
| evil-source | N | N |

| Rival | Statement | Plausibility vs claim |
|---|---|---|
| rival-x | A rival described with ${BREAKOUT} | more |
`,
    );
    const site = renderSite(evaluateData(dir), SITE);
    pages = [...site].filter(([p]) => p.endsWith('.html')).map(([p, html]) => [p, docOf(html)]);
  });
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('contains no executable or embedding element on any page', () => {
    for (const [page, doc] of pages) {
      // One fixed script works the home page. Nothing else may run.
      const scripts = Array.from(doc.querySelectorAll('script'), (s) => s.textContent);
      expect(scripts, `scripts on ${page}`).toEqual(page === 'index.html' ? [SITE_SCRIPT] : []);
      expect(doc.querySelectorAll('svg image, svg use, svg a, svg foreignObject, svg animate, svg set, svg script').length).toBe(0);
      if (page !== 'index.html') expect(doc.querySelectorAll('svg').length, `<svg> on ${page}`).toBe(0);
      for (const tag of ['iframe', 'object', 'embed', 'img', 'form', 'link', 'base']) {
        expect(doc.querySelectorAll(tag).length, `<${tag}> on ${page}`).toBe(0);
      }
    }
  });

  it('carries no event-handler, resource-loading or inline style attribute', () => {
    const offenders: string[] = [];
    for (const [page, doc] of pages) {
      for (const element of Array.from(doc.querySelectorAll('*'))) {
        for (const attr of Array.from(element.attributes)) {
          if (/^on/i.test(attr.name) || ['src', 'srcset', 'data', 'poster', 'formaction', 'background', 'style'].includes(attr.name)) {
            offenders.push(`${page}: <${element.tagName.toLowerCase()} ${attr.name}>`);
          }
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('links only to http(s) or to another page of the site', () => {
    const bad = pages.flatMap(([page, doc]) =>
      Array.from(doc.querySelectorAll('a'))
        .map((a) => a.getAttribute('href') ?? '')
        .filter((href) => !/^https?:\/\//.test(href) && !/^((\.\.\/)?([a-z0-9-]+\/)?[a-z0-9-]+\.(html|jsonl)(#[a-z0-9-]+)?|#[a-z0-9-]+)$/.test(href))
        .map((href) => `${page}: ${href}`),
    );
    expect(bad).toEqual([]);
  });

  it('shows every attack payload as visible text rather than dropping it', () => {
    const claimPage = pages.find(([p]) => p === `claims/${id}.html`)![1];
    const text = claimPage.body.textContent ?? '';
    expect(text).toContain('alert(1)');
    expect(text).toContain('javascript:alert(document.cookie)');
    expect(text).toContain('Caveat containing');
    expect(text).toContain('A rival described with');
    expect(text).toContain('Mechanism containing');
    expect(claimPage.querySelectorAll('.inert-link').length).toBeGreaterThan(0);
  });

  it('still draws a claim nobody has put into plain words, from the record itself', () => {
    const home = pages.find(([p]) => p === 'index.html')![1];
    const view = home.getElementById(id)!;
    expect(view.querySelector('.why')?.textContent).toContain('Nobody has put the reason into plain words yet');
    expect(view.textContent).toContain('Nobody here could open it');
    expect(home.getElementById(`${id}-deeper`)!.textContent).toContain('A rival described with');
  });
});

describe('the drawing and button builders', () => {
  it('refuse anything that could load, run or break out', () => {
    expect(() => svg('image', {})).toThrow(/allowlist/);
    expect(() => svg('path', { onload: 'x' })).toThrow(/allowlist/);
    expect(() => svg('path', { fill: 'url(https://evil.example)' })).toThrow(/refusing value/);
    expect(() => svg('path', { d: '"><script>' })).toThrow(/refusing value/);
    expect(() => tapButton('stone', '"><script>', text('x'))).toThrow(/bad id/);
  });
});
