# Data Model: Engine 0.3.0 — Tree 1 Refutation per Protocol

**Feature**: `006-tree1-refutation-doubtful` | **Date**: 2026-10-23

Every type that changes or is added, the validation rules that govern it traced to its
requirement, and the two state machines this feature introduces. Design rationale lives in
[research.md](./research.md); this is the shape.

Conventions: **CHANGED** is an existing type whose definition moves; **NEW** is an addition;
**UNCHANGED (deliberately)** is called out where a reader would reasonably expect a change.

---

## 1. Engine schema — `src/schema/ledger.ts`

### 1.1 `AdversarialStatus` — CHANGED (widened)

```ts
export type AdversarialStatus = 'survived' | 'failed' | 'untested';
```

The status of the steelman **against** the claim, applied to the claim-supporting lead evidence.
`failed` is new.

| Value | Meaning | Band consequence |
|---|---|---|
| `survived` | A serious attempt was made and the lead evidence held up. | Permits Established (with every other condition). |
| `failed` | **NEW.** A cited real-world serious attempt found the lead evidence did not hold up. | Reaches Refuted (FR-020). |
| `untested` | No serious attempt is on record, or the test was inconclusive. | Caps at Probable. |

Widening is backward-compatible for stored data: both existing values remain members. See
research.md §1, including the two engine call sites whose `!== 'survived'` tests must be rewritten
as explicit allow-lists so the third value is handled deliberately rather than by accident.

**Validation (FR-020a, FR-020b)** — enforced in the pipeline, not the engine:

- `failed` MAY be set only when a cited, retrievable record of a real-world serious attempt is
  present **as an origin in the same ledger**. The engine cannot check this (it cannot tell which
  origin is the attempt), so it is a pipeline-layer rule in `adversarial.ts` plus a documented
  precondition on the type. A hand-written transcript can therefore still assert `failed`
  dishonestly — the same trust boundary that already applies to every manual-run field, and the
  reason those records carry a `blindnessCaveat`.
- A model's own reasoning MUST NOT produce `failed`. Where the step finds a weakness with no cited
  attempt, it reports `untested` and records the weakness on the trace.

### 1.2 `CounterAdversarialStatus` — NEW

```ts
export type CounterAdversarialStatus = 'survived' | 'failed' | 'untested';
```

The status of the steelman **for** the claim, applied to the strongest contrary line. A distinct
type from `AdversarialStatus` despite identical members — different findings about different
evidence (research.md §2).

| Value | Meaning | Band consequence |
|---|---|---|
| `survived` | The contrary evidence withstood the strongest case for the claim. | Permits Refuted-from-counter-evidence (with FR-006's other conditions). |
| `failed` | The contrary evidence did not withstand it. | Caps at Doubtful (FR-013). Never above. |
| `untested` | No test was possible, or none ran. | Caps at Doubtful (FR-012). |

### 1.3 `Qualifier` — CHANGED (extended)

```ts
export type Qualifier =
  // Contested — unchanged
  | 'insufficient_evidence'
  | 'conflicting_evidence'
  // Doubtful — NEW, mandatory on every Doubtful band (FR-011a)
  | 'doubtful_no_surviving_support'
  | 'doubtful_outweighed'
  | 'doubtful_strong_silence';
```

One flat union; the `doubtful_` prefix keeps the namespace unambiguous. Precedence when more than
one applies — **burden, then weight, then silence** (research.md §5):

| Precedence | Qualifier | Fires when |
|---|---|---|
| 1 | `doubtful_no_surviving_support` | Zero surviving supporting clusters, ≥1 surviving opposing cluster. |
| 2 | `doubtful_outweighed` | Support survives; opposing side outweighs it on grade or cluster count. |
| 3 | `doubtful_strong_silence` | `silenceFinding === 'strong'` and neither of the above applies. |

**Validation (FR-011a)**: `assembleVerdict()` refuses a `doubtful` band whose qualifier is not a
`doubtful_*` member, and refuses a `contested` band whose qualifier is a `doubtful_*` member. This
mirrors the existing `CAP-UNSPECIFIED` assertion in `src/verdict/assemble.ts` — one place that
enforces the invariant rather than trusting each tree path.

### 1.4 `LedgerInput` — CHANGED (one field added)

```ts
export interface LedgerInput {
  schemaVersion: string;                                  // now '0.2.0'
  // … unchanged fields …
  adversarialStatus: AdversarialStatus;                   // widened, §1.1
  counterAdversarialStatus: CounterAdversarialStatus;     // NEW — required
  silenceFinding: 'none' | 'weak' | 'strong';
  // … unchanged fields …
}
```

**Required, not optional** (FR-004, research.md §2): an absent field is a parse failure naming the
field, never a silent default. The migration supplies the value; the reader never does.

### 1.5 `BAND_ORDER_WEAKEST_FIRST` — CHANGED — `src/schema/bandOrder.ts`

```ts
export const BAND_ORDER_WEAKEST_FIRST: Band[] = [
  'unfalsifiable',   // non-band verdicts, below the scale by local convention
  'unresolvable',
  'refuted',         // ← protocol's own ordering from here down
  'unsupported',
  'doubtful',        // MOVED: was above 'contested'
  'contested',
  'probable',
  'established',
];
```

Corrects Doubtful's rank (FR-038). Consumers and the one behavioural change are in research.md §7.
The module's doc comment must be amended to separate what the protocol orders (the six bands) from
what is our convention (the two non-band verdicts at the bottom).

### 1.6 `Band`, `DiagnosticMark`, `WarrantGrade` — UNCHANGED (deliberately)

- `Band` already contains `doubtful`; this feature makes it reachable, not new.
- `DiagnosticMark` stays `consistent | inconsistent | not_applicable`. FR-035 is an explicit
  decision not to add a symmetric non-diagnostic notion for opposing lines.
- `WarrantGrade`'s top value `physical_documentary` is the protocol's "physical/re-testable". No
  new grade (spec Assumptions).

### 1.7 Version constants — CHANGED — `src/schema/version.ts`

```ts
export const ENGINE_VERSION = '0.3.0';   // was 0.2.0 — band logic changed
export const SCHEMA_VERSION = '0.2.0';   // was 0.1.0 — a required field was added
```

Hand-bumped, per the module's existing note and the constitution's Governance section.
`CORPUS_SCHEMA_VERSION` (`src-corpus/claim-record.ts`) is **unchanged** — authored claim files are
untouched by this feature.

---

## 2. Engine validation — `src/schema/validate.ts`

| Rule | Requirement | Mechanism |
|---|---|---|
| `adversarialStatus` accepts three values | FR-020 | Zod enum widened |
| `counterAdversarialStatus` present and one of three values | FR-002, FR-004 | Zod enum, required, inside the existing `.strict()` object |
| `Qualifier` accepts five values | FR-011a | Zod enum extended (verdict-side only; `Qualifier` is not a `LedgerInput` field) |
| Counter-steelman tested evidence that exists | FR-017 | `.superRefine()` on `ledgerInputSchema`, issue path `['counterAdversarialStatus']` |

**FR-017's predicate**: refuse when `counterAdversarialStatus !== 'untested'` **and** no entry in
`diagnosticityEntries` has `against === 'claim' && mark === 'inconsistent'`. Counted on raw
entries, before normalization — Zod cannot see which lines survive the zero-weight rule, and
duplicating normalization inside the validator is the thing this avoids. The narrow consequence
(an `assertion`-grade opposing line leaves the field inert rather than refused) is harmless and
documented in research.md §4.

Message text must state both halves, because a contributor cannot see the code:

> `counterAdversarialStatus: is 'survived' but no diagnosticity entry marks any line 'inconsistent'
> against the claim — a steelman cannot have tested contrary evidence that does not exist.`

The refusal flows through the existing convention: `validateLedgerInput()` → `{ ok: false, reason }`
→ `makeRefusal(reason)`. The engine still never throws on bad ledger data.

`VERDICT_ONLY_KEYS` is **unchanged**: `counterAdversarialStatus` is a ledger input, not a computed
field, so it must not be listed there.

---

## 3. Tree 1 internal types — `src/trees/tree1-simple-factual.ts`

Not part of the public schema; listed because the decision table depends on them.

```ts
interface SideStrength {        // existing, unchanged
  clusterCount: number;
  bestGrade: WarrantGrade;
}
```

Derived values the new logic needs, all computed from existing inputs:

| Value | Definition | Requirement |
|---|---|---|
| `support` | `strengthOf(lines where diagnosticity.claim === 'consistent')` | existing |
| `counter` | `strengthOf(lines where diagnosticity.claim === 'inconsistent')` | existing |
| `counterReachesPhysical` | `counter.bestGrade === 'physical_documentary'` | FR-006 |
| `counterIsDecisive` | `atLeast(counter.bestGrade, support.bestGrade) && counter.clusterCount >= support.clusterCount` | FR-008 |
| `counterOutweighs` | `compareSides(counter, support) > 0` (existing helper) | FR-011 |

`counterIsDecisive` is pure arithmetic with no judgement field, by decision (FR-008). Note it is
**not** the same as `counterOutweighs`: decisiveness permits equality on both axes and is then
gated by grade and steelman, whereas outweighing requires strict superiority on one. Two physical
clusters, one per side, equal count: decisive is true, outweighs is false — and the band is
Contested-conflicting, because FR-014 preserves that branch and it is tested before the Refuted
check. The ordering of the checks is therefore load-bearing and is fixed by
[contracts/tree1-decision-table.md](./contracts/tree1-decision-table.md).

---

## 4. Stored run record — `corpus/claims/<claim-id>/runs/<run-id>.json`

### 4.1 Shape

```jsonc
{
  "claim": "…",
  "slug": "…",
  "result": {
    "kind": "completed",
    "ledger": { "schemaVersion": "0.2.0", "…": "…",
                "counterAdversarialStatus": "untested" },   // NEW
    "trace":  { "…": "…" }
  },
  "verdict": { "band": "…", "qualifier": "…", "engineVersion": "…", "schemaVersion": "…" },
  "provenance": {
    "producedBy": "tools/manual-run",
    "originalSchemaVersion": "0.1.0",                       // NEW — immutable
    "…": "…"
  }
}
```

### 4.2 `provenance.originalSchemaVersion` — NEW

The schema version in force when the record was **first written**. Set once at creation; never
changed by any migration (FR-003a).

It lives on `provenance`, not on the ledger, for a reason that matters: the engine must never read
it. A band that varied with a record's age would break Principle I's guarantee that the band is a
pure function of the ledger. `provenance` is already typed `Record<string, unknown>` in
`src-corpus/run-records.ts`, so this needs no engine-schema change at all.

**How the report uses it (FR-027)**: a field introduced after a record's `originalSchemaVersion`
is by definition migration-supplied. One field covers every future addition — F-03's
`protocol_version` and `registry_version` stamps reuse it unchanged (FR-005), with no per-field
provenance map to maintain.

For the three existing records `originalSchemaVersion` is `"0.1.0"`. For records written by a
0.3.0 pipeline it equals the then-current `SCHEMA_VERSION`.

### 4.3 Migration state machine

```text
                    ┌─────────────────────────────────┐
                    │ on disk: ledger.schemaVersion   │
                    └─────────────────────────────────┘
                                   │
            ┌──────────────────────┼──────────────────────┐
            │ "0.1.0"              │ "0.2.0"              │ anything else
            ▼                      ▼                      ▼
   ┌──────────────────┐   ┌──────────────────┐   ┌──────────────────────┐
   │ MIGRATE          │   │ SKIP (idempotent)│   │ FAIL, naming file    │
   │ + counterAdv…    │   │ report unchanged │   │ and version (FR-037) │
   │   = "untested"   │   └──────────────────┘   └──────────────────────┘
   │ + provenance.    │
   │   originalSchema │
   │   Version="0.1.0"│
   │ + schemaVersion  │
   │   = "0.2.0"      │
   │ nothing else     │
   └──────────────────┘
```

Invariants (FR-003):
- **Idempotent** — a second pass changes zero files.
- **Nothing else changes.** Every other byte is preserved, including key order where the JSON
  writer allows it, so the diff a reviewer reads is exactly the three additions.
- **Reports per file** — changed or skipped, with a total. A migration whose output is silence is
  indistinguishable from one that did nothing.
- **Reusable version walk** (FR-005) — the script is a sequence of version-to-version steps, so
  F-03 adds a `0.2.0 → 0.3.0` step rather than a second script.

### 4.4 Read-time version gate — `src-corpus/run-records.ts`

```ts
export const SUPPORTED_LEDGER_SCHEMA_VERSIONS = ['0.2.0'] as const;
```

`parseRunRecord()` gains an early check against this set, throwing `RunRecordError` naming the
file, the found version, the supported set, and the migration command (FR-004, FR-037). This is a
generator build failure, not a page.

`displayedVerdict()`'s existing `drift: 'uncheckable'` path is **UNCHANGED (deliberately)** — it
handles a *supported* record whose contents today's engine refuses, which is a publishable fact.
The distinction is schema-shape versus ledger-contents; research.md §3.

### 4.5 Manual-run transcripts — UNCHANGED (deliberately)

`tools/manual-run/transcripts/*/transcript.json` are prompt/answer lists, not ledgers. They carry
no schema version and no ledger field, so there is nothing to migrate. Replaying an old transcript
against a pipeline that has a new step simply finds no answer for it; FR-033 requires the harness
to name the missing step rather than fail obscurely.

---

## 5. Vocabulary — `src-corpus/vocabulary.ts`

### 5.1 `refuted` — CHANGED (a correction, not an addition)

The current definition recites the **withdrawn 0.2.0 bar verbatim**:

> "Evidence against the claim clears the same bar that establishing it would require: two or more
> independent lines at documentary strength or better."

That is exactly the rule FR-007 withdraws. It must be rewritten to the protocol's three routes —
retraction or fabrication of load-bearing evidence, a decisive contrary physical/re-testable
cluster that survived a steelman for the claim, or a documented adversarial failure on the
load-bearing evidence. Not flagged in the spec; found by reading the file, and it would otherwise
ship a glossary that contradicts the engine on the page that explains it.

### 5.2 New entries

| Group | Term | Plain | Must convey |
|---|---|---|---|
| Qualifiers | `doubtful_no_surviving_support` | "nothing supports it, and evidence points against" | Both facts; neither dropped (FR-011c) |
| Qualifiers | `doubtful_outweighed` | "the evidence against is stronger" | Support exists and loses |
| Qualifiers | `doubtful_strong_silence` | "expected evidence is missing" | Absence, unexplained — not contrary evidence |
| Adversarial | `counterAdversarialStatus` | "whether we tried to defeat the evidence against" | The mirror of the steelman; and that `untested` is a limitation of the run, not a finding (FR-022, FR-026) |
| Adversarial | `failed` (on the lead) | "a real-world test the evidence did not survive" | That a citation is required — not our own argument (FR-020a) |

### 5.3 `doubtful` band definition — CHANGED (sharpened)

Currently "The evidence leans against the claim without meeting the bar required to call it
refuted." Accurate but now incomplete: it must also cover the no-surviving-support and
strong-silence routes, since all three now land here and a reader needs to know which one they are
looking at.

---

## 6. Pipeline types — `src-pipeline/types.ts`

```ts
export interface CounterSteelmanOutput {          // NEW
  status: CounterAdversarialStatus;
  performed: boolean;                 // the step ran and tested something
  testedOriginId: string | null;      // null when nothing was testable
  reason: string;                     // always populated; the trace quotes it
}
```

`performed` is reported by the step itself, never inferred from `status` — the lesson from the
`steelman.performed` / `revisionOccurred` contradiction fixed on 2026-09-15, where `untested`
covered both "no test was possible" and "the test ran and found something", so it could not stand
in for whether a test happened.

`AdversarialOutput` gains `failed` in its `status` union and a `citedAttemptOriginId: string | null`
field, which must be non-null whenever `status === 'failed'` (FR-020a).

`RunTrace.steps` is unchanged in shape; the new step appends `counter-steelman`, or
`skip-step:counter-steelman` while unbuilt (FR-033).

---

## 7. Traceability

| Requirement | Where it lands |
|---|---|
| FR-001, FR-002 | §1.1, §1.2, §1.4, §1.7 |
| FR-003, FR-003a | §4.2, §4.3 |
| FR-004 | §1.4, §4.4 |
| FR-005 | §4.3 (version walk), §4.2 (one provenance field) |
| FR-006, FR-007, FR-008, FR-009, FR-010 | §3 + contracts/tree1-decision-table.md |
| FR-011, FR-011a, FR-011b, FR-011c | §1.3, §3, §5.2 |
| FR-012, FR-013, FR-014, FR-015 | contracts/tree1-decision-table.md |
| FR-016, FR-017, FR-018 | §1.2, §2 |
| FR-019 | `AGENT-PROTOCOL-v3.md` (slice A; no data-model impact) |
| FR-020, FR-020a, FR-020b | §1.1, §6 |
| FR-021, FR-022 | contracts/tree1-decision-table.md (clause column) |
| FR-023, FR-024, FR-025 | `tests/fixtures/` — see quickstart.md |
| FR-026, FR-027, FR-028 | §4.2, §5 |
| FR-029 – FR-034 | §6 + research.md §8 |
| FR-035 | §1.6 (explicit no-change) |
| FR-036, FR-037 | §1.3 (verdict assertion), §2 (message text), §4.3, §4.4 |
| FR-038 | §1.5 |
