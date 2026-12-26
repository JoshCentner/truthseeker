---
name: ux-judge
description: Judge design approaches or a live page of the Truthseeker site against docs/ux/judge-rubric.md, on a different model from the designer. Use when asked to judge, critique or compare a site design, or before merging a visible change to the site.
---

# ux-judge

1. **Build the screens.** `node docs/ux/measure.cjs` photographs every page in
   `docs/ux/prototypes/` at phone size into `docs/ux/screens/` and writes `docs/ux/measurements.json`.
2. **Hand over blind.** Start one agent on a different model from this session's. Give it
   `docs/ux/brief.md`, `docs/ux/judge-rubric.md`, the measurements and the screens, in a shuffled
   order. Do not give it the approach notes or say which one you prefer.
3. **Cold read first.** It must write the step 1 answers for each approach before it reads step 3 of
   the rubric.
4. **Record it.** Save its reply, unedited, as `docs/ux/critiques/round-N.md`, with the model, the
   viewing order and the commit judged at the top. Never overwrite an earlier round.
5. **Answer it.** Under a separate heading, list each fix as done, or declined with a reason. A fix
   that would reverse a standing decision in the brief is declined.

Gates PHONE and PRIVATE come from the measurements. An approach that fails a gate cannot win.
