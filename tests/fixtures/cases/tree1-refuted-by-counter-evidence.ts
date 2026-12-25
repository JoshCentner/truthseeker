import { baseLedger, makeOrigin, makeWarrant, type FixtureCase } from '../helpers.js';

/** One physical opposing cluster is enough once it has survived the counter-steelman. */
export const case_: FixtureCase = {
  kind: 'evaluate',
  id: 'tree1-refuted-by-counter-evidence',
  protocolClause: 'AGENT-PROTOCOL-v3.md Tree 1, Refuted: decisive contrary physical cluster that survived the counter-steelman',
  input: baseLedger({
    origins: [makeOrigin('o1')],
    warrants: [makeWarrant('o1', { startingGrade: 'physical_documentary' })],
    diagnosticityEntries: [{ lineOriginId: 'o1', against: 'claim', mark: 'inconsistent' }],
    counterAdversarialStatus: 'survived',
  }),
  expected: { band: 'refuted', tree: 'tree1_simple_factual' },
};
