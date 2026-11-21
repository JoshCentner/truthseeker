/**
 * Core typed schema for the GroundTruth rule engine.
 *
 * LedgerInput and Verdict are deliberately disjoint interfaces (research.md §3):
 * no field appears in both, so a caller cannot pre-populate a computed field by
 * accident, and the engine never needs to read a computed field as if it were
 * input. See FR-003.
 */

// ---------------------------------------------------------------------------
// Shared enums (data-model.md "Shared enums")
// ---------------------------------------------------------------------------

export type WarrantGrade =
  | 'assertion'
  | 'testimony'
  | 'contemporaneous_record'
  | 'physical_documentary';

/** Ordered weakest-to-strongest. Used to compare grades without inventing a numeric score. */
export const WARRANT_GRADE_ORDER: readonly WarrantGrade[] = [
  'assertion',
  'testimony',
  'contemporaneous_record',
  'physical_documentary',
];

export type ReliabilityGrade = 'fabricator' | 'poor' | 'mixed' | 'reliable' | 'not_rated';

export type ContaminationChannel = 'data' | 'method' | 'institution' | 'motive';

export type DiagnosticMark = 'consistent' | 'inconsistent' | 'not_applicable';

/**
 * The outcome of the steelman AGAINST the claim, applied to the claim-supporting
 * lead evidence. Protocol Step 7's three outputs.
 *
 * `failed` MAY be set only on a cited, retrievable record of a real-world serious
 * attempt in which the lead evidence did not hold up — a failed replication, an
 * adverse regulatory or court finding, a published adversarial review. That record
 * must itself be an origin in the same ledger. A model's own reasoning may NEVER
 * set it, however decisive the weakness it finds: Principle II says training memory
 * "MAY generate hypotheses and rival explanations; it MUST NOT serve as evidence."
 * A weakness with no citation behind it is `untested` plus a trace finding.
 *
 * The engine cannot enforce that constraint — it cannot tell which origin is the
 * attempt — so it lives in the pipeline (`src-pipeline/adversarial.ts`) and as this
 * precondition. 006's FR-020a/FR-020b.
 */
export type AdversarialStatus = 'survived' | 'failed' | 'untested';

/**
 * The outcome of the counter-steelman — the strongest case FOR the claim against
 * the contrary evidence. The mirror of `AdversarialStatus`, and deliberately a
 * distinct type despite identical members: the two describe different findings
 * about different evidence, and a future divergence should not require splitting a
 * shared type under pressure.
 *
 * Consumed only by Tree 1's Refuted and Doubtful paths (FR-018). It can never
 * raise a band.
 *
 * `survived` is what permits Refuted from counter-evidence; `failed` and `untested`
 * both cap at Doubtful. The asymmetry is deliberate: refuting a claim is the most
 * consequential output the protocol produces, and contrary evidence that has not
 * been attacked has not earned it.
 */
export type CounterAdversarialStatus = 'survived' | 'failed' | 'untested';

export type ClaimType = 'simple_factual' | 'causal' | 'predictive' | 'complex_system';

export type Band =
  | 'established'
  | 'probable'
  | 'contested'
  | 'doubtful'
  | 'unsupported'
  | 'refuted'
  | 'unresolvable'
  | 'unfalsifiable';

/**
 * Mandatory on Contested and, from engine 0.3.0, on Doubtful too.
 *
 * The Doubtful qualifiers exist because the bands mix two axes: an evidential one
 * (what the surviving evidence says) and a burden one (whether anything survives in
 * the claim's favour at all). A claim with no surviving support AND surviving
 * contrary evidence sits on both, and naming only one band throws away a fact the
 * reader needs. Carrying the burden state as a qualifier keeps the band itself on
 * the evidential axis — the same thing Contested's qualifiers already do.
 *
 * Precedence where more than one applies: burden, then weight, then silence. See
 * `src/trees/tree1-simple-factual.ts`.
 */
export type Qualifier =
  | 'insufficient_evidence'
  | 'conflicting_evidence'
  | 'doubtful_no_surviving_support'
  | 'doubtful_outweighed'
  | 'doubtful_strong_silence';

/** The three Doubtful qualifiers, for the verdict-assembly invariant (FR-011a). */
export const DOUBTFUL_QUALIFIERS: readonly Qualifier[] = [
  'doubtful_no_surviving_support',
  'doubtful_outweighed',
  'doubtful_strong_silence',
];

/** The two Contested qualifiers, for the same invariant. */
export const CONTESTED_QUALIFIERS: readonly Qualifier[] = ['insufficient_evidence', 'conflicting_evidence'];

export type TreeId =
  | 'tree1_simple_factual'
  | 'tree2_causal'
  | 'tree3_predictive'
  | 'tree4_complex_system'
  | 'aggregation'
  | 'screen';

// ---------------------------------------------------------------------------
// Origin / Warrant / Evidence Line / Cluster / Rival (data-model.md)
// ---------------------------------------------------------------------------

export interface Origin {
  id: string;
  retrievalStatus: 'retrieved' | 'could_not_retrieve';
  retracted: boolean;
  correctedFormOfId: string | null;
}

export interface FiredTrigger {
  direction: 'upgrade' | 'downgrade';
  /** MUST be non-empty; the engine rejects any trigger without one (FR-012). */
  mechanism: string;
}

export interface Warrant {
  originId: string;
  startingGrade: WarrantGrade;
  firedTriggers: FiredTrigger[];
  interestedParty: boolean;
  /** Only meaningful when startingGrade === 'contemporaneous_record' && interestedParty. */
  partyControlledCreationAfterStakesVisible: boolean;
  sourceReliabilityGrade: ReliabilityGrade;
  /**
   * Identifiers used to detect shared contamination channels (FR-016). Two
   * lines share a channel when both carry the same non-null key for it. Not
   * called out as a separate field in data-model.md's prose table, but
   * required to make clustering computable — added here during
   * implementation; data-model.md is updated to match.
   */
  channelKeys: {
    data: string | null;
    method: string | null;
    institution: string | null;
    motive: string | null;
  };
}

/** Warrant plus its engine-computed final grade. Internal to normalization. */
export interface GradedWarrant extends Warrant {
  finalGrade: WarrantGrade;
}

export interface EvidenceLine {
  originId: string;
  finalGrade: WarrantGrade;
  survives: boolean;
  diagnosticity: {
    claim: DiagnosticMark;
    rivals: Record<string, DiagnosticMark>;
  };
  nonDiagnostic: boolean;
  clusterId: string | null;
}

export interface Cluster {
  id: string;
  memberLineIds: string[];
  sharedChannels: ContaminationChannel[];
  grade: WarrantGrade;
}

export interface Rival {
  id: string;
  description: string;
  rebutted: boolean;
  plausibilityRelativeToClaim: 'more_plausible' | 'less_or_equally_plausible';
}

export interface DiagnosticityEntry {
  lineOriginId: string;
  against: 'claim' | { rivalId: string };
  mark: DiagnosticMark;
}

// ---------------------------------------------------------------------------
// Per-tree extension blocks (data-model.md)
// ---------------------------------------------------------------------------

export interface Tree2Extension {
  underlyingFactualBand: Band;
  temporalityFinding: 'established' | 'absent';
  discriminatingCriterionMet: boolean;
  supportiveCriteriaCount: number;
}

export interface Tree3Extension {
  meetsEstablishedShapedConditions: boolean;
}

export type Tree4Extension =
  | { decomposable: true; subClaimIds: string[] }
  | { decomposable: false; whyNoHonestBand: string; evidenceThatWouldChangeIt: string };

// ---------------------------------------------------------------------------
// LedgerInput — everything a caller supplies for a single-claim evaluation
// ---------------------------------------------------------------------------

export interface LedgerInput {
  schemaVersion: string;
  claimRestatement: string;
  classification: {
    primary: ClaimType;
    confidence: 'high' | 'low';
    alternative?: ClaimType;
  };
  screens: {
    falsifiability: 'pass' | 'fired';
    priorPlausibility: 'ordinary' | 'extraordinary';
  };
  origins: Origin[];
  warrants: Warrant[];
  rivals: Rival[];
  diagnosticityEntries: DiagnosticityEntry[];
  adversarialStatus: AdversarialStatus;
  /**
   * The counter-steelman's outcome. Required, never optional: a ledger that omits
   * it is refused by name rather than defaulted, because a default of 'untested'
   * would silently compute a band from a field nobody populated (FR-004). The
   * migration supplies the value for records written before the field existed; the
   * reader never does.
   *
   * Placed here, immediately after its mirror, so the two read adjacently.
   */
  counterAdversarialStatus: CounterAdversarialStatus;
  silenceFinding: 'none' | 'weak' | 'strong';
  steelman: { performed: boolean; revisionOccurred: boolean };
  /** null unless screens.priorPlausibility === 'extraordinary' (FR-031). */
  extraordinaryClusterSurvivedAdversarialTesting: boolean | null;
  treeExtension: Tree2Extension | Tree3Extension | Tree4Extension | null;
}

// ---------------------------------------------------------------------------
// CompoundInput — separate entry point for aggregation (User Story 5)
// ---------------------------------------------------------------------------

export interface CompoundSubClaim {
  id: string;
  band: Band;
  edgeType: 'load_bearing' | 'supplementary';
}

export interface CompoundInput {
  subClaims: CompoundSubClaim[];
  /** Used only for cycle detection (FR-040). */
  edges: { from: string; to: string }[];
}

// ---------------------------------------------------------------------------
// Verdict — the engine's sole output shape
// ---------------------------------------------------------------------------

export interface ConditionRef {
  id: string;
  protocolClause: string;
}

export interface Verdict {
  band: Band | null;
  qualifier: Qualifier | null;
  tree: TreeId | null;
  conditionsMet: ConditionRef[];
  cappingConditions: ConditionRef[];
  engineVersion: string;
  schemaVersion: string;
  dependenceMap: { clusterId: string; channels: ContaminationChannel[]; memberLineIds: string[] }[] | null;
  residue: string | null;
  movedBy: string | null;
  /** Non-null iff the engine refused to emit a band (FR-008). */
  refusalReason: string | null;
}
