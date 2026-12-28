# ADR 0003: Checks that catch a wrong or fragile answer

**Status:** built on `feat/012-ux-approaches`, 2026-12-28, at the owner's direction. Awaiting his review. Proposed 2026-12-27.
Checks 1 to 3 are `src-process/checks.ts`, held against the records by `src-data/checks.ts`. Check 4 is `npm run data -- moves`
in CI. Check 5 is `tests/suite/protocol-rules.test.ts` over `src-process/rules.ts`.

## What went wrong

Two answers were wrong or misleading on the same day, and `npm run data -- check` passed throughout.

1. **Moon landing.** The laser mirror was shown as evidence that people were there, though a robot could have left
   it. And one critic with a stake held "a craft landed" at Probable, although Step 3 of the protocol says such a
   source cannot carry a side alone. The engine had never applied that rule, and no test noticed.
2. **"8 people own 80%".** Its only contrary evidence was an Oxfam release graded low because the method note behind
   it had not been opened. The record said so, in a sentence no program reads. The first draft of the stake rule then
   moved the claim from Doubtful to Unsupported, which the band definitions forbid while contrary evidence survives.

## The checks

All five are plain code: no model, no network, same input, same output (Principle I). None sets or changes a band.

| # | Check | On failure | Would have caught |
|---|---|---|---|
| 1 | **Take one away.** Recompute each claim without each source in turn. If the band moves, the record's "What would change this verdict" must name that source, and the site can say "this rests on one source". | Refuse the record | Both |
| 2 | **Fits both stories.** A source marked consistent with the claim and with any listed rival cannot be shown as evidence for the claim, even when other evidence rules that rival out. | Refuse the record | The mirror |
| 3 | **Not opened.** Origins get a field: `opened: full`, `part` or `no`. A claim that reaches Established or Refuted, and fails check 1 on a source that is not `full`, must be listed as open. | Refuse unless listed | Oxfam's note |
| 4 | **Every move explained.** CI compares each band with the one on `main`. Any that moved needs a line in `data/band-changes.md` giving the reason. | Fail the pull request | The wealth claim's drop |
| 5 | **Every rule tested both ways.** Each rule in the protocol gets an id. CI fails if an id has no test for evidence on both sides. Plus tests over generated ledgers: Unsupported only if nothing survives for or against; swapping who has the stake swaps the result. | Fail the pull request | The unapplied stake rule, and the wrong first draft of it |

Check 2 is stricter than the engine, which leaves such a source out only while the rival is still standing (FR-018).
Whether the protocol's "any live rival" means that, or any listed rival, is for the owner.

## Dry run

Checks 1 to 3 were tried with a throwaway script on commit 3420088 (before the fixes) and on the records now.

**Before:** check 1 named the critic on the Moon landing and Oxfam on the wealth claim. Check 2 named the mirror and the
radio recording. Check 3 named Oxfam's unopened note.

**Now, still flagged by check 1:**

- *People walked on the Moon* is Established, and falls to Contested without `isro-ohrc-apollo-sites-2021`. That source
  is one person's account of India's photographs. The files themselves were not opened, so check 3 flags it too.
- *Smokers get lung cancer more often* is Established, and falls to Contested without `british-doctors-study-2004`,
  the only source that rules out doctors looking harder at smokers.
- *8 people own 80% in 2026* is Doubtful, and falls to Unsupported without `oxfam-hk-2026`.
- *The moonwalk broadcast could not have been faked* is Contested, and falls to Unsupported without
  `berry-faking-footage-2019`.

Checks 4 and 5 were not run then. Building check 5 found that any retracted source refuted a claim, whichever side it was on
(TASKS R-16, since fixed). The site's process page lists every rule that differs by side, and why.

## Cost

Check 3 added a template field, `opened`, so `TEMPLATE_VERSION` is 0.6.0. A record saved from a pipeline run is not refused
for a flag, because it has no hand-written section to name the source in; the site shows the flag.

## What these do not catch

A wrong mark, a wrong grade, or a source nobody looked for. Those need a person, or a second blind grader.
