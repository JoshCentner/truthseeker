import type { LedgerInput, ConditionRef, WarrantGrade, EvidenceLine } from '../schema/ledger.js';
import { WARRANT_GRADE_ORDER } from '../schema/ledger.js';
import { normalize, type NormalizedLedger } from '../normalize/index.js';
import { bandRank } from '../schema/bandOrder.js';
import type { TreeResult } from './types.js';

export type { TreeResult } from './types.js';

function atLeast(grade: WarrantGrade, floor: WarrantGrade): boolean {
  return WARRANT_GRADE_ORDER.indexOf(grade) >= WARRANT_GRADE_ORDER.indexOf(floor);
}

const cond = (id: string, protocolClause: string): ConditionRef => ({ id, protocolClause });

interface SideStrength {
  clusterCount: number;
  bestGrade: WarrantGrade;
}

/**
 * Corroboration arithmetic over ONE side of the claim. A cluster counts on
 * whichever side its member lines fall: if one cluster somehow holds both a
 * supporting and an opposing line (possible only when the two share a
 * contamination-channel key) it counts on both, which is the conservative
 * reading — shared provenance should not let either side claim it exclusively.
 */
function strengthOf(lines: EvidenceLine[], normalized: NormalizedLedger): SideStrength {
  const clusterIds = new Set(lines.map((l) => l.clusterId).filter((id): id is string => id !== null));
  const bestGrade = normalized.clusters
    .filter((c) => clusterIds.has(c.id))
    .reduce<WarrantGrade>((acc, c) => (atLeast(c.grade, acc) ? c.grade : acc), 'assertion');
  return { clusterCount: clusterIds.size, bestGrade };
}

/** -1 / 0 / +1 for how `a` compares to `b`, by grade first, then cluster count. */
function compareSides(a: SideStrength, b: SideStrength): number {
  const ga = WARRANT_GRADE_ORDER.indexOf(a.bestGrade);
  const gb = WARRANT_GRADE_ORDER.indexOf(b.bestGrade);
  if (ga !== gb) return ga > gb ? 1 : -1;
  if (a.clusterCount !== b.clusterCount) return a.clusterCount > b.clusterCount ? 1 : -1;
  return 0;
}

/**
 * Protocol, Tree 1: retracted support is load-bearing when the claim's band would have been lower
 * without it. Everything retracted is taken away together: two withdrawn sources that could each
 * stand in for the other would otherwise both look unneeded.
 *
 * Only "lower" counts. Removing a source can raise a band, when it was the link that made two
 * others count as one, and a claim cannot fall because its evidence got stronger.
 */
function wasLoadBearing(input: LedgerInput, normalized: NormalizedLedger): boolean {
  const gone = new Set(normalized.retractedSupport);
  const bandOf = (ledger: LedgerInput) => bandRank(evaluateTree1(ledger, normalize(ledger)).band);
  const asIfStanding: LedgerInput = { ...input, origins: input.origins.map((o) => (gone.has(o.id) ? { ...o, retracted: false } : o)) };
  const asIfNeverFound: LedgerInput = {
    ...input,
    origins: input.origins.filter((o) => !gone.has(o.id)),
    warrants: input.warrants.filter((w) => !gone.has(w.originId)),
    diagnosticityEntries: input.diagnosticityEntries.filter((e) => !gone.has(e.lineOriginId)),
  };
  return bandOf(asIfNeverFound) < bandOf(asIfStanding);
}

/**
 * Tree 1 (simple factual claims). No model call anywhere in this path: every
 * branch is a fixed condition over the already-normalized ledger.
 *
 * Contract and evaluation order (the order matters):
 * specs/006-tree1-refutation-doubtful/contracts/tree1-decision-table.md
 *
 * Refuted has three routes: a retracted load-bearing origin; adversarial Failed
 * on the load-bearing evidence; or a decisive contrary physical_documentary
 * cluster that survived the counter-steelman. "Decisive" means at least the
 * supporting side's grade and not fewer clusters; an exact tie is Contested.
 *
 * Doubtful: a decisive physical counter that has not survived the
 * counter-steelman, nothing supporting with something against, contrary evidence
 * outweighing support, or a strong silence finding. One qualifier is reported,
 * in the order burden, weight, silence; all applicable capping clauses are kept.
 */
export function evaluateTree1(input: LedgerInput, normalized: NormalizedLedger): TreeResult {
  const met: ConditionRef[] = [];
  const capping: ConditionRef[] = [];
  const strongSilence = input.silenceFinding === 'strong';
  const noStrongSilence = !strongSilence;

  const refuted = (id: string, clause: string): TreeResult => ({
    band: 'refuted',
    qualifier: null,
    conditionsMet: [...met, cond(id, clause)],
    cappingConditions: [],
  });

  // A falsity finding takes priority over any burden finding.
  if (normalized.retractedSupport.length > 0) {
    if (wasLoadBearing(input, normalized)) {
      return refuted('T1-REFUTED', 'Tree 1: load-bearing origin retracted (the band was lower without it)');
    }
    met.push(cond('T1-RETRACTED-NOT-LOAD-BEARING', 'Step 2: retracted support dropped; the band was no lower without it'));
  }
  // Must stay above the Established and Probable gates.
  if (input.adversarialStatus === 'failed') {
    return refuted('T1-REFUTED-ADVERSARIAL', 'Tree 1: adversarial Failed on the load-bearing evidence');
  }

  const unsupported = (id: string, clause: string): TreeResult => ({
    band: 'unsupported',
    qualifier: null,
    conditionsMet: [...met, cond(id, clause)],
    cappingConditions: [],
  });

  if (normalized.survivingLines.length === 0) {
    return unsupported('T1-UNSUPPORTED', 'Tree 1: nothing survives normalization');
  }

  const diagnosticLines = normalized.survivingLines.filter((l) => !l.nonDiagnostic);

  if (diagnosticLines.length === 0) {
    return {
      band: 'contested',
      qualifier: 'insufficient_evidence',
      conditionsMet: [...met, cond('T1-ALL-NONDIAGNOSTIC', 'Tree 1: no diagnostic evidence survives (FR-023)')],
      cappingConditions: [cond('T1-CAP-NONDIAGNOSTIC', 'no line separates the claim from a live rival')],
    };
  }

  // Step 3: an interested party's testimony corroborates but never carries. So a
  // side resting on nothing else gives way to a side something else carries, and
  // the rule reads the same in both directions. With nothing carried against it,
  // it keeps its small weight: it survived, so the claim is not Unsupported.
  const linesMarked = (mark: 'consistent' | 'inconsistent'): EvidenceLine[] =>
    diagnosticLines.filter((l) => l.diagnosticity.claim === mark);
  const carried = (lines: EvidenceLine[]): boolean => lines.some((l) => !normalized.corroborationOnly.has(l.originId));
  const givesWay = (side: EvidenceLine[], other: EvidenceLine[]): boolean => side.length > 0 && !carried(side) && carried(other);
  const linesFor = linesMarked('consistent');
  const linesAgainst = linesMarked('inconsistent');
  const clause = (side: string): string =>
    `Step 3: everything ${side} the claim is testimony from an interested party, which cannot carry a side alone`;
  if (givesWay(linesFor, linesAgainst)) met.push(cond('T1-STAKE-ONLY-FOR', clause('for')));
  if (givesWay(linesAgainst, linesFor)) met.push(cond('T1-STAKE-ONLY-AGAINST', clause('against')));
  const support = strengthOf(givesWay(linesFor, linesAgainst) ? [] : linesFor, normalized);
  const counter = strengthOf(givesWay(linesAgainst, linesFor) ? [] : linesAgainst, normalized);
  const hasCounter = counter.clusterCount > 0;
  const noSupport = support.clusterCount === 0;
  const sides = compareSides(counter, support);

  if (!noSupport) {
    met.push(cond('T1-CLUSTER-COUNT', `FR-024: corroborating cluster count = ${support.clusterCount}`));
  }
  if (hasCounter) {
    met.push(
      cond(
        'T1-COUNTER-COUNT',
        `opposing cluster count = ${counter.clusterCount}, best opposing grade ${counter.bestGrade}`,
      ),
    );
  }

  // Must stay above the refutation check: an exact tie is a deadlock, not a refutation.
  if (hasCounter && !noSupport && sides === 0) {
    return {
      band: 'contested',
      qualifier: 'conflicting_evidence',
      conditionsMet: met,
      cappingConditions: [
        cond(
          'T1-CAP-CONFLICTING',
          'FR-034: opposing and supporting evidence match exactly on both grade and cluster count',
        ),
      ],
    };
  }

  const decisivePhysicalCounter =
    hasCounter &&
    counter.bestGrade === 'physical_documentary' &&
    atLeast(counter.bestGrade, support.bestGrade) &&
    counter.clusterCount >= support.clusterCount;

  if (decisivePhysicalCounter && input.counterAdversarialStatus === 'survived') {
    return refuted(
      'T1-REFUTED-COUNTER',
      `Tree 1: decisive contrary physical/re-testable cluster that survived the counter-steelman (${counter.clusterCount} opposing cluster(s))`,
    );
  }

  const outweighed = hasCounter && sides > 0;
  if ((hasCounter && noSupport) || outweighed || strongSilence) {
    const caps: ConditionRef[] = [];
    if (decisivePhysicalCounter) {
      caps.push(
        input.counterAdversarialStatus === 'failed'
          ? cond('T1-CAP-COUNTER-STEELMAN-FAILED', 'the contrary evidence did not survive the counter-steelman')
          : cond('T1-CAP-COUNTER-STEELMAN-UNTESTED', 'the counter-steelman was not performed on the contrary evidence'),
      );
    }
    if (hasCounter && noSupport) {
      caps.push(cond('T1-CAP-NO-SUPPORT', 'nothing supports the claim and surviving evidence points against it'));
    }
    if (outweighed) {
      caps.push(
        cond('T1-CAP-COUNTER-OUTWEIGHS', 'contrary diagnostic evidence outweighs support on grade or count'),
      );
    }
    if (strongSilence) {
      caps.push(cond('T1-CAP-SILENCE', 'unexplained strong silence finding'));
    }
    return {
      band: 'doubtful',
      qualifier:
        hasCounter && noSupport
          ? 'doubtful_no_surviving_support'
          : outweighed
            ? 'doubtful_outweighed'
            : 'doubtful_strong_silence',
      conditionsMet: [...met, cond('T1-DOUBTFUL', 'Tree 1: Doubtful')],
      cappingConditions: caps,
    };
  }

  // Lines survive and discriminate, but none bears on the claim either way.
  if (noSupport) {
    return unsupported('T1-UNSUPPORTED-NO-SUPPORT', 'no surviving diagnostic line is marked consistent with the claim');
  }

  if (hasCounter) {
    capping.push(cond('T1-CAP-COUNTER-PRESENT', 'surviving diagnostic evidence contradicts the claim'));
  }

  // FR-022/FR-023: sole support is a single post-dispute testimony cluster.
  if (support.clusterCount === 1 && support.bestGrade === 'testimony') {
    return {
      band: 'contested',
      qualifier: 'insufficient_evidence',
      conditionsMet: met,
      cappingConditions: [
        ...capping,
        cond('T1-CAP-SINGLE-TESTIMONY', 'sole support is one post-dispute testimony cluster'),
      ],
    };
  }

  const rivalUnrebutted = normalized.rivals.find((r) => !r.rebutted);
  if (rivalUnrebutted) {
    capping.push(cond('T1-CAP-UNREBUTTED-RIVAL', `rival ${rivalUnrebutted.id} is unrebutted`));
    if (rivalUnrebutted.plausibilityRelativeToClaim === 'more_plausible') {
      return {
        band: 'contested',
        qualifier: 'insufficient_evidence',
        conditionsMet: met,
        cappingConditions: capping,
      };
    }
  }

  const isExtraordinary = input.screens.priorPlausibility === 'extraordinary';
  const extraordinarySatisfied = input.extraordinaryClusterSurvivedAdversarialTesting === true;

  // FR-031 (clarified): EXTRAORDINARY gates both Probable and Established; the
  // qualifying cluster must have ITSELF survived adversarial testing.
  if (isExtraordinary && !extraordinarySatisfied) {
    capping.push(cond('T1-CAP-EXTRAORDINARY', 'EXTRAORDINARY: no cluster has itself survived adversarial testing'));
    return { band: 'contested', qualifier: 'insufficient_evidence', conditionsMet: met, cappingConditions: capping };
  }
  if (isExtraordinary) {
    met.push(cond('T1-EXTRAORDINARY-SATISFIED', 'EXTRAORDINARY: qualifying cluster survived adversarial testing'));
  }

  const establishedGradeFloor = atLeast(support.bestGrade, 'contemporaneous_record');
  const establishedClusterFloor = support.clusterCount >= 2;
  const establishedAdversarial = input.adversarialStatus === 'survived';
  const establishedRivalOk = !rivalUnrebutted;
  // A claim cannot be Established while surviving diagnostic evidence contradicts it.
  const establishedNoCounter = counter.clusterCount === 0;

  if (
    establishedGradeFloor &&
    establishedClusterFloor &&
    establishedRivalOk &&
    noStrongSilence &&
    establishedAdversarial &&
    establishedNoCounter
  ) {
    met.push(
      cond(
        'T1-ESTABLISHED',
        'FR-021: 2+ clusters, best >= contemporaneous_record, no unrebutted rival, no strong silence, adversarial survived, no surviving counter-evidence',
      ),
    );
    return { band: 'established', qualifier: null, conditionsMet: met, cappingConditions: [] };
  }

  // Probable: same shape, but adversarial Untested (or surviving counter-evidence) caps it here.
  const probableAdversarial = input.adversarialStatus === 'survived' || input.adversarialStatus === 'untested';
  if (establishedGradeFloor && establishedClusterFloor && establishedRivalOk && noStrongSilence && probableAdversarial) {
    if (input.adversarialStatus === 'untested') {
      capping.push(cond('T1-CAP-ADVERSARIAL-UNTESTED', 'adversarial status untested caps Established'));
    }
    met.push(cond('T1-PROBABLE', 'FR-021 shape met at Probable strength'));
    return { band: 'probable', qualifier: null, conditionsMet: met, cappingConditions: capping };
  }

  if (!establishedClusterFloor) {
    capping.push(cond('T1-CAP-CORROBORATION', 'FR-024: fewer than two independent corroborating clusters'));
  }
  if (!establishedGradeFloor) {
    capping.push(cond('T1-CAP-GRADE', 'best surviving corroborating grade below contemporaneous_record'));
  }
  return {
    band: 'contested',
    qualifier: 'insufficient_evidence',
    conditionsMet: met,
    cappingConditions: capping.length > 0 ? capping : [cond('T1-CAP-GENERIC', 'conditions for a higher band not met')],
  };
}
