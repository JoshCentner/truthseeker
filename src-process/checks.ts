import { evaluate, type LedgerInput, type Verdict } from '../src/index.js';
import { normalize } from '../src/normalize/index.js';

/**
 * The checks on an answer (docs/adr/0003). Rules decide which checks an answer needs, run them and
 * say what should happen next. None of them sets or changes a band.
 *
 * Some findings can only be fixed by reading and judging. For those a check names a follow-up, and
 * the pipeline runs it as an AI step. The rule decides that it is needed; the AI never does.
 */

export const CHECKS = {
  'take-one-away': {
    name: 'Take one away',
    say: 'We remove each source in turn and work the answer out again. If it changes, the answer rests on that one source.',
    next: 'Look for another source that doesn’t share its roots.',
  },
  'fits-both': {
    name: 'Fits both stories',
    say: 'A clue that would look the same if another explanation were true can’t count as “for”.',
    next: 'Look for a clue that would come out differently.',
  },
  'not-opened': {
    name: 'Not fully read',
    say: 'If the answer rests on one source, we check that somebody read all of it.',
    next: 'A person opens the source and reads it in full.',
  },
} as const;
export type CheckId = keyof typeof CHECKS;

export type Opened = 'full' | 'part' | 'no';
export type FollowUp = 'second-source' | 'tell-apart';

export interface Finding {
  check: CheckId;
  /** not_needed = the rule that decides said this answer does not call for it. */
  outcome: 'pass' | 'flag' | 'not_needed';
  /** Why the check was or was not needed. */
  because: string;
  /** The sources it flags, each with what was found. */
  sources: { originId: string; found: string; rivalId?: string; bandWithout?: string | null }[];
  /** What a flag calls for that a rule cannot do. */
  followUp: FollowUp | 'read-in-full' | null;
}

/** The same table as if this source had never been found. */
export function without(ledger: LedgerInput, originId: string): LedgerInput {
  const against = ledger.diagnosticityEntries.some((e) => e.lineOriginId !== originId && e.against === 'claim' && e.mark === 'inconsistent');
  return {
    ...ledger,
    // The engine refuses a table saying the contrary evidence was tested when none is left.
    counterAdversarialStatus: against ? ledger.counterAdversarialStatus : 'untested',
    origins: ledger.origins.filter((o) => o.id !== originId),
    warrants: ledger.warrants.filter((w) => w.originId !== originId),
    diagnosticityEntries: ledger.diagnosticityEntries.filter((e) => e.lineOriginId !== originId),
  };
}

export function runChecks(ledger: LedgerInput, verdict: Verdict, opened: (originId: string) => Opened): Finding[] {
  const skip = (check: CheckId, because: string): Finding => ({ check, outcome: 'not_needed', because, sources: [], followUp: null });
  if (verdict.tree !== 'tree1_simple_factual' || verdict.band === null) {
    const because = verdict.band === null ? 'There is no answer to check.' : 'The rules for this kind of claim do not weigh sources one by one, so there is nothing to take away.';
    return [skip('take-one-away', because), skip('fits-both', because), skip('not-opened', because)];
  }

  const findings: Finding[] = [];

  const moves = ledger.origins
    .map((o) => ({ originId: o.id, band: evaluate(without(ledger, o.id)).band }))
    .filter((m) => m.band !== verdict.band)
    .map((m) => ({ originId: m.originId, bandWithout: m.band, found: `Without it, ${verdict.band} becomes ${m.band ?? 'no answer'}.` }));
  findings.push(
    ledger.origins.length === 0
      ? skip('take-one-away', 'There are no sources.')
      : {
          check: 'take-one-away',
          outcome: moves.length ? 'flag' : 'pass',
          because: `The answer rests on ${ledger.origins.length} source(s), so each was taken away in turn.`,
          sources: moves,
          followUp: moves.length ? 'second-source' : null,
        },
  );

  // A clue that fits a rival still standing is already left out by the engine (FR-018). This finds
  // the ones it keeps, because some other clue ruled the rival out.
  const { survivingLines } = normalize(ledger);
  const both = survivingLines
    .filter((l) => l.diagnosticity.claim === 'consistent' && !l.nonDiagnostic)
    .flatMap((l) => Object.entries(l.diagnosticity.rivals).filter(([, mark]) => mark === 'consistent').map(([rivalId]) => ({ originId: l.originId, rivalId, found: `Counted for the claim, but it also fits "${rivalId}".` })));
  findings.push(
    ledger.rivals.length === 0
      ? skip('fits-both', 'No other explanation is recorded, so there is nothing to compare with.')
      : {
          check: 'fits-both',
          outcome: both.length ? 'flag' : 'pass',
          because: `There are ${ledger.rivals.length} other explanation(s), so each clue was compared with them.`,
          sources: both,
          followUp: both.length ? 'tell-apart' : null,
        },
  );

  const unread = moves.filter((m) => opened(m.originId) !== 'full').map((m) => ({ originId: m.originId, found: opened(m.originId) === 'part' ? 'Only part of it was read.' : 'Nobody here opened it.' }));
  findings.push(
    moves.length === 0
      ? skip('not-opened', 'The answer does not rest on any one source.')
      : {
          check: 'not-opened',
          outcome: unread.length ? 'flag' : 'pass',
          because: 'The answer rests on one source, so we checked it was read in full.',
          sources: unread,
          followUp: unread.length ? 'read-in-full' : null,
        },
  );
  return findings;
}

/** The one follow-up a run takes: the first flag, in the order above, that asks for something the pipeline can do. */
export function nextFollowUp(findings: Finding[]): { kind: FollowUp; finding: Finding } | null {
  for (const finding of findings) {
    if (finding.outcome === 'flag' && (finding.followUp === 'second-source' || finding.followUp === 'tell-apart')) return { kind: finding.followUp, finding };
  }
  return null;
}
