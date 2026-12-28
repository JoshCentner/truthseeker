# Contract: Tree 1 Decision Table (engine 0.3.0)

**Feature**: `006-tree1-refutation-doubtful` | **Date**: 2026-10-23
**Implements**: `src/trees/tree1-simple-factual.ts` | **Governs**: `evaluate()` for
`classification.primary === 'simple_factual'`

This is the contract a methodology reviewer reads **beside the protocol**. Every row is one band
the engine can return, the exact conditions that produce it, the qualifier it carries, the protocol
clause it quotes, and the fixture that locks it. If a row has no protocol clause, the engine is
carrying a rule with no source and the row is a defect.

The protocol text being implemented is quoted in full in [../spec.md](../spec.md) under
"The protocol text this feature implements".

---

## Evaluation order is part of the contract

The checks run in this order and **the order is load-bearest** — several conditions overlap, and
which one reports first determines the band. A reviewer should verify the order as carefully as the
conditions.

```text
 1. screens / classification guards        (unchanged from 0.2.0)
 2. REFUTED — load-bearing origin retracted
 3. REFUTED — adversarialStatus === 'failed'                    ← NEW
 4. UNSUPPORTED — nothing survives at any weight, either side   ← NARROWED
 5. CONTESTED-insufficient — all surviving evidence non-diagnostic
 6. partition surviving diagnostic lines into support / counter
 7. CONTESTED-conflicting — comparable on grade AND count       ← preserved, FR-014
 8. REFUTED — decisive physical counter + counter-steelman survived
 9. DOUBTFUL — counter clears physical bar, steelman not survived
10. DOUBTFUL — no surviving support
11. DOUBTFUL — counter outweighs support
12. DOUBTFUL — strong silence finding                            ← NEW
13. ESTABLISHED / PROBABLE / CONTESTED-insufficient              (largely unchanged)
```

Three ordering facts that are not obvious and that a reviewer should check explicitly:

- **Step 3 before step 13.** Placing the `adversarialStatus === 'failed'` check at the top is what
  keeps the downstream Established and Probable gates sound. Those gates test
  `=== 'survived'` and `=== 'untested'`; if `failed` could reach them, the Probable branch — which
  does not test the field at all except to add a capping note — would hand a Probable band to a
  claim whose lead evidence demonstrably failed. The early return makes that unreachable.
  (research.md §1 lists the two call sites; this ordering is the reason they are safe.)
- **Step 7 before step 8.** Decisiveness (FR-008) permits *equality* on grade and count, so a
  physical cluster on each side with equal counts satisfies `counterIsDecisive`. FR-014 requires
  that case to stay Contested-conflicting. Checking conflict first preserves it; reversing the
  order would turn a genuine two-sided deadlock into a refutation.
- **Step 10 before step 11.** With zero supporting clusters any opposing cluster outweighs the
  support, so both qualifiers apply. Burden before weight, per the precedence in research.md §5.

---

## The table

`support` / `counter` are the two sides of surviving **diagnostic** lines, partitioned by their
mark against the claim (`consistent` / `inconsistent`); `not_applicable` corroborates neither.
`counter.bestGrade`, `counter.clusterCount` etc. are as defined in
[../data-model.md](../data-model.md) §3.

| # | Band | Qualifier | Conditions (ALL must hold) | Protocol clause quoted | Fixture | FR |
|---|---|---|---|---|---|---|
| 2 | `refuted` | — | an origin marked for the claim is `retracted` AND the band is lower without the retracted support (engine 0.7.0; before, any retracted origin) | "load-bearing origin retracted or fabricated" | `tree1-refuted`, `tree1-retracted-*` | FR-010 |
| 3 | `refuted` | — | `adversarialStatus === 'failed'` | "adversarial Failed on the load-bearing evidence" | `tree1-refuted-adversarial-failed` | FR-020 |
| 4 | `unsupported` | — | no line survives normalization at any weight — **neither** supporting **nor** opposing | "nothing survives at any weight" | `tree1-unsupported` | FR-011b |
| 5 | `contested` | `insufficient_evidence` | lines survive but none is diagnostic | "all surviving evidence non-diagnostic" | `tree1-contested-nondiagnostic` | — (unchanged) |
| 7 | `contested` | `conflicting_evidence` | `counter.bestGrade === support.bestGrade` AND `counter.clusterCount === support.clusterCount`, both sides non-empty | "diagnostic evidence both sides at comparable grade and count" | `tree1-contested-conflicting-evidence` **(frozen)** | FR-014 |
| 8 | `refuted` | — | `counter.bestGrade === 'physical_documentary'` AND `counterIsDecisive` AND `counterAdversarialStatus === 'survived'` | "decisive contrary physical/re-testable cluster" | `tree1-refuted-by-counter-evidence` | FR-006, FR-008 |
| 9 | `doubtful` | per precedence | row 8's first two conditions hold AND `counterAdversarialStatus !== 'survived'` | "contrary diagnostic evidence outweighs support" + capping names the steelman | `tree1-doubtful-physical-counter-untested`, `tree1-doubtful-physical-counter-failed` | FR-012, FR-013 |
| 10 | `doubtful` | `doubtful_no_surviving_support` | `support.clusterCount === 0` AND `counter.clusterCount > 0` | "contrary diagnostic evidence outweighs support on grade or count" | `tree1-doubtful-no-surviving-support` | FR-011b |
| 11 | `doubtful` | `doubtful_outweighed` | `counterOutweighs` (strictly greater on grade or count) | "contrary diagnostic evidence outweighs support on grade or count" | `tree1-doubtful-counter-outweighs` | FR-011 |
| 12 | `doubtful` | `doubtful_strong_silence` | `silenceFinding === 'strong'` and no higher-precedence Doubtful row fired | "or an unexplained strong silence finding" | `tree1-doubtful-strong-silence` | FR-015 |
| 13a | `established` | — | 2+ support clusters; `support.bestGrade >= contemporaneous_record`; no unrebutted rival; `silenceFinding !== 'strong'`; `adversarialStatus === 'survived'`; `counter.clusterCount === 0`; extraordinary condition satisfied if applicable | "2+ independent clusters; … adversarial Survived" | `tree1-established`, `tree1-counter-evidence-blocks-established` **(frozen)** | FR-014 |
| 13b | `probable` | — | 13a's shape but `adversarialStatus === 'untested'` **(explicit allow-list, not `!== 'survived'`)** or surviving counter below every Doubtful bar | "adversarial Survived or Untested" | `tree1-probable-adversarial-untested` | FR-014 |
| 13c | `contested` | `insufficient_evidence` | sole support is one post-dispute testimony cluster; or an unrebutted more-plausible rival; or no higher band's conditions met | "a single post-dispute testimony cluster as sole support" etc. | `tree1-contested-single-testimony` | — (unchanged) |

### Withdrawn in 0.3.0

| Rule | Was | Why withdrawn |
|---|---|---|
| Mirrored refutation bar | `counter.clusterCount >= 2 && counter.bestGrade >= 'contemporaneous_record' && noStrongSilence` → `refuted` | No protocol source. Stricter on count and looser on grade than the text. FR-007. |
| Strong silence blocks refutation | `noStrongSilence` was a conjunct of the refutation bar | Silence is evidence *against* a claim; it must not shield one from being refuted. FR-009. |
| Counter-outweighs → Contested | `sides > 0` → `contested / insufficient_evidence` | The protocol puts that case at Doubtful. FR-011. |
| No support + counter → Unsupported | `support.clusterCount === 0` → `unsupported` | Something survives, and it points against the claim. Unsupported is a burden finding for *nothing* surviving. FR-011b. |

### Unchanged by decision

- **Non-diagnostic exclusion remains asymmetric** (FR-035): a supporting line must discriminate the
  claim from its live rivals to corroborate it; a line marked `inconsistent` counts against the
  claim whichever rival is true. `tree1-not-applicable-never-corroborates` continues to pass.
- **`physical_documentary` is the protocol's "physical/re-testable"**. No new grade.
- **Zero-weight, trigger, interested-party and cluster arithmetic**: untouched. This feature changes
  only which bands the partitioned sides produce.

---

## Invariants the engine must enforce

| Invariant | Where | FR |
|---|---|---|
| Every `doubtful` band carries a `doubtful_*` qualifier; every `contested` band carries `insufficient_evidence` or `conflicting_evidence` | `assembleVerdict()` | FR-011a |
| Every returned band records at least one condition quoting a protocol clause | each branch; asserted by the fixture runner | FR-021 |
| A capping condition for an unperformed counter-steelman reads as a limitation of the run, not a finding about the claim | condition text | FR-022 |
| `counterAdversarialStatus !== 'untested'` requires at least one `inconsistent` entry against the claim, else refusal naming the field | `validate.ts` `superRefine` | FR-017 |
| `counterAdversarialStatus` affects no band other than `refuted` and `doubtful`; it can never raise a band | rows 8–9 only | FR-018 |
| No band is a number, and no band is reachable from authored text | unchanged from 001 | FR-036 |

## Refuted is unreachable on model reasoning alone

All three Refuted routes rest on a retrievable artefact, by construction:

| Route | Artefact required |
|---|---|
| Row 2 — retraction | A retraction notice detected in archived origin content |
| Row 3 — adversarial failed | A cited real-world serious attempt, itself an origin in the ledger (FR-020a) |
| Row 8 — decisive counter | A `physical_documentary` opposing cluster, plus a survived counter-steelman |

A model's own argument sets `untested` and records the weakness on the trace (FR-020b). This is the
property SC-006a tests, and it is the strongest answer available when a reader asks why the
platform's harshest verdict should be trusted.

## Verification

```bash
npx vitest run tests/suite            # the merge gate: zero network, zero credentials, zero cost
```

A reviewer checking this contract against the engine should read the table top to bottom beside
`src/trees/tree1-simple-factual.ts` and confirm, for each row: the conditions match, the quoted
clause appears verbatim in `AGENT-PROTOCOL-v3.md`, and the named fixture exists and asserts that
band. Rows marked **(frozen)** must pass with their committed fixture file unmodified (FR-024); if
either fails, stop and raise it rather than editing the fixture.
