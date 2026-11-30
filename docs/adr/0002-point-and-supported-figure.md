# ADR 0002 — A claim's point and its supported figure are shown beside its band, never inside it

- **Status:** accepted by the owner, 2026-11-29. Written after the fact from commit `573d3ca`
  (template 0.4.0) and the code comments that cite this ADR.
- **Builds on:** [ADR 0001](0001-git-markdown-data-store.md)

## Context

A claim can be wrong on its number and right on its point. "In 2016, 80 people together owned 80%
of the world's total personal wealth" is Unsupported on the evidence: the sources put the richest
80 at under 1%. The point people mean by it, that fewer than 100 people hold as much as the poorest
half of the world, is a different claim with its own evidence.

Before 0.4.0, a record could show only the band for the claim as worded. A reader saw
"Unsupported" and learned nothing about what the evidence does support. The protocol already asks
for both: Step 1 takes the strongest reasonable reading, and Step 2 bands the version the origins
support.

## Decision

Two additions to the claim template, neither read by the engine:

1. **`point`** names a separate claim: this claim's point, restated with figures the evidence
   supports. It is an ordinary claim file, banded on its own evidence by the same engine. The
   site shows its band beside the literal claim's band, and the dataset exports the link as an
   edge with role `point`.
2. **`quantity`**, with a **Values table**, records the figure the claim states and what each
   cited origin says the figure is (a value or an interval, either end open, with how it was read
   off the page). The site shows the spread of the figures, directly under the band.

Rules that keep both from touching the verdict (Principle I):

- **A point never feeds a band**, in either direction. It is not a sub-claim, so it can't also
  appear in `needs`. A wrong number must not borrow credibility from a true point, and a true point
  must not be dragged down by a wrong number.
- **The supported figure counts only origins that survive the engine's own grading.** It is
  computed from the engine's normalisation, which is called rather than re-implemented, so it uses
  exactly the evidence the band used, and a bare assertion can't widen it. Origins that state a
  figure but don't survive are listed as excluded.
- **It is a spread of the surviving estimates, not a statistical confidence interval.** The
  protocol has no statistical model, and inventing one would claim a precision the evidence does
  not carry.
- **Computed, never authored.** Contributors write the per-origin values. The range, the counted
  and excluded lists and the cluster count are derived. "Point of" (the reverse link) is derived
  too.

## Consequences

- Template 0.4.0: `point` is required on every claim and `quantity` on every claim that is not
  aggregated (`none` when it states no figure). All records in `data/` were bumped.
- Dataset fields added: `claims.point`, `claims.quantity`, `citations.value`, `verdicts.supported`,
  and the `point` edge role (`docs/data-format.md`). Consumers walking dependencies must skip
  `point` edges.
- The not-protocol-clean warning stays above the supported figure, because that section already
  names sources and what they state (SC-005, ADR 0001).
