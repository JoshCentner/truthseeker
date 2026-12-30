import { randomUUID } from 'node:crypto';
import type { LlmClient } from './llm-client.js';
import type { DiagnosticityOutput, GradingOutput, PipelineResult, RetrievedOrigin, RunOptions, RunTrace, RemediationAttempt } from './types.js';
import type { RemediationResult } from './remediate.js';
import { runHarmGate } from './harm-gate.js';
import { classifyClaim } from './classify.js';
import { discoverCandidates } from './search.js';
import { retrieveAll } from './retrieve.js';
import { gradeOrigin } from './grade.js';
import { generateRivals } from './rivals.js';
import { markDiagnosticity } from './diagnosticity.js';
import { runAdversarialTest } from './adversarial.js';
import { assembleLedger } from './assemble-ledger.js';
import { runCounterSteelman } from './counter-steelman.js';
import { appendJsonLine, runLogFile } from './storage.js';
import { SEED_REGISTRY } from './registry.js';
import { ProcessLog } from '../src-process/log.js';
import { STEPS, stepFor } from '../src-process/steps.js';
import { nextFollowUp, runChecks, type Finding, type FollowUp } from '../src-process/checks.js';
import { evaluate, ENGINE_VERSION, SCHEMA_VERSION, type LedgerInput, type Verdict } from '../src/index.js';
import { normalize } from '../src/normalize/index.js';
import { createHash } from 'node:crypto';

/** FR-044: turns a step's failed remediation attempts into plain-language
 * questions — the distinct violations across every attempt, most specific
 * (last) first, never a generic "something went wrong." */
function attemptsToQuestions(attempts: RemediationAttempt[]): string[] {
  const violations = attempts.map((a) => a.violation).filter((v): v is string => v !== null);
  return [...new Set(violations)].reverse();
}

const fingerprint = (value: unknown): string => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16);

/** What a second look asks the search for. Neither asks for help with one side: the mirror rule. */
const SECOND_LOOK: Record<FollowUp, (finding: Finding, rivals: { id: string; description: string }[]) => string> = {
  'second-source': () => 'The evidence so far leans on a single source. Look for original sources from other people or organisations that bear on the claim, whichever way they point.',
  'tell-apart': (finding, rivals) => {
    const rival = rivals.find((r) => r.id === finding.sources[0]?.rivalId);
    return `Look for original evidence that would come out differently if this other explanation were the true one, whichever way it points: ${JSON.stringify(rival?.description ?? '')}`;
  },
};

/** What the rules did with each source, for the log: the grade it ended on, its root, and whether it counted. */
function working(ledger: LedgerInput, verdict: Verdict): unknown {
  const { lines, corroborationOnly } = normalize(ledger);
  return {
    band: verdict.band,
    qualifier: verdict.qualifier,
    tree: verdict.tree,
    refusalReason: verdict.refusalReason,
    sources: lines.map((l) => ({
      id: l.originId,
      grade: l.finalGrade,
      root: l.clusterId,
      counts: l.survives && !l.nonDiagnostic,
      fitsRivalStillStanding: l.nonDiagnostic,
      stakeSoCannotCarryAlone: corroborationOnly.has(l.originId),
    })),
    rules: verdict.conditionsMet,
    heldBackBy: verdict.cappingConditions,
  };
}

/**
 * The single place that ever holds the claim, the ledger-in-progress, and the
 * LlmClient all at once (data-model.md's State flow). Every generative step
 * routes through remediate() internally (research.md §8, FR-040-045) — this
 * orchestrator's job is to unwrap each RemediationResult, collect every
 * attempt for the trace, and short-circuit to `needs_clarification` the
 * moment any single step exhausts its budget.
 */
export async function runOrchestration(
  claim: string,
  client: LlmClient,
  options: RunOptions = {},
): Promise<PipelineResult> {
  const runId = randomUUID();
  const log = new ProcessLog(runId, (entry) => appendJsonLine(runLogFile(runId), entry));
  try {
    return await orchestrate(claim, client, options, runId, log);
  } finally {
    // Whatever happened, including a crash or a stopped run, what was done so far is on disk.
    await log.flush();
  }
}

async function orchestrate(claim: string, client: LlmClient, options: RunOptions, runId: string, log: ProcessLog): Promise<PipelineResult> {
  // Every model call below goes through this client, so none can run without being logged.
  const llm = log.watch(client);
  const startedAt = new Date().toISOString();
  const steps: RunTrace['steps'] = [];
  const remediationAttempts: RemediationAttempt[] = [];
  const excludedSources: NonNullable<RunTrace['excludedSources']> = [];
  const stamp = (step: string) => {
    steps.push({ step, modelId: llm.modelId, timestamp: new Date().toISOString() });
    options.onProgress?.(step); // 004 (claim-dashboard) amendment — additive, optional
  };

  /** Unwraps a RemediationResult<T>: on failure, throws a sentinel this
   * function catches at the top level to build `needs_clarification` —
   * keeps every call site below a plain, linear `const x = unwrap(...)`
   * instead of repeating the same if/return at every step. */
  function unwrap<T>(step: string, result: RemediationResult<T>): T {
    remediationAttempts.push(...result.attempts);
    if (!result.ok) {
      throw new ClarificationNeeded(step, attemptsToQuestions(result.attempts));
    }
    return result.value;
  }

  /** The engine's answer and the checks on it. Both are rules; the band returned to the caller is computed again from the same table. */
  async function decide(table: LedgerInput, pages: RetrievedOrigin[], because: string): Promise<{ verdict: Verdict; findings: Finding[] }> {
    const verdict = evaluate(table);
    await log.rule('evaluate', because, table, () => working(table, verdict), () => verdict.band ?? `no answer: ${verdict.refusalReason}`);
    const findings = await log.rule('checks', stepFor('checks').when, { table, band: verdict.band }, () => runChecks(table, verdict, (id) => (pages.find((o) => o.id === id)?.content ? 'full' : 'no')), (f) => f.map((x) => `${x.check}: ${x.outcome}`).join(', '));
    return { verdict, findings };
  }

  try {
    await log.rule('start', 'Every log opens with what was asked and which version of everything answered.', claim, () => ({
      claim,
      requester: options.requester ?? null,
      model: client.modelId,
      engine: ENGINE_VERSION,
      schema: SCHEMA_VERSION,
      steps: fingerprint(STEPS),
      sourceList: fingerprint(SEED_REGISTRY),
    }), (o) => `engine ${o.engine}, model ${o.model}`);

    // FR-001/FR-006: hard stop — nothing below executes for reject/needs_review.
    const harmGateResult = unwrap('harm-gate', await runHarmGate(claim, llm, runId));
    stamp('harm-gate');

    if (harmGateResult.outcome === 'reject') {
      await log.rule('stop', 'The first step turned the claim away.', harmGateResult, () => harmGateResult, (o) => `rejected: ${o.rule}`);
      return { kind: 'rejected', rule: harmGateResult.rule };
    }
    if (harmGateResult.outcome === 'needs_review') {
      await log.rule('stop', 'The first step was not sure, so a person decides.', harmGateResult, () => harmGateResult, (o) => `needs a person: ${o.reason}`);
      return { kind: 'needs_review', reason: harmGateResult.reason, queuedAt: new Date().toISOString() };
    }

    const classification = unwrap('classify', await classifyClaim(claim, llm));
    stamp('classify');

    // Trees 2, 3 and 4 branch solely on their treeExtension: evaluateTree2,
    // evaluateTree3 and evaluateTree4 each receive only that object and never
    // touch the normalized evidence at all. Since assemble-ledger.ts supplies a
    // fixed conservative extension for every non-simple-factual claim (the MVP
    // limitation tracked in PROJECT-TRACKER.md), the band for such a claim is a
    // CONSTANT — provably independent of anything retrieval, grading,
    // diagnosticity or adversarial testing produce. Measured on 2026-09-15:
    // deleting every origin from a completed causal ledger, flipping every mark
    // to favour the claim, or swapping the claim text outright all leave the
    // band unchanged at 'contested'.
    //
    // Running the evidence steps anyway spent real tokens, real latency and
    // real fetches on input that could not reach the verdict, and printed a
    // trace that looked like judgment had been done. Skipping them is both
    // cheaper and more honest; the skip is stamped in the trace so the omission
    // is visible rather than silent. Remove this branch when real Tree 2/3/4
    // depth lands.
    if (classification.primary !== 'simple_factual') {
      stamp(`skip-evidence-steps:${classification.primary}`);
      const reason = `This is a ${classification.primary} claim. The automatic steps only cover plain facts, so no sources were looked for.`;
      const skippedLedger = await log.rule('assemble-ledger', reason, classification, () => assembleLedger({
        claim,
        classification,
        origins: [],
        grades: [],
        diagnostics: [],
        rivals: [],
        adversarialStatus: 'untested',
        counterAdversarialStatus: 'untested',
        steelmanPerformed: false,
        steelmanRevisionOccurred: false,
        extraordinaryClusterSurvivedAdversarialTesting: classification.isExtraordinary ? false : null,
      }), () => 'an empty table');
      stamp('assemble-ledger');
      await decide(skippedLedger, [], reason);
      return {
        kind: 'completed',
        ledger: skippedLedger,
        trace: {
          runId,
          requester: options.requester ?? null,
          modelIds: [llm.modelId],
          startedAt,
          completedAt: new Date().toISOString(),
          steps,
          remediationAttempts,
          excludedSources,
        },
      };
    }

    const origins: RetrievedOrigin[] = [];
    const grades: GradingOutput[] = [];
    const diagnostics: DiagnosticityOutput[] = [];

    // search.ts's discoverCandidates does not go through remediate(): it uses
    // generateWithSearch's grounding metadata, not a structured JSON response
    // to validate, so remediate()'s "parse + validate the LLM's JSON" shape
    // doesn't apply — its own MAX_EMPTY_ATTEMPTS loop is a different, already-
    // bounded retry mechanism for a different problem (finding more sources).
    const found = await open(await discoverCandidates(claim, llm));

    // US6 (FR-028-030): a genuine alternative explanation, marked against every
    // surviving origin. Kept strictly downstream of grading — a rival is never
    // visible to gradeOrigin, only to markDiagnosticity (research.md §6).
    await grade(found);
    const rivals = unwrap('rivals', await generateRivals(claim, llm));
    stamp('rivals');
    await mark(found);

    let ledger = await testAndAssemble(stepFor('assemble-ledger').when);
    let { findings, verdict } = await decide(ledger, origins, stepFor('evaluate').when);

    const next = nextFollowUp(findings);
    if (next && !options.followUps) {
      stamp(`skip-step:follow-up:${next.kind}`);
      await log.rule('follow-up:skipped', `"${next.finding.check}" was flagged, but second looks are switched off for this run.`, next.finding, () => next.kind, (kind) => `${kind} not run`);
    } else if (next) {
      // Once only: a check that is still flagged afterwards is reported, not chased.
      const before = verdict.band;
      const because = `"${next.finding.check}" was flagged: ${next.finding.sources.map((x) => `${x.originId}: ${x.found}`).join(' ')}`;
      const more = await open(
        await discoverCandidates(claim, llm, { known: origins.map((o) => o.candidate.url), ask: SECOND_LOOK[next.kind](next.finding, rivals), step: `follow-up:${next.kind}`, because }),
      );
      stamp(`follow-up:${next.kind}`);
      if (more.length > 0) {
        await grade(more);
        await mark(more);
        ledger = await testAndAssemble('The second look found something new.');
        ({ findings, verdict } = await decide(ledger, origins, 'The table changed after the second look.'));
      }
      await log.rule('follow-up:outcome', 'A second look always reports what it changed.', because, () => ({ kind: next.kind, before, after: verdict.band, newSources: more.map((o) => o.id), stillFlagged: findings.filter((x) => x.outcome === 'flag').map((x) => x.check) }), (o) => `${o.newSources.length} new source(s); ${o.before} -> ${o.after}`);
    }

    /** The deterministic gate's refusals, then the real bytes of every page that passed. */
    async function open(discovery: Awaited<ReturnType<typeof discoverCandidates>>): Promise<RetrievedOrigin[]> {
      const refused = discovery.excluded.map((e) => ({ url: e.url, registryClass: e.registryClass, reason: e.reason ?? 'blocked by the structural source registry' }));
      excludedSources.push(...refused);
      stamp('search');
      await log.rule('source-gate', stepFor('source-gate').when, [...discovery.candidates, ...discovery.excluded].map((c) => c.url), () => ({ kept: discovery.candidates.map((c) => c.url), dropped: refused }), (o) => `${o.kept.length} kept, ${o.dropped.length} dropped`);
      if (refused.length > 0) stamp(`source-gate:excluded-${refused.length}`);
      const pages = await log.rule('retrieve', stepFor('retrieve').when, discovery.candidates.map((c) => c.url), () => retrieveAll(discovery.candidates), (o) => `${o.filter((x) => x.content !== null).length} of ${o.length} opened`, (o) => o.map((x) => ({ id: x.id, opened: x.content !== null, ...x.fetch })));
      stamp('retrieve');
      return pages;
    }

    async function grade(pages: RetrievedOrigin[]): Promise<void> {
      const results = await Promise.all(pages.map(async (o, i) => unwrap(`grade:${o.id ?? i}`, await gradeOrigin(o, llm))));
      origins.push(...pages);
      grades.push(...results);
      stamp('grade');
    }

    async function mark(pages: RetrievedOrigin[]): Promise<void> {
      diagnostics.push(...(await Promise.all(pages.map(async (o, i) => unwrap(`diagnosticity:${o.id ?? i}`, await markDiagnosticity(o, claim, rivals, llm))))));
      stamp('diagnosticity');
    }

    // US7 (FR-031/FR-032): actively tests the lead evidence rather than defaulting to a fabricated
    // pass. Runs again after a second look, because the strongest clue may be a new one.
    async function testAndAssemble(because: string): Promise<LedgerInput> {
      const adversarial = unwrap('adversarial', await runAdversarialTest(claim, origins, grades, diagnostics, llm));
      stamp('adversarial');
      // The mirror of the step above. Unlike the others it never stops the run: see counter-steelman.ts.
      const counter = await runCounterSteelman(claim, origins, grades, diagnostics, llm);
      remediationAttempts.push(...counter.attempts);
      stamp('counter-steelman');
      await log.rule('counter-steelman', counter.value.testedOriginIds.length ? stepFor('counter-steelman').when : 'Nothing counts against the claim, so there was nothing to test.', counter.value.testedOriginIds, () => counter.value, (o) => `${o.status}: ${o.reason}`);
      const table = await log.rule('assemble-ledger', because, { origins: origins.map((o) => o.id), grades, diagnostics, rivals, adversarial, counter: counter.value }, () =>
        assembleLedger({
          claim,
          classification,
          origins,
          grades,
          diagnostics,
          rivals,
          adversarialStatus: adversarial.status,
          counterAdversarialStatus: counter.value.status,
          steelmanPerformed: adversarial.performed,
          steelmanRevisionOccurred: adversarial.revisionOccurred,
          extraordinaryClusterSurvivedAdversarialTesting: classification.isExtraordinary ? false : null,
        }), (t) => `${t.origins.length} source(s), ${t.rivals.length} other explanation(s)`);
      stamp('assemble-ledger');
      return table;
    }

    const trace: RunTrace = {
      runId,
      requester: options.requester ?? null,
      modelIds: [llm.modelId],
      startedAt,
      completedAt: new Date().toISOString(),
      steps,
      remediationAttempts,
      excludedSources,
    };

    return { kind: 'completed', ledger, trace };
  } catch (err) {
    if (err instanceof ClarificationNeeded) {
      await log.rule('stop', `"${err.step}" never gave a usable reply.`, err.questions, () => ({ step: err.step, questions: err.questions }), () => 'stopped, with questions');
      return { kind: 'needs_clarification', step: err.step, questions: err.questions };
    }
    throw err;
  }
}

/** Internal control-flow sentinel only — never escapes runOrchestration
 * (caught immediately above). Not a real error condition; used purely to
 * unwind out of the sequential step chain the moment remediation is
 * exhausted, without threading an early-return check through every line. */
class ClarificationNeeded extends Error {
  constructor(
    public readonly step: string,
    public readonly questions: string[],
  ) {
    super(`needs_clarification: ${step}`);
  }
}
