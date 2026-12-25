import { baseLedger, makeOrigin, makeWarrant, type FixtureCase } from '../helpers.js';

/** Counter-steelman untested: never Refuted. */
export const case_: FixtureCase = {
  kind: 'evaluate',
  id: 'tree1-doubtful-physical-counter-untested',
  protocolClause: 'AGENT-PROTOCOL-v3.md Tree 1, Doubtful: decisive counter has not survived the counter-steelman',
  input: baseLedger({
    origins: [makeOrigin('o1')],
    warrants: [makeWarrant('o1', { startingGrade: 'physical_documentary' })],
    diagnosticityEntries: [{ lineOriginId: 'o1', against: 'claim', mark: 'inconsistent' }],
    counterAdversarialStatus: 'untested',
  }),
  expected: { band: 'doubtful', qualifier: 'doubtful_no_surviving_support', tree: 'tree1_simple_factual' },
};
