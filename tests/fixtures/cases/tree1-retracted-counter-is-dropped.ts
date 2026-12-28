import { baseLedger, makeOrigin, makeWarrant, type FixtureCase } from '../helpers.js';

/**
 * The strongest evidence AGAINST the claim is retracted. It is dropped, and the
 * claim is judged on what is left: two independent records for it. Before engine
 * 0.6.0 this came out Refuted, as if losing contrary evidence proved it right.
 */
export const case_: FixtureCase = {
  kind: 'evaluate',
  id: 'tree1-retracted-counter-is-dropped',
  protocolClause: 'AGENT-PROTOCOL-v3.md Step 2: a retracted origin scores zero and its line is removed',
  input: baseLedger({
    origins: [makeOrigin('for1'), makeOrigin('for2'), makeOrigin('gone', { retracted: true })],
    warrants: [makeWarrant('for1'), makeWarrant('for2'), makeWarrant('gone', { startingGrade: 'physical_documentary' })],
    diagnosticityEntries: [
      { lineOriginId: 'for1', against: 'claim', mark: 'consistent' },
      { lineOriginId: 'for2', against: 'claim', mark: 'consistent' },
      { lineOriginId: 'gone', against: 'claim', mark: 'inconsistent' },
    ],
    adversarialStatus: 'survived',
  }),
  expected: { band: 'established', tree: 'tree1_simple_factual' },
};
