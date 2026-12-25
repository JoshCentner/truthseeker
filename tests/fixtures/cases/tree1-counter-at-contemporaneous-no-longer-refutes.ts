import { baseLedger, makeOrigin, makeWarrant, type FixtureCase } from '../helpers.js';

/** The withdrawn two-cluster bar no longer refutes. */
export const case_: FixtureCase = {
  kind: 'evaluate',
  id: 'tree1-counter-at-contemporaneous-no-longer-refutes',
  protocolClause: 'AGENT-PROTOCOL-v3.md Tree 1, Refuted requires a physical cluster',
  input: baseLedger({
    origins: [makeOrigin('o1'), makeOrigin('o2')],
    warrants: [makeWarrant('o1', { startingGrade: 'contemporaneous_record' }), makeWarrant('o2', { startingGrade: 'contemporaneous_record' })],
    diagnosticityEntries: [{ lineOriginId: 'o1', against: 'claim', mark: 'inconsistent' }, { lineOriginId: 'o2', against: 'claim', mark: 'inconsistent' }],
    counterAdversarialStatus: 'survived',
  }),
  expected: { band: 'doubtful', qualifier: 'doubtful_no_surviving_support', tree: 'tree1_simple_factual' },
};
