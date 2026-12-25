import { baseLedger, makeOrigin, makeWarrant, type FixtureCase } from '../helpers.js';

/** Stronger opposition, short of the refutation bar. */
export const case_: FixtureCase = {
  kind: 'evaluate',
  id: 'tree1-doubtful-counter-outweighs',
  protocolClause: 'AGENT-PROTOCOL-v3.md Tree 1, Doubtful: contrary evidence outweighs support',
  input: baseLedger({
    origins: [makeOrigin('o1'), makeOrigin('o2'), makeOrigin('o3')],
    warrants: [makeWarrant('o1', { startingGrade: 'testimony' }), makeWarrant('o2', { startingGrade: 'contemporaneous_record' }), makeWarrant('o3', { startingGrade: 'contemporaneous_record' })],
    diagnosticityEntries: [{ lineOriginId: 'o1', against: 'claim', mark: 'consistent' }, { lineOriginId: 'o2', against: 'claim', mark: 'inconsistent' }, { lineOriginId: 'o3', against: 'claim', mark: 'inconsistent' }],
  }),
  expected: { band: 'doubtful', qualifier: 'doubtful_outweighed', tree: 'tree1_simple_factual' },
};
