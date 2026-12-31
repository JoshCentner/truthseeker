/**
 * The process, as one list. The pipeline can only run a step that is on it (log.ts refuses any
 * other), and the site's process page is drawn from it, so what the site says happens and what
 * happens cannot drift apart. Adding a step means adding it here first.
 *
 * `say`, `takes`, `gives` and `limit` are read by visitors: plain words, no version numbers.
 */

/** Who does the work. `rule` is code: same input, same output, every time. */
export type Worker = 'rule' | 'ai';

/**
 * Named in plain words on the owner's direction, 2026-12-31. In the method and the code these are
 * provenance, warrant and trust; a visitor never needs those words.
 */
export const PILLARS = {
  ask: { name: 'Before we start', question: 'What is being claimed?' },
  provenance: { name: 'Where it came from', question: 'Where did it come from?' },
  warrant: { name: 'How strong it is', question: 'How strong is the evidence?' },
  trust: { name: 'Who said it', question: 'Can we trust who said it?' },
  answer: { name: 'The answer', question: 'What do the rules say?' },
} as const;
export type Pillar = keyof typeof PILLARS;

export interface Step {
  id: string;
  pillar: Pillar;
  worker: Worker;
  name: string;
  /** What it does, in a sentence. */
  say: string;
  takes: string;
  gives: string;
  /** What decides whether it runs. Always a rule, even when the step itself is AI. */
  when: string;
  /** Where it can go wrong, said plainly. */
  limit: string;
  built: boolean;
  /** The file that does it, from the repository root. */
  code: string;
}

export const STEPS = [
  {
    id: 'harm-gate', pillar: 'ask', worker: 'ai', name: 'Is it fair to check?',
    say: 'Turns away claims about private people, and claims nothing could ever test.',
    takes: 'The claim', gives: 'Carry on, stop, or ask a person', when: 'Always first, before anything is searched.',
    limit: 'An AI can misjudge who counts as private, so unclear cases go to a person.',
    built: true, code: 'src-pipeline/harm-gate.ts',
  },
  {
    id: 'classify', pillar: 'ask', worker: 'ai', name: 'What kind of claim is it?',
    say: 'A plain fact, a cause, a prediction, or something too tangled for one answer.',
    takes: 'The claim', gives: 'The kind of claim, which picks the rules', when: 'Always, once a claim is let in.',
    limit: 'Only plain facts go through every step automatically today. The others stop here with a cautious answer.',
    built: true, code: 'src-pipeline/classify.ts',
  },
  {
    id: 'decompose', pillar: 'ask', worker: 'ai', name: 'Split it into smaller claims',
    say: 'A big claim often hides several small ones, and each needs its own answer.',
    takes: 'The claim', gives: 'A tree of smaller claims for a person to keep, edit or drop', when: 'When someone asks to see the parts first.',
    limit: 'The parts are only a suggestion. Each one still has to be checked by itself.',
    built: true, code: 'src-pipeline/decompose.ts',
  },
  {
    id: 'search', pillar: 'provenance', worker: 'ai', name: 'Look for sources',
    say: 'Searches the live web for anything that bears on the claim, for or against.',
    takes: 'The claim', gives: 'A list of web addresses', when: 'For plain facts. It stops at two separate sites, or three searches that find nothing new.',
    limit: 'It can miss a source. Nothing it remembers counts, only pages it can open.',
    built: true, code: 'src-pipeline/search.ts',
  },
  {
    id: 'source-gate', pillar: 'provenance', worker: 'rule', name: 'Go to the original',
    say: 'Drops pages that only repeat others, like encyclopedias and news collectors.',
    takes: 'The web addresses', gives: 'The ones worth opening, and why the rest were dropped', when: 'After every search.',
    limit: 'It works from a short list of known sites. It does not yet follow a copy back to its original.',
    built: true, code: 'src-pipeline/source-policy.ts',
  },
  {
    id: 'retrieve', pillar: 'provenance', worker: 'rule', name: 'Open every page',
    say: 'Fetches each page and takes its fingerprint, so anyone can tell if it changes later.',
    takes: 'The web addresses', gives: 'The page, the time, and a fingerprint', when: 'For every source that passed.',
    limit: 'Some sites refuse to be opened. A page nobody could open counts for nothing.',
    built: true, code: 'src-pipeline/retrieve.ts',
  },
  {
    id: 'grade', pillar: 'warrant', worker: 'ai', name: 'Grade what it rests on',
    say: 'Is it something anyone can redo, a record, someone’s account, or just a say-so?',
    takes: 'One page, without the claim', gives: 'A grade, any faults, and whether the source has a stake',
    when: 'For every page that opened.',
    limit: 'It is an AI’s judgement. It is not told what is being checked, so it can’t go easy on one side.',
    built: true, code: 'src-pipeline/grade.ts',
  },
  {
    id: 'rivals', pillar: 'warrant', worker: 'ai', name: 'Think of other explanations',
    say: 'What else could explain the same clues?',
    takes: 'The claim', gives: 'At least one rival explanation', when: 'For plain facts.',
    limit: 'It can miss a good one. A rival is a question to test, never evidence.',
    built: true, code: 'src-pipeline/rivals.ts',
  },
  {
    id: 'diagnosticity', pillar: 'warrant', worker: 'ai', name: 'Match clues to stories',
    say: 'Marks whether each clue fits the claim, and whether it fits the other explanations.',
    takes: 'One page, the claim, the rivals', gives: 'Fits, doesn’t fit, or can’t tell, for each', when: 'For every page that opened.',
    limit: 'It is an AI’s judgement. The “fits both stories” check looks over it.',
    built: true, code: 'src-pipeline/diagnosticity.ts',
  },
  {
    id: 'track-record', pillar: 'trust', worker: 'rule', name: 'Check who said it',
    say: 'Looks up what this source got right, got wrong, and lied about before. Each proven lie takes trust away.',
    takes: 'The source’s name', gives: 'How far its word can be relied on', when: 'For every source with a record. Praise and blame both need a claim we have checked ourselves.',
    limit: 'Most sources have no record yet, so we treat them as unknown. An automatic check can’t look one up yet.',
    built: true, code: 'src-data/track-record.ts',
  },
  {
    id: 'adversarial', pillar: 'trust', worker: 'ai', name: 'Try to break it',
    say: 'Attacks the strongest clue, looking for a real weakness.',
    takes: 'The strongest clue and the claim', gives: 'It held up, or here is the weakness', when: 'When at least one clue carries weight.',
    limit: 'The same AI does the attacking, so it is weaker than a real critic.',
    built: true, code: 'src-pipeline/adversarial.ts',
  },
  {
    id: 'counter-steelman', pillar: 'trust', worker: 'ai', name: 'Attack the other side too',
    say: 'Argues for the claim as well as it honestly can, to see if the clues against it hold up together.',
    takes: 'Every clue against, and the claim', gives: 'It held up, or here is the weakness', when: 'When something counts against the claim.',
    limit: 'The same AI does the arguing, so it is weaker than a real believer. If it finds a weakness, that only stops us calling the claim false. It can’t throw a clue out.',
    built: true, code: 'src-pipeline/counter-steelman.ts',
  },
  {
    id: 'assemble-ledger', pillar: 'answer', worker: 'rule', name: 'Put it all in one table',
    say: 'Every grade and mark goes into a fixed form. Nothing else reaches the rules.',
    takes: 'All the grades and marks', gives: 'One table', when: 'Once every page is graded and matched.',
    limit: 'It holds what the steps before it found, mistakes included.',
    built: true, code: 'src-pipeline/assemble-ledger.ts',
  },
  {
    id: 'evaluate', pillar: 'answer', worker: 'rule', name: 'Let the rules decide',
    say: 'Fixed rules turn the table into an answer. No AI picks it.',
    takes: 'The table', gives: 'The answer, and each rule that led to it', when: 'Always, and again after any second look.',
    limit: 'The rules are only as good as the method. Every one is written down below.',
    built: true, code: 'src/index.ts',
  },
  {
    id: 'checks', pillar: 'answer', worker: 'rule', name: 'Check the answer',
    say: 'Works out which checks this answer needs, runs them, and says what they found.',
    takes: 'The table and the answer', gives: 'A pass or a flag for each check, with the reason', when: 'After every answer.',
    limit: 'It finds weak spots. It can’t tell you a grade was wrong.',
    built: true, code: 'src-process/checks.ts',
  },
  {
    id: 'follow-up', pillar: 'answer', worker: 'ai', name: 'Take a second look',
    say: 'If a check finds a weak spot, goes back for more sources and runs the steps again.',
    takes: 'The weak spot', gives: 'Any new clues, and the answer before and after', when: 'Only when a check asks for it, and only once.',
    limit: 'It looks for anything that bears on the claim, not just help for it, so the answer can go either way.',
    built: true, code: 'src-pipeline/run-pipeline.ts',
  },
] as const satisfies readonly Step[];

export type StepId = (typeof STEPS)[number]['id'];

/** `grade:https://...` belongs to the step `grade`. Throws for anything not on the list. */
export function stepFor(name: string): Step {
  const id = name.split(':')[0]!;
  const step = STEPS.find((s) => s.id === id);
  if (!step) throw new Error(`"${name}" is not a step in src-process/steps.ts`);
  return step;
}
