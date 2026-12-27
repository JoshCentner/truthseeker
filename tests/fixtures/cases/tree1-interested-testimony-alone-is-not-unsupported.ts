import { baseLedger, makeOrigin, makeWarrant, type FixtureCase } from '../helpers.js';

/**
 * Only an interested party speaks, and it speaks against the claim. Its testimony
 * survived, so by the band definitions the claim is Doubtful (no surviving
 * support), not Unsupported, which needs nothing to survive on either side.
 */
export const case_: FixtureCase = {
  kind: 'evaluate',
  id: 'tree1-interested-testimony-alone-is-not-unsupported',
  protocolClause: 'AGENT-PROTOCOL-v3.md Bands, Unsupported: nothing survives at any weight, on either side',
  input: baseLedger({
    origins: [makeOrigin('against1')],
    warrants: [
      makeWarrant('against1', { startingGrade: 'testimony', interestedParty: true }),
    ],
    diagnosticityEntries: [
      { lineOriginId: 'against1', against: 'claim', mark: 'inconsistent' },
    ],
    adversarialStatus: 'untested',
  }),
  expected: { band: 'doubtful', tree: 'tree1_simple_factual' },
};
