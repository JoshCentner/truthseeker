import { baseLedger, makeOrigin, makeWarrant, type FixtureCase } from '../helpers.js';

/**
 * Same ledger as tree1-counter-evidence-blocks-established, except that the one
 * contrary line comes from a party that gains if it is believed. Its testimony
 * cannot carry the case against, so nothing stands between the claim and
 * Established.
 */
export const case_: FixtureCase = {
  kind: 'evaluate',
  id: 'tree1-interested-testimony-cannot-block-established',
  protocolClause: 'AGENT-PROTOCOL-v3.md Step 3, interested party: testimony has corroboration value only',
  input: baseLedger({
    origins: [makeOrigin('for1'), makeOrigin('for2'), makeOrigin('against1')],
    warrants: [
      makeWarrant('for1'),
      makeWarrant('for2'),
      makeWarrant('against1', { startingGrade: 'testimony', interestedParty: true }),
    ],
    diagnosticityEntries: [
      { lineOriginId: 'for1', against: 'claim', mark: 'consistent' },
      { lineOriginId: 'for2', against: 'claim', mark: 'consistent' },
      { lineOriginId: 'against1', against: 'claim', mark: 'inconsistent' },
    ],
    adversarialStatus: 'survived',
  }),
  expected: { band: 'established', tree: 'tree1_simple_factual' },
};
