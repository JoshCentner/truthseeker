import { baseLedger, makeOrigin, makeWarrant, type FixtureCase } from '../helpers.js';

/**
 * Three records, two retracted. Either alone could be spared, but not both, so
 * they are taken away together and the claim falls.
 */
export const case_: FixtureCase = {
  kind: 'evaluate',
  id: 'tree1-retracted-together-refutes',
  protocolClause: 'AGENT-PROTOCOL-v3.md Tree 1, Refuted: load-bearing means the band would be lower without it',
  input: baseLedger({
    origins: [makeOrigin('gone1', { retracted: true }), makeOrigin('gone2', { retracted: true }), makeOrigin('for1')],
    warrants: [makeWarrant('gone1'), makeWarrant('gone2'), makeWarrant('for1')],
    diagnosticityEntries: [
      { lineOriginId: 'gone1', against: 'claim', mark: 'consistent' },
      { lineOriginId: 'gone2', against: 'claim', mark: 'consistent' },
      { lineOriginId: 'for1', against: 'claim', mark: 'consistent' },
    ],
    adversarialStatus: 'survived',
  }),
  expected: { band: 'refuted', tree: 'tree1_simple_factual' },
};
