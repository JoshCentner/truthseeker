import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { evaluateData, lockFor } from '../evaluate.js';
import { recordProblems, unexplainedMoves } from '../checks.js';
import { workingOf } from '../working.js';
import { saveRun } from '../from-run.js';
import { STEPS } from '../../src-process/steps.js';
import { ProcessLog } from '../../src-process/log.js';

const PEOPLE = 'people-walked-on-the-surface-of-the-moon-in-1969-846c7cac';
const POINT2026 = 'in-2026-fewer-than-100-of-the-world-s-richest-df5e3df1';
let dir: string;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'checks-'));
  fs.cpSync(path.resolve('data'), dir, { recursive: true });
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));
const edit = (rel: string, from: string | RegExp, to: string) => {
  const file = path.join(dir, rel);
  const before = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const after = before.replace(from, to);
  expect(after, `edit to ${rel} did not apply`).not.toBe(before);
  fs.writeFileSync(file, after);
};

describe('the checks on committed records', () => {
  it('passes the records as they stand', () => {
    expect(recordProblems(evaluateData(path.resolve('data')))).toEqual([]);
  });

  it('refuses a record that hides the one source it leans on', () => {
    edit(`claims/${PEOPLE}.md`, 'Losing `isro-ohrc-apollo-sites-2021`.', 'Losing one of its sources.');
    expect(recordProblems(evaluateData(dir)).join('\n')).toMatch(/section 10 must name "isro-ohrc-apollo-sites-2021"\. Without it, established becomes contested/);
  });

  it('refuses the Moon mirror as evidence for people', () => {
    edit(`claims/${PEOPLE}.md`, '| lunar-laser-ranging-apollo-11 | N | I | C |', '| lunar-laser-ranging-apollo-11 | C | I | C |');
    expect(recordProblems(evaluateData(dir)).join('\n')).toMatch(/"lunar-laser-ranging-apollo-11" is marked C for the claim and C for "robots-did-it"/);
  });

  it('refuses a band that moved with no reason written down', () => {
    const before = lockFor(evaluateData(dir));
    before.claims[POINT2026]!.band = 'unsupported';
    expect(unexplainedMoves(evaluateData(dir), before)).toEqual([]);
    fs.rmSync(path.join(dir, 'band-changes.md'));
    expect(unexplainedMoves(evaluateData(dir), before)).toEqual([expect.stringContaining('unsupported -> contested')]);
  });
});

describe('the step-by-step account of a claim', () => {
  it('covers every step and says which were done by hand', () => {
    const data = evaluateData(dir);
    const worked = workingOf(data.results.get(PEOPLE)!, data);
    expect(worked.map((w) => w.step.id)).toEqual(STEPS.map((s) => s.id));
    expect(worked.find((w) => w.step.id === 'grade')!.how).toBe('by hand');
    expect(worked.find((w) => w.step.id === 'evaluate')!.how).toBe('rule');
  });

  it('stores the log of a run beside its record, and refuses an edited one', async () => {
    const run = JSON.parse(fs.readFileSync('tools/manual-run/transcripts/great-wall/record.json', 'utf8')).result;
    const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'checks-run-'));
    for (const sub of ['claims', 'origins']) fs.mkdirSync(path.join(empty, sub));
    const log = new ProcessLog(run.trace.runId);
    await log.rule('checks', 'after every answer', null, () => [], () => 'nothing flagged');
    const bad = structuredClone(log.entries);
    bad[0]!.result = 'all fine';
    expect(() => saveRun(run.ledger, run.trace, empty, bad)).toThrow(/edited or is incomplete/);
    const saved = saveRun(run.ledger, run.trace, empty, log.entries);
    expect(saved.files).toContain(`data/logs/${saved.claimId}.jsonl`);
    expect(evaluateData(empty).logs.get(saved.claimId)).toHaveLength(1);
    fs.rmSync(empty, { recursive: true, force: true });
  });
});
