import { baseLedger, makeOrigin, makeWarrant, type FixtureCase } from '../helpers.js';

/** Strong silence reaches Doubtful even with support. */
export const case_: FixtureCase = {
  kind: 'evaluate',
  id: 'tree1-doubtful-strong-silence',
  protocolClause: 'AGENT-PROTOCOL-v3.md Tree 1, Doubtful: unexplained strong silence',
  input: baseLedger({
    origins: [makeOrigin('o1'), makeOrigin('o2')],
    warrants: [makeWarrant('o1', { startingGrade: 'contemporaneous_record' }), makeWarrant('o2', { startingGrade: 'contemporaneous_record' })],
    diagnosticityEntries: [{ lineOriginId: 'o1', against: 'claim', mark: 'consistent' }, { lineOriginId: 'o2', against: 'claim', mark: 'consistent' }],
    silenceFinding: 'strong',
  }),
  expected: { band: 'doubtful', qualifier: 'doubtful_strong_silence', tree: 'tree1_simple_factual' },
};
