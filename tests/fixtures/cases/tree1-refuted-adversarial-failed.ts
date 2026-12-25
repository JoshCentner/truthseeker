import { baseLedger, makeOrigin, makeWarrant, type FixtureCase } from '../helpers.js';

/** A failed real-world test overrides support that would otherwise establish. */
export const case_: FixtureCase = {
  kind: 'evaluate',
  id: 'tree1-refuted-adversarial-failed',
  protocolClause: 'AGENT-PROTOCOL-v3.md Tree 1, Refuted: adversarial Failed on the load-bearing evidence',
  input: baseLedger({
    origins: [makeOrigin('o1'), makeOrigin('o2')],
    warrants: [makeWarrant('o1', { startingGrade: 'physical_documentary' }), makeWarrant('o2', { startingGrade: 'physical_documentary' })],
    diagnosticityEntries: [{ lineOriginId: 'o1', against: 'claim', mark: 'consistent' }, { lineOriginId: 'o2', against: 'claim', mark: 'consistent' }],
    adversarialStatus: 'failed',
  }),
  expected: { band: 'refuted', tree: 'tree1_simple_factual' },
};
