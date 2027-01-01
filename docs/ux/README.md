# UX: approaches, judge and critique

Work towards a site that is far more visual and far calmer. F is built into the site in
`src-data/site/app.ts` (F-26); the prototypes here stay as the record of how it was chosen.

| Read | For |
|---|---|
| [brief.md](brief.md) | What was asked, and the decisions that stand |
| [approaches.md](approaches.md) | Each approach: idea, structure, bet and risk |
| [prototypes/index.html](prototypes/index.html) | Try all six. Open it in a browser, works offline |
| [judge-rubric.md](judge-rubric.md) | How they are judged. Committed before any design |
| [readers/](readers/) | The hardest reader, and the smoking page built for him over four rounds |
| [critiques/](critiques/) | What the judge said each round, unedited, and the answer |
| [screens/](screens/), [measurements.json](measurements.json) | Phone photographs and checks, from `measure.cjs` |

## Where it stands

| Approach | Round 1 | Round 2 |
|---|---|---|
| F. Stones on water | - | **1st**, not ready until fixes (since made, not re-judged) |
| A. Still water | 1st | 4th |
| D. One breath | 2nd | 3rd |
| B. Stone garden | 3rd | 2nd |
| E. Ink and seal | 4th | - |
| C. The scales | 5th | - |
| Current page | 6th | - |

The screens show the latest build. For what a judge saw, use the commit named at the top of its critique.

An AI judge is a filter, not a reader. The next proof is a few real people on their own phones,
one of them a child, with the Great Wall claim and the Contested one.

**Owner picked F, 2026-12-26.** Its claim pages are worked out in [approaches.md](approaches.md) and are
the first tab of the viewer. They have not been judged,
and neither has the built page.

## Before F goes live

- The owner checks the plain words. They now sit in each record, under "In plain words", and retell it
  for a 10-year-old. The engine never reads them.
- Real people try it.

## What changed between the prototype and the site

- The claim is shown in its exact recorded wording, not a paraphrase, because that is what was judged.
- Sides, piles and sunk stones are read off the engine's result. Nothing in the picture is placed by hand.
- "An example, checked by hand" moved above the clues (SC-005). A record saved from a pipeline run says
  instead that AI checked it and no person has.
- A claim with no plain words still gets a page, drawn from the record's own fields.
- It works with scripts off: the address picks the view, and every story is simply on show.
- The old home page's tables are at `records.html`.
