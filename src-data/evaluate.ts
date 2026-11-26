import { createHash } from 'node:crypto';
import {
  evaluate,
  aggregate,
  ENGINE_VERSION,
  SCHEMA_VERSION,
  type LedgerInput,
  type Verdict,
  type Warrant,
  type WarrantGrade,
  type ReliabilityGrade,
  type FiredTrigger,
  type DiagnosticityEntry,
} from '../src/index.js';
import type { Band } from '../src/schema/ledger.js';
import { readDataFiles, DataError, type ClaimFile, type OriginFile, type DataFiles } from './files.js';

/**
 * Turns the data folder into engine calls (protocol-template/README.md, "How
 * the fields map to the engine"). Sub-claims are evaluated before the claims
 * that need them, so a parent's aggregation or Tree 2 prerequisite always reads
 * a computed band, never an authored one.
 */

/** Bumped whenever the template-to-ledger mapping changes, so every lock goes stale. */
export const READER_VERSION = '0.3.0';

/** The committed record of every computed band, beside the files it was computed from. */
export const LOCK_FILE = 'verdicts.lock.json';

export interface ClaimResult {
  claim: ClaimFile;
  /** null when the claim is aggregated: aggregate() takes no ledger. */
  ledger: LedgerInput | null;
  verdict: Verdict;
  inputHash: string;
  /** Claims that `need` this one, derived — never authored. */
  neededBy: string[];
}

export interface DataResult {
  dir: string;
  files: DataFiles;
  /** Topological order: every claim after everything it needs. */
  order: string[];
  results: Map<string, ClaimResult>;
  /** Origins no claim cites. Not an error; reported so dead files are noticed. */
  uncitedOrigins: string[];
}

const sha256 = (s: string) => createHash('sha256').update(s, 'utf8').digest('hex');

function engineGrade(grade: OriginFile['startingGrade']): WarrantGrade {
  return grade === 're_testable' ? 'physical_documentary' : grade;
}

function engineReliability(r: OriginFile['reliability']): ReliabilityGrade {
  return ({ strong: 'reliable', mixed: 'mixed', unknown: 'not_rated', poor: 'poor', fabricator: 'fabricator' } as const)[r];
}

/** Cross-file checks the per-file reader cannot make. Returns the order, or pushes problems. */
function topologicalOrder(files: DataFiles, problems: string[]): string[] {
  const { claims, origins } = files;
  for (const claim of claims.values()) {
    for (const need of claim.needs) {
      if (!claims.has(need.id)) problems.push(`${claim.file}: needs "${need.id}", which has no file in claims/`);
    }
    for (const line of claim.evaluated?.lines ?? []) {
      const origin = origins.get(line.originId);
      if (!origin) {
        problems.push(`${claim.file}: cites "${line.originId}", which has no file in origins/`);
      } else if (origin.status === 'corrected') {
        problems.push(
          `${claim.file}: cites "${line.originId}", which is marked corrected; cite its corrected form instead (protocol Step 2)`,
        );
      } else if (line.createdByPartyAfterStakesVisible && origin.startingGrade !== 'contemporaneous_record') {
        problems.push(
          `${claim.file}: "${line.originId}": "created by party after stakes visible" applies to contemporaneous_record origins only`,
        );
      }
    }
  }
  for (const origin of origins.values()) {
    if (origin.correctedFormOf && !origins.has(origin.correctedFormOf)) {
      problems.push(`${origin.file}: correctedFormOf "${origin.correctedFormOf}" has no file in origins/`);
    }
  }

  // Depth-first with an explicit path, so a cycle is reported with its members.
  const order: string[] = [];
  const state = new Map<string, 'visiting' | 'done'>();
  const visit = (id: string, trail: string[]): void => {
    const s = state.get(id);
    if (s === 'done') return;
    if (s === 'visiting') {
      problems.push(`cycle in needs: ${[...trail.slice(trail.indexOf(id)), id].join(' -> ')}`);
      return;
    }
    state.set(id, 'visiting');
    for (const need of claims.get(id)?.needs ?? []) {
      if (claims.has(need.id)) visit(need.id, [...trail, id]);
    }
    state.set(id, 'done');
    order.push(id);
  };
  for (const id of [...claims.keys()].sort()) visit(id, []);
  return order;
}

function buildLedger(claim: ClaimFile, origins: Map<string, OriginFile>, bands: Map<string, Band | null>): LedgerInput {
  const ev = claim.evaluated!;
  const used = ev.lines.map((l) => origins.get(l.originId)!);

  const warrants: Warrant[] = ev.lines.map((line) => {
    const origin = origins.get(line.originId)!;
    const firedTriggers: FiredTrigger[] = [
      ...origin.downgrades.map((mechanism) => ({ direction: 'downgrade' as const, mechanism })),
      ...origin.upgrades.map((mechanism) => ({ direction: 'upgrade' as const, mechanism })),
      ...(line.d3Mechanism ? [{ direction: 'downgrade' as const, mechanism: `D3 indirectness: ${line.d3Mechanism}` }] : []),
    ];
    return {
      originId: origin.id,
      startingGrade: engineGrade(origin.startingGrade),
      firedTriggers,
      interestedParty: line.interestedParty,
      partyControlledCreationAfterStakesVisible: line.createdByPartyAfterStakesVisible,
      sourceReliabilityGrade: engineReliability(origin.reliability),
      channelKeys: { ...origin.channels },
    };
  });

  const live = ev.rivals.filter((r) => r.plausibility !== null);
  const diagnosticityEntries: DiagnosticityEntry[] = ev.matrix.flatMap((row) => [
    { lineOriginId: row.originId, against: 'claim' as const, mark: row.claim },
    ...live.map((r) => ({ lineOriginId: row.originId, against: { rivalId: r.id }, mark: row.rivals[r.id] ?? 'not_applicable' })),
  ]);

  let treeExtension: LedgerInput['treeExtension'] = null;
  const t = claim.treeFields;
  if (t?.tree === 'tree2') {
    const prerequisite = claim.needs.find((n) => n.role === 'prerequisite')!;
    treeExtension = {
      underlyingFactualBand: bands.get(prerequisite.id)!,
      temporalityFinding: t.temporality,
      discriminatingCriterionMet: t.discriminatingCriterionMet,
      supportiveCriteriaCount: t.supportiveCriteriaCount,
    };
  } else if (t?.tree === 'tree3') {
    treeExtension = { meetsEstablishedShapedConditions: t.meetsEstablishedShapedConditions };
  } else if (t?.tree === 'tree4-irreducible') {
    treeExtension = { decomposable: false, whyNoHonestBand: t.whyNoHonestBand, evidenceThatWouldChangeIt: t.evidenceThatWouldChangeIt };
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    claimRestatement: claim.restatement,
    classification: {
      primary: claim.type as Exclude<ClaimFile['type'], 'compound'>,
      confidence: claim.confidence === 'high' ? 'high' : 'low',
      ...(claim.alternativeType ? { alternative: claim.alternativeType } : {}),
    },
    screens: {
      falsifiability: ev.falsifiable ? 'pass' : 'fired',
      priorPlausibility: ev.extraordinary ? 'extraordinary' : 'ordinary',
    },
    origins: used.map((o) => ({
      id: o.id,
      retrievalStatus: o.retrievalStatus,
      retracted: o.status === 'retracted',
      correctedFormOfId: o.correctedFormOf,
    })),
    warrants,
    rivals: live.map((r) => ({
      id: r.id,
      description: r.statement,
      rebutted: false, // recomputed by the engine from the matrix (FR-019)
      plausibilityRelativeToClaim: r.plausibility!,
    })),
    diagnosticityEntries,
    adversarialStatus: ev.adversarialStatus,
    counterAdversarialStatus: ev.counterAdversarialStatus,
    silenceFinding: ev.silenceFinding,
    steelman: { performed: ev.steelmanPerformed, revisionOccurred: ev.steelmanRevisedAssessment },
    extraordinaryClusterSurvivedAdversarialTesting: ev.extraordinary ? ev.extraordinaryClusterSurvived : null,
    treeExtension,
  };
}

function refusal(reason: string): Verdict {
  return {
    band: null,
    qualifier: null,
    tree: null,
    conditionsMet: [],
    cappingConditions: [],
    engineVersion: ENGINE_VERSION,
    schemaVersion: SCHEMA_VERSION,
    dependenceMap: null,
    residue: null,
    movedBy: null,
    refusalReason: reason,
  };
}

/**
 * Validates and evaluates the whole data folder. Throws DataError listing every
 * problem if any file is invalid: data that does not hold together is not banded
 * at all, because a band computed beside a broken file could rest on it.
 */
export function evaluateData(dir: string): DataResult {
  const files = readDataFiles(dir);
  const problems = [...files.problems];
  const order = topologicalOrder(files, problems);
  if (problems.length > 0) throw new DataError(problems);

  const { claims, origins } = files;
  const neededBy = new Map<string, string[]>();
  for (const claim of claims.values()) {
    for (const need of claim.needs) neededBy.set(need.id, [...(neededBy.get(need.id) ?? []), claim.id]);
  }

  const originHash = new Map([...origins.values()].map((o) => [o.id, sha256(o.source)]));
  const bands = new Map<string, Band | null>();
  const results = new Map<string, ClaimResult>();

  for (const id of order) {
    const claim = claims.get(id)!;
    const hashInput = [
      `reader ${READER_VERSION}`,
      `engine ${ENGINE_VERSION}`,
      `schema ${SCHEMA_VERSION}`,
      `claim ${sha256(claim.source)}`,
      ...(claim.evaluated?.lines ?? []).map((l) => `origin ${l.originId} ${originHash.get(l.originId)}`).sort(),
      ...claim.needs.map((n) => `need ${n.id} ${n.role} ${results.get(n.id)!.inputHash}`).sort(),
    ].join('\n');

    let ledger: LedgerInput | null = null;
    let verdict: Verdict;
    const unbanded = claim.needs.filter((n) => bands.get(n.id) === null || bands.get(n.id) === undefined);
    if (claim.aggregated) {
      verdict = unbanded.length
        ? refusal(`sub-claim(s) without a band: ${unbanded.map((n) => n.id).join(', ')}`)
        : aggregate({
            subClaims: claim.needs.map((n) => ({
              id: n.id,
              band: bands.get(n.id)!,
              edgeType: n.role as 'load_bearing' | 'supplementary',
            })),
            edges: claim.needs.map((n) => ({ from: claim.id, to: n.id })),
          });
    } else if (unbanded.length) {
      verdict = refusal(`prerequisite without a band: ${unbanded.map((n) => n.id).join(', ')}`);
    } else {
      ledger = buildLedger(claim, origins, bands);
      verdict = evaluate(ledger);
    }
    bands.set(id, verdict.band);

    results.set(id, {
      claim,
      ledger,
      verdict,
      inputHash: sha256(hashInput),
      neededBy: (neededBy.get(id) ?? []).sort(),
    });
  }

  const cited = new Set([...claims.values()].flatMap((c) => (c.evaluated?.lines ?? []).map((l) => l.originId)));
  const uncitedOrigins = [...origins.keys()].filter((o) => !cited.has(o)).sort();
  return { dir, files, order, results, uncitedOrigins };
}

// ---------------------------------------------------------------------------
// Lock file (staleness)
// ---------------------------------------------------------------------------

export interface LockEntry {
  inputHash: string;
  band: Band | null;
  qualifier: string | null;
  tree: string | null;
  refusalReason: string | null;
}

export interface DataLock {
  lockVersion: 1;
  readerVersion: string;
  engineVersion: string;
  schemaVersion: string;
  claims: Record<string, LockEntry>;
}

export function lockFor(result: DataResult): DataLock {
  const claims: Record<string, LockEntry> = {};
  for (const id of [...result.results.keys()].sort()) {
    const r = result.results.get(id)!;
    claims[id] = {
      inputHash: r.inputHash,
      band: r.verdict.band,
      qualifier: r.verdict.qualifier,
      tree: r.verdict.tree,
      refusalReason: r.verdict.refusalReason,
    };
  }
  return {
    lockVersion: 1,
    readerVersion: READER_VERSION,
    engineVersion: ENGINE_VERSION,
    schemaVersion: SCHEMA_VERSION,
    claims,
  };
}

export interface Staleness {
  stale: { id: string; lockedBand: Band | null; currentBand: Band | null }[];
  added: string[];
  removed: string[];
}

/** Compares a fresh evaluation to a stored lock. A change anywhere below a claim
 * changes its input hash, so staleness propagates up the DAG with no extra walk. */
export function compareLock(result: DataResult, lock: DataLock | null): Staleness {
  const out: Staleness = { stale: [], added: [], removed: [] };
  const locked = lock?.claims ?? {};
  for (const id of result.order) {
    const r = result.results.get(id)!;
    const entry = locked[id];
    if (!entry) out.added.push(id);
    else if (entry.inputHash !== r.inputHash) out.stale.push({ id, lockedBand: entry.band, currentBand: r.verdict.band });
  }
  out.removed = Object.keys(locked).filter((id) => !result.results.has(id)).sort();
  return out;
}
