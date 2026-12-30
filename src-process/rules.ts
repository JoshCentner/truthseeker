/**
 * The method's rules, one entry each, for two readers: the site shows them, and
 * tests/suite/protocol-rules.test.ts must hold a test of each one from both sides (check 5, ADR 0003).
 * A rule that treats the two sides differently says so here, in `uneven`, where visitors see it.
 */
export interface Rule {
  id: string;
  /** Where the method states it: AGENT-PROTOCOL-v3.md. */
  source: string;
  say: string;
  /** Why the rule is not the same for and against, when it is not. */
  uneven?: string;
}

export const RULES = [
  { id: 'say-so', source: 'Step 3, zero-weight rule', say: 'A bare say-so counts for nothing, however many people repeat it.' },
  { id: 'unopened', source: 'Step 2, provenance', say: 'A source nobody could open counts for nothing.' },
  { id: 'stake', source: 'Step 3, interested party', say: 'Someone with a stake in the answer can’t hold up a side on their word alone.' },
  { id: 'track-record', source: 'Step 3, source reliability', say: 'After one proven lie, a source’s word counts for nothing. After two, neither do records only it could have made. Evidence anyone can check still counts.' },
  { id: 'copies', source: 'Step 4, independence', say: 'Sources that share a root count once.' },
  { id: 'kind', source: 'Step 3, warrant hierarchy', say: 'Stories people tell can’t settle it. It takes a record, or something anyone can redo.' },
  { id: 'attacked', source: 'Step 7 and Counter-steelman', say: 'The top and bottom answers need evidence that held up when someone tried to break it.' },
  { id: 'nothing-left', source: 'Bands, Unsupported', say: '“Unsupported” means nothing is left on either side. If something points against it, we say so.' },
  {
    id: 'fits-both', source: 'Step 6, diagnosticity', say: 'A clue that fits another explanation just as well doesn’t count for the claim.',
    uneven: 'It only applies to clues for a claim. A clue against it doesn’t have to say which other explanation is right.',
  },
  {
    id: 'missing', source: 'Step 5, silence check', say: 'If something should have left strong traces and there are none, that counts against it.',
    uneven: 'Missing traces can only count against a claim. The person making the claim has to back it up.',
  },
  {
    id: 'two-roots', source: 'Tree 1', say: 'The top answer needs at least two sources that don’t share a root.',
    uneven: 'Calling something false can take one source. But it has to be the strongest kind, at least match everything on the other side, and have held up when attacked.',
  },
  {
    id: 'withdrawn', source: 'Step 2, retracted origins', say: 'A withdrawn source is dropped. If the answer needed it, the claim falls.',
    uneven: 'Only a source for the claim can bring it down this way. If a source against it is withdrawn, we judge the claim on what’s left. The person making the claim has to back it up.',
  },
] as const satisfies readonly Rule[];
export type RuleId = (typeof RULES)[number]['id'];
