import fs from 'node:fs';
import path from 'node:path';
import { parseFrontmatter, FrontmatterError } from './frontmatter.js';
import { claimIdFor } from './identity.js';
import type { ClaimType, DiagnosticMark } from '../src/index.js';

/**
 * Reader for the fill-in templates in protocol-template/ (TEMPLATE_VERSION below).
 *
 * The data is one flat folder (docs/adr/0001-git-markdown-data-store.md):
 * data/claims/*.md and data/origins/*.md, shared by every claim in the
 * project. This module turns them into typed records and reports every
 * authoring error it can find in one pass: an author fixing a record wants the
 * whole list, not one error per run. Cross-file checks (missing origins,
 * cycles) live in evaluate.ts, which sees the whole graph.
 *
 * Nothing here computes a grade, a cluster or a band. Those are the engine's.
 */

/** 0.3.0 added protocolClean and provenance (ADR 0001). 0.4.0 added point and quantity (ADR 0002). 0.5.0 added the optional plain words. 0.6.0 added opened. 0.7.0 added readFrom, by and source files. */
export const TEMPLATE_VERSION = '0.7.0';

/** How a record saved from a pipeline run opens its provenance, so the site can say no person has checked it. */
export const SAVED_RUN_PROVENANCE = 'Saved automatically from pipeline run';

export class DataError extends Error {
  constructor(readonly problems: string[]) {
    super(`${problems.length} problem(s) in the data:\n` + problems.map((p) => `  - ${p}`).join('\n'));
  }
}

// ---------------------------------------------------------------------------
// Record shapes
// ---------------------------------------------------------------------------

export type EdgeRole = 'load_bearing' | 'supplementary' | 'prerequisite';
export type StartingGrade = 're_testable' | 'physical_documentary' | 'contemporaneous_record' | 'testimony' | 'assertion';
export type TemplateReliability = 'strong' | 'mixed' | 'unknown' | 'poor' | 'fabricator';

/** What a source looks like in the site's picture. */
export const PICTURES = ['photo', 'sum', 'satellite', 'report', 'check', 'laser', 'radio'] as const;
export type Picture = (typeof PICTURES)[number];

export interface OriginFile {
  file: string;
  source: string;
  /** Authored prose beneath the frontmatter, for the reader. */
  body: string;
  id: string;
  url: string;
  retrieved: string;
  retrievalStatus: 'retrieved' | 'could_not_retrieve';
  /** How much of the source itself was read for this record: all that bears on it, a part (an abstract, one table, an account of it), or nothing. */
  opened: 'full' | 'part' | 'no';
  /** What was read: the source itself, someone else's account of it, or a page nobody has traced back. */
  readFrom: 'original' | 'account' | 'untraced';
  status: 'current' | 'retracted' | 'corrected';
  correctedFormOf: string | null;
  startingGrade: StartingGrade;
  reliability: TemplateReliability;
  /** Who is speaking: a track record in data/sources/, or null when nobody has started one. */
  by: string | null;
  channels: { data: string | null; method: string | null; institution: string | null; motive: string | null };
  /** Fired downgrade triggers, each with its named mechanism, labelled with the trigger. */
  downgrades: string[];
  /** Verified upgrades, each with where it was verified. */
  upgrades: string[];
  /** What the site calls it; null when the record gives no plain words. */
  plain: { name: string; picture: Picture } | null;
}

export const FINDING_KINDS = ['held up', 'corrected', 'not corrected', 'lied'] as const;
export interface Finding {
  date: string;
  what: string;
  kind: (typeof FINDING_KINDS)[number];
  /** The claim in data/claims/ that checks this finding, or null. */
  claimId: string | null;
  proof: string;
}
/** One person's or organisation's track record (ADR 0006). */
export interface SourceFile {
  file: string;
  source: string;
  id: string;
  name: string;
  findings: Finding[];
}

export interface LineRow {
  originId: string;
  interestedParty: boolean;
  createdByPartyAfterStakesVisible: boolean;
  /** null when D3 did not fire for this claim. */
  d3Mechanism: string | null;
}

export interface MatrixRow {
  originId: string;
  claim: DiagnosticMark;
  rivals: Record<string, DiagnosticMark>;
}

export interface RivalRow {
  id: string;
  statement: string;
  /** null for a row marked n/a, which is recorded but kept out of the engine. */
  plausibility: 'more_plausible' | 'less_or_equally_plausible' | null;
}

export interface EvaluatedFields {
  falsifiable: boolean;
  extraordinary: boolean;
  adversarialStatus: 'survived' | 'failed' | 'untested';
  counterAdversarialStatus: 'survived' | 'failed' | 'untested';
  silenceFinding: 'none' | 'weak' | 'strong';
  steelmanPerformed: boolean;
  steelmanRevisedAssessment: boolean;
  extraordinaryClusterSurvived: boolean | null;
  lines: LineRow[];
  matrix: MatrixRow[];
  rivals: RivalRow[];
}

export type TreeFields =
  | { tree: 'tree2'; temporality: 'established' | 'absent'; discriminatingCriterionMet: boolean; supportiveCriteriaCount: number }
  | { tree: 'tree3'; meetsEstablishedShapedConditions: boolean }
  | { tree: 'tree4-irreducible'; whyNoHonestBand: string; evidenceThatWouldChangeIt: string }
  | null;

export interface ClaimFile {
  file: string;
  source: string;
  /** Authored prose beneath the frontmatter, for the reader. */
  body: string;
  id: string;
  restatement: string;
  /** no = a person or one shared context answered every step, so blind grading held as a
   * discipline rather than by construction (Principle II). The site says so before the evidence. */
  protocolClean: boolean;
  /** How this record was produced, in the contributor's words. Required, so no record is silent about it. */
  provenance: string;
  type: ClaimType | 'compound';
  /** compound, or complex_system judged decomposable: banded by aggregating `needs`. */
  aggregated: boolean;
  confidence: 'high' | 'medium' | 'low';
  alternativeType: ClaimType | null;
  needs: { id: string; role: EdgeRole }[];
  /**
   * The claim stating the point this one was making, with its figures corrected to what the
   * evidence supports (protocol Step 1, strongest reasonable reading; Step 2, band the
   * origin-supported version). Banded separately and shown beside this claim's band. It never
   * feeds this claim's band: a wrong number must not borrow credibility from a true point.
   */
  point: string | null;
  /** null for an aggregated claim. */
  evaluated: EvaluatedFields | null;
  /** null when the claim states no figure (`quantity: none`) or is aggregated. */
  quantity: QuantitySpec | null;
  treeFields: TreeFields;
  /** The plain retelling shown on the site. Never read by the engine; null when none is written. */
  plain: PlainWords | null;
  /** What a cause claim leaves out as people say it, and how it was checked. Required when causal; else optional. */
  framing: FramingRow[];
}

export interface FramingRow {
  ask: string;
  said: string;
  checked: string;
}

export interface PlainWords {
  /** The claim as people usually say it, when that differs from what was checked. */
  said: string | null;
  why: string;
  /** What else could explain the claim. */
  elses: string[];
  /** What could change the answer. */
  changes: string[];
  sources: { originId: string; says: string }[];
}

/** One source's reading of the claim's quantity: a point (low = high) or an interval, either end open. */
export interface ValueRow {
  originId: string;
  low: number | null;
  high: number | null;
  /** How the figure was read off the source's own page, including any arithmetic. */
  how: string;
}

export interface QuantitySpec {
  /** What is being measured, in words. */
  name: string;
  unit: string;
  /** The figure the claim states, or null when it states only a bound or no single number. */
  claimed: number | null;
  values: ValueRow[];
}

// ---------------------------------------------------------------------------
// Low-level helpers
// ---------------------------------------------------------------------------

const CLAIM_TYPES = ['simple_factual', 'causal', 'predictive', 'complex_system'] as const;
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

class Fields {
  private readonly used = new Set<string>();
  constructor(
    private readonly data: Record<string, string | string[]>,
    private readonly file: string,
    private readonly problems: string[],
  ) {}

  private fail(message: string): void {
    this.problems.push(`${this.file}: ${message}`);
  }

  raw(key: string): string | string[] | undefined {
    this.used.add(key);
    return this.data[key];
  }

  scalar(key: string): string {
    const value = this.raw(key);
    if (value === undefined) {
      this.fail(`missing field "${key}"`);
      return '';
    }
    if (Array.isArray(value)) {
      this.fail(`"${key}" must be a single value, not a list`);
      return '';
    }
    if (/<[^>]*>/.test(value)) {
      this.fail(`"${key}" still holds a template placeholder: ${JSON.stringify(value)}`);
      return '';
    }
    return value;
  }

  oneOf<T extends string>(key: string, allowed: readonly T[]): T {
    const value = this.scalar(key);
    if (value === '') return allowed[0] as T;
    if (!(allowed as readonly string[]).includes(value)) {
      this.fail(`"${key}" is ${JSON.stringify(value)}; expected one of ${allowed.join(' | ')}`);
      return allowed[0] as T;
    }
    return value as T;
  }

  yesNo(key: string): boolean {
    return this.oneOf(key, ['yes', 'no']) === 'yes';
  }

  keyOrNone(key: string): string | null {
    const value = this.scalar(key);
    if (value === '' || value === 'none') return null;
    if (!ID.test(value)) this.fail(`"${key}" must be "none" or a kebab-case key, got ${JSON.stringify(value)}`);
    return value;
  }

  /** Every key in the file must have been read: catches typos and fields that do not apply. */
  rejectUnused(context: string): void {
    for (const key of Object.keys(this.data)) {
      if (!this.used.has(key)) this.fail(`field "${key}" does not apply to ${context}`);
    }
  }
}

interface Table {
  header: string[];
  rows: string[][];
}

/** Every pipe table in a markdown body, with HTML comments removed first so the
 * template's own instructions are never read as data. */
export function parseTables(body: string): Table[] {
  const lines = body.replace(/<!--[\s\S]*?-->/g, '').split('\n');
  const tables: Table[] = [];
  const cells = (line: string) =>
    line
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim());
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]?.trim() ?? '';
    const next = lines[i + 1]?.trim() ?? '';
    if (line.startsWith('|') && /^\|?\s*:?-{3,}/.test(next)) {
      const header = cells(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && (lines[i] as string).trim().startsWith('|')) {
        rows.push(cells(lines[i] as string));
        i++;
      }
      tables.push({ header, rows });
      continue;
    }
    i++;
  }
  return tables;
}

function findTable(tables: Table[], header: readonly string[], prefixOnly = false): Table | undefined {
  return tables.find((t) =>
    prefixOnly
      ? header.every((h, k) => t.header[k] === h)
      : t.header.length === header.length && header.every((h, k) => t.header[k] === h),
  );
}

function isPlaceholder(cell: string): boolean {
  return /<[^>]*>/.test(cell);
}

// ---------------------------------------------------------------------------
// Origins
// ---------------------------------------------------------------------------

export const TRIGGER_ROWS = [
  'D1a comparison or control',
  'D1b blinded, automated or independent measurement',
  'D1c selection method stated and non-arbitrary',
  'D1d outcomes specified before results',
  'D2 imprecision presented as precision',
  'D4 internal inconsistency',
] as const;
export const UPGRADE_ROWS = ['independent replication', 'pre-registration'] as const;
const TRIGGER_HEADER = ['Trigger', 'Fired', 'Mechanism'];
const UPGRADE_HEADER = ['Upgrade', 'Verified', 'Where verified'];
const PLAIN_ORIGIN_HEADER = ['Short name', 'Picture'];

export function parseOrigin(source: string, file: string, problems: string[]): OriginFile | null {
  let parsed;
  try {
    parsed = parseFrontmatter(source, file);
  } catch (err) {
    if (err instanceof FrontmatterError) {
      problems.push(err.message);
      return null;
    }
    throw err;
  }
  const f = new Fields(parsed.data, file, problems);
  if (f.scalar('templateVersion') !== TEMPLATE_VERSION) {
    problems.push(`${file}: templateVersion must be ${TEMPLATE_VERSION}`);
  }
  if (f.scalar('claimKind') !== 'origin') problems.push(`${file}: claimKind must be "origin"`);

  const id = f.scalar('id');
  if (id !== path.basename(file, '.md')) problems.push(`${file}: id "${id}" does not match the file name`);
  if (!ID.test(id)) problems.push(`${file}: id must be kebab-case`);
  const retrieved = f.scalar('retrieved');
  if (retrieved && !/^\d{4}-\d{2}-\d{2}$/.test(retrieved)) problems.push(`${file}: retrieved must be a YYYY-MM-DD date`);

  const correctedFormOf = f.keyOrNone('correctedFormOf');
  const origin: OriginFile = {
    file,
    source,
    body: parsed.body,
    id,
    url: f.scalar('url'),
    retrieved,
    retrievalStatus: f.oneOf('retrievalStatus', ['retrieved', 'could_not_retrieve'] as const),
    opened: f.oneOf('opened', ['full', 'part', 'no'] as const),
    readFrom: f.oneOf('readFrom', ['original', 'account', 'untraced'] as const),
    status: f.oneOf('status', ['current', 'retracted', 'corrected'] as const),
    correctedFormOf,
    startingGrade: f.oneOf('startingGrade', [
      're_testable',
      'physical_documentary',
      'contemporaneous_record',
      'testimony',
      'assertion',
    ] as const),
    reliability: f.oneOf('reliability', ['strong', 'mixed', 'unknown', 'poor', 'fabricator'] as const),
    by: f.keyOrNone('by'),
    channels: {
      data: f.keyOrNone('channelData'),
      method: f.keyOrNone('channelMethod'),
      institution: f.keyOrNone('channelInstitution'),
      motive: f.keyOrNone('channelMotive'),
    },
    downgrades: [],
    upgrades: [],
    plain: null,
  };
  f.rejectUnused('an origin');
  if ((origin.opened === 'no') !== (origin.retrievalStatus === 'could_not_retrieve')) {
    problems.push(`${file}: opened must be "no" when, and only when, retrievalStatus is could_not_retrieve`);
  }

  const tables = parseTables(parsed.body);
  const plain = findTable(tables, PLAIN_ORIGIN_HEADER);
  if (plain) {
    const [name, picture] = plain.rows[0] ?? [];
    if (plain.rows.length !== 1 || !name || isPlaceholder(name) || !(PICTURES as readonly string[]).includes(picture ?? '')) {
      problems.push(`${file}: the plain words table needs one row, with a short name and a picture that is one of ${PICTURES.join(' | ')}`);
    } else {
      origin.plain = { name, picture: picture as Picture };
    }
  }
  const triggers = findTable(tables, TRIGGER_HEADER);
  if (!triggers) {
    problems.push(`${file}: no Downgrade triggers table with header | ${TRIGGER_HEADER.join(' | ')} |`);
  } else {
    const labels = triggers.rows.map((r) => r[0]);
    if (labels.length !== TRIGGER_ROWS.length || TRIGGER_ROWS.some((l, k) => labels[k] !== l)) {
      problems.push(`${file}: Downgrade triggers rows must be exactly: ${TRIGGER_ROWS.join('; ')}`);
    }
    for (const [label, fired, mechanism] of triggers.rows) {
      const value = fired ?? '';
      if (!['yes', 'no', 'n/a'].includes(value)) {
        problems.push(`${file}: trigger "${label}" Fired is ${JSON.stringify(value)}; expected yes | no | n/a`);
      } else if (value === 'yes') {
        if (!mechanism || isPlaceholder(mechanism)) {
          problems.push(`${file}: trigger "${label}" fired with no named mechanism (protocol Step 3)`);
        } else {
          origin.downgrades.push(`${label}: ${mechanism}`);
        }
      }
    }
  }

  const upgrades = findTable(tables, UPGRADE_HEADER);
  if (!upgrades) {
    problems.push(`${file}: no Upgrades table with header | ${UPGRADE_HEADER.join(' | ')} |`);
  } else {
    const labels = upgrades.rows.map((r) => r[0]);
    if (labels.length !== UPGRADE_ROWS.length || UPGRADE_ROWS.some((l, k) => labels[k] !== l)) {
      problems.push(`${file}: Upgrades rows must be exactly: ${UPGRADE_ROWS.join('; ')}`);
    }
    for (const [label, verified, where] of upgrades.rows) {
      if (!['yes', 'no'].includes(verified ?? '')) {
        problems.push(`${file}: upgrade "${label}" Verified must be yes | no`);
      } else if (verified === 'yes') {
        if (!where || isPlaceholder(where)) {
          problems.push(`${file}: upgrade "${label}" verified with no record of where`);
        } else {
          origin.upgrades.push(`${label}: ${where}`);
        }
      }
    }
  }
  return origin;
}

// ---------------------------------------------------------------------------
// Claims
// ---------------------------------------------------------------------------

const LINES_HEADER = ['Origin', 'Interested party', 'Created by party after stakes visible', 'D3 indirectness'];
const MATRIX_PREFIX = ['Origin', 'claim'];
const RIVALS_HEADER = ['Rival', 'Statement', 'Plausibility vs claim'];
const MARKS: Record<string, DiagnosticMark> = { C: 'consistent', I: 'inconsistent', N: 'not_applicable' };

function parseNeeds(f: Fields, file: string, problems: string[]): { id: string; role: EdgeRole }[] {
  const raw = f.raw('needs');
  if (raw === undefined) {
    problems.push(`${file}: missing field "needs" (write "needs: none" when there are no sub-claims)`);
    return [];
  }
  if (raw === 'none') return [];
  if (!Array.isArray(raw)) {
    problems.push(`${file}: "needs" must be "none" or a list of "<claim-id> | <role>" lines`);
    return [];
  }
  const out: { id: string; role: EdgeRole }[] = [];
  for (const item of raw) {
    const [id, role, ...extra] = item.split('|').map((s) => s.trim());
    if (!id || !role || extra.length > 0 || !['load_bearing', 'supplementary', 'prerequisite'].includes(role)) {
      problems.push(`${file}: needs entry ${JSON.stringify(item)} must be "<claim-id> | load_bearing|supplementary|prerequisite"`);
      continue;
    }
    if (out.some((n) => n.id === id)) problems.push(`${file}: needs "${id}" listed twice`);
    out.push({ id, role: role as EdgeRole });
  }
  return out;
}

function parseEvaluated(f: Fields, body: string, file: string, problems: string[], tablesRequired: boolean): EvaluatedFields {
  const extraordinary = f.yesNo('extraordinary');
  const ecs = f.oneOf('extraordinaryClusterSurvived', ['yes', 'no', 'n/a'] as const);
  if (extraordinary && ecs === 'n/a') problems.push(`${file}: extraordinaryClusterSurvived must be yes | no when extraordinary is yes`);
  if (!extraordinary && ecs !== 'n/a') problems.push(`${file}: extraordinaryClusterSurvived must be n/a when extraordinary is no`);

  const evaluated: EvaluatedFields = {
    falsifiable: f.yesNo('falsifiable'),
    extraordinary,
    adversarialStatus: f.oneOf('adversarialStatus', ['survived', 'failed', 'untested'] as const),
    counterAdversarialStatus: f.oneOf('counterAdversarialStatus', ['survived', 'failed', 'untested'] as const),
    silenceFinding: f.oneOf('silenceFinding', ['none', 'weak', 'strong'] as const),
    steelmanPerformed: f.yesNo('steelmanPerformed'),
    steelmanRevisedAssessment: f.yesNo('steelmanRevisedAssessment'),
    extraordinaryClusterSurvived: ecs === 'n/a' ? null : ecs === 'yes',
    lines: [],
    matrix: [],
    rivals: [],
  };
  if (!evaluated.steelmanPerformed && evaluated.steelmanRevisedAssessment) {
    problems.push(`${file}: steelmanRevisedAssessment cannot be yes when steelmanPerformed is no`);
  }

  const tables = parseTables(body);
  const lines = findTable(tables, LINES_HEADER);
  const matrix = findTable(tables, MATRIX_PREFIX, true);
  const rivals = findTable(tables, RIVALS_HEADER);
  if (!tablesRequired && !lines && !matrix && !rivals) return evaluated;
  if (!lines) problems.push(`${file}: no Lines table with header | ${LINES_HEADER.join(' | ')} |`);
  if (!matrix) problems.push(`${file}: no Diagnosticity matrix table whose header starts | Origin | claim |`);
  if (!rivals) problems.push(`${file}: no Rivals table with header | ${RIVALS_HEADER.join(' | ')} |`);

  for (const [originId, interested, created, d3] of lines?.rows ?? []) {
    if (!originId || isPlaceholder(originId)) {
      problems.push(`${file}: Lines row with no origin id`);
      continue;
    }
    if (!['yes', 'no'].includes(interested ?? '')) problems.push(`${file}: Lines "${originId}" Interested party must be yes | no`);
    if (!['yes', 'no', 'n/a'].includes(created ?? '')) {
      problems.push(`${file}: Lines "${originId}" Created by party after stakes visible must be yes | no | n/a`);
    }
    if (created === 'yes' && interested !== 'yes') {
      problems.push(`${file}: Lines "${originId}" cannot be created by the party after stakes were visible when it is not an interested party`);
    }
    if (!d3 || isPlaceholder(d3)) problems.push(`${file}: Lines "${originId}" D3 indirectness must be "no" or a named mechanism`);
    if (evaluated.lines.some((l) => l.originId === originId)) problems.push(`${file}: Lines lists "${originId}" twice`);
    evaluated.lines.push({
      originId,
      interestedParty: interested === 'yes',
      createdByPartyAfterStakesVisible: created === 'yes',
      d3Mechanism: !d3 || d3 === 'no' ? null : d3,
    });
  }

  for (const row of rivals?.rows ?? []) {
    const [id, statement, plausibility] = row;
    if (!id || !ID.test(id)) {
      problems.push(`${file}: rival id ${JSON.stringify(id)} must be kebab-case`);
      continue;
    }
    if (!statement || isPlaceholder(statement)) problems.push(`${file}: rival "${id}" has no statement`);
    const map = { more: 'more_plausible', less_or_equal: 'less_or_equally_plausible', 'n/a': null } as const;
    if (!plausibility || !(plausibility in map)) {
      problems.push(`${file}: rival "${id}" Plausibility vs claim must be more | less_or_equal | n/a`);
      continue;
    }
    const p = map[plausibility as keyof typeof map];
    if (p === null && !statement?.startsWith('n/a')) problems.push(`${file}: rival "${id}" is n/a but its statement does not say why ("n/a: ...")`);
    if (evaluated.rivals.some((r) => r.id === id)) problems.push(`${file}: rival "${id}" listed twice`);
    evaluated.rivals.push({ id, statement: statement ?? '', plausibility: p });
  }

  if (matrix) {
    const liveIds = evaluated.rivals.filter((r) => r.plausibility !== null).map((r) => r.id);
    const columns = matrix.header.slice(2);
    const missing = liveIds.filter((r) => !columns.includes(r));
    const extra = columns.filter((c) => !liveIds.includes(c));
    if (missing.length) problems.push(`${file}: matrix has no column for live rival(s): ${missing.join(', ')}`);
    if (extra.length) problems.push(`${file}: matrix column(s) not a live rival in the Rivals table: ${extra.join(', ')}`);
    for (const row of matrix.rows) {
      const [originId, claimMark, ...rivalMarks] = row;
      if (!originId) continue;
      const toMark = (m: string | undefined, what: string): DiagnosticMark => {
        const mark = MARKS[m ?? ''];
        if (!mark) problems.push(`${file}: matrix "${originId}" ${what} is ${JSON.stringify(m)}; expected C | I | N`);
        return mark ?? 'not_applicable';
      };
      const entry: MatrixRow = { originId, claim: toMark(claimMark, 'claim'), rivals: {} };
      columns.forEach((col, k) => {
        entry.rivals[col] = toMark(rivalMarks[k], col);
      });
      evaluated.matrix.push(entry);
    }
    const lineIds = evaluated.lines.map((l) => l.originId).sort();
    const matrixIds = evaluated.matrix.map((m) => m.originId).sort();
    if (lineIds.join('\n') !== matrixIds.join('\n')) {
      problems.push(`${file}: the matrix must have exactly one row per Lines origin (Lines: ${lineIds.join(', ')}; matrix: ${matrixIds.join(', ')})`);
    }
  }
  return evaluated;
}

export function parseClaim(source: string, file: string, problems: string[]): ClaimFile | null {
  let parsed;
  try {
    parsed = parseFrontmatter(source, file);
  } catch (err) {
    if (err instanceof FrontmatterError) {
      problems.push(err.message);
      return null;
    }
    throw err;
  }
  const f = new Fields(parsed.data, file, problems);
  if (f.scalar('templateVersion') !== TEMPLATE_VERSION) problems.push(`${file}: templateVersion must be ${TEMPLATE_VERSION}`);
  if (f.scalar('claimKind') !== 'claim') problems.push(`${file}: claimKind must be "claim"`);

  const id = f.scalar('id');
  const restatement = f.scalar('canonicalRestatement');
  if (id !== path.basename(file, '.md')) problems.push(`${file}: id "${id}" does not match the file name`);
  if (restatement && id !== claimIdFor(restatement)) {
    problems.push(`${file}: id "${id}" is not the id this restatement derives ("${claimIdFor(restatement)}"); the id follows the restatement`);
  }

  const protocolClean = f.yesNo('protocolClean');
  const provenance = f.scalar('provenance');

  const type = f.oneOf('type', ['compound', ...CLAIM_TYPES] as const);
  const confidence = f.oneOf('classificationConfidence', ['high', 'medium', 'low'] as const);
  const alt = f.oneOf('alternativeType', ['none', ...CLAIM_TYPES] as const);
  const needs = parseNeeds(f, file, problems);

  const point = f.keyOrNone('point');
  if (point && point === id) problems.push(`${file}: point names the claim itself`);
  if (point && needs.some((n) => n.id === point)) problems.push(`${file}: point "${point}" is also in needs; a point is never a sub-claim`);

  const decomposable = type === 'complex_system' ? f.yesNo('decomposable') : false;
  const aggregated = type === 'compound' || decomposable;

  let evaluated: EvaluatedFields | null = null;
  let quantity: QuantitySpec | null = null;
  let treeFields: TreeFields = null;
  if (!aggregated) {
    evaluated = parseEvaluated(f, parsed.body, file, problems, type !== 'complex_system');
    quantity = parseQuantity(f, parsed.body, file, problems, evaluated);
    if (type === 'causal') {
      const count = f.scalar('supportiveCriteriaCount');
      if (!/^[0-4]$/.test(count)) problems.push(`${file}: supportiveCriteriaCount must be 0-4 (consistency, mechanism, coherence, analogy)`);
      treeFields = {
        tree: 'tree2',
        temporality: f.oneOf('temporality', ['established', 'absent'] as const),
        discriminatingCriterionMet: f.yesNo('discriminatingCriterionMet'),
        supportiveCriteriaCount: Number(count),
      };
    } else if (type === 'predictive') {
      treeFields = { tree: 'tree3', meetsEstablishedShapedConditions: f.yesNo('meetsEstablishedShapedConditions') };
    } else if (type === 'complex_system') {
      treeFields = {
        tree: 'tree4-irreducible',
        whyNoHonestBand: f.scalar('whyNoHonestBand'),
        evidenceThatWouldChangeIt: f.scalar('evidenceThatWouldChangeIt'),
      };
    }
  }
  f.rejectUnused(aggregated ? `an aggregated (${type}) claim` : `a ${type} claim`);

  // Edge-role rules per claim type.
  if (aggregated) {
    if (needs.length === 0) problems.push(`${file}: a ${type} claim must need at least one sub-claim`);
    if (needs.some((n) => n.role === 'prerequisite')) problems.push(`${file}: prerequisite edges belong to causal claims only`);
    if (!needs.some((n) => n.role === 'load_bearing')) problems.push(`${file}: an aggregated claim needs at least one load_bearing sub-claim`);
  } else if (type === 'causal') {
    if (needs.length !== 1 || needs[0]?.role !== 'prerequisite') {
      problems.push(`${file}: a causal claim needs exactly one prerequisite (its underlying factual claim) and nothing else`);
    }
  } else if (needs.length > 0) {
    problems.push(`${file}: a ${type} claim cannot need sub-claims; make the parent type: compound`);
  }

  return {
    file,
    source,
    body: parsed.body,
    id,
    restatement,
    protocolClean,
    provenance,
    type,
    aggregated,
    confidence,
    alternativeType: alt === 'none' ? null : alt,
    needs,
    point,
    evaluated,
    quantity,
    treeFields,
    plain: parsePlain(parsed.body, file, problems, evaluated),
    framing: parseFraming(parsed.body, file, problems, type === 'causal'),
  };
}

const PLAIN_HEADER = ['Part', 'Words'];
const PLAIN_SOURCES_HEADER = ['Origin', 'What it says about this claim'];

/**
 * "X causes Y" always leaves the same four things out. A cause claim must answer each one, in this
 * order, so nobody bands a sentence that has not said what it means.
 */
export const FRAMING_ASKS = ['How much of the cause?', 'Compared with what?', 'How big a difference?', 'Does it always happen?'] as const;
const FRAMING_HEADER = ['Ask', 'As people say it', 'As we checked it'];

function parseFraming(body: string, file: string, problems: string[], causal: boolean): FramingRow[] {
  const table = findTable(parseTables(body), FRAMING_HEADER);
  if (!table) {
    if (causal) problems.push(`${file}: a causal claim needs a Framing table with header | ${FRAMING_HEADER.join(' | ')} |`);
    return [];
  }
  const rows = table.rows.map(([ask, said, checked]) => ({ ask: ask ?? '', said: said ?? '', checked: checked ?? '' }));
  if (rows.length !== FRAMING_ASKS.length || FRAMING_ASKS.some((a, i) => rows[i]?.ask !== a)) {
    problems.push(`${file}: Framing rows must be exactly: ${FRAMING_ASKS.join('; ')}`);
  }
  for (const r of rows) {
    if (!r.said || isPlaceholder(r.said) || !r.checked || isPlaceholder(r.checked)) problems.push(`${file}: Framing "${r.ask}" must be answered in both columns ("Not said" is an answer)`);
  }
  return rows;
}

/** The optional plain retelling (template 0.5.0). Checked for shape only: what it says is the reviewer's call. */
function parsePlain(body: string, file: string, problems: string[], evaluated: EvaluatedFields | null): PlainWords | null {
  const tables = parseTables(body);
  const parts = findTable(tables, PLAIN_HEADER);
  const sources = findTable(tables, PLAIN_SOURCES_HEADER);
  if (!parts && !sources) return null;
  const words: PlainWords = { said: null, why: '', elses: [], changes: [], sources: [] };
  for (const [part, text] of parts?.rows ?? []) {
    if (!text || isPlaceholder(text)) problems.push(`${file}: plain words "${part}" has no words`);
    else if (part === 'why' && !words.why) words.why = text;
    else if (part === 'said' && !words.said) words.said = text;
    else if (part === 'else') words.elses.push(text);
    else if (part === 'change') words.changes.push(text);
    else problems.push(`${file}: plain words part must be why (once), said (once), else or change, got ${JSON.stringify(part)}`);
  }
  if (!words.why) problems.push(`${file}: the plain words need one "why" row`);
  const cited = new Set(evaluated?.lines.map((l) => l.originId));
  for (const [originId, says] of sources?.rows ?? []) {
    if (!originId || !cited.has(originId)) problems.push(`${file}: plain words name "${originId}", which is not in the Lines table`);
    else if (!says || isPlaceholder(says)) problems.push(`${file}: plain words for "${originId}" are blank`);
    else if (words.sources.some((s) => s.originId === originId)) problems.push(`${file}: plain words name "${originId}" twice`);
    else words.sources.push({ originId, says });
  }
  return words;
}

const VALUES_HEADER = ['Origin', 'Low', 'High', 'How it was read'];
const NUMBER = /^-?\d+(\.\d+)?$/;
const OPEN = new Set(['—', '-', 'none']);

/**
 * The claim's figure and what each source says it is (template 0.4.0). Required as
 * `quantity: none` when the claim states no figure, so leaving it out is a choice an
 * author made, not a field they never saw.
 */
function parseQuantity(f: Fields, body: string, file: string, problems: string[], evaluated: EvaluatedFields): QuantitySpec | null {
  const name = f.scalar('quantity');
  if (name === '' || name === 'none') return null;

  const unit = f.scalar('quantityUnit');
  const claimedRaw = f.scalar('claimedValue');
  let claimed: number | null = null;
  if (claimedRaw !== 'none' && claimedRaw !== '') {
    if (NUMBER.test(claimedRaw)) claimed = Number(claimedRaw);
    else problems.push(`${file}: claimedValue must be a plain number (no commas or units) or "none"`);
  }

  const table = findTable(parseTables(body), VALUES_HEADER);
  if (!table) {
    problems.push(`${file}: a claim with a quantity needs a Values table with header | ${VALUES_HEADER.join(' | ')} |`);
    return { name, unit, claimed, values: [] };
  }

  const cited = new Set(evaluated.lines.map((l) => l.originId));
  const bound = (cell: string | undefined, originId: string, which: string): number | null | undefined => {
    const v = (cell ?? '').trim();
    if (OPEN.has(v)) return null;
    if (NUMBER.test(v)) return Number(v);
    problems.push(`${file}: Values "${originId}" ${which} must be a plain number, or — for no bound`);
    return undefined;
  };

  const values: ValueRow[] = [];
  for (const [originId, lowCell, highCell, how] of table.rows) {
    if (!originId || isPlaceholder(originId)) {
      problems.push(`${file}: Values row with no origin id`);
      continue;
    }
    if (!cited.has(originId)) problems.push(`${file}: Values cites "${originId}", which is not in the Lines table`);
    if (values.some((v) => v.originId === originId)) problems.push(`${file}: Values lists "${originId}" twice`);
    if (!how || isPlaceholder(how)) problems.push(`${file}: Values "${originId}" must say how the figure was read`);
    const low = bound(lowCell, originId, 'Low');
    const high = bound(highCell, originId, 'High');
    if (low === undefined || high === undefined) continue;
    if (low === null && high === null) {
      problems.push(`${file}: Values "${originId}" has neither a low nor a high bound`);
      continue;
    }
    if (low !== null && high !== null && low > high) problems.push(`${file}: Values "${originId}" Low is above High`);
    values.push({ originId, low, high, how: how ?? '' });
  }
  return { name, unit, claimed, values };
}

// ---------------------------------------------------------------------------
// Sources: who is speaking, and what they have got right and wrong before
// ---------------------------------------------------------------------------

const FINDING_HEADER = ['Date', 'What happened', 'Kind', 'Claim', 'Proof'];

export function parseSource(source: string, file: string, problems: string[]): SourceFile | null {
  let parsed;
  try {
    parsed = parseFrontmatter(source, file);
  } catch (err) {
    if (err instanceof FrontmatterError) {
      problems.push(err.message);
      return null;
    }
    throw err;
  }
  const f = new Fields(parsed.data, file, problems);
  if (f.scalar('templateVersion') !== TEMPLATE_VERSION) problems.push(`${file}: templateVersion must be ${TEMPLATE_VERSION}`);
  if (f.scalar('claimKind') !== 'source') problems.push(`${file}: claimKind must be "source"`);
  const id = f.scalar('id');
  if (id !== path.basename(file, '.md') || !ID.test(id)) problems.push(`${file}: id "${id}" must be kebab-case and match the file name`);
  const name = f.scalar('name');
  f.rejectUnused('a source');

  const table = findTable(parseTables(parsed.body), FINDING_HEADER);
  if (!table) problems.push(`${file}: no Findings table with header | ${FINDING_HEADER.join(' | ')} |`);
  const findings: Finding[] = [];
  for (const [date = '', what = '', kind = '', claim = '', proof = ''] of table?.rows ?? []) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) problems.push(`${file}: finding date "${date}" must be YYYY-MM-DD`);
    if (!what || isPlaceholder(what)) problems.push(`${file}: a finding must say what happened`);
    if (!(FINDING_KINDS as readonly string[]).includes(kind)) problems.push(`${file}: finding kind "${kind}" must be ${FINDING_KINDS.join(' | ')}`);
    if (!/^https:\/\/\S+$/.test(proof)) problems.push(`${file}: every finding needs an https address as proof`);
    if (claim !== 'none' && !ID.test(claim)) problems.push(`${file}: finding claim "${claim}" must be a claim id or none`);
    findings.push({ date, what, kind: kind as Finding['kind'], claimId: claim === 'none' ? null : claim, proof });
  }
  // One lie reported twice is still one lie, so the same claim cannot be counted twice either.
  const cited = findings.flatMap((x) => x.claimId ?? []);
  if (new Set(cited).size !== cited.length) problems.push(`${file}: two findings name the same claim; one event is one row`);
  return { file, source, id, name, findings };
}

// ---------------------------------------------------------------------------
// Whole folder: data/claims, data/origins and data/sources
// ---------------------------------------------------------------------------

export interface DataFiles {
  dir: string;
  claims: Map<string, ClaimFile>;
  origins: Map<string, OriginFile>;
  sources: Map<string, SourceFile>;
  problems: string[];
}

function readDir(dir: string): { file: string; source: string }[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.md'))
    .sort()
    .map((name) => {
      const file = path.join(dir, name);
      return { file, source: fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') };
    });
}

export function readDataFiles(dir: string): DataFiles {
  const problems: string[] = [];
  const claims = new Map<string, ClaimFile>();
  const origins = new Map<string, OriginFile>();
  const claimDir = path.join(dir, 'claims');
  if (!fs.existsSync(claimDir)) problems.push(`${dir}: no claims/ folder`);
  for (const { file, source } of readDir(claimDir)) {
    const claim = parseClaim(source, file, problems);
    if (claim) claims.set(claim.id, claim);
  }
  for (const { file, source } of readDir(path.join(dir, 'origins'))) {
    const origin = parseOrigin(source, file, problems);
    if (origin) origins.set(origin.id, origin);
  }
  const sources = new Map<string, SourceFile>();
  for (const { file, source } of readDir(path.join(dir, 'sources'))) {
    const record = parseSource(source, file, problems);
    if (record) sources.set(record.id, record);
  }
  return { dir, claims, origins, sources, problems };
}
