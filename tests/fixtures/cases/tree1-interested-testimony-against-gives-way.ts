import { baseLedger, makeOrigin, makeWarrant, type FixtureCase } from '../helpers.js';

/**
 * The other half of the pair with tree1-interested-testimony-for-gives-way: same
 * two lines, stake on the other side. The contrary line gives way, leaving one
 * testimony line in support, which is too thin for more than Contested.
 */
export const case_: FixtureCase = {
  kind: 'evaluate',
  id: 'tree1-interested-testimony-against-gives-way',
  protocolClause: 'AGENT-PROTOCOL-v3.md Step 3, interested party: testimony has corroboration value only',
  input: baseLedger({
    origins: [makeOrigin('for1'), makeOrigin('against1')],
    warrants: [
      makeWarrant('for1', { startingGrade: 'testimony' }),
      makeWarrant('against1', { startingGrade: 'testimony', interestedParty: true }),
    ],
    diagnosticityEntries: [
      { lineOriginId: 'for1', against: 'claim', mark: 'consistent' },
      { lineOriginId: 'against1', against: 'claim', mark: 'inconsistent' },
    ],
    adversarialStatus: 'untested',
  }),
  expected: { band: 'contested', tree: 'tree1_simple_factual' },
};
