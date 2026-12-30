import type { LlmClient } from './llm-client.js';
import type { CounterSteelmanOutput, DiagnosticityOutput, GradingOutput, RemediationAttempt, RetrievedOrigin } from './types.js';
import { wrapUntrustedContent } from './contain.js';
import { remediate } from './remediate.js';

/**
 * The counter-steelman (protocol, "Counter-steelman"; spec 006, FR-029 to FR-034): the mirror of
 * adversarial.ts. It makes the best case FOR the claim against the evidence that contradicts it.
 * Only contrary evidence that withstands this can refute.
 *
 * It sees every source against the claim together (owner's ruling, 2026-12-30), because one source
 * can cover another's gap: the protocol attacks "the opposing lines", plural. It never sees the
 * ledger, a grade, a mark, a source that is not against the claim, a rival or the adversarial
 * outcome (FR-030).
 */
const COUNTER_PROMPT = (claim: string, sources: { id: string; content: string }[], violation?: string): string => {
  const base = `The sources below are the evidence AGAINST a claim. You are the claim's best honest advocate. Build
the strongest case you can that the claim is still true despite them: the best innocent explanation
of what they found, the sharpest attack on how it was done, the most plausible account on which they
and the claim are all right. A genuine attempt, not a formality.

Then judge whether the evidence, taken together, withstood it. A weakness is genuine only if it is
specific, it applies to these sources, and it could change what they show about the claim when read
together. A gap in one source that another source here closes is not one. Nor is a general doubt that
would fit any source. Say so plainly either way.

Claim: ${JSON.stringify(claim)}

Evidence against it:
${sources.map((s) => wrapUntrustedContent(s.id, s.content)).join('\n\n')}

Respond with exactly one JSON object, no other text:
{ "bestCaseForClaim": "<the case, in full>", "foundGenuineWeakness": boolean, "weaknessDescription": "<specific description, or empty string if none>" }`;
  return violation
    ? `${base}\n\nYour previous response was invalid: ${violation}\nRespond again, correcting exactly that issue.`
    : base;
};

interface RawCounterSteelman {
  bestCaseForClaim: string;
  foundGenuineWeakness: boolean;
  weaknessDescription: string;
}

function validate(raw: unknown): { ok: true; value: RawCounterSteelman } | { ok: false; violation: string } {
  if (typeof raw !== 'object' || raw === null) return { ok: false, violation: 'response was not a JSON object' };
  const r = raw as Partial<RawCounterSteelman>;
  // The case has to be written out: "it held up" means nothing without what it held up against.
  if (typeof r.bestCaseForClaim !== 'string' || !r.bestCaseForClaim.trim()) return { ok: false, violation: '"bestCaseForClaim" must be a non-empty string' };
  if (typeof r.foundGenuineWeakness !== 'boolean') return { ok: false, violation: '"foundGenuineWeakness" must be a boolean' };
  if (typeof r.weaknessDescription !== 'string') return { ok: false, violation: '"weaknessDescription" must be a string (use "" if none)' };
  if (r.foundGenuineWeakness && !r.weaknessDescription.trim()) return { ok: false, violation: '"weaknessDescription" must say what the weakness is when "foundGenuineWeakness" is true' };
  return { ok: true, value: r as RawCounterSteelman };
}

/**
 * Always returns a finding, never a reason to stop the run. A model that cannot give a usable reply
 * has tested nothing, so the outcome is 'untested' and never 'survived' (FR-032).
 */
export async function runCounterSteelman(
  claim: string,
  origins: RetrievedOrigin[],
  grades: GradingOutput[],
  diagnostics: DiagnosticityOutput[],
  llm: LlmClient,
): Promise<{ value: CounterSteelmanOutput; attempts: RemediationAttempt[] }> {
  // Strict on purpose, unlike the adversarial step: a line with no mark has not been shown to
  // contradict anything, and treating it as if it had would invent an opposing side (research.md §8).
  // An assertion carries no weight, so it is not evidence to test (zero-weight rule).
  const sources = origins.flatMap((o, i) =>
    diagnostics[i]?.markAgainstClaim === 'inconsistent' && grades[i] && grades[i]!.startingGrade !== 'assertion' && o.content !== null
      ? [{ id: o.id, content: o.content }]
      : [],
  );
  const testedOriginIds = sources.map((x) => x.id);
  if (sources.length === 0) {
    return { attempts: [], value: { status: 'untested', performed: false, testedOriginIds, reason: 'There was no evidence against the claim to test.' } };
  }

  const result = await remediate('counter-steelman', llm, (violation) => COUNTER_PROMPT(claim, sources, violation), validate);
  if (!result.ok) {
    return { attempts: result.attempts, value: { status: 'untested', performed: false, testedOriginIds, reason: 'The AI never gave a usable reply, so nothing was tested.' } };
  }
  // Never 'failed'. The protocol: "A weakness you reason your way to, with no retrievable record
  // behind it, is a hypothesis: report it, and report the outcome as Untested." A model's argument
  // can stop a claim being called false; it cannot throw the contrary evidence out.
  return {
    attempts: result.attempts,
    value: result.value.foundGenuineWeakness
      ? { status: 'untested', performed: true, testedOriginIds, reason: `It found a possible weakness: ${result.value.weaknessDescription}` }
      : { status: 'survived', performed: true, testedOriginIds, reason: 'The best case for the claim did not shake it.' },
  };
}
