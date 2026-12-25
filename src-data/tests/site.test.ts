import { CLAIM_SEARCH_SCRIPT } from '../site/html.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { JSDOM } from 'jsdom';
import { evaluateData, type DataResult } from '../evaluate.js';
import { claimIdFor } from '../identity.js';
import { renderSite } from '../site/build.js';
import { DATASET_TABLES } from '../site/pages.js';
import { TEMPLATE_VERSION } from '../files.js';

const SITE = { repository: 'example/truthseeker', branch: 'main' };
const TOP = 'in-2016-80-of-the-world-s-wealth-was-owned-by-020e0082';
const Y2016 = 'in-2016-80-people-together-owned-80-of-the-e390ee93';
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

  it('has an index, a page per claim, a page per source, and every dataset table', () => {
    expect(site.has('index.html')).toBe(true);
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

  it('the index offers every claim to pick from, whole claims first, and keeps the full table', () => {
    const doc = docOf(site.get('index.html')!);
    const picks = Array.from(doc.querySelectorAll('#claim-list a')).map((a) => a.getAttribute('href'));
    expect(picks.indexOf(`claims/${TOP}.html`)).toBeLessThan(picks.indexOf(`claims/${Y2016}.html`));
    expect(picks.length).toBe(data.results.size);
    expect(doc.querySelector(`table a[href="claims/${Y2016}.html"]`)).not.toBeNull();
    expect(doc.querySelector('textarea')?.hasAttribute('disabled')).toBe(true);
    expect(doc.querySelector('button')?.hasAttribute('disabled')).toBe(true);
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
status: current
correctedFormOf: none
startingGrade: testimony
reliability: unknown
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
      // One fixed script filters the home-page claim list. Nothing else may run.
      const scripts = Array.from(doc.querySelectorAll('script'), (s) => s.textContent);
      expect(scripts, `scripts on ${page}`).toEqual(page === 'index.html' ? [CLAIM_SEARCH_SCRIPT] : []);
      for (const tag of ['iframe', 'object', 'embed', 'img', 'svg', 'form', 'link', 'base']) {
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
        .filter((href) => !/^https?:\/\//.test(href) && !/^(\.\.\/)?([a-z0-9-]+\/)?[a-z0-9-]+\.(html|jsonl)(#[a-z0-9-]+)?$/.test(href))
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
});
