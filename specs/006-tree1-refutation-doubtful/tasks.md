---

description: "Task list for engine 0.3.0 — Tree 1 refutation per protocol, Doubtful reachable, symmetric steelman"
---

# Tasks: Engine 0.3.0 — Tree 1 Refutation per Protocol, Doubtful Reachable, Symmetric Steelman

**Input**: Design documents from `/specs/006-tree1-refutation-doubtful/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: **REQUIRED, not optional.** The constitution's Development Workflow section makes the
fixture suite "the correctness foundation for this whole engine" and the merge gate for any engine
change, and FR-023/FR-024/FR-025 name the fixtures by id. Fixtures are written **before** the
engine change in each case, so the new behaviour is specified by a failing test first.

**Organization**: Tasks are grouped by user story. Note the execution order below is **not**
priority order — US3 (P2, the migration) must land before US1 (P1, the engine) or the repository
cannot be green, because `src-corpus` tests read the real corpus and the schema version will have
moved. Priority still describes user value; dependency describes order.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US4, mapping to spec.md's user stories
- Exact file paths are given in every task

## Path Conventions

This repo is a multi-package single project (plan.md → Project Structure):

- `src/` — the engine. Pure, offline, methodology-reviewed, lint-fenced against non-determinism
- `src-pipeline/` — the judgment pipeline
- `src-corpus/` — corpus reader and report generator
- `tests/` — fixture suite and helpers
- `tools/` — migration and the manual-run harness

---

## Phase 1: Setup (Protocol Amendment and Baseline)

**Purpose**: establish the baseline and land the protocol amendment. Nothing else may merge first —
the engine must never carry a rule with no protocol source (plan.md → slice A).

- [X] T001 Record the pre-change baseline by running `npx vitest run`, `npx tsc -p tsconfig.json --noEmit` and `npx eslint src src-corpus`; confirm 338 tests pass and both checks are clean, and note the count in the commit message for the first engine commit
- [X] T002 Amend `AGENT-PROTOCOL-v3.md` to add the counter-steelman as a named step after the existing "Steelman (mandatory, before any band)" section: define it as "the strongest available case FOR the claim against the contrary evidence", with outputs **Survived** / **Failed** / **Untested**, mirroring Step 7's output format (FR-016, FR-019)
- [X] T003 Amend `AGENT-PROTOCOL-v3.md` Tree 1's Refuted clause to state that "decisive contrary physical/re-testable cluster" requires the counter-steelman to have been Survived, and that a decisive cluster is one whose grade is at least the supporting side's and whose cluster count is not below it (FR-008, FR-019)
- [X] T004 Amend `AGENT-PROTOCOL-v3.md`'s Bands section to add the mandatory Doubtful qualifier beside Contested's — one of "no surviving support", "outweighed", "strong silence" — and to state that Unsupported requires nothing to survive on either side (FR-011a, FR-011b, FR-019)
- [X] T005 Add a dated amendment note to `AGENT-PROTOCOL-v3.md` citing feature `006-tree1-refutation-doubtful` and the 2026-09-17 methodology review recorded in `PROJECT-TRACKER.md`, so the protocol change is traceable to the decision that authorised it (FR-019)

**Checkpoint**: the protocol states every rule the engine is about to implement. Suite still green
(nothing in code has changed).

---

## Phase 2: Foundational (Schema — Blocks Every Story)

**Purpose**: the schema change every story depends on. Types and validation only — no band logic
moves here, so the suite stays green except where a required field is newly absent.

**⚠️ CRITICAL**: no user story work can begin until this phase is complete.

- [ ] T006 In `src/schema/ledger.ts`, widen `AdversarialStatus` to `'survived' | 'failed' | 'untested'` and document in a comment that `failed` requires a cited real-world attempt per FR-020a — never a model's own finding (FR-020, data-model §1.1)
- [ ] T007 In `src/schema/ledger.ts`, add `export type CounterAdversarialStatus = 'survived' | 'failed' | 'untested';` as a **distinct type** from `AdversarialStatus` (identical members, different finding — research.md §2), with a comment stating it describes the steelman FOR the claim against the contrary evidence (FR-002, FR-016)
- [ ] T008 In `src/schema/ledger.ts`, extend `Qualifier` with exactly three members — `'doubtful_no_surviving_support' | 'doubtful_outweighed' | 'doubtful_strong_silence'` — keeping `'insufficient_evidence'` and `'conflicting_evidence'` unchanged, in one flat union (FR-011a, data-model §1.3)
- [ ] T009 In `src/schema/ledger.ts`, add the required field `counterAdversarialStatus: CounterAdversarialStatus` to `LedgerInput`, positioned immediately after `adversarialStatus` so the two mirrors read adjacently. **Required, not optional** — an absent field must be a parse failure, never a default (FR-002, FR-004, data-model §1.4)
- [ ] T010 In `src/schema/version.ts`, set `ENGINE_VERSION = '0.3.0'` and `SCHEMA_VERSION = '0.2.0'`, leaving the module's hand-bump rationale comment intact (FR-001, FR-002, data-model §1.7)
- [ ] T011 In `src/schema/bandOrder.ts`, move `'doubtful'` below `'contested'` so `BAND_ORDER_WEAKEST_FIRST` reads `unfalsifiable, unresolvable, refuted, unsupported, doubtful, contested, probable, established` (FR-038, data-model §1.5)
- [ ] T012 In `src/schema/bandOrder.ts`, amend the module doc comment to separate what the protocol orders (the six bands, per its Bands section) from what is local convention (the two non-band verdicts, Unfalsifiable and Unresolvable, pinned at the bottom) — the current comment claims the protocol orders nothing, which is no longer accurate (FR-038, research.md §7)
- [ ] T013 In `src/schema/validate.ts`, widen the `adversarialStatus` Zod enum to the three values and add a `counterAdversarialStatus` enum to `ledgerInputSchema`'s `.strict()` object as a required field (FR-002, FR-004)
- [ ] T014 In `src/schema/validate.ts`, add a `.superRefine()` to `ledgerInputSchema` implementing FR-017: refuse when `counterAdversarialStatus !== 'untested'` **and** no entry in `diagnosticityEntries` has `against === 'claim' && mark === 'inconsistent'`. Set the issue path to `['counterAdversarialStatus']` so the existing message formatter names the field. Message must state both halves, e.g. "is 'survived' but no diagnosticity entry marks any line 'inconsistent' against the claim — a steelman cannot have tested contrary evidence that does not exist" (FR-017, FR-037, data-model §2)
- [ ] T015 In `src/schema/validate.ts`, add a comment at the `superRefine` explaining the deliberate narrow gap: the count is over raw `diagnosticityEntries`, not surviving lines, because Zod runs before normalization; an `assertion`-grade opposing line therefore leaves the field inert rather than refused, which is harmless because no Refuted path fires with zero opposing clusters (research.md §4)
- [ ] T016 Verify `counterAdversarialStatus` is **not** added to `VERDICT_ONLY_KEYS` in `src/schema/validate.ts` — it is a ledger input, not a computed field, and listing it would make every valid ledger refuse (data-model §2)
- [ ] T017 In `tests/fixtures/helpers.ts`, add `counterAdversarialStatus: 'untested'` to `baseLedger()`'s defaults and update its `schemaVersion` default to `'0.2.0'`, so all 24 existing fixtures keep compiling and passing unchanged
- [ ] T018 In `src-pipeline/assemble-ledger.ts`, add `counterAdversarialStatus` to `AssembleLedgerInput` and supply it on the returned `LedgerInput`; for now pass `'untested'` from both the skip branch and the full path in `src-pipeline/run-pipeline.ts`, so the pipeline compiles against the new schema before US4 populates it properly (FR-002)
- [ ] T019 Run `npx tsc -p tsconfig.json --noEmit` and fix every compile error the new required field surfaces across `src-pipeline/`, `src-corpus/`, `dashboard/`, `ui/` and `tools/` — the field being required is what makes these errors appear, and each one is a call site that must now state the value explicitly

**Checkpoint**: types and validation are at 0.2.0. `npx tsc` is clean. The fixture suite passes
(helpers supply the new field). `src-corpus` tests that read the real corpus **now fail** — the
committed records are still at 0.1.0. US3 fixes that, which is why it runs next.

---

## Phase 3: User Story 3 — Stored runs survive the schema change (Priority: P2) ⬅ runs first

**Goal**: every committed record reads, renders and reports honestly after the schema bump; the
migration is idempotent and reusable by the next schema change.

**Independent Test**: run the migration over the corpus, then generate every claim's report. Both
succeed; each page shows the new field as untested-by-migration; a second migration pass changes
nothing.

**Why first despite P2**: the schema bump in Phase 2 leaves three committed records unreadable.
Until they are migrated the repository has no green state, so no later story can be validated.

### Tests for User Story 3

- [ ] T020 [P] [US3] Add `src-corpus/tests/schema-version-gate.test.ts` asserting that `parseRunRecord()` on a fixture record whose `result.ledger.schemaVersion` is `'0.1.0'` throws `RunRecordError` whose message contains the file path, the string `0.1.0`, the supported version, and the migration command (FR-004, FR-037, SC-006). Use a fixture under `src-corpus/tests/` — never un-migrate the real corpus
- [ ] T021 [P] [US3] Add `tools/tests/migrate-run-records.test.ts` asserting the migration is idempotent: run it twice over a temp copy of a 0.1.0 record, assert the first pass reports one change and the second reports zero, and that the bytes after pass two equal the bytes after pass one (FR-003, SC-004)
- [ ] T022 [P] [US3] In the same test file, assert the migration changes **nothing else**: deep-diff a record before and after and assert exactly three differences — `result.ledger.schemaVersion` changed, `result.ledger.counterAdversarialStatus` added as `'untested'`, `provenance.originalSchemaVersion` added as `'0.1.0'` (FR-003, FR-003a)
- [ ] T023 [P] [US3] In the same test file, assert the migration **fails without writing** when any file carries an unknown or absent `schemaVersion`, naming the file and the version found, and that a file already processed in that run is left untouched (contracts/run-record-migration.md §3.1 — all-or-nothing)

### Implementation for User Story 3

- [ ] T024 [US3] Create `tools/migrate-run-records.mts` with the version-walk structure from contracts/run-record-migration.md §3.3: an exported `MigrationStep` interface `{ from: string; to: string; apply(record, file): void }` and a `STEPS` table whose only entry is `{ from: '0.1.0', to: '0.2.0', apply: addCounterAdversarialStatus }`. A record walks every applicable step in order (FR-003, FR-005)
- [ ] T025 [US3] In `tools/migrate-run-records.mts`, implement `addCounterAdversarialStatus`: set `result.ledger.counterAdversarialStatus = 'untested'`, set `provenance.originalSchemaVersion = '0.1.0'` **only if absent** (it is immutable once written), and set `result.ledger.schemaVersion = '0.2.0'`. Touch nothing else (FR-003, FR-003a)
- [ ] T026 [US3] In `tools/migrate-run-records.mts`, implement the CLI: dry-run by default, `--write` to apply, optional `--claim <claim-id>` to narrow. Read and plan **every** file before writing any, so a failure anywhere leaves the corpus untouched (contracts/run-record-migration.md §3.1)
- [ ] T027 [US3] In `tools/migrate-run-records.mts`, implement reporting: one line per file naming the version transition and the fields added, plus a closing total of migrated / skipped / failed. A migration whose output is silence is indistinguishable from one that did nothing (FR-003)
- [ ] T028 [US3] In `src-corpus/run-records.ts`, export `const SUPPORTED_LEDGER_SCHEMA_VERSIONS = ['0.2.0'] as const;` — a set, not an equality test against `SCHEMA_VERSION`, so a future bump need not be a flag-day for the whole corpus (research.md §3, contracts §4.2)
- [ ] T029 [US3] In `src-corpus/run-records.ts`, add the version gate as the first check inside `parseRunRecord()` after the JSON-object check, throwing `RunRecordError` naming the file, the found version, the supported set, and `node --import tsx tools/migrate-run-records.mts --write` (FR-004, FR-037)
- [ ] T030 [US3] In `src-corpus/run-records.ts`, add a comment at the gate distinguishing it from `displayedVerdict()`'s existing `drift: 'uncheckable'` path: this gate is a **generator build failure** on schema shape and must never become a page; `uncheckable` handles a supported record whose **contents** the engine refuses, which is a publishable fact (research.md §3)
- [ ] T031 [US3] Confirm `displayedVerdict()` in `src-corpus/run-records.ts` is left **unchanged** — its `uncheckable` branch is deliberate and this feature must not fold the two causes together (research.md §3)
- [ ] T032 [US3] In `src-corpus/run-records.ts`, expose the record's `provenance.originalSchemaVersion` on `StoredRun` (a typed optional `originalSchemaVersion?: string`) so the renderer can decide what to label as migration-supplied without reaching into the untyped `provenance` bag (FR-027, data-model §4.2)
- [ ] T033 [US3] Run `node --import tsx tools/migrate-run-records.mts` (dry run) and confirm it plans exactly three records, all `0.1.0 → 0.2.0`, zero failures (contracts §3.4)
- [ ] T034 [US3] Run `node --import tsx tools/migrate-run-records.mts --write`, then `git diff corpus/` and confirm the diff is exactly the three additions per file plus one version change — no reordering, no reformatting, no other field touched (FR-003)
- [ ] T035 [US3] Run the migration a second time with `--write` and confirm it reports `0 migrated, 3 skipped` and produces no diff (FR-003, SC-004)
- [ ] T036 [US3] Run `npx vitest run` and confirm the suite is green again, including the `src-corpus` tests that read the real corpus

**Checkpoint**: the repository is green. Three records at schema 0.2.0, each carrying an immutable
`originalSchemaVersion`. The engine still computes 0.2.0-era bands — US1 changes that.

---

## Phase 4: User Story 1 — A methodology reviewer confirms the engine matches the protocol (Priority: P1) 🎯 MVP

**Goal**: Tree 1 reproduces the protocol's Tree 1 clauses exactly — three Refuted routes, four
Doubtful paths, each recording the clause it implements.

**Independent Test**: with no network and no credentials, run the fixture suite. Every Tree 1
fixture names the protocol clause it exercises; every fixture passes; the nine fixtures in FR-023
exist and encode the bands this spec requires.

**This is the methodology-review payload.** It is the slice a reviewer reads beside
[contracts/tree1-decision-table.md](./contracts/tree1-decision-table.md).

### Tests for User Story 1 — write these FIRST and confirm they FAIL

> Each fixture is one file under `tests/fixtures/cases/`, exporting `case_: FixtureCase` with an
> `id`, a `protocolClause` quoting the protocol verbatim, an `input` built with `baseLedger()`, and
> an `expected` band. They are discovered automatically by `tests/suite/run-fixtures.test.ts`.

- [ ] T037 [P] [US1] Rework `tests/fixtures/cases/tree1-refuted-by-counter-evidence.ts`: one opposing cluster at `startingGrade: 'physical_documentary'` marked `inconsistent`, `counterAdversarialStatus: 'survived'`, no support. Expect `refuted`. Update `protocolClause` to quote "decisive contrary physical/re-testable cluster" and rewrite the file comment — it currently describes the withdrawn mirrored bar (FR-006, FR-008)
- [ ] T038 [P] [US1] Rename `tests/fixtures/cases/tree1-unsupported-counter-below-bar.ts` to `tests/fixtures/cases/tree1-doubtful-no-surviving-support.ts` (`git mv`), change `id` to match, and change `expected` to `{ band: 'doubtful', qualifier: 'doubtful_no_surviving_support' }`. Rewrite the comment: Unsupported is for nothing surviving on either side; here something survives and points against the claim (FR-011b)
- [ ] T039 [P] [US1] Add `tests/fixtures/cases/tree1-doubtful-counter-outweighs.ts`: support of one `testimony` cluster, opposition of two `contemporaneous_record` clusters, `counterAdversarialStatus: 'untested'`. Expect `{ band: 'doubtful', qualifier: 'doubtful_outweighed' }`, clause quoting "contrary diagnostic evidence outweighs support on grade or count" (FR-011)
- [ ] T040 [P] [US1] Add `tests/fixtures/cases/tree1-doubtful-physical-counter-untested.ts`: one opposing `physical_documentary` cluster, no support, `counterAdversarialStatus: 'untested'`. Expect `doubtful`, and assert the capping conditions name the unperformed counter-steelman (FR-012, FR-022)
- [ ] T041 [P] [US1] Add `tests/fixtures/cases/tree1-doubtful-physical-counter-failed.ts`: same shape with `counterAdversarialStatus: 'failed'`. Expect `doubtful` — `failed` must never produce a band above Doubtful (FR-013)
- [ ] T042 [P] [US1] Add `tests/fixtures/cases/tree1-counter-at-contemporaneous-no-longer-refutes.ts`: the exact 0.2.0 refutation input — two opposing clusters at `contemporaneous_record`, no support, `counterAdversarialStatus: 'survived'`, `silenceFinding: 'none'`. Expect `doubtful`, **not** `refuted`. This is the regression that proves the withdrawn bar is gone (FR-007, SC-003)
- [ ] T043 [P] [US1] Add `tests/fixtures/cases/tree1-refuted-adversarial-failed.ts`: support that would otherwise reach Established, plus `adversarialStatus: 'failed'`, plus an origin representing the cited real-world attempt. Expect `refuted`, clause quoting "adversarial Failed on the load-bearing evidence". Comment must state that the cited attempt is an origin in the ledger per FR-020a (FR-020)
- [ ] T044 [P] [US1] Add `tests/fixtures/cases/tree1-doubtful-strong-silence.ts`: support that would otherwise reach Probable, `silenceFinding: 'strong'`, no opposing lines. Expect `{ band: 'doubtful', qualifier: 'doubtful_strong_silence' }`, clause quoting "or an unexplained strong silence finding" (FR-015)
- [ ] T045 [P] [US1] Add `tests/fixtures/cases/aggregate-doubtful-below-contested.ts` as an `aggregate` fixture: two load-bearing sub-claims, one `doubtful` and one `contested`. Expect `doubtful` as the minimum, clause citing FR-035's minimum-of-load-bearing rule (FR-038)
- [ ] T046 [P] [US1] Add `src/tests/validate-counter-steelman.test.ts` (or extend the existing schema test) asserting that `evaluate()` on a ledger with `counterAdversarialStatus: 'survived'` and no `inconsistent` diagnosticity entry returns a verdict whose `refusalReason` names `counterAdversarialStatus` — and does **not** throw (FR-017, FR-037)
- [ ] T047 [P] [US1] Add a test asserting no input consisting only of model-generated reasoning can reach `refuted`: a ledger with `adversarialStatus: 'untested'`, a recorded weakness, and no cited attempt origin must not band `refuted` (SC-006a, FR-020b)
- [ ] T048 [US1] Run `npx vitest run tests/suite` and confirm the nine new/reworked fixtures **FAIL** against the unchanged engine, for the expected reasons. A fixture that passes before the engine changes is testing nothing

### Implementation for User Story 1

- [ ] T049 [US1] In `src/trees/tree1-simple-factual.ts`, add the Refuted-from-`adversarialStatus === 'failed'` check immediately after the existing retraction check, returning `refuted` with a condition quoting "adversarial Failed on the load-bearing evidence". **Placement at the top is load-bearing**: it is what keeps the downstream Established and Probable gates sound (FR-020, contracts/tree1-decision-table.md → ordering)
- [ ] T050 [US1] In `src/trees/tree1-simple-factual.ts`, rewrite the Established gate's `establishedAdversarial` test as an explicit `input.adversarialStatus === 'survived'` and the Probable gate's test as an explicit allow-list `=== 'survived' || === 'untested'` — never `!== 'failed'` or `!== 'survived'`, which are equivalent today and would silently diverge at the next added value (research.md §1)
- [ ] T051 [US1] In `src/trees/tree1-simple-factual.ts`, replace `counterMeetsRefutationBar` with two derived values: `counterReachesPhysical` (`counter.bestGrade === 'physical_documentary'`) and `counterIsDecisive` (`atLeast(counter.bestGrade, support.bestGrade) && counter.clusterCount >= support.clusterCount`). Delete the 2-cluster / contemporaneous-record / no-strong-silence conjunction entirely (FR-006, FR-007, FR-008, FR-009)
- [ ] T052 [US1] In `src/trees/tree1-simple-factual.ts`, narrow the Unsupported branch to fire only when **nothing** survives on either side; a ledger with zero support and at least one surviving opposing cluster must fall through to the Doubtful paths (FR-011b)
- [ ] T053 [US1] In `src/trees/tree1-simple-factual.ts`, order the post-partition checks exactly as contracts/tree1-decision-table.md specifies: Contested-conflicting (row 7) **before** Refuted-by-counter-evidence (row 8), because decisiveness permits equality on both axes and FR-014 requires an equal-grade equal-count deadlock to stay Contested-conflicting
- [ ] T054 [US1] In `src/trees/tree1-simple-factual.ts`, implement row 8: `refuted` when `counterReachesPhysical && counterIsDecisive && counterAdversarialStatus === 'survived'`, recording a condition quoting "decisive contrary physical/re-testable cluster" and naming the cluster count and grade (FR-006, FR-021)
- [ ] T055 [US1] In `src/trees/tree1-simple-factual.ts`, implement row 9: when row 8's grade and decisiveness conditions hold but `counterAdversarialStatus !== 'survived'`, return `doubtful` with a capping condition naming the counter-steelman as not performed (for `'untested'`) or as failed (for `'failed'`). The text must read as a limitation of the run, not a finding about the claim (FR-012, FR-013, FR-022)
- [ ] T056 [US1] In `src/trees/tree1-simple-factual.ts`, implement rows 10–12 — the three remaining Doubtful paths — applying the qualifier precedence **burden, then weight, then silence**: `doubtful_no_surviving_support` when `support.clusterCount === 0 && counter.clusterCount > 0`; else `doubtful_outweighed` when `compareSides(counter, support) > 0`; else `doubtful_strong_silence` when `silenceFinding === 'strong'` (FR-011, FR-011b, FR-015, research.md §5)
- [ ] T057 [US1] In `src/trees/tree1-simple-factual.ts`, ensure every Doubtful return records **all** applicable capping clauses even though the qualifier names only one — a reader must see the silence finding even when the qualifier names the burden (FR-011c, FR-021, research.md §5)
- [ ] T058 [US1] In `src/trees/tree1-simple-factual.ts`, rewrite the module's header comment: it currently documents the mirrored-Established refutation bar as the design. Replace with the protocol's three Refuted routes, the four Doubtful paths, the qualifier precedence, and a pointer to contracts/tree1-decision-table.md (FR-021)
- [ ] T059 [US1] In `src/verdict/assemble.ts`, add the qualifier invariant alongside the existing `CAP-UNSPECIFIED` assertion: a `doubtful` band must carry a `doubtful_*` qualifier and a `contested` band must carry `insufficient_evidence` or `conflicting_evidence`; a mismatch is a refusal naming the field (FR-011a, data-model §1.3)
- [ ] T060 [US1] Verify `src/normalize/diagnosticity.ts` is **unchanged** — FR-035 is an explicit decision that the non-diagnostic exclusion stays asymmetric, and `tree1-not-applicable-never-corroborates` must still pass
- [ ] T061 [US1] Run `npx vitest run` and confirm every fixture passes, including the two frozen ones. Then run `git diff --exit-code tests/fixtures/cases/tree1-contested-conflicting-evidence.ts tests/fixtures/cases/tree1-counter-evidence-blocks-established.ts` and confirm **no output** — FR-024 requires both unmodified. If either fails, **stop and raise it**; do not edit the fixture
- [ ] T062 [US1] Run `npx tsc -p tsconfig.json --noEmit` and `npx eslint src src-corpus`; both must be clean

**Checkpoint**: the engine reproduces the protocol. Two committed records now compute `doubtful`
where they recorded `refuted` — expected (research.md §6), and rendered as drift by US2.

---

## Phase 5: User Story 2 — A reader sees why counter-evidence did not refute (Priority: P1)

**Goal**: the report explains, in plain language, that a claim is not marked false because the
evidence against it has not been stress-tested — and that this is a limitation of the run.

**Independent Test**: regenerate the Great Wall report. It shows the recorded band (Refuted, 0.2.0),
the current band (Doubtful, 0.3.0), marks the record superseded, and names the missing
counter-steelman as the capping condition.

### Tests for User Story 2

- [ ] T063 [P] [US2] Extend `src-corpus/tests/render-claim.test.ts` to assert a rendered page for a record whose `counterAdversarialStatus` is `'untested'` and whose `originalSchemaVersion` predates the field contains the plain-language rendering, the exact protocol term, and wording that attributes the value to migration rather than to a test result (FR-026, FR-027, SC-006b)
- [ ] T064 [P] [US2] Extend `src-corpus/tests/render-claim.test.ts` to assert that a Doubtful verdict's qualifier is rendered with both facts it carries — nothing supports the claim, and surviving evidence points against it — with neither dropped (FR-011c)
- [ ] T065 [P] [US2] Add a test asserting the glossary contains no occurrence of the withdrawn 0.2.0 refutation bar wording ("two or more independent lines at documentary strength"), so the correction cannot silently regress (data-model §5.1)

### Implementation for User Story 2

- [ ] T066 [US2] In `src-corpus/vocabulary.ts`, rewrite the `refuted` definition. It currently recites the **withdrawn** bar verbatim: "Evidence against the claim clears the same bar that establishing it would require: two or more independent lines at documentary strength or better." Replace with the protocol's three routes — retraction or fabrication of load-bearing evidence, a decisive contrary physical/re-testable cluster that survived a steelman for the claim, or a documented adversarial failure on the load-bearing evidence (data-model §5.1)
- [ ] T067 [US2] In `src-corpus/vocabulary.ts`, sharpen the `doubtful` definition to cover all three routes that now reach it — contrary evidence outweighing support, no surviving support at all, and an unexplained strong silence — so a reader can tell which one they are looking at (data-model §5.3)
- [ ] T068 [US2] In `src-corpus/vocabulary.ts`, add the three Doubtful qualifiers to `QUALIFIERS` with the plain-language renderings in data-model §5.2: `doubtful_no_surviving_support` → "nothing supports it, and evidence points against"; `doubtful_outweighed` → "the evidence against is stronger"; `doubtful_strong_silence` → "expected evidence is missing"
- [ ] T069 [US2] In `src-corpus/vocabulary.ts`, add entries for `counterAdversarialStatus` ("whether we tried to defeat the evidence against") and for the lead's `failed` value ("a real-world test the evidence did not survive"), each stating what the term does **not** mean: `untested` is a limitation of the run, and `failed` requires a citation rather than our own argument (FR-020a, FR-022, FR-026)
- [ ] T070 [US2] In `src-corpus/render-claim.ts`, render the counter-steelman status in the evidence or process section, with the exact protocol term beside its plain-language rendering, consistent with how `adversarialStatus` is already presented (FR-026)
- [ ] T071 [US2] In `src-corpus/render-claim.ts`, label a field as supplied by migration when it was introduced after the record's `originalSchemaVersion` — for the counter-steelman that means stating the contrary evidence was never tested **because the step did not exist when the run was made**, not that a test returned nothing (FR-027, data-model §4.2)
- [ ] T072 [US2] In `src-corpus/render-claim.ts`, confirm every new string goes through the existing escape-at-the-boundary path in `src-corpus/html.ts` and constructs only allowlisted tags — no parse-then-sanitise path may be introduced
- [ ] T073 [US2] Regenerate all three reports with `node --import tsx src-corpus/cli.ts <claim-id>` and walk the quickstart.md Part 4 checklist on each page: no numeric score anywhere; the claim is not marked false; the reason reads as a run limitation; the record is unmodified and the previous verdict is still visible with its engine version (SC-005, FR-028, FR-036)
- [ ] T074 [US2] Confirm the two drifting records show exactly the bands research.md §6 predicts — Great Wall and the wealth-concentration record both `refuted → doubtful`, the vaccines record unchanged at `contested`. **If a third band moves, stop** — the engine is not doing what the plan says

**Checkpoint**: US1 + US2 + US3 deliver a complete, honest, offline feature. Refuted is reachable by
retraction and by documented adversarial failure, but not yet from counter-evidence. The page says
so. **This is a valid stopping point** (plan.md → slice E is the cut line).

---

## Phase 6: User Story 4 — The pipeline stress-tests contrary evidence (Priority: P3)

**Goal**: a blind step builds the strongest case for the claim against its strongest contrary line,
which is what makes Refuted-from-counter-evidence reachable again.

**Independent Test**: replay the Great Wall transcript through the manual-run harness with a human
answering the new step. The run completes, the ledger carries the outcome, the trace shows the
step, and the engine reaches Refuted only when the answer is "survived".

**Cut line**: if the feature must shrink, it shrinks here. FR-033's skip stamp is then the shipped
behaviour and counter-evidence caps at Doubtful — the conservative failure the owner chose.

### Tests for User Story 4

- [ ] T075 [P] [US4] Add `src-pipeline/tests/counter-steelman.test.ts` asserting the step makes **no model call** and records `untested` with the reason "no contrary evidence to test" when no diagnosticity output marks a line `inconsistent` (FR-031)
- [ ] T076 [P] [US4] In the same file, assert the step's prompt contains the claim text and exactly one opposing origin's content wrapped as untrusted data, and contains **no** warrant grade, no other origin, no rival, and no ledger field (FR-030, FR-034)
- [ ] T077 [P] [US4] In the same file, assert an exhausted remediation budget yields `untested` and never `survived`, and that every attempt appears in the returned attempts list (FR-032)
- [ ] T078 [P] [US4] In the same file, assert line selection picks an `inconsistent` line over a higher-graded `consistent` one, and that a line with **no** diagnosticity output is **excluded** — unlike the existing adversarial step, a missing mark is not evidence of contradiction (research.md §8)
- [ ] T079 [P] [US4] Extend `src-pipeline/tests/adversarial.test.ts` to assert the step reports `failed` only when a cited attempt origin is present, and reports `untested` with the weakness on the trace when it finds a weakness with no citation (FR-020a, FR-020b)

### Implementation for User Story 4

- [ ] T080 [US4] In `src-pipeline/adversarial.ts`, extract `pickLeadOrigin`'s ranking into an exported `pickStrongestLine(origins, grades, diagnostics, bears)` where `bears: (mark: DiagnosticMark | undefined) => boolean`, keeping the `assertion`-grade exclusion and bearing-before-grade ordering. Pass `m => m !== 'not_applicable'` from the existing call site so its behaviour is byte-identical (research.md §8)
- [ ] T081 [US4] Create `src-pipeline/counter-steelman.ts` with `runCounterSteelman(claim, origins, grades, diagnostics, llm)` returning `CounterSteelmanOutput`. Select the line with `pickStrongestLine(..., m => m === 'inconsistent')` — **strict**, excluding `undefined`, with a comment explaining why this predicate is deliberately not symmetric with the adversarial step's (research.md §8)
- [ ] T082 [US4] In `src-pipeline/counter-steelman.ts`, write the step prompt: construct the strongest available case FOR the claim against the supplied contrary evidence, and report whether that evidence withstood it — `survived` / `failed` / `untested`. Wrap the origin content with the existing `wrapUntrustedContent` from `src-pipeline/contain.ts` (FR-016, FR-030, FR-034)
- [ ] T083 [US4] In `src-pipeline/counter-steelman.ts`, route the call through the existing `remediate()` loop so every attempt lands on the trace and an exhausted budget returns `untested` — never `survived` (FR-032)
- [ ] T084 [US4] In `src-pipeline/types.ts`, add `CounterSteelmanOutput { status; performed; testedOriginId; reason }`. `performed` must be reported by the step itself, never inferred from `status` — `untested` covers both "no test was possible" and "the test ran and was inconclusive", so it cannot stand in for whether a test happened (data-model §6)
- [ ] T085 [US4] In `src-pipeline/types.ts`, widen `AdversarialOutput.status` to include `'failed'` and add `citedAttemptOriginId: string | null`, which must be non-null whenever `status === 'failed'` (FR-020a, data-model §6)
- [ ] T086 [US4] In `src-pipeline/adversarial.ts`, allow the step to report `failed` **only** when a cited attempt origin is identified; where it finds a weakness with no citation, report `untested`, keep the existing revision flag, and record the weakness on the trace. Add a comment quoting Principle II: model memory "MAY generate hypotheses and rival explanations; it MUST NOT serve as evidence" (FR-020a, FR-020b)
- [ ] T087 [US4] In `src-pipeline/run-pipeline.ts`, call the counter-steelman step after `markDiagnosticity` and `runAdversarialTest`, unwrap it through `unwrap()` like every other generative step, and stamp `counter-steelman` on the trace (FR-029)
- [ ] T088 [US4] In `src-pipeline/run-pipeline.ts`, pass the step's status into `assembleLedger`, replacing T018's hardcoded `'untested'`; the non-simple-factual skip branch keeps `'untested'` and stamps the skip (FR-029, FR-033)
- [ ] T089 [US4] In `tools/manual-run/run.mts`, report a transcript with no answer for a step by **naming the step** and suggesting either adding a matching entry or re-recording, rather than failing on a missing key (FR-033)
- [ ] T090 [US4] Replay `node --import tsx tools/manual-run/run.mts --transcript great-wall` three times, answering the counter-steelman `survived`, `failed`, then `untested`, and confirm the bands are `refuted`, `doubtful`, `doubtful` respectively (SC-008)
- [ ] T091 [US4] Run both existing probes — `node --import tsx tools/manual-run/probes/causal-band-is-constant.mts` and `node --import tsx tools/manual-run/probes/contrary-evidence.mts` — and confirm each still reports what it was written to check

**Checkpoint**: all four stories functional. Refuted is reachable from counter-evidence, and only
on evidence that survived a steelman.

---

## Phase 7: Polish and Cross-Cutting Concerns

- [ ] T092 [P] Update `corpus/README.md`'s "Bands move when the engine moves" section: it cites the 2026-09-15 move as the example. Add this one — it is the second and the more consequential, since it moved two records in the opposite direction
- [ ] T093 [P] Update `corpus/README.md`'s "Known limitations" to add the counter-steelman where it is unbuilt, or remove the note if US4 shipped
- [ ] T094 [P] Update `README.md`'s engine description if it states the number of decision trees' bands or quotes the refutation rule
- [ ] T095 [P] Update `src-pipeline/README.md` to list the counter-steelman step in the pipeline sequence
- [ ] T096 In `PROJECT-TRACKER.md`, move the engine-0.2.0 review's build to Resolved, naming the commit, the two records that drifted, and whether slice E shipped
- [ ] T097 In `TASKS.md`, move **F-16** to Done with its commit hash; if slice E was cut, add an open item for it rather than leaving FR-029–FR-034 unbuilt and untracked
- [ ] T098 Run the full quickstart.md sequence end to end, Parts 1–7, and confirm every checkbox
- [ ] T099 Final gate: `npx vitest run`, `npx tsc -p tsconfig.json --noEmit`, `npx eslint src src-corpus` — all clean, with the test count noted in the commit message

---

## Dependencies & Execution Order

### Phase dependencies

```text
Phase 1 (Setup / protocol)      ─┐
                                 ├─> Phase 2 (Foundational / schema)  [BLOCKS EVERYTHING]
                                 │        │
                                 │        ├─> Phase 3 (US3 migration)  [restores green]
                                 │        │        │
                                 │        │        ├─> Phase 4 (US1 engine)  🎯 MVP
                                 │        │        │        │
                                 │        │        │        └─> Phase 5 (US2 report)
                                 │        │        │
                                 │        └────────┴─> Phase 6 (US4 pipeline)  [parallel with 4/5]
                                 │
                                 └─> Phase 7 (Polish)  [after the stories you intend to ship]
```

### Story dependencies

- **US3 (migration)** depends only on Phase 2. It must precede US1 and US2 because the schema bump
  leaves the committed records unreadable until it runs.
- **US1 (engine)** depends on Phase 2 and, practically, on US3 for a green suite.
- **US2 (report)** depends on US1 — it needs real drift to render.
- **US4 (pipeline)** depends on Phase 2 only. It is independent of US1/US2 and can be built in
  parallel or cut entirely.

### Within each story

- Fixtures and tests are written **first** and must fail (T048 is an explicit gate for US1).
- Schema before engine; engine before report.
- Line-selection refactor (T080) before the new step that uses it (T081).

### Parallel opportunities

- **Phase 1**: T002–T005 all edit `AGENT-PROTOCOL-v3.md`, so they are **not** parallel despite
  being independent in content. Do them in one pass.
- **Phase 2**: T006–T012 touch three different files in `src/schema/` and can be parallelised;
  T013–T016 all edit `validate.ts` and cannot.
- **Phase 3**: T020–T023 are independent test files — fully parallel.
- **Phase 4**: T037–T047 are **eleven independent fixture files** — the largest parallel block in
  the feature. T049–T059 nearly all edit `tree1-simple-factual.ts` and must be sequential.
- **Phase 5**: T063–T065 parallel; T066–T069 all edit `vocabulary.ts` and are sequential.
- **Phase 6**: T075–T079 parallel.
- **Phase 7**: T092–T095 are four different files — parallel.

---

## Parallel Example: User Story 1's fixture block

```bash
# Eleven independent files; write them together, then run T048 to confirm they all fail.
Task: "Rework tests/fixtures/cases/tree1-refuted-by-counter-evidence.ts"
Task: "Rename and rework to tests/fixtures/cases/tree1-doubtful-no-surviving-support.ts"
Task: "Add tests/fixtures/cases/tree1-doubtful-counter-outweighs.ts"
Task: "Add tests/fixtures/cases/tree1-doubtful-physical-counter-untested.ts"
Task: "Add tests/fixtures/cases/tree1-doubtful-physical-counter-failed.ts"
Task: "Add tests/fixtures/cases/tree1-counter-at-contemporaneous-no-longer-refutes.ts"
Task: "Add tests/fixtures/cases/tree1-refuted-adversarial-failed.ts"
Task: "Add tests/fixtures/cases/tree1-doubtful-strong-silence.ts"
Task: "Add tests/fixtures/cases/aggregate-doubtful-below-contested.ts"
Task: "Add src/tests/validate-counter-steelman.test.ts"
Task: "Add the model-reasoning-cannot-refute test (SC-006a)"
```

---

## Implementation Strategy

### MVP (the methodology payload)

1. **Phase 1** — protocol amendment. Nothing may precede it.
2. **Phase 2** — schema. The suite goes red on the corpus tests; that is expected.
3. **Phase 3 (US3)** — migration. Green again.
4. **Phase 4 (US1)** — the engine. **STOP and VALIDATE**: fixture suite green, two frozen fixtures
   unmodified, quickstart Part 5's protocol cross-reference walked by a human.
5. This is the slice that goes to methodology review.

### Incremental delivery

1. Phases 1–4 → the engine reproduces the protocol. Reviewable on its own.
2. + Phase 5 (US2) → a reader can understand the two changed verdicts. **Natural ship point.**
3. + Phase 6 (US4) → Refuted-from-counter-evidence reachable; the two records can earn Refuted back
   on a re-run.
4. + Phase 7 → documentation and trackers consistent.

### Stop conditions — raise rather than proceed

- A **frozen fixture** (T061) fails. Do not edit it.
- A **third record's band moves** (T074), or either drifting record lands somewhere other than
  Doubtful.
- A fixture in T037–T047 **passes before** the engine changes (T048) — it is testing nothing.
- The migration cannot be made idempotent (T035) — a non-idempotent migration on
  version-controlled data is worse than none.

---

## Notes

- `[P]` tasks are different files with no dependency on incomplete work.
- Commit after each phase at minimum; the engine phase is a single logical change and should be one
  commit, so the methodology diff is readable.
- Engine work is **methodology review**, not code review (constitution → Development Workflow).
  The reviewer reads [contracts/tree1-decision-table.md](./contracts/tree1-decision-table.md)
  beside `AGENT-PROTOCOL-v3.md` and `src/trees/tree1-simple-factual.ts`.
- Everything except Phase 6 runs offline with no credentials and at zero cost. If any of it asks
  for a key, something is wrong.
- Node 24: always `node --import tsx …`, never `--loader`.
- Line endings are CRLF on disk; normalise before multi-line patching.
- Never inline a multi-line script with `node -e "…"` — backticks inside a double-quoted shell
  string trigger command substitution and corrupt template literals. Write to a file and run it.
