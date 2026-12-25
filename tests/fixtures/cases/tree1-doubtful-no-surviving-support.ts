import { baseLedger, makeOrigin, makeWarrant, type FixtureCase } from '../helpers.js';

/** Something survives and points against, so this is not Unsupported. */
export const case_: FixtureCase = {
  kind: 'evaluate',
  id: 'tree1-doubtful-no-surviving-support',
  protocolClause: 'AGENT-PROTOCOL-v3.md Tree 1, Doubtful: nothing supports, evidence points against',
  input: baseLedger({
    origins: [makeOrigin('o1')],
    warrants: [makeWarrant('o1', { startingGrade: 'contemporaneous_record' })],
    diagnosticityEntries: [{ lineOriginId: 'o1', against: 'claim', mark: 'inconsistent' }],
  }),
  expected: { band: 'doubtful', qualifier: 'doubtful_no_surviving_support', tree: 'tree1_simple_factual' },
};
