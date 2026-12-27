import { baseLedger, makeOrigin, makeWarrant, type FixtureCase } from '../helpers.js';

/**
 * The mirror of tree1-interested-testimony-cannot-block-established: here the
 * party with a stake is the one speaking FOR the claim, against one disinterested
 * testimony line. Its word gives way, so nothing is left in support.
 */
export const case_: FixtureCase = {
  kind: 'evaluate',
  id: 'tree1-interested-testimony-for-gives-way',
  protocolClause: 'AGENT-PROTOCOL-v3.md Step 3, interested party: testimony has corroboration value only',
  input: baseLedger({
    origins: [makeOrigin('for1'), makeOrigin('against1')],
    warrants: [
      makeWarrant('for1', { startingGrade: 'testimony', interestedParty: true }),
      makeWarrant('against1', { startingGrade: 'testimony' }),
    ],
    diagnosticityEntries: [
      { lineOriginId: 'for1', against: 'claim', mark: 'consistent' },
      { lineOriginId: 'against1', against: 'claim', mark: 'inconsistent' },
    ],
    adversarialStatus: 'untested',
  }),
  expected: { band: 'doubtful', tree: 'tree1_simple_factual' },
};
