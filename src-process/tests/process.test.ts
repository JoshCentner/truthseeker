import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { LlmAuthError, MockLlmClient, runOrchestration, readRunLog, type PipelineResult } from '../../src-pipeline/index.js';
import type { MockResponse } from '../../src-pipeline/llm-client.js';
import { evaluate } from '../../src/index.js';
import { baseLedger, makeOrigin, makeWarrant } from '../../tests/fixtures/helpers.js';
import { ProcessLog, publicEntry, verifyLog, type AiDetail, type LogEntry } from '../log.js';
import { nextFollowUp, runChecks } from '../checks.js';
import { STEPS, stepFor } from '../steps.js';
import { reportOn, printReport } from '../report.js';

const json = (value: unknown): MockResponse => ({ generate: { text: JSON.stringify(value) } });
const pages = (...urls: string[]): MockResponse => ({ generateWithSearch: { text: '', groundingUrls: urls } });
const accept = json({ outcome: 'accept' });
const factual = json({ primary: 'simple_factual', confidence: 'high', isExtraordinary: false });
const grade = json({ startingGrade: 'contemporaneous_record', firedTriggers: [], interestedParty: false, partyControlledCreationAfterStakesVisible: false, sourceReliabilityGrade: 'Unknown', reasoning: 'a record' });
const rivals = json({ rivals: [{ description: 'It was luck', plausibilityRelativeToClaim: 'less_or_equally_plausible' }] });
const fits = json({ claim: 'consistent', rivals: { 'rival-0': 'inconsistent' } });
const heldUp = json({ foundGenuineWeakness: false, weaknessDescription: '' });

const A = 'https://a.example.com/one';
const B = 'https://b.example.org/two';
const C = 'https://c.example.net/three';
const firstPass = [accept, factual, pages(A), pages(), pages(), pages(), grade, rivals, fits, heldUp];

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'process-'));
  process.env.PIPELINE_RUNS_DIR = dir;
  vi.stubGlobal('fetch', vi.fn(async () => new Response('SECRET PAGE TEXT about the claim, long enough to be a page.', { status: 200 })));
});
afterEach(() => {
  delete process.env.PIPELINE_RUNS_DIR;
  rmSync(dir, { recursive: true, force: true });
  vi.unstubAllGlobals();
});

async function run(replies: MockResponse[], followUps = false): Promise<{ result: PipelineResult; log: LogEntry[]; llm: MockLlmClient }> {
  const llm = new MockLlmClient(replies);
  const result = await runOrchestration('A public claim', llm, { followUps });
  const [file] = readdirSync(path.join(dir, 'logs'));
  return { result, log: await readRunLog(file!.replace('.jsonl', '')), llm };
}

describe('the process log', () => {
  it('holds an entry for every model call and every rule, with why it ran', async () => {
    const { log, llm } = await run(firstPass);
    const ai = log.filter((e) => e.worker === 'ai');
    expect(ai.map((e) => (e.detail as AiDetail).prompt)).toEqual(llm.receivedPrompts);
    expect(log.map((e) => e.step.split(':')[0])).toEqual([
      'start', 'harm-gate', 'classify', 'search', 'search', 'search', 'search', 'source-gate', 'retrieve', 'grade', 'rivals',
      'diagnosticity', 'adversarial', 'counter-steelman', 'assemble-ledger', 'evaluate', 'checks', 'follow-up',
    ]);
    for (const e of log) expect(e.because.length, e.step).toBeGreaterThan(10);
    expect(verifyLog(log)).toEqual([]);
  });

  it('leaves the log behind when a run crashes, and does not write what a provider said about a key', async () => {
    const llm = new MockLlmClient([accept]);
    llm.generate = async (prompt: string) => {
      llm.receivedPrompts.push(prompt);
      throw new LlmAuthError('bad key AIza-not-a-real-key');
    };
    await expect(runOrchestration('A public claim', llm)).rejects.toThrow(LlmAuthError);
    const [file] = readdirSync(path.join(dir, 'logs'));
    const text = readFileSync(path.join(dir, 'logs', file!), 'utf8');
    expect(text).toContain('failed: LlmAuthError');
    expect(text).not.toContain('AIza');
  });

  it('logs a claim that was turned away, with the reason', async () => {
    const { log } = await run([json({ outcome: 'reject', rule: 'names a private individual' })]);
    expect(log.at(-1)).toMatchObject({ step: 'stop', result: 'rejected: names a private individual' });
  });

  it('logs a retry with what was wrong with the reply before', async () => {
    const { log } = await run([json({ nonsense: true }), ...firstPass]);
    const gate = log.filter((e) => e.step === 'harm-gate');
    expect(gate).toHaveLength(2);
    expect(gate[1]!.because).toMatch(/^Retry: the last reply was refused because /);
  });

  it('shows an edited, removed or reordered entry', async () => {
    const { log } = await run(firstPass);
    const edited = structuredClone(log);
    (edited[9]!.detail as AiDetail).response = 'something kinder';
    expect(verifyLog(edited)).toEqual([10]);
    expect(verifyLog(log.filter((_, i) => i !== 4)).length).toBeGreaterThan(0);
    const softened = structuredClone(log);
    softened[15]!.result = 'established';
    expect(verifyLog(softened)).toEqual([16]);
  });

  it('keeps page text out of the public copy, which still verifies', async () => {
    const { log } = await run(firstPass);
    expect(JSON.stringify(log)).toContain('SECRET PAGE TEXT');
    const shared = log.map(publicEntry);
    expect(JSON.stringify(shared)).not.toContain('SECRET PAGE TEXT');
    expect(JSON.stringify(shared)).toContain('page text left out, sha256');
    expect(verifyLog(shared)).toEqual([]);
  });

  it('refuses a step that is not on the list, and a run whose log cannot be written', async () => {
    const log = new ProcessLog('r', async () => {
      throw new Error('disk full');
    });
    await expect(log.rule('improvise', 'because', null, () => 1, String)).rejects.toThrow(/not a step/);
    await log.rule('checks', 'because', null, () => 1, String);
    await expect(log.flush()).rejects.toThrow('disk full');
  });

  it('names a real file for every step', () => {
    for (const s of STEPS) expect(existsSync(s.code), s.id).toBe(true);
    expect(stepFor('grade:https://x.example').id).toBe('grade');
  });
});

describe('a rule decides when the AI takes a second look', () => {
  it('goes back for more when the answer rests on one source, and logs what it changed', async () => {
    const { result, log, llm } = await run([...firstPass, pages(B, C), grade, grade, fits, fits, heldUp], true);
    expect(result.kind).toBe('completed');
    if (result.kind !== 'completed') return;
    expect(result.ledger.origins.map((o) => o.id)).toEqual([A, B, C]);
    const look = log.find((e) => e.step === 'follow-up:second-source')!;
    expect(look.worker).toBe('ai');
    expect(look.because).toContain('"take-one-away" was flagged');
    expect((look.detail as AiDetail).prompt).toContain('whichever way they point');
    expect(log.find((e) => e.step === 'follow-up:outcome')!.detail).toMatchObject({ before: 'contested', after: 'established', newSources: [B, C] });
    expect(evaluate(result.ledger).band).toBe('established');
    // New pages are graded blind too: no grading prompt holds the claim.
    expect(llm.receivedPrompts.filter((q) => q.includes('SECRET') && q.includes('startingGrade')).some((q) => q.includes('A public claim'))).toBe(false);
  });

  it('looks once only, and says so when it finds nothing', async () => {
    const { log } = await run([...firstPass, pages(), pages(), pages()], true);
    expect(log.filter((e) => e.step === 'follow-up:outcome')).toHaveLength(1);
    expect(log.at(-1)!.detail).toMatchObject({ newSources: [], stillFlagged: ['take-one-away'] });
  });
});

describe('the checks on an answer', () => {
  const line = (id: string, claim: 'consistent' | 'inconsistent', rival?: 'consistent' | 'inconsistent') => [
    { lineOriginId: id, against: 'claim' as const, mark: claim },
    ...(rival ? [{ lineOriginId: id, against: { rivalId: 'robots' }, mark: rival }] : []),
  ];
  const robots = { id: 'robots', description: 'A robot did it', rebutted: false, plausibilityRelativeToClaim: 'less_or_equally_plausible' as const };
  const check = (ledger: ReturnType<typeof baseLedger>, opened: 'full' | 'part' | 'no' = 'full') => runChecks(ledger, evaluate(ledger), () => opened);
  const three = (marks: ReturnType<typeof line>[]) =>
    baseLedger({ origins: ['mirror', 'trails', 'parts'].map((o) => makeOrigin(o)), warrants: ['mirror', 'trails', 'parts'].map((o) => makeWarrant(o)), rivals: [robots], diagnosticityEntries: marks.flat() });

  it('flags the Moon mirror: it fits people and robots alike, though the trails rule robots out', () => {
    const findings = check(three([line('mirror', 'consistent', 'consistent'), line('trails', 'consistent', 'inconsistent'), line('parts', 'consistent', 'inconsistent')]));
    const both = findings.find((f) => f.check === 'fits-both')!;
    expect(both).toMatchObject({ outcome: 'flag', followUp: 'tell-apart' });
    expect(both.sources.map((x) => x.originId)).toEqual(['mirror']);
  });

  it('passes an answer that survives losing any one source, and then does not ask if each was read', () => {
    const findings = check(three([line('mirror', 'consistent', 'inconsistent'), line('trails', 'consistent', 'inconsistent'), line('parts', 'consistent', 'inconsistent')]), 'no');
    expect(findings.map((f) => f.outcome)).toEqual(['pass', 'pass', 'not_needed']);
    expect(nextFollowUp(findings)).toBeNull();
  });

  it('names the one source an answer rests on, and whether it was read in full', () => {
    const two = baseLedger({ origins: [makeOrigin('a'), makeOrigin('b')], warrants: [makeWarrant('a'), makeWarrant('b')], diagnosticityEntries: [...line('a', 'consistent'), ...line('b', 'consistent')] });
    const findings = check(two, 'part');
    expect(findings.map((f) => f.outcome)).toEqual(['flag', 'not_needed', 'flag']);
    expect(findings[0]!.sources[0]!.found).toBe('Without it, established becomes contested.');
    expect(nextFollowUp(findings)?.kind).toBe('second-source');
  });
});

describe('the report on finished logs', () => {
  it('ranks the steps, counts retries and says whether second looks helped', async () => {
    const { log } = await run([json({ nonsense: true }), ...firstPass, pages(B, C), grade, grade, fits, fits, heldUp], true);
    const report = reportOn([log]);
    expect(report.broken).toEqual([]);
    expect(report.steps.find((s) => s.step === 'harm-gate')).toMatchObject({ runs: 2, retries: 1 });
    expect(report.notes.join('\n')).toMatch(/A second look ran 1 time\(s\) and changed the answer 1 time\(s\)/);
    expect(printReport(report)).toContain('every log whole');
  });
});
