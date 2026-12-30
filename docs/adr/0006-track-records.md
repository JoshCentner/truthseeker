# ADR 0006: Trust is a track record

**Status:** built on the owner's direction of 2026-12-30. Methodology, so the rule and the engine change await his review.
**Touches:** Principles II (looked up, never recalled) and VI (a bad grade is itself a claim).

## Why

The site explained trust as stake, shared roots and attack. The owner pointed out that the original idea was trust in the source: someone can
give testimony with good provenance and warrant and still be a known liar. "Each consecutive lie should erode trust to the point they
become completely unreliable", and a source that keeps being right can be relied on more. The protocol's Step 3 already grades this. Nothing recorded
the history it needs.

## Decision

One file per person or organisation in `data/sources/`, listing what it got right and wrong, each with proof. Nobody writes the grade:
`src-data/track-record.ts` works it out, and the reader refuses an origin whose `reliability` disagrees.

| Record | Grade | What it does |
|---|---|---|
| Right twice or more, nothing worse | Strong | Shown. Raises no evidence grade |
| Mistakes it fixed, or one it left | Mixed | Shown |
| One proven lie, or two mistakes left standing | Poor | Its word counts for nothing |
| Two proven lies | Fabricator | Its own records stop counting too. With no stake, they may back up others |

- **Being right again never undoes a lie.**
- **Praise and blame need the same proof.** Right, left wrong and lied count only when a claim in `data/claims/` that checks them comes out
  Established or Probable. Until then the finding is shown as reported and changes nothing. A correction needs no claim: it is the source's own admission.
- **Evidence anyone can check is untouched**, whoever brings it. The engine used to mark it down. That broke the protocol's
  own table, as did letting a fabricator with a stake keep a testimony-level record, and marking down a Poor source's records. Fixed in engine 0.8.0. No answer moved.
- **An AI can no longer call a source Poor or Fabricator from memory.** The grading step could, and the engine acted on it.

## Where this differs from the protocol as it was

The protocol said one intentional invention makes a Fabricator. The owner's direction is that trust wears away with each lie, so one lie is now Poor and
two are Fabricator. In practice the first lie already costs a source its word. What it keeps, until the second, is its records.

## Not built

- An organisation working its way back (protocol Step 3: owned up, people gone, process fixed, accurate since). Today a lie is permanent.
- Trust by subject. The protocol wants a source judged on the topic at hand.
- Looking a track record up automatically.
- Records for anyone but Oxfam and Andrew Wakefield. Five sources still carry a `reliability` typed in by hand with no record behind it. It has no effect on an answer.
