import { baseLedger, makeOrigin, makeWarrant, type FixtureCase } from '../helpers.js';

/**
 * Two independent records support the claim and one is retracted. Established
 * needed both, so the retracted one was load-bearing.
 */
export const case_: FixtureCase = {
  kind: 'evaluate',
  id: 'tree1-retracted-needed-support-refutes',
  protocolClause: 'AGENT-PROTOCOL-v3.md Tree 1, Refuted: load-bearing means the band would be lower without it',
  input: baseLedger({
    origins: [makeOrigin('gone', { retracted: true }), makeOrigin('for1')],
    warrants: [makeWarrant('gone'), makeWarrant('for1')],
    diagnosticityEntries: [
      { lineOriginId: 'gone', against: 'claim', mark: 'consistent' },
      { lineOriginId: 'for1', against: 'claim', mark: 'consistent' },
    ],
    adversarialStatus: 'survived',
  }),
  expected: { band: 'refuted', tree: 'tree1_simple_factual' },
};
