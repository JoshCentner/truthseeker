import { describe, it, expect } from 'vitest';
import { evaluate, type LedgerInput } from '../../src/index.js';
import { normalize } from '../../src/normalize/index.js';
import { bandRank } from '../../src/schema/bandOrder.js';
import { RULES, type RuleId } from '../../src-process/rules.js';
import { without } from '../../src-process/checks.js';
import { baseLedger, makeOrigin, makeWarrant } from '../fixtures/helpers.js';

/**
 * Check 5 (ADR 0003): every rule of the method, tested on evidence for a claim and on evidence
 * against it. BOTH is a Record over every rule id, so a rule added to src-process/rules.ts without
 * a pair of tests does not compile. A rule that is uneven on purpose, or by fault, says so there.
 */

type Warrant = Parameters<typeof makeWarrant>[1];
interface Clue {
  side: 'for' | 'against';
  w?: Warrant;
  o?: Parameters<typeof makeOrigin>[1];
  /** Fits the one rival, or rules it out. */
  rival?: 'consistent' | 'inconsistent';
}
const FOR: Clue = { side: 'for' };
const AGAINST: Clue = { side: 'against' };
const say = (side: Clue['side'], w: Warrant): Clue => ({ side, w });

function ledger(clues: Clue[], more: Partial<LedgerInput> = {}): LedgerInput {
  const id = (i: number) => `s${i}`;
  return baseLedger({
    origins: clues.map((c, i) => makeOrigin(id(i), c.o)),
    warrants: clues.map((c, i) => makeWarrant(id(i), c.w)),
    rivals: clues.some((c) => c.rival) ? [{ id: 'other', description: 'x', rebutted: false, plausibilityRelativeToClaim: 'less_or_equally_plausible' }] : [],
    diagnosticityEntries: clues.flatMap((c, i) => [
      { lineOriginId: id(i), against: 'claim' as const, mark: c.side === 'for' ? ('consistent' as const) : ('inconsistent' as const) },
      ...(c.rival ? [{ lineOriginId: id(i), against: { rivalId: 'other' }, mark: c.rival }] : []),
    ]),
    ...more,
  });
}
const band = (clues: Clue[], more?: Partial<LedgerInput>) => evaluate(ledger(clues, more)).band;
const root = { channelKeys: { data: 'same', method: null, institution: null, motive: null } };
const PHYSICAL: Warrant = { startingGrade: 'physical_documentary' };
const STORY: Warrant = { startingGrade: 'testimony' };
const STAKE: Warrant = { startingGrade: 'testimony', interestedParty: true };
const SAY_SO: Warrant = { startingGrade: 'assertion' };
const UNOPENED = { retrievalStatus: 'could_not_retrieve' as const };

const BOTH: Record<RuleId, { for: () => void; against: () => void }> = {
  'say-so': {
    for: () => expect(band([1, 2, 3, 4].map(() => say('for', SAY_SO)))).toBe('unsupported'),
    against: () => expect(band([FOR, FOR, ...[1, 2, 3, 4].map(() => say('against', SAY_SO))])).toBe('established'),
  },
  unopened: {
    for: () => expect(band([{ ...FOR, o: UNOPENED }, { ...FOR, o: UNOPENED }])).toBe('unsupported'),
    against: () => expect(band([FOR, FOR, { ...AGAINST, o: UNOPENED }])).toBe('established'),
  },
  stake: {
    for: () => expect(evaluate(ledger([say('for', STAKE), say('against', STORY)]))).toMatchObject({ band: 'doubtful', qualifier: 'doubtful_no_surviving_support' }),
    against: () => expect(band([FOR, FOR, say('against', STAKE)])).toBe('established'),
  },
  'track-record': {
    for: () => {
      expect(band([say('for', { startingGrade: 'testimony', sourceReliabilityGrade: 'poor' })])).toBe('unsupported');
      expect(band([1, 2].map(() => say('for', { sourceReliabilityGrade: 'poor' })))).toBe('established');
      expect(band([1, 2].map(() => say('for', { sourceReliabilityGrade: 'fabricator' })))).not.toBe('established');
      expect(band([say('for', { sourceReliabilityGrade: 'fabricator', interestedParty: true })])).toBe('unsupported');
      expect(band([1, 2].map(() => say('for', { ...PHYSICAL, sourceReliabilityGrade: 'fabricator' })))).toBe('established');
    },
    against: () => {
      expect(band([FOR, FOR, say('against', { startingGrade: 'testimony', sourceReliabilityGrade: 'poor' })])).toBe('established');
      expect(band([FOR, FOR, say('against', { sourceReliabilityGrade: 'fabricator' })])).toBe('established');
      expect(band([say('against', { ...PHYSICAL, sourceReliabilityGrade: 'fabricator' })], { counterAdversarialStatus: 'survived' })).toBe('refuted');
    },
  },
  copies: {
    for: () => {
      expect(band([FOR, FOR])).toBe('established');
      expect(band([say('for', root), say('for', root)])).not.toBe('established');
    },
    against: () => {
      expect(band([FOR, AGAINST, AGAINST])).toBe('doubtful');
      expect(band([FOR, say('against', root), say('against', root)])).toBe('contested');
    },
  },
  kind: {
    for: () => expect(band([1, 2, 3].map(() => say('for', STORY)))).toBe('contested'),
    against: () => expect(band([1, 2, 3].map(() => say('against', STORY)), { counterAdversarialStatus: 'survived' })).toBe('doubtful'),
  },
  attacked: {
    for: () => {
      expect(band([FOR, FOR], { adversarialStatus: 'survived' })).toBe('established');
      expect(band([FOR, FOR], { adversarialStatus: 'untested' })).toBe('probable');
    },
    against: () => {
      expect(band([say('against', PHYSICAL)], { counterAdversarialStatus: 'survived' })).toBe('refuted');
      expect(band([say('against', PHYSICAL)], { counterAdversarialStatus: 'untested' })).toBe('doubtful');
    },
  },
  'nothing-left': {
    for: () => expect(band([say('for', STAKE)])).toBe('contested'),
    against: () => expect(band([say('against', STAKE)])).toBe('doubtful'),
  },
  'fits-both': {
    for: () => expect(band([{ ...FOR, rival: 'consistent' }, { ...FOR, rival: 'consistent' }])).toBe('contested'),
    against: () => expect(band([{ ...AGAINST, rival: 'consistent' }])).toBe('doubtful'),
  },
  missing: {
    for: () => expect(band([FOR, FOR], { silenceFinding: 'strong' })).toBe('doubtful'),
    against: () => expect(band([AGAINST], { silenceFinding: 'strong' })).toBe('doubtful'),
  },
  'two-roots': {
    for: () => expect(band([say('for', PHYSICAL)])).toBe('contested'),
    // Uneven by the owner's decision of 2026-09-17 (spec 006), and said so on the site.
    against: () => expect(band([say('against', PHYSICAL)], { counterAdversarialStatus: 'survived' })).toBe('refuted'),
  },
  withdrawn: {
    for: () => {
      expect(band([{ ...FOR, o: { retracted: true } }, FOR])).toBe('refuted');
      expect(band([{ ...FOR, o: { retracted: true } }, FOR, FOR])).toBe('established');
    },
    against: () => expect(band([FOR, FOR, { ...AGAINST, o: { retracted: true } }])).toBe('established'),
  },
};

describe('every rule of the method, from both sides', () => {
  for (const rule of RULES) {
    it(`${rule.id}, for the claim: ${rule.say}`, () => BOTH[rule.id].for());
    it(`${rule.id}, against the claim${'uneven' in rule ? ` (uneven: ${rule.uneven})` : ''}`, () => BOTH[rule.id].against());
  }
});

/** A fixed sequence, so a failure can be run again. */
function sequence(seed: number): (below: number) => number {
  let state = seed;
  return (below) => {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
    return Math.floor((state / 0x80000000) * below);
  };
}
const RECORDS = ['reliable', 'mixed', 'not_rated', 'poor', 'fabricator'] as const;
const GRADES = ['physical_documentary', 'contemporaneous_record', 'testimony', 'assertion'] as const;
function anyClues(next: (below: number) => number): Clue[] {
  return Array.from({ length: next(5) + 1 }, () => ({
    side: next(2) ? 'for' : 'against',
    w: { startingGrade: GRADES[next(4)]!, interestedParty: next(3) === 0, sourceReliabilityGrade: RECORDS[next(5)]!, channelKeys: { data: ['x', 'y', null, null][next(4)]!, method: null, institution: null, motive: null } },
    o: next(6) === 0 ? UNOPENED : {},
  }));
}
const STATUS = ['survived', 'untested'] as const;

describe('what must hold for any evidence at all (2,000 made-up tables)', () => {
  const next = sequence(20261228);
  const cases = Array.from({ length: 2000 }, () => {
    const clues = anyClues(next);
    // The engine refuses a table that says contrary evidence was tested when there is none.
    const tested = clues.some((c) => c.side === 'against') ? STATUS[next(2)]! : 'untested';
    return ledger(clues, { adversarialStatus: STATUS[next(2)]!, counterAdversarialStatus: tested });
  });
  const failing = (holds: (l: LedgerInput) => boolean) => cases.filter((l) => !holds(l)).slice(0, 1);

  it('Unsupported only when nothing is left on either side', () => {
    expect(failing((l) => evaluate(l).band !== 'unsupported' || normalize(l).survivingLines.length === 0)).toEqual([]);
  });

  it('a better track record never lowers an answer’s support, and a good one adds nothing over an unknown one', () => {
    const with_ = (l: LedgerInput, g: (typeof RECORDS)[number]) => ({ ...l, warrants: l.warrants.map((w) => ({ ...w, sourceReliabilityGrade: g })) });
    expect(failing((l) => evaluate(with_(l, 'reliable')).band === evaluate(with_(l, 'not_rated')).band)).toEqual([]);
    expect(failing((l) => normalize(with_(l, 'fabricator')).survivingLines.length <= normalize(with_(l, 'poor')).survivingLines.length)).toEqual([]);
    expect(failing((l) => normalize(with_(l, 'poor')).survivingLines.length <= normalize(with_(l, 'not_rated')).survivingLines.length)).toEqual([]);
  });

  it('another say-so never moves an answer', () => {
    const add = (l: LedgerInput, mark: 'consistent' | 'inconsistent') => evaluate({ ...l, origins: [...l.origins, makeOrigin('new')], warrants: [...l.warrants, makeWarrant('new', SAY_SO)], diagnosticityEntries: [...l.diagnosticityEntries, { lineOriginId: 'new', against: 'claim', mark }] }).band;
    expect(failing((l) => add(l, 'consistent') === evaluate(l).band && add(l, 'inconsistent') === evaluate(l).band)).toEqual([]);
  });

  it('one more record on a side never helps the other side', () => {
    const add = (l: LedgerInput, mark: 'consistent' | 'inconsistent') => evaluate({ ...l, origins: [...l.origins, makeOrigin('new')], warrants: [...l.warrants, makeWarrant('new', PHYSICAL)], diagnosticityEntries: [...l.diagnosticityEntries, { lineOriginId: 'new', against: 'claim', mark }] }).band!;
    // Unsupported is a finding about effort, not a place on the scale, so it is left out of the comparison.
    expect(failing((l) => evaluate(l).band === 'unsupported' || bandRank(add(l, 'consistent')) >= bandRank(evaluate(l).band!))).toEqual([]);
    expect(failing((l) => evaluate(l).band === 'unsupported' || bandRank(add(l, 'inconsistent')) <= bandRank(evaluate(l).band!))).toEqual([]);
  });

  it('withdrawing a source against the claim is the same as never having found it', () => {
    const contrary = (l: LedgerInput) => l.diagnosticityEntries.find((e) => e.against === 'claim' && e.mark === 'inconsistent')?.lineOriginId;
    const withContrary = cases.filter((l) => contrary(l));
    expect(withContrary.length).toBeGreaterThan(500);
    expect(
      withContrary.filter((l) => {
        const gone = contrary(l)!;
        const withdrawn = { ...l, origins: l.origins.map((o) => (o.id === gone ? { ...o, retracted: true } : o)) };
        return evaluate(withdrawn).band !== evaluate(without(l, gone)).band;
      }).slice(0, 1),
    ).toEqual([]);
  });

  it('withdrawing a source for the claim gives Refuted, or the answer without it, and never a better one', () => {
    let sank = 0;
    let held = 0;
    for (const l of cases) {
      const id = l.diagnosticityEntries.find((e) => e.against === 'claim' && e.mark === 'consistent')?.lineOriginId;
      if (!id) continue;
      const before = evaluate(l).band!;
      const left = evaluate(without(l, id)).band!;
      const now = evaluate({ ...l, origins: l.origins.map((o) => (o.id === id ? { ...o, retracted: true } : o)) }).band;
      const needed = bandRank(left) < bandRank(before);
      expect(now, JSON.stringify(l)).toBe(needed ? 'refuted' : left);
      if (needed) sank++;
      else held++;
    }
    expect(Math.min(sank, held)).toBeGreaterThan(100);
  });

  it('the order sources are listed in never matters', () => {
    expect(failing((l) => evaluate({ ...l, origins: [...l.origins].reverse(), warrants: [...l.warrants].reverse() }).band === evaluate(l).band)).toEqual([]);
  });
});
