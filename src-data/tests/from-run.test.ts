import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { saveRun } from '../from-run.js';
import { evaluateData, compareLock, LOCK_FILE } from '../evaluate.js';

const load = (name: string) =>
  JSON.parse(fs.readFileSync(`tools/manual-run/transcripts/${name}/record.json`, 'utf8')).result;

function emptyData() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'from-run-'));
  fs.mkdirSync(path.join(dir, 'claims'));
  fs.mkdirSync(path.join(dir, 'origins'));
  return dir;
}

describe('saving a run as a claim record', () => {
  it('writes files the engine reads back to the same verdict, with a current lock', () => {
    const dir = emptyData();
    const run = load('great-wall');
    const saved = saveRun(run.ledger, run.trace, dir);
    expect(saved.band).toBe('doubtful');
    const result = evaluateData(dir);
    const lock = JSON.parse(fs.readFileSync(path.join(dir, LOCK_FILE), 'utf8'));
    expect(compareLock(result, lock)).toEqual({ stale: [], added: [], removed: [] });
    expect(saveRun(run.ledger, run.trace, dir).alreadyRecorded).toBe(true);
  });

  it('saves nothing when a trigger does not fit the template', () => {
    const dir = emptyData();
    const run = load('great-wall');
    run.ledger.warrants[0].firedTriggers = [{ direction: 'downgrade', mechanism: 'something vague' }];
    expect(() => saveRun(run.ledger, run.trace, dir)).toThrow(/template row/);
    expect(fs.readdirSync(path.join(dir, 'origins'))).toEqual([]);
  });

  it('refuses claim types it cannot record honestly', () => {
    const run = load('vaccines-autism');
    expect(() => saveRun(run.ledger, run.trace, emptyData())).toThrow(/simple factual/);
  });
});
