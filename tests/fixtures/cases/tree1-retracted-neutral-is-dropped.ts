import { baseLedger, makeOrigin, makeWarrant, type FixtureCase } from '../helpers.js';

/**
 * A retracted origin that never bore on the claim either way cannot sink it.
 */
export const case_: FixtureCase = {
  kind: 'evaluate',
  id: 'tree1-retracted-neutral-is-dropped',
  protocolClause: 'AGENT-PROTOCOL-v3.md Step 2: a retracted origin scores zero and its line is removed',
  input: baseLedger({
    origins: [makeOrigin('for1'), makeOrigin('for2'), makeOrigin('gone', { retracted: true })],
    warrants: [makeWarrant('for1'), makeWarrant('for2'), makeWarrant('gone', { startingGrade: 'physical_documentary' })],
    diagnosticityEntries: [
      { lineOriginId: 'for1', against: 'claim', mark: 'consistent' },
      { lineOriginId: 'for2', against: 'claim', mark: 'consistent' },
      { lineOriginId: 'gone', against: 'claim', mark: 'not_applicable' },
    ],
    adversarialStatus: 'survived',
  }),
  expected: { band: 'established', tree: 'tree1_simple_factual' },
};
