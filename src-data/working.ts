import { STEPS, type StepId, type Step } from '../src-process/steps.js';
import { CHECKS } from '../src-process/checks.js';
import { findingsFor } from './checks.js';
import type { ClaimResult, DataResult } from './evaluate.js';

/**
 * How one claim's answer was reached, step by step, for the site and `npm run data -- working`.
 *
 * A step a rule does is worked out here again from the record, so it is always shown in full. A step
 * that takes judgement is shown as the record gives it, and says plainly that a person did it by
 * hand and nothing was logged, unless a log of the run is stored beside the record.
 */
export interface Worked {
  step: Step;
  /** rule = worked out by code, again, just now. */
  how: 'rule' | 'logged' | 'by hand' | 'not needed' | 'not done';
  found: string[];
  /** Which sources this step handled, so the site can show each one under it. */
  sources?: string[];
}

/** What each of the engine's findings means, for a visitor. The ids stay on the full record page. */
const RULE_WORDS: Record<string, string> = {
  'T1-ALL-NONDIAGNOSTIC': 'Every clue fits another explanation too.',
  'T1-CAP-NONDIAGNOSTIC': 'So nothing tells the claim apart from the others.',
  'T1-STAKE-ONLY-FOR': 'Only people with a stake, or known for making things up, spoke for it, so that side gave way.',
  'T1-STAKE-ONLY-AGAINST': 'Only people with a stake, or known for making things up, spoke against it, so that side gave way.',
  'T1-REFUTED': 'A source it needed was withdrawn.',
  'T1-RETRACTED-NOT-LOAD-BEARING': 'A source for it was withdrawn, but the answer didn’t need it.',
  'T1-ESTABLISHED': 'At least two separate roots, a record or better, no other explanation left, nothing left against it, and it held up when attacked.',
  'T1-PROBABLE': 'It meets the rules for the top answer except one.',
  'T1-DOUBTFUL': 'What’s left leans against it.',
  'T1-CAP-ADVERSARIAL-UNTESTED': 'Held back: nobody who wanted it to be false has seriously tested it.',
  'T1-CAP-CORROBORATION': 'Held back: fewer than two separate roots.',
  'T1-CAP-GRADE': 'Held back: the best clue is only someone’s account.',
  'T1-CAP-SINGLE-TESTIMONY': 'Held back: it all comes down to one person’s account.',
  'T1-CAP-UNREBUTTED-RIVAL': 'Held back: another explanation is still standing.',
  'T1-CAP-COUNTER-PRESENT': 'Held back: something solid is against it.',
  'T1-CAP-COUNTER-OUTWEIGHS': 'The clues against are stronger, or there are more of them.',
  'T1-CAP-NO-SUPPORT': 'Nothing left supports it.',
  'T1-CAP-CONFLICTING': 'Both sides are equally strong.',
  'T1-CAP-SILENCE': 'Something that should be there is missing.',
  'T1-CAP-EXTRAORDINARY': 'Held back: a claim this surprising needs evidence that has itself been attacked and held up.',
  'T1-CAP-COUNTER-STEELMAN-UNTESTED': 'We don’t call it false, because the clues against it haven’t stood up to an attack yet.',
  'T1-CAP-COUNTER-STEELMAN-FAILED': 'We don’t call it false, because the clues against it didn’t hold up when attacked.',
  'T1-UNSUPPORTED': 'Nothing is left on either side.',
  'T2-INHERIT': 'It starts from the pattern underneath it.',
  'T2-CAP-INHERIT': 'Held back: the pattern underneath it isn’t solid enough.',
  'T2-DISCRIMINATING-MET': 'Something about the evidence points to a cause, not just a pattern.',
  'T2-CAP-SCOPE': 'Held back: a cause can’t go higher than this in our rules yet, however strong the evidence.',
  'T2-CAP-TEMPORALITY': 'Held back: it isn’t shown that the cause came first.',
  'T2-CAP-NO-DISCRIMINATING': 'Held back: nothing tells a cause apart from a pattern.',
  'AGG-MINIMUM': 'It is made of smaller claims, so it takes the weakest answer among the parts it depends on.',
};

export function workingOf(r: ClaimResult, data: DataResult): Worked[] {
  const { claim, verdict } = r;
  const logged = data.logs.get(claim.id);
  const ev = claim.evaluated;
  const nameOf = (id: string) => data.files.origins.get(id)?.plain?.name ?? id;
  const lines = ev?.lines ?? [];
  const sources = lines.map((l) => data.files.origins.get(l.originId)!);
  const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const marked = (mark: string) => ev?.matrix.filter((m) => m.claim === mark).length ?? 0;
  const roots = new Set(r.clusterOf.values()).size;
  const words = (ids: { id: string }[]) => ids.map((c) => RULE_WORDS[c.id]).filter((w): w is string => Boolean(w));

  const found: Partial<Record<StepId, string[]>> = claim.aggregated
    ? { decompose: [`${count(claim.needs.length, 'smaller claim')}, each with its own answer.`] }
    : {
        'harm-gate': [ev!.falsifiable ? 'Yes. Something could prove it wrong, so it can be checked.' : 'No. Nothing could ever prove it wrong.'],
        ...(claim.needs.length ? { decompose: [`It rests on ${count(claim.needs.length, 'smaller claim')}: ${claim.needs.map((x) => data.results.get(x.id)!.claim.restatement).join(' ')}`] } : {}),
        classify: [claim.type === 'causal' ? 'A cause: one thing makes another happen.' : 'A plain fact.'],
        search: [count(sources.length, 'source') + '.'],
        'source-gate': [`We read ${sources.filter((o) => o.opened !== 'no' && o.readFrom === 'original').length} of ${sources.length} at the original.`],
        retrieve: [
          `${sources.filter((o) => o.opened !== 'no').length} of ${sources.length} opened.`,
          ...(sources.some((o) => o.opened === 'part') ? [`Only part was read: ${sources.filter((o) => o.opened === 'part').map((o) => nameOf(o.id)).join(', ')}.`] : []),
        ],
        grade: sources.map((o) => `${nameOf(o.id)}: ${KIND[o.startingGrade]}${lines.find((l) => l.originId === o.id)?.interestedParty ? ', with a stake' : ''}.`),
        rivals: ev!.rivals.filter((x) => x.plausibility !== null).map((x) => x.statement),
        diagnosticity: [`${marked('consistent')} for, ${marked('inconsistent')} against, ${marked('not_applicable')} can’t tell.`],
        adversarial: [{ survived: 'It held up.', failed: 'It didn’t hold up.', untested: 'Nobody has seriously tried.' }[ev!.adversarialStatus]],
        ...(marked('inconsistent') ? { 'counter-steelman': [{ survived: 'The clues against it held up.', failed: 'The clues against it didn’t hold up.', untested: 'They haven’t passed this yet.' }[ev!.counterAdversarialStatus]] } : {}),
      };

  const known = sources.filter((o) => o.by).length;
  const rules: Partial<Record<StepId, string[]>> = {
    ...(ev ? { 'track-record': [`We have a track record for ${known} of ${count(sources.length, 'source')}.`] } : {}),
    evaluate: [
      ...(ev && r.clusterOf.size && claim.type !== 'causal' ? [`${count(r.clusterOf.size, 'source')} carried weight, from ${count(roots, 'separate root')}.`] : []),
      ...words(verdict.conditionsMet),
      ...words(verdict.cappingConditions),
    ],
    checks: findingsFor(r, data).map((f) => `${CHECKS[f.check].name}: ${f.outcome === 'pass' ? 'fine.' : f.outcome === 'not_needed' ? 'not needed.' : f.sources.map((s) => `${nameOf(s.originId)}. ${s.found}`).join(' ')}`),
  };

  const listed: StepId[] = ['search', 'source-gate', 'retrieve', 'grade', 'track-record'];
  const withSources = (w: Worked): Worked => (listed.includes(w.step.id as StepId) && w.how !== 'not done' && lines.length ? { ...w, sources: lines.map((l) => l.originId) } : w);

  return STEPS.map((step): Worked => {
    const id = step.id;
    if (id === 'assemble-ledger') return { step, how: 'rule', found: ['Read straight from the record.'] };
    if (rules[id]) return { step, how: 'rule', found: rules[id].length ? rules[id] : [claim.aggregated ? 'Done on each part.' : 'Nothing to report.'] };
    const runs = logged?.filter((e) => e.step.split(':')[0] === id) ?? [];
    if (runs.length) return { step, how: 'logged', found: found[id] ?? runs.map((e) => e.result) };
    if (!logged && id === 'decompose' && !claim.needs.length) return { step, how: 'not needed', found: ['It’s one claim already, so there was nothing to split.'] };
    if (claim.aggregated && !found[id] && id !== 'harm-gate') return { step, how: 'not needed', found: ['Done on each smaller claim, not here.'] };
    if (logged || !found[id]) return { step, how: 'not done', found: [] };
    return { step, how: 'by hand', found: found[id] };
  }).map(withSources);
}

const KIND = {
  re_testable: 'anyone can redo it',
  physical_documentary: 'a photo or a physical record',
  contemporaneous_record: 'written down at the time',
  testimony: 'someone’s account',
  assertion: 'just a say-so',
} as const;
