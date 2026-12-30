import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { evaluateData } from '../evaluate.js';
import { TRIGGER_ROWS, UPGRADE_ROWS, type Finding } from '../files.js';
import { trackRecordOf } from '../track-record.js';
import type { Band } from '../../src/schema/ledger.js';
import { provenanceOf, rateSource, trustOf, warrantOf } from '../ratings.js';

const w = { opened: 'full', status: 'current', startingGrade: 're_testable', downgrades: [], upgrades: [] } as const;
const base = { ...w, downgrades: [] as string[], upgrades: [] as string[] };

describe('source ratings (ADR 0005)', () => {
  it('rates provenance by how close to the original the reading got', () => {
    expect([
      provenanceOf({ opened: 'full', readFrom: 'original' }),
      provenanceOf({ opened: 'part', readFrom: 'original' }),
      provenanceOf({ opened: 'full', readFrom: 'account' }),
      provenanceOf({ opened: 'full', readFrom: 'untraced' }),
      provenanceOf({ opened: 'no', readFrom: 'original' }),
    ].map((r) => r.score)).toEqual([3, 2, 1, 1, 0]);
  });

  it('takes warrant from the engine’s final grade, never the starting one', () => {
    expect(warrantOf(base, 'physical_documentary', null)).toMatchObject({ score: 3, word: 'Anyone can redo it' });
    const marked = warrantOf({ ...base, downgrades: ['D1a comparison or control: no comparison group'] }, 'contemporaneous_record', null);
    expect(marked).toMatchObject({ score: 2, word: 'Marked down for a fault' });
    expect(marked.why.some((x) => !x.ok && x.text.includes('nothing to compare with'))).toBe(true);
    expect(warrantOf({ ...base, status: 'retracted' }, undefined, null).score).toBe(0);
    expect(warrantOf({ ...base, opened: 'no' }, 'assertion', null).score).toBe(0);
  });

  const record = (...kinds: Finding['kind'][]) =>
    trackRecordOf({ file: '', source: '', id: 's', name: 'S', findings: kinds.map((kind, i) => ({ date: '2020-01-01', what: 'x', kind, claimId: `c${i}`, proof: 'https://example.com' })) }, () => 'established');
  const trust = (...kinds: Finding['kind'][]) => trustOf({ status: 'current' }, record(...kinds), false, []).score;

  it('wears trust away one proven lie at a time, and never gives it back for being right again', () => {
    expect([trust('held up', 'held up'), trust('held up', 'held up', 'lied'), trust('held up', 'held up', 'lied', 'lied')]).toEqual([3, 1, 0]);
    expect(trust('lied', 'held up', 'held up', 'held up')).toBe(1);
  });

  it('forgives a mistake that was fixed more than one that was left, and lets one good result prove nothing', () => {
    expect([trust('corrected', 'corrected', 'corrected'), trust('not corrected'), trust('not corrected', 'not corrected')]).toEqual([2, 2, 1]);
    expect(trust('held up')).toBeNull();
    expect(trustOf({ status: 'current' }, null, false, []).score).toBeNull();
  });

  it('counts praise and blame alike only when a checked claim backs them', () => {
    const f = (kind: Finding['kind'], claimId: string | null): Finding => ({ date: '2020-01-01', what: 'x', kind, claimId, proof: 'https://example.com' });
    const grade = (findings: Finding[], band: Band) => trackRecordOf({ file: '', source: '', id: 's', name: 'S', findings }, () => band).grade;
    for (const kind of ['lied', 'held up'] as const) {
      expect(grade([f(kind, null), f(kind, null)], 'established')).toBe('unknown');
      expect(grade([f(kind, 'a'), f(kind, 'b')], 'contested')).toBe('unknown');
      expect(grade([f(kind, 'a'), f(kind, 'b')], 'probable')).not.toBe('unknown');
    }
    expect(grade([f('corrected', null)], 'contested')).toBe('mixed');
  });

  it('has plain words for every fault and upgrade the template can record', () => {
    for (const row of TRIGGER_ROWS) expect(warrantOf({ ...base, downgrades: [`${row}: why`] }, 'testimony', null).why.map((x) => x.text).join()).not.toContain('see its own page');
    for (const row of UPGRADE_ROWS) expect(warrantOf({ ...base, upgrades: [`${row}: where`] }, 'testimony', null).why.map((x) => x.text).join()).not.toContain('see its own page');
  });

  it('rates every source of every real claim, and gives a reason for each rating', () => {
    const data = evaluateData(path.resolve('data'));
    let rated = 0;
    for (const r of data.results.values()) {
      for (const l of r.claim.evaluated?.lines ?? []) {
        for (const x of Object.values(rateSource(r, l.originId, data))) {
          expect(x.why.length).toBeGreaterThan(0);
          rated++;
        }
      }
    }
    expect(rated).toBeGreaterThan(100);
  });
});
