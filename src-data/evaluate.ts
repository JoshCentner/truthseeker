import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseLog, verifyLog, type LogEntry } from '../src-process/log.js';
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
import { normalize } from '../src/normalize/index.js';
import { trackRecordOf, type TrackRecord } from './track-record.js';
import { readDataFiles, DataError, type ClaimFile, type OriginFile, type DataFiles } from './files.js';

/**
 * Turns the data folder into engine calls (protocol-template/README.md, "How
 * the fields map to the engine"). Sub-claims are evaluated before the claims
 * that need them, so a parent's aggregation or Tree 2 prerequisite always reads
 * a computed band, never an authored one.
 */

/** Bumped whenever the template-to-ledger mapping changes, so every lock goes stale. */
export const READER_VERSION = '0.4.0';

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
  /** Claims whose `point` is this one, derived — never authored. */
  pointOf: string[];
  /** What the surviving evidence says the claim's figure is; null when the claim states none. */
  supported: SupportedRange | null;
  /** Each source that survives the engine's grading, and the cluster it counts in. Empty when aggregated. */
  clusterOf: Map<string, string>;
  /** Sources that fit the claim and a rival nobody has ruled out, so the engine leaves them out of the band. */
  fitsRival: Set<string>;
  /** The engine's grade for each source after faults and upgrades. A withdrawn source has none. */
  gradeOf: Map<string, WarrantGrade>;
}

/**
 * The claim's figure as the evidence supports it (ADR 0002). Computed, never authored: the
 * envelope of the values stated by sources that survive the engine's own grading, so a bare
 * assertion can never widen it. Not a statistical confidence interval: the protocol has no
 * statistical model, and inventing one would be a precision the evidence does not carry.
 */
export interface SupportedRange {
  name: string;
  unit: string;
  claimed: number | null;
  /** null = open: some counted source gives no bound on that side. Both null = no source counted. */
  low: number | null;
  high: number | null;
  counted: { originId: string; low: number | null; high: number | null; how: string; clusterId: string }[];
  /** Sources that stated a value but did not survive grading, so the range ignores them. */
  excluded: { originId: string; low: number | null; high: number | null; how: string }[];
  /** How many independent clusters the counted sources form. */
  clusterCount: number;
}

/**
 * Reads survival and clustering from the engine's own normalisation, so the range and the site use
 * exactly the evidence the band used. normalize() is internal to the engine; it is called here, not
 * re-implemented, because a second copy of the survival rule could drift from the first.
 */
function survivingClusters(ledger: LedgerInput): Map<string, string> {
  return new Map(normalize(ledger).survivingLines.map((l) => [l.originId, l.clusterId ?? l.originId]));
}

function finalGrades(ledger: LedgerInput): Map<string, WarrantGrade> {
  return new Map(normalize(ledger).lines.map((l) => [l.originId, l.finalGrade]));
}

function fittingRival(ledger: LedgerInput): Set<string> {
  return new Set(normalize(ledger).survivingLines.filter((l) => l.nonDiagnostic).map((l) => l.originId));
}

function supportedRange(claim: ClaimFile, clusterOf: Map<string, string>): SupportedRange | null {
  const q = claim.quantity;
  if (!q) return null;
  const counted = q.values.filter((v) => clusterOf.has(v.originId)).map((v) => ({ ...v, clusterId: clusterOf.get(v.originId)! }));
  const excluded = q.values.filter((v) => !clusterOf.has(v.originId));
  const lows = counted.map((v) => v.low);
  const highs = counted.map((v) => v.high);
  return {
    name: q.name,
    unit: q.unit,
    claimed: q.claimed,
    low: counted.length === 0 || lows.includes(null) ? null : Math.min(...(lows as number[])),
    high: counted.length === 0 || highs.includes(null) ? null : Math.max(...(highs as number[])),
    counted,
    excluded,
    clusterCount: new Set(counted.map((v) => v.clusterId)).size,
  };
}

export interface DataResult {
  dir: string;
  files: DataFiles;
  /** Topological order: every claim after everything it needs. */
  order: string[];
  results: Map<string, ClaimResult>;
  /** Origins no claim cites. Not an error; reported so dead files are noticed. */
  uncitedOrigins: string[];
  /** Process logs stored beside the records, by claim id. Whole and unedited, or the data is refused. */
  logs: Map<string, LogEntry[]>;
  /** Each source's track record and the grade it works out to. */
  records: Map<string, TrackRecord>;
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
  const { claims, origins, sources } = files;
  for (const claim of claims.values()) {
    for (const need of claim.needs) {
      if (!claims.has(need.id)) problems.push(`${claim.file}: needs "${need.id}", which has no file in claims/`);
    }
    if (claim.point) {
      const target = claims.get(claim.point);
      if (!target) problems.push(`${claim.file}: point "${claim.point}" has no file in claims/`);
      else if (target.point) {
        problems.push(`${claim.file}: point "${claim.point}" itself names a point; a point is the corrected claim, so it has none`);
      }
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
    if (origin.by && !sources.has(origin.by)) problems.push(`${origin.file}: by "${origin.by}" has no file in sources/`);
  }
  for (const source of sources.values()) {
    for (const f of source.findings) if (f.claimId && !claims.has(f.claimId)) problems.push(`${source.file}: finding claim "${f.claimId}" has no file in claims/`);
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
    // A source's track record rests on checked claims, so those are answered first. A finding about a
    // source cannot itself rest on that source: that comes out here as a cycle.
    for (const line of claims.get(id)?.evaluated?.lines ?? []) {
      for (const f of sources.get(origins.get(line.originId)?.by ?? '')?.findings ?? []) {
        if (f.claimId && claims.has(f.claimId)) visit(f.claimId, [...trail, id]);
      }
    }
    state.set(id, 'done');
    order.push(id);
  };
  for (const id of [...claims.keys()].sort()) visit(id, []);
  return order;
}

function buildLedger(claim: ClaimFile, origins: Map<string, OriginFile>, records: (id: string) => TrackRecord, bands: Map<string, Band | null>): LedgerInput {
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
      sourceReliabilityGrade: engineReliability(origin.by ? records(origin.by).grade : origin.reliability),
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

function readLogs(dir: string, files: DataFiles, problems: string[]): Map<string, LogEntry[]> {
  const folder = path.join(dir, 'logs');
  const logs = new Map<string, LogEntry[]>();
  for (const name of fs.existsSync(folder) ? fs.readdirSync(folder).filter((n) => n.endsWith('.jsonl')).sort() : []) {
    const id = name.replace(/\.jsonl$/, '');
    const entries = parseLog(fs.readFileSync(path.join(folder, name), 'utf8').replace(/\r\n/g, '\n'));
    const broken = verifyLog(entries);
    if (!files.claims.has(id)) problems.push(`${dir}/logs/${name}: no claim with this id`);
    if (broken.length) problems.push(`${dir}/logs/${name}: edited or incomplete at entry ${broken.join(', ')}`);
    logs.set(id, entries);
  }
  return logs;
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
  const logs = readLogs(dir, files, problems);
  if (problems.length > 0) throw new DataError(problems);

  const { claims, origins, sources } = files;
  const neededBy = new Map<string, string[]>();
  const pointOf = new Map<string, string[]>();
  for (const claim of claims.values()) {
    for (const need of claim.needs) neededBy.set(need.id, [...(neededBy.get(need.id) ?? []), claim.id]);
    if (claim.point) pointOf.set(claim.point, [...(pointOf.get(claim.point) ?? []), claim.id]);
  }

  const originHash = new Map([...origins.values()].map((o) => [o.id, sha256(o.source)]));
  const bands = new Map<string, Band | null>();
  const results = new Map<string, ClaimResult>();
  const recordOf = (sourceId: string) => trackRecordOf(sources.get(sourceId)!, (claimId) => bands.get(claimId));

  for (const id of order) {
    const claim = claims.get(id)!;
    const hashInput = [
      `reader ${READER_VERSION}`,
      `engine ${ENGINE_VERSION}`,
      `schema ${SCHEMA_VERSION}`,
      `claim ${sha256(claim.source)}`,
      ...(claim.evaluated?.lines ?? []).map((l) => `origin ${l.originId} ${originHash.get(l.originId)}`).sort(),
      ...[...new Set((claim.evaluated?.lines ?? []).flatMap((l) => origins.get(l.originId)!.by ?? []))].sort().map((by) => {
        const { source, grade } = recordOf(by);
        return `source ${by} ${sha256(source.source)} ${grade}`;
      }),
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
      ledger = buildLedger(claim, origins, recordOf, bands);
      verdict = evaluate(ledger);
    }
    bands.set(id, verdict.band);
    // Only from a ledger the engine accepted: a refused ledger has no survival to read.
    const clusterOf = ledger && !verdict.refusalReason ? survivingClusters(ledger) : new Map<string, string>();

    results.set(id, {
      claim,
      ledger,
      verdict,
      inputHash: sha256(hashInput),
      neededBy: (neededBy.get(id) ?? []).sort(),
      pointOf: (pointOf.get(id) ?? []).sort(),
      supported: ledger && !verdict.refusalReason ? supportedRange(claim, clusterOf) : null,
      clusterOf,
      fitsRival: ledger && !verdict.refusalReason ? fittingRival(ledger) : new Set<string>(),
      gradeOf: ledger && !verdict.refusalReason ? finalGrades(ledger) : new Map<string, WarrantGrade>(),
    });
  }

  const cited = new Set([...claims.values()].flatMap((c) => (c.evaluated?.lines ?? []).map((l) => l.originId)));
  const uncitedOrigins = [...origins.keys()].filter((o) => !cited.has(o)).sort();
  const records = new Map([...sources.keys()].map((id) => [id, recordOf(id)]));
  const mismatched = [...origins.values()].filter((o) => o.by && records.get(o.by)!.grade !== o.reliability);
  if (mismatched.length) throw new DataError(mismatched.map((o) => `${o.file}: reliability is "${o.reliability}", but the track record in sources/${o.by}.md works out to "${records.get(o.by!)!.grade}"`));
  return { dir, files, order, results, uncitedOrigins, logs, records };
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
