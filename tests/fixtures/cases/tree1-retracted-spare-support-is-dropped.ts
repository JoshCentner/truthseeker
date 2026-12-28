import { baseLedger, makeOrigin, makeWarrant, type FixtureCase } from '../helpers.js';

/**
 * Three independent records support the claim and one is retracted. Two are
 * enough for Established, so the claim never depended on the third.
 */
export const case_: FixtureCase = {
  kind: 'evaluate',
  id: 'tree1-retracted-spare-support-is-dropped',
  protocolClause: 'AGENT-PROTOCOL-v3.md Tree 1, Refuted: load-bearing means the band would be lower without it',
  input: baseLedger({
    origins: [makeOrigin('gone', { retracted: true }), makeOrigin('for1'), makeOrigin('for2')],
    warrants: [makeWarrant('gone'), makeWarrant('for1'), makeWarrant('for2')],
    diagnosticityEntries: [
      { lineOriginId: 'gone', against: 'claim', mark: 'consistent' },
      { lineOriginId: 'for1', against: 'claim', mark: 'consistent' },
      { lineOriginId: 'for2', against: 'claim', mark: 'consistent' },
    ],
    adversarialStatus: 'survived',
  }),
  expected: { band: 'established', tree: 'tree1_simple_factual' },
};
