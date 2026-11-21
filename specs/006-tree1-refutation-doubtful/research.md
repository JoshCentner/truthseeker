# Research: Engine 0.3.0 — Tree 1 Refutation per Protocol

**Feature**: `006-tree1-refutation-doubtful` | **Date**: 2026-10-23

Eight questions the spec leaves to design. Each is Decision / Rationale / Alternatives considered.
Everything here was checked against the code at HEAD, not inferred.

---

## §1 — Widening `adversarialStatus` with `failed`

**Question**: `AdversarialStatus` is `'survived' | 'untested'` in `src/schema/ledger.ts:33` and
mirrored as a Zod enum in `validate.ts:13`. Adding `'failed'` widens a union every stored record
and every fixture already uses. Does that invalidate anything?

**Decision**: Widen the union in place. No migration is needed for this field. Both stored values
remain members of the wider type, so every stored record and every fixture stays valid without
being touched. The schema version still bumps — because `counterAdversarialStatus` (§2) is a
genuine addition — but `adversarialStatus` itself contributes nothing to the migration.

**Rationale**: A union widening is backward-compatible by construction for *readers of old data*.
The direction that breaks is the other one: a record written at 0.2.0 carrying `failed` cannot be
read by a 0.1.0 reader. That is exactly what `SCHEMA_VERSION` and FR-004's version gate exist to
catch, and there is no 0.1.0 reader in the wild — the corpus and the reader ship together in one
repository.

The one real hazard is **silent misreading inside the engine**, not in storage: every existing
`input.adversarialStatus === 'survived'` test keeps working, but every `!== 'survived'` test
silently acquires a third case. There are two such sites today
(`tree1-simple-factual.ts` Established and Probable gates). Both must be re-read deliberately
rather than left to behave by accident: Established requires `=== 'survived'` (correct, unchanged
by widening); Probable's protocol condition is "adversarial Survived or Untested", which under the
wider union must become an explicit allow-list `=== 'survived' || === 'untested'`, not
`!== 'failed'`. They are equivalent today and would diverge the next time a value is added.

**Alternatives considered**:
- *A separate `adversarialFailed: boolean` field.* Rejected: two fields that cannot both be true
  is a union spelled badly, and it would let a ledger say `survived` and `failed` at once.
- *Keeping the union and treating `failed` as `untested` plus a note.* Rejected: the protocol
  gives Failed its own band consequence ("feeds Refuted/Doubtful"). Encoding it as a note means
  the engine cannot act on it, which is the inversion Principle I exists to prevent.

---

## §2 — Where `counterAdversarialStatus` lives, and why it is required rather than optional

**Question**: should the new field sit on `LedgerInput` beside `adversarialStatus`, or inside a
nested object, and should it be optional so old records parse unchanged?

**Decision**: a required top-level field on `LedgerInput`,
`counterAdversarialStatus: CounterAdversarialStatus` where
`CounterAdversarialStatus = 'survived' | 'failed' | 'untested'`. Not optional. Not nested.

**Rationale**:
- **Top-level, beside `adversarialStatus`.** The two fields are mirrors and a reader comparing them
  should see them adjacent. `LedgerInput` is already flat for every other per-run finding
  (`silenceFinding`, `adversarialStatus`, `extraordinaryClusterSurvivedAdversarialTesting`), and
  Principle IV's "core fields frozen, extended through per-tree extension blocks" governs
  *tree-specific* extension — this field is not tree-specific in principle, even though only Tree 1
  consumes it today (FR-018, and the Assumptions section).
- **Required, not optional.** This is the load-bearing choice. An optional field with a default of
  `'untested'` would make every unmigrated record parse and quietly compute a band — which is
  precisely FR-004's prohibition ("the field MUST NOT be defaulted at read time"). Zod's
  `.strict()` object already refuses unknown keys; making the field required means it also refuses
  *absent* ones, so an unmigrated record fails loudly with the field named in the message. The
  migration, not the reader, supplies the value. That is the same discipline the corpus already
  applies to an authored band: refuse out loud rather than accept-and-ignore
  (`corpus/README.md`, "A field that appears to be accepted and has no effect is worse than one
  that errors").
- **A separate type alias** rather than reusing `AdversarialStatus`, even though the three values
  coincide. They are different findings about different evidence, and a future divergence (an
  outcome that makes sense for one and not the other) should not require splitting a shared type
  under pressure.

**Alternatives considered**:
- *Optional with a documented default.* Rejected per FR-004 above.
- *Nested as `adversarial: { lead: …, counter: … }`.* Attractive and arguably cleaner, but it
  renames an existing field, which turns a widening into a breaking change for every fixture, the
  pipeline, the dashboard and both report paths — a much larger diff for a cosmetic gain, during a
  methodology review where diff size is itself a risk. Revisit if a third adversarial finding ever
  appears.

---

## §3 — FR-004's hard version gate vs. `displayedVerdict()`'s existing `uncheckable` path

**Question**: FR-004 says reading a stored run at an unsupported schema version MUST fail, naming
the file, the field and the expected version. But `src-corpus/run-records.ts:145-170`
(`displayedVerdict`) already catches engine refusals and renders `drift: 'uncheckable'` with the
reason quoted. Left alone, an unmigrated record would render as a page saying "the current engine
refuses this ledger" instead of failing the read. Which behaviour is correct, and where does the
gate go?

**Decision**: both behaviours are correct, for different causes, and they must be told apart by
*where* the check sits.

1. **`parseRunRecord()` gains a version gate** (a new, early check): if
   `result.ledger.schemaVersion` is not a version this reader supports, throw
   `RunRecordError` naming the file, the unsupported version, the supported set, and the migration
   command to run. This is a **build-time failure of the generator** — the contributor has an
   unmigrated record on disk and must migrate it. It is not a finding about a claim and must never
   become a page.
2. **`displayedVerdict()`'s `uncheckable` path stays exactly as it is.** It exists for a different
   cause: a record at a *supported* schema version whose ledger today's engine refuses on its
   *contents* (FR-017's cross-field contradiction is a new way for that to happen). That is a real,
   publishable fact about the record and the page should say it.

**Rationale**: the distinction is schema-shape versus ledger-contents. Conflating them would mean
either (a) an unmigrated record silently publishes a degraded page, hiding a repository state the
contributor must fix, or (b) a genuine content refusal crashes the whole generator, which 005
deliberately decided against ("the record stays readable and the page says plainly…"). Separating
them keeps both decisions intact.

The supported-version set is a single exported constant (`SUPPORTED_LEDGER_SCHEMA_VERSIONS`), not
an equality test against `SCHEMA_VERSION`. A reader that supports exactly one version would force
every schema bump to be a flag-day for the whole corpus; a set lets a bump land, the migration run,
and the old version be dropped from the set in a later commit if desired. Today the set is
`['0.2.0']` — deliberately *not* including `0.1.0`, because a 0.1.0 record genuinely cannot be
evaluated (the required field is absent).

**Alternatives considered**:
- *Auto-migrate on read.* Rejected hard. It would make the on-disk corpus and the rendered page
  disagree, and it is a silent write path into version-controlled data.
- *A warning rather than an error.* Rejected: FR-004 says fail, and a warning in a build log is
  indistinguishable from no check at all once there are more than a handful of records.

---

## §4 — Expressing FR-017's cross-field refusal without a second copy of validation

**Question**: FR-017 requires a ledger carrying `counterAdversarialStatus` of `survived` or
`failed` while holding no line marked `inconsistent` against the claim to be refused, naming the
field. That is a cross-field invariant. `validate.ts` is a field-shape validator (Zod), and
`src-corpus`/`src-pipeline` must not grow a second copy of ledger validation
(`assemble-ledger.ts` already documents that rule).

**Decision**: express it as a Zod `.superRefine()` on `ledgerInputSchema`, inside
`validate.ts`, reported through the existing refusal convention.

Three properties make this the right home:
- `validateLedgerInput()` already returns `{ ok: false, reason }` and `evaluate()` already turns
  that into `makeRefusal(reason)`. A `superRefine` issue flows through both untouched — no new
  error path, no exception, and the engine keeps its "never throws on bad ledger data" contract
  (`contracts/engine-api.md`).
- The issue path is set to `['counterAdversarialStatus']`, so the existing message formatter
  (`issues.map(i => \`${i.path.join('.')}: ${i.message}\`)`) names the field automatically,
  satisfying FR-037 with no special-casing.
- It is one place. The corpus reader, the pipeline and the dashboard all reach the engine through
  `evaluate()`, so all three inherit the check.

The message must state both halves of the contradiction, because a contributor reading it cannot
see the code: *"counterAdversarialStatus is 'survived' but no diagnosticity entry marks any line
'inconsistent' against the claim — a steelman cannot have tested contrary evidence that does not
exist."*

**Note on a near-miss**: the check must count `diagnosticityEntries` with
`against === 'claim' && mark === 'inconsistent'`, *not* surviving lines after normalization. Zod
runs before normalization and cannot see which lines survive the zero-weight rule. A ledger whose
only inconsistent line is an `assertion` (zero weight, dropped at normalization) will therefore
pass validation and reach Tree 1 with an empty opposing side and a `survived` counter-steelman —
which is harmless: no Refuted path can fire with zero opposing clusters, so the field is simply
inert. Catching that case in Zod would require duplicating normalization inside the validator,
which is the thing we are avoiding. Recorded here so a reviewer does not read it as a hole.

**Alternatives considered**:
- *A check inside `evaluateTree1`.* Rejected: the tree's job is band computation, not input
  validation, and a refusal raised there would be a band-shaped return rather than a refusal.
- *A check in `assembleLedger`.* Rejected: it would only cover ledgers the pipeline builds, and the
  manual-run transcript path (the route the original aggregator mistake actually took) would
  bypass it.

---

## §5 — The Doubtful qualifier set and its precedence

**Question**: FR-011a names three qualifiers — `no surviving support`, `outweighed`,
`strong silence`. How are they typed, and what happens when more than one applies?

**Decision**: extend the existing `Qualifier` union with three members,
`doubtful_no_surviving_support`, `doubtful_outweighed`, `doubtful_strong_silence`, and apply them
in that order of precedence: **burden before weight before silence**.

Typing: one flat `Qualifier` union rather than a separate `DoubtfulQualifier` type. `Verdict`
already carries a single `qualifier` field consumed by the renderer and the vocabulary; splitting
it into two fields, or making it a union of unions, changes every consumer for no behavioural gain.
The `doubtful_` prefix keeps the two Contested qualifiers unambiguous in a flat namespace, and
`assembleVerdict()` can then assert the simple invariant *"a Doubtful band carries a `doubtful_*`
qualifier; a Contested band carries one of the other two"*.

Precedence, and why it is needed: all three conditions can hold simultaneously — a claim with no
surviving support, surviving contrary evidence, and a strong silence finding satisfies every one.
A verdict carries exactly one qualifier, so the engine must choose, and the choice must be
deterministic and defensible rather than incidental to branch order.

- **`no surviving support` first.** It is the strongest statement available about the claim's
  standing and the one a reader most needs: nothing survives in favour. It also subsumes
  `outweighed` arithmetically — with zero supporting clusters, any opposing cluster outweighs the
  support — so reporting `outweighed` there would be true but strictly less informative.
- **`outweighed` second.** A substantive evidential finding: support exists and loses.
- **`strong silence` last.** It is the only one that is not a statement about the surviving
  evidence's direction, and it is the weakest claim of the three (the protocol calls it
  "unexplained", not "contrary"). It is also the one path that can hold the band down with
  support that is otherwise intact, so it is the right residual.

Every capping condition still records *all* applicable clauses, so a reader sees the silence
finding even when the qualifier names the burden. The qualifier is a one-word summary, not the
trace.

**Alternatives considered**:
- *A qualifier array.* Rejected: `Verdict.qualifier` is singular everywhere, and three composable
  qualifiers rendered as a list reads like a score ("three things wrong") rather than a category.
- *Branch order decides, undocumented.* Rejected outright — that is how 0.2.0's Unsupported/Doubtful
  confusion arose in the first place.

---

## §6 — Computed before/after bands for every stored record

**Question**: FR-028 and SC-005 name the Great Wall record. What actually moves?

**Finding — the corpus has three claims, not the two the spec was written against.**
`corpus/claims/` holds `in-2016-80-of-the-world-s-wealth-was-owned-by-020e0082` as well. All three
have every `channelKeys` entry null, so `buildClusters()` (which unions only on shared non-null
keys) puts each surviving line in its own cluster. The arithmetic is therefore unambiguous.

| Record | Ledger (surviving, by mark) | 0.2.0 band | 0.3.0 band | Why |
|---|---|---|---|---|
| `the-great-wall…` | support: 0 clusters. opposing: 2 clusters at `physical_documentary`. 2 further lines `not_applicable` (one an `assertion`, zero-weighted). `silenceFinding: none`, `adversarialStatus: untested` | **refuted** | **doubtful — no surviving support** | Opposing side clears the physical grade and is decisive (FR-008: nothing supports), but `counterAdversarialStatus` is `untested` after migration → FR-012. |
| `in-2016-80-of-the-world-s-wealth…` | support: 0 clusters. opposing: 5 clusters at `physical_documentary`. 1 line `not_applicable` at `testimony`. `silenceFinding: none`, `adversarialStatus: untested` | **refuted** | **doubtful — no surviving support** | Identical shape, more clusters. Cluster count is irrelevant under the new bar; the counter-steelman is what is missing. |
| `vaccines-cause-autism…` | causal claim; no origins at all (evidence steps short-circuited) | **contested** | **contested** | Tree 2 reads only its `treeExtension`. Unaffected by every Tree 1 change. Still needs the migration for the new field. |

**Decision**: **two records drift, not one.** FR-028 and SC-005 must be read as applying to both
Tree 1 records, and the task list must migrate three records. Both drifts are the same shape and
display through 005's existing stability record — recorded band with its engine version, current
band with its engine version, marked superseded, neither record edited.

**This is the single most important number in the plan**: the two most emphatic verdicts in the
published corpus stop reading "false" and start reading "leans false, and we have not yet tried to
defeat the evidence against it". That is the designed consequence of the owner's ruling (c), it is
honest, and it is reversible by building slice E and re-running. A reviewer who is surprised by it
should re-read ruling (c) rather than the engine.

**Alternatives considered**: none — this is a measurement, not a choice. It is recorded here so
nobody discovers it by regenerating a page.

---

## §7 — Blast radius of the band-ordering correction

**Question**: FR-038 corrects `BAND_ORDER_WEAKEST_FIRST` in `src/schema/bandOrder.ts`, which today
reads `unfalsifiable, unresolvable, refuted, unsupported, contested, doubtful, probable,
established` — placing **Doubtful above Contested**. What depends on it?

**Decision**: change the constant to the protocol's sequence (`…, refuted, unsupported, doubtful,
contested, probable, established`) and keep the module's existing scope note, amended.

Consumers, all via `bandRank`/`lowerBand`/`stepDownBand`:
- `src/aggregate/compound.ts:90` — minimum across load-bearing sub-claims (FR-035).
- `src/aggregate/compound.ts:103` — failing-supplementary detection.
- `lowerBand` — FR-030's dual-tree routing (`dual-route-low-confidence` fixture).
- `stepDownBand` — demotion.

Behavioural change: a compound claim with one Doubtful and one Contested load-bearing sub-claim
aggregates to **Doubtful** after the change, **Contested** before. Doubtful is the stronger
negative finding ("more likely false than not" vs. "the evidence cannot separate the sides"), so
taking it as the minimum is the correct conservative reading and matches the protocol's own
ordering of the Bands section.

**Nothing published moves.** No committed record is a compound claim, and `aggregate()` is not yet
called from the corpus at all (F-13 in `TASKS.md`). The change is therefore locked by a fixture
(`aggregate-doubtful-below-contested`) rather than observed in a record. Flagged in the plan's
post-design re-check because a reviewer will reasonably ask whether a methodology change moved
published verdicts silently.

The module's doc comment currently says the protocol "does not define a single scale across all
eight Band values", which was a fair reading. It must be amended rather than deleted: the protocol
*does* order the six bands (the Bands section lists them from Established down to Refuted), and it
genuinely does not place the two non-band verdicts, Unfalsifiable and Unresolvable, on that scale.
Those two stay at the bottom by local convention, and the comment must now say exactly that —
which part is protocol and which part is ours.

**Alternatives considered**:
- *Leave the ordering and scope the fix to a later feature.* Rejected: this feature makes Doubtful
  reachable for the first time, so it is the feature that makes the mis-ordering reachable too.
  Shipping a reachable band with a wrong rank is shipping a known defect.
- *Derive rank from the protocol document at build time.* Rejected as over-engineering: eight
  values, hand-maintained, locked by a fixture.

---

## §8 — How the counter-steelman step picks its line

**Question**: FR-029 says the step selects "the strongest opposing line by bearing then grade — the
same selection the existing adversarial step uses". Can `pickLeadOrigin` in
`src-pipeline/adversarial.ts:58` be reused directly?

**Decision**: **no — it must be generalised, not reused as-is.** Extract the ranking into a shared
helper that takes a *bearing predicate*, then call it with a different predicate from each step.

The reason is specific. `pickLeadOrigin` defines "bears on the claim" as
`markAgainstClaim !== 'not_applicable'`, which admits **both** `consistent` and `inconsistent`
lines. That is right for the existing step, whose job is to attack whatever the claim leans on. It
is wrong for the counter-steelman, which must select from `inconsistent` lines only. Reusing it
unchanged would let the counter-steelman steelman a *supporting* line — the exact class of bug the
2026-09-15 fix to this very function was about, reintroduced in mirror image.

Shape: `pickStrongestLine(origins, grades, diagnostics, bears)` where `bears` is
`(mark: DiagnosticMark | undefined) => boolean`. The existing step passes
`m => m !== 'not_applicable'`; the counter-steelman passes `m => m === 'inconsistent'`. Both keep
the `assertion`-grade exclusion (zero-weight lines are not candidates) and both keep bearing-before-
grade ordering.

One deliberate asymmetry: `pickLeadOrigin` treats a *missing* diagnosticity output as bearing, so
absent information does not silently demote a line out of testing. The counter-steelman must do
the opposite — a missing mark is not evidence of contradiction, and treating it as one would invent
an opposing side. So the counter-steelman's predicate is strict (`=== 'inconsistent'`, undefined
excluded), and the helper must not "helpfully" default. Worth a comment at the call site, because
the two predicates look like they should be symmetric and are not.

If no line satisfies the predicate the step returns `untested` with the reason "no contrary
evidence to test" and makes no model call (FR-031).

**Alternatives considered**:
- *Copy the function and edit the predicate.* Rejected: two copies of a ranking rule that was
  already got wrong once is how it gets got wrong again. One helper, two predicates, one place to
  review.
- *Pass the diagnostic mark to filter with, rather than a predicate.* Rejected: the undefined case
  above is the whole subtlety, and a bare mark cannot express "undefined excluded" versus
  "undefined included".
