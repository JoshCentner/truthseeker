# UX: approaches, judge and critique

Work towards a site that is far more visual and far calmer. Nothing here is live.

| Read | For |
|---|---|
| [brief.md](brief.md) | What was asked, and the decisions that stand |
| [approaches.md](approaches.md) | Each approach: idea, structure, bet and risk |
| [prototypes/index.html](prototypes/index.html) | Try all six. Open it in a browser, works offline |
| [judge-rubric.md](judge-rubric.md) | How they are judged. Committed before any design |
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
the first tab of the viewer. They have not been judged.

## Before F goes live

- The owner checks the short wording in `prototypes/claims.js` and `prototypes/deeper.js`: it is a plain retelling of `data/`, so
  it is a content judgement. The site would need it as a field in each record, not a side file.
- Site pages carry no script today except the claim search on the home page. F needs one more fixed
  script. The existing claim pages stay as the full working, and as the version that needs no script.
