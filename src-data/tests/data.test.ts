import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { bandRank } from '../../src/schema/bandOrder.js';
import { parseClaim, parseOrigin, parseTables, DataError } from '../files.js';
import { evaluateData, lockFor, compareLock, LOCK_FILE } from '../evaluate.js';
import { renderSite } from '../site/build.js';

const DATA = path.resolve('data');
const TOP = 'in-2016-80-of-the-world-s-wealth-was-owned-by-020e0082';
const Y2016 = 'in-2016-80-people-together-owned-80-of-the-e390ee93';
const Y2026 = 'in-2026-8-people-together-own-80-of-the-world-s-bcb97579';
const WALL = 'the-great-wall-of-china-is-visible-from-space-3df4fb19';
/** The corrected-figure claims (template 0.4.0 `point`): 2016, 2026, and the compound over both. */
const POINT = 'fewer-than-100-of-the-world-s-richest-people-86c53337';
const POINT2016 = 'in-2016-fewer-than-100-of-the-world-s-richest-d619ab8d';
const POINT2026 = 'in-2026-fewer-than-100-of-the-world-s-richest-df5e3df1';
const SITE = { repository: 'example/truthseeker', branch: 'main' };

let tmp: string;
beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'data-'));
  fs.cpSync(DATA, tmp, { recursive: true });
});
afterEach(() => fs.rmSync(tmp, { recursive: true, force: true }));

const file = (...parts: string[]) => path.join(tmp, ...parts);
const edit = (rel: string, from: string | RegExp, to: string) => {
  const p = file(rel);
  // Normalised so a Windows checkout (CRLF) and CI (LF) run the same edits.
  const before = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  const after = before.replace(from, to);
  expect(after, `edit to ${rel} did not apply`).not.toBe(before);
  fs.writeFileSync(p, after);
};
const problemsOf = (dir: string): string[] => {
  try {
    evaluateData(dir);
  } catch (err) {
    if (err instanceof DataError) return err.problems;
    throw err;
  }
  return [];
};

describe('the committed data: data/', () => {
  it('validates and bands every claim', () => {
    const result = evaluateData(DATA);
    const onDisk = fs.readdirSync(path.join(DATA, 'claims')).map((f) => f.replace(/\.md$/, ''));
    expect([...result.results.keys()].sort()).toEqual(onDisk.sort());
    expect(onDisk).toEqual(expect.arrayContaining([TOP, Y2016, Y2026, WALL]));
    for (const r of result.results.values()) {
      expect(r.verdict.refusalReason).toBeNull();
      expect(r.verdict.band).not.toBeNull();
    }
    expect(result.uncitedOrigins).toEqual([]);
  });

  it('evaluates sub-claims before the compound and aggregates to their minimum', () => {
    const result = evaluateData(DATA);
    expect(result.order.indexOf(TOP)).toBeGreaterThan(result.order.indexOf(Y2016));
    expect(result.order.indexOf(TOP)).toBeGreaterThan(result.order.indexOf(Y2026));
    const band = (id: string) => result.results.get(id)!.verdict.band!;
    expect(result.results.get(TOP)!.verdict.tree).toBe('aggregation');
    expect(bandRank(band(TOP))).toBe(Math.min(bandRank(band(Y2016)), bandRank(band(Y2026))));
  });

  it('derives needed-by edges; nobody authors them', () => {
    const result = evaluateData(DATA);
    expect(result.results.get(Y2016)!.neededBy).toEqual([TOP]);
    expect(result.results.get(TOP)!.neededBy).toEqual([]);
  });

  it('computes clusters from channel keys rather than authored cluster labels', () => {
    const result = evaluateData(DATA);
    const map = result.results.get(Y2016)!.verdict.dependenceMap!;
    expect(map).toHaveLength(1);
    expect(map[0]!.memberLineIds.sort()).toEqual(
      ['oxfam-2015-80-people', 'oxfam-2016-62-people', 'oxfam-2017-8-men', 'politifact-2016'].sort(),
    );
  });

  it('applies D3 only to the claim that records it, on a shared origin', () => {
    const result = evaluateData(DATA);
    const triggers = (id: string) =>
      result.results.get(id)!.ledger!.warrants.find((w) => w.originId === 'oxfam-2017-8-men')!.firedTriggers;
    expect(triggers(Y2016).some((t) => t.mechanism.startsWith('D3'))).toBe(false);
    expect(triggers(Y2026).some((t) => t.mechanism.startsWith('D3'))).toBe(true);
  });

  it('maps template values onto the engine schema', () => {
    const ledger = evaluateData(DATA).results.get(Y2016)!.ledger!;
    const politifact = ledger.warrants.find((w) => w.originId === 'politifact-2016')!;
    expect(politifact.startingGrade).toBe('physical_documentary'); // re_testable
    expect(politifact.sourceReliabilityGrade).toBe('reliable'); // strong
    expect(ledger.screens.priorPlausibility).toBe('extraordinary');
    expect(ledger.rivals.map((r) => r.id).sort()).toEqual(['borrowed-80-percent', 'fabrication', 'mundane']);
    expect(ledger.counterAdversarialStatus).toBe('untested');
  });

  it('is deterministic: same lock and byte-identical site on every run', () => {
    const a = evaluateData(DATA);
    const b = evaluateData(DATA);
    expect(lockFor(a)).toEqual(lockFor(b));
    expect(renderSite(a, SITE)).toEqual(renderSite(b, SITE));
  });

  it('the committed lock is current: every band in git is the band the engine computes', () => {
    const lock = JSON.parse(fs.readFileSync(path.join(DATA, LOCK_FILE), 'utf8'));
    expect(compareLock(evaluateData(DATA), lock)).toEqual({ stale: [], added: [], removed: [] });
  });

  it('two sources from the same institution share a cluster', () => {
    const map = evaluateData(DATA).results.get(WALL)!.verdict.dependenceMap!;
    const nasa = map.find((c) => c.memberLineIds.includes('nasa-chiao-iss-photo'))!;
    expect(nasa.memberLineIds).toContain('nasa-earth-observatory-aster');
  });
});

describe('staleness', () => {
  it('a fresh evaluation against its own lock is current', () => {
    const result = evaluateData(tmp);
    expect(compareLock(result, lockFor(result))).toEqual({ stale: [], added: [], removed: [] });
  });

  it('an origin change marks every claim above it stale, and nothing else', () => {
    const lock = lockFor(evaluateData(tmp));
    edit('origins/oxfam-2015-80-people.md', '## Warrant', '## Warrant\n\nReviewed.');
    const stale = compareLock(evaluateData(tmp), lock).stale.map((s) => s.id).sort();
    expect(stale).toEqual([TOP, Y2016].sort());
  });

  it('a shared origin change reaches both parents', () => {
    const lock = lockFor(evaluateData(tmp));
    edit('origins/oxfam-2017-8-men.md', '## Warrant', '## Warrant\n\nReviewed.');
    const stale = compareLock(evaluateData(tmp), lock).stale.map((s) => s.id).sort();
    // Cited by both literal claims and both point claims; each compound above them follows.
    expect(stale).toEqual([TOP, Y2016, Y2026, POINT, POINT2016, POINT2026].sort());
  });

  it('refuses a grade that disagrees with the source’s own track record', () => {
    edit('origins/oxfam-2017-8-men.md', 'reliability: mixed', 'reliability: strong');
    expect(() => evaluateData(tmp)).toThrow(/works out to "mixed"/);
  });

  it('a lie sinks a source only once it is a checked claim, and a finding cannot rest on the source it judges', () => {
    const row = (claim: string) => `| 2020-01-01 | It made something up. | lied | ${claim} | https://example.com/proof |`;
    const last = 'https://www.oxfam.org/en/pressroom/pressreleases/2017-01-16/just-8-men-own-same-wealth-half-world |';
    edit('sources/oxfam.md', last, `${last}\n${row('none')}`);
    expect(evaluateData(tmp).records.get('oxfam')!.grade).toBe('mixed');
    // An established claim about something else stands in for a checked lie.
    edit('sources/oxfam.md', row('none'), row('people-who-smoke-cigarettes-get-lung-cancer-f282eba6'));
    expect(() => evaluateData(tmp)).toThrow(/works out to "poor"/);
    edit('sources/oxfam.md', row('people-who-smoke-cigarettes-get-lung-cancer-f282eba6'), row(Y2016));
    expect(() => evaluateData(tmp)).toThrow(/cycle/);
  });

  it('prose-only edits still count: the band rests on the whole file a reviewer signs off', () => {
    const lock = lockFor(evaluateData(tmp));
    edit(`claims/${Y2026}.md`, '## 7. Adversarial history', '## 7. Adversarial history\n\nReviewed.');
    const stale = compareLock(evaluateData(tmp), lock).stale.map((s) => s.id).sort();
    expect(stale).toEqual([TOP, Y2026].sort());
  });

  it('reports claims added and removed since the lock', () => {
    const lock = lockFor(evaluateData(tmp));
    delete lock.claims[TOP];
    lock.claims['gone'] = { inputHash: 'x', band: null, qualifier: null, tree: null, refusalReason: null };
    const s = compareLock(evaluateData(tmp), lock);
    expect(s.added).toEqual([TOP]);
    expect(s.removed).toEqual(['gone']);
  });
});

describe('authoring errors are reported, all at once, naming the file', () => {
  it('refuses an unfilled template', () => {
    const problems: string[] = [];
    const source = fs.readFileSync('protocol-template/claim.template.md', 'utf8');
    parseClaim(source, 'claims/x.md', problems);
    expect(problems.some((p) => p.includes('placeholder'))).toBe(true);
    const originProblems: string[] = [];
    parseOrigin(fs.readFileSync('protocol-template/origin.template.md', 'utf8'), 'origins/x.md', originProblems);
    expect(originProblems.some((p) => p.includes('placeholder'))).toBe(true);
  });

  it('keeps the templates in step with the reader: current version, every required field present', () => {
    for (const [name, parse] of [
      ['claim', parseClaim],
      ['origin', parseOrigin],
    ] as const) {
      const problems: string[] = [];
      parse(fs.readFileSync(`protocol-template/${name}.template.md`, 'utf8'), `${name}s/x.md`, problems);
      expect(problems.filter((p) => /templateVersion must be|missing field/.test(p)), name).toEqual([]);
    }
  });

  it('refuses a claim that does not say how it was produced', () => {
    edit(`claims/${Y2026}.md`, 'protocolClean: no\n', '');
    edit(`claims/${Y2026}.md`, /provenance: \|\n(  .*\n)+/, '');
    const problems = problemsOf(tmp).join('\n');
    expect(problems).toMatch(/missing field "protocolClean"/);
    expect(problems).toMatch(/missing field "provenance"/);
  });

  it('refuses markup in a frontmatter field: the first of two layers before it could reach a page', () => {
    edit('origins/politifact-2016.md', /channelMotive: .*/, 'channelMotive: <script>alert(1)</script>');
    expect(problemsOf(tmp).join('\n')).toMatch(/"channelMotive" still holds a template placeholder/);
  });

  it('refuses an origin retrieval date that is not a date', () => {
    edit('origins/politifact-2016.md', /retrieved: .*/, 'retrieved: last week');
    expect(problemsOf(tmp).join('\n')).toMatch(/retrieved must be a YYYY-MM-DD date/);
  });

  it('refuses plain words that name a source the claim does not cite, or give no reason', () => {
    edit(`claims/${Y2026}.md`, '| ubs-gwr-2026 | It covers', '| nasa-chiao-iss-photo | It covers');
    edit(`claims/${Y2026}.md`, '| why |', '| because |');
    const problems = problemsOf(tmp).join('\n');
    expect(problems).toMatch(/plain words name "nasa-chiao-iss-photo", which is not in the Lines table/);
    expect(problems).toMatch(/plain words part must be why \(once\), said \(once\), else or change/);
    expect(problems).toMatch(/need one "why" row/);
  });

  it('refuses a cause claim that does not say what it leaves out', () => {
    const smoking = 'claims/smoking-cigarettes-for-years-makes-a-person-f61420be.md';
    edit(smoking, '| Compared with what? | Not said | The same person never having smoked. |\n', '');
    expect(problemsOf(tmp).join('\n')).toMatch(/Framing rows must be exactly: How much of the cause\?; Compared with what\?/);
    edit(smoking, '| Ask | As people say it | As we checked it |', '| Ask | Said | Checked |');
    expect(problemsOf(tmp).join('\n')).toMatch(/a causal claim needs a Framing table/);
  });

  it('refuses a source picture the site cannot draw', () => {
    edit('origins/politifact-2016.md', '| PolitiFact check, 2016 | check |', '| PolitiFact check, 2016 | skull |');
    expect(problemsOf(tmp).join('\n')).toMatch(/picture that is one of photo/);
  });

  it('refuses an id that is not the one the restatement derives', () => {
    edit(`claims/${Y2026}.md`, 'own 80% of the world', 'own 81% of the world');
    expect(problemsOf(tmp).join('\n')).toMatch(/is not the id this restatement derives/);
  });

  it('refuses a citation with no origin file', () => {
    fs.rmSync(file('origins/ubs-gwr-2026.md'));
    expect(problemsOf(tmp).join('\n')).toMatch(/cites "ubs-gwr-2026", which has no file in origins/);
  });

  it('refuses citing a corrected origin', () => {
    edit('origins/ubs-gwr-2026.md', 'status: current', 'status: corrected');
    expect(problemsOf(tmp).join('\n')).toMatch(/marked corrected; cite its corrected form/);
  });

  it('refuses a fired trigger with no named mechanism', () => {
    edit('origins/politifact-2016.md', /\| D4 internal inconsistency \| no \| [^|]*\|/, '| D4 internal inconsistency | yes | |');
    expect(problemsOf(tmp).join('\n')).toMatch(/fired with no named mechanism/);
  });

  it('refuses a matrix whose columns do not match the live rivals', () => {
    edit(`claims/${Y2026}.md`, '| fabrication | The figure', '| fabrication | n/a: dropped for the test. | n/a |\n| unused | The figure');
    const problems = problemsOf(tmp).join('\n');
    expect(problems).toMatch(/no column for live rival\(s\): unused/);
    expect(problems).toMatch(/not a live rival in the Rivals table: fabrication/);
  });

  it('refuses a cycle and names its members', () => {
    edit(`claims/${Y2016}.md`, 'type: simple_factual', 'type: compound');
    // A compound carries only needs; strip the evaluated fields so the cycle is the only problem.
    const p = file('claims', `${Y2016}.md`);
    const src = fs.readFileSync(p, 'utf8');
    const head = src.split('---')[1]!;
    const kept = head
      .split('\n')
      .filter((l) => /^(templateVersion|claimKind|id|canonicalRestatement|  In 2016|type|classificationConfidence|alternativeType):?/.test(l))
      .join('\n');
    fs.writeFileSync(p, `---\n${kept}\nneeds:\n  - ${TOP} | load_bearing\n---\n\nbody\n`);
    expect(problemsOf(tmp).join('\n')).toMatch(/cycle in needs: .*in-2016-80-of-the-world-s-wealth-was-owned-by-020e0082/);
  });

  it('refuses a field that does not apply to the claim type', () => {
    edit(`claims/${TOP}.md`, 'type: compound', 'type: compound\nsilenceFinding: none');
    expect(problemsOf(tmp).join('\n')).toMatch(/field "silenceFinding" does not apply to an aggregated \(compound\) claim/);
  });
});

describe('parseTables', () => {
  it('ignores tables inside HTML comments', () => {
    const tables = parseTables('<!--\n| A | B |\n|---|---|\n| 1 | 2 |\n-->\n\n| C | D |\n|---|---|\n| 3 | 4 |\n');
    expect(tables).toEqual([{ header: ['C', 'D'], rows: [['3', '4']] }]);
  });
});
