import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { evaluateData } from '../evaluate.js';
import { TRIGGER_ROWS, UPGRADE_ROWS } from '../files.js';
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

  it('gives trust one point each for no stake, its own root, and a checked track record', () => {
    expect(trustOf({ status: 'current', reliability: 'strong' }, false, []).score).toBe(3);
    expect(trustOf({ status: 'current', reliability: 'unknown' }, false, []).score).toBe(2);
    expect(trustOf({ status: 'current', reliability: 'unknown' }, true, ['Another']).score).toBe(0);
    expect(trustOf({ status: 'current', reliability: 'fabricator' }, false, []).score).toBe(0);
    expect(trustOf({ status: 'retracted', reliability: 'strong' }, false, []).score).toBe(0);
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
