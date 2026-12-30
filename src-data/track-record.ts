import type { Band } from '../src/schema/ledger.js';
import type { SourceFile, Finding, TemplateReliability } from './files.js';

/**
 * How far a source's own word can be relied on, worked out from what it has got right and wrong
 * (protocol Step 3, source reliability; ADR 0006). Pure: findings and bands in, a grade out.
 *
 * Trust wears away one proven lie at a time. After the first, its word counts for nothing. After the
 * second, neither do records only it could have made. Being right again does not undo a lie. "Two" is
 * the only number used, and it means what it means elsewhere in the method: one is an event, two is a
 * pattern.
 */
export interface TrackRecord {
  source: SourceFile;
  grade: TemplateReliability;
  findings: (Finding & { counts: boolean })[];
}

/** Praise and blame need the same proof: a checked claim. A correction is the source's own admission. */
const counts = (f: Finding, bandOf: (claimId: string) => Band | null | undefined): boolean => {
  if (f.kind === 'corrected') return true;
  const band = f.claimId ? bandOf(f.claimId) : null;
  return band === 'established' || band === 'probable';
};

export function trackRecordOf(source: SourceFile, bandOf: (claimId: string) => Band | null | undefined): TrackRecord {
  const findings = source.findings.map((f) => ({ ...f, counts: counts(f, bandOf) }));
  const n = (kind: Finding['kind']) => findings.filter((f) => f.counts && f.kind === kind).length;
  const grade: TemplateReliability =
    n('lied') >= 2 ? 'fabricator'
    : n('lied') === 1 || n('not corrected') >= 2 ? 'poor'
    : n('not corrected') === 1 || n('corrected') > 0 ? 'mixed'
    : n('held up') >= 2 ? 'strong'
    : 'unknown';
  return { source, grade, findings };
}
