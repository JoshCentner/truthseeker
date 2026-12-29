import type { LlmClient } from './llm-client.js';
import type { CounterSteelmanOutput, DiagnosticityOutput, GradingOutput, RemediationAttempt, RetrievedOrigin } from './types.js';
import { pickStrongestLine } from './adversarial.js';
import { wrapUntrustedContent } from './contain.js';
import { remediate } from './remediate.js';

/**
 * The counter-steelman (protocol, "Counter-steelman"; spec 006, FR-029 to FR-034): the mirror of
 * adversarial.ts. It makes the best case FOR the claim against the strongest evidence that
 * contradicts it. Only contrary evidence that withstands this can refute.
 *
 * It sees what the adversarial step sees, mirrored: the claim and one page. Never the ledger, a
 * grade, another source, a rival or the adversarial outcome (FR-030).
 */
const COUNTER_PROMPT = (claim: string, sourceId: string, content: string, violation?: string): string => {
  const base = `The source below is the strongest evidence AGAINST a claim. You are the claim's best honest
advocate. Build the strongest case you can that the claim is still true despite this source: the
best innocent explanation of what it found, the sharpest attack on how it was done, the most
plausible account on which it and the claim are both right. A genuine attempt, not a formality.

Then judge whether the source withstood it. A weakness is genuine only if it is specific, it applies
to this source, and it could change what the source shows about the claim. A general doubt that
would fit any source is not one. Say so plainly either way.

Claim: ${JSON.stringify(claim)}

Strongest evidence against it:
${wrapUntrustedContent(sourceId, content)}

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
  const target = pickStrongestLine(origins, grades, diagnostics, (mark) => mark === 'inconsistent', { bearingOnly: true });
  if (!target || target.origin.content === null) {
    return { attempts: [], value: { status: 'untested', performed: false, testedOriginId: null, reason: 'There was no evidence against the claim to test.' } };
  }

  const { id, content } = target.origin;
  const result = await remediate(`counter-steelman:${id}`, llm, (violation) => COUNTER_PROMPT(claim, id, content, violation), validate);
  if (!result.ok) {
    return { attempts: result.attempts, value: { status: 'untested', performed: false, testedOriginId: id, reason: 'The AI never gave a usable reply, so nothing was tested.' } };
  }
  // Never 'failed'. The protocol: "A weakness you reason your way to, with no retrievable record
  // behind it, is a hypothesis: report it, and report the outcome as Untested." A model's argument
  // can stop a claim being called false; it cannot throw the contrary evidence out.
  return {
    attempts: result.attempts,
    value: result.value.foundGenuineWeakness
      ? { status: 'untested', performed: true, testedOriginId: id, reason: `It found a possible weakness: ${result.value.weaknessDescription}` }
      : { status: 'survived', performed: true, testedOriginId: id, reason: 'The best case for the claim did not shake it.' },
  };
}
