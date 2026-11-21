import type { Band } from './ledger.js';

/**
 * Ordinal used ONLY for "pick the lower/minimum band" comparisons (FR-030's
 * dual-tree routing, FR-035's minimum-of-load-bearing aggregation). Weakest first.
 *
 * WHAT IS PROTOCOL AND WHAT IS OURS. The protocol's Bands section does order its
 * six bands — Established, Probable, Contested, Doubtful, Unsupported, Refuted —
 * and that order is reproduced here. It does NOT place the two non-band verdicts
 * on that scale at all: Unfalsifiable is a statement about the claim's structure
 * and Unresolvable about the domain, and neither is a confidence finding. Pinning
 * those two at the bottom is our local convention, chosen so a load-bearing
 * sub-claim that cannot be banded drags a compound claim down rather than up.
 *
 * An earlier version of this comment said the protocol defined no ordering at all.
 * That was the reading under which Doubtful sat ABOVE Contested here, which made a
 * compound claim with one Doubtful and one Contested load-bearing sub-claim
 * aggregate to Contested — understating the finding. Corrected in engine 0.3.0
 * (006, FR-038): Doubtful is "more likely false than not", a substantive negative
 * finding, and ranks below Contested, which is the absence of a resolution.
 */
export const BAND_ORDER_WEAKEST_FIRST: Band[] = [
  'unfalsifiable',
  'unresolvable',
  'refuted',
  'unsupported',
  'doubtful',
  'contested',
  'probable',
  'established',
];

export function bandRank(band: Band | null): number {
  if (band === null) return -1;
  return BAND_ORDER_WEAKEST_FIRST.indexOf(band);
}

export function lowerBand(a: Band, b: Band): Band {
  return bandRank(a) <= bandRank(b) ? a : b;
}

export function stepDownBand(band: Band): Band {
  const i = BAND_ORDER_WEAKEST_FIRST.indexOf(band);
  if (i <= 0) return band;
  return BAND_ORDER_WEAKEST_FIRST[i - 1] as Band;
}
