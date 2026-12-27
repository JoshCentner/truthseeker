import { baseLedger, makeOrigin, makeWarrant, type FixtureCase } from '../helpers.js';

/**
 * The mirror of tree1-interested-testimony-cannot-block-established: when the
 * only evidence FOR a claim is testimony from parties that gain by it, any
 * number of them leaves the claim unsupported.
 */
export const case_: FixtureCase = {
  kind: 'evaluate',
  id: 'tree1-interested-testimony-cannot-carry-support',
  protocolClause: 'AGENT-PROTOCOL-v3.md Step 3, interested party: testimony has corroboration value only',
  input: baseLedger({
    origins: [makeOrigin('for1'), makeOrigin('for2')],
    warrants: [
      makeWarrant('for1', { startingGrade: 'testimony', interestedParty: true }),
      makeWarrant('for2', { startingGrade: 'testimony', interestedParty: true }),
    ],
    diagnosticityEntries: [
      { lineOriginId: 'for1', against: 'claim', mark: 'consistent' },
      { lineOriginId: 'for2', against: 'claim', mark: 'consistent' },
    ],
    adversarialStatus: 'survived',
  }),
  expected: { band: 'unsupported', tree: 'tree1_simple_factual' },
};
