# Implementation Plan: Engine 0.3.0 — Tree 1 Refutation per Protocol, Doubtful Reachable, Symmetric Steelman

**Branch**: `006-tree1-refutation-doubtful` | **Date**: 2026-10-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/006-tree1-refutation-doubtful/spec.md`

## Summary

Bring Tree 1 back to the protocol text and close the three routes to Refuted the protocol defines
but the engine cannot reach. Four code surfaces move, in dependency order:

1. **Schema** (`src/schema/`) — `adversarialStatus` gains `failed`; a new
   `counterAdversarialStatus` is added; `Qualifier` gains three Doubtful qualifiers;
   `BAND_ORDER_WEAKEST_FIRST` is corrected to the protocol's sequence. `SCHEMA_VERSION` → 0.2.0.
2. **Engine** (`src/trees/tree1-simple-factual.ts`) — the refutation bar becomes the protocol's
   (one decisive opposing cluster at `physical_documentary` + survived counter-steelman); Doubtful
   becomes reachable on four distinct paths, each carrying a mandatory qualifier;
   `adversarialStatus === 'failed'` reaches Refuted. `ENGINE_VERSION` → 0.3.0.
3. **Corpus** (`src-corpus/`, `tools/`) — a migration adds the new field and
   `provenance.originalSchemaVersion` to the three stored records; the renderer labels
   migration-supplied values; the glossary's `refuted` definition is corrected (it currently
   recites the withdrawn 0.2.0 bar verbatim) and gains the new terms.
4. **Pipeline** (`src-pipeline/`) — `assembleLedger` supplies `counterAdversarialStatus`; the
   adversarial step may report `failed` only under FR-020a's evidentiary constraint; a new
   `counter-steelman` step populates the field (User Story 4, lowest priority, independently
   shippable).

Plus a **protocol amendment** to `AGENT-PROTOCOL-v3.md` (FR-019), which lands first: the engine
must never carry a rule with no protocol source.

The whole engine and schema change is offline, zero-cost, and proven by the fixture suite. Only
step 4's new step touches a model.

## Technical Context

**Language/Version**: TypeScript 5.5 (strict), Node 24. `node --import tsx …` — never `--loader`.

**Primary Dependencies**: Zod 3 (runtime schema validation), Vitest 2 (fixture suite + unit
tests). No new dependency is introduced by this feature.

**Storage**: Flat files under version control. Run records are JSON at
`corpus/claims/<claim-id>/runs/<run-id>.json`; the fetch archive is JSONL under `runs/`
(gitignored). No database. (See Constitution Check — this is R-04 in `TASKS.md`, an open
divergence from the constitution's single-store constraint, not introduced here.)

**Testing**: `npx vitest run` — 338 tests today. The fixture suite
(`tests/suite/run-fixtures.test.ts` over `tests/fixtures/cases/*.ts`) is the merge gate for every
engine change and runs with no network and no credentials. `npx tsc -p tsconfig.json --noEmit`
and `npx eslint src src-corpus` must stay clean.

**Target Platform**: Node CLI + static HTML generation. Windows dev host (CRLF on disk; colons are
illegal in filenames, so no ISO timestamp may become one).

**Project Type**: Multi-package single repo — `src/` (engine, pure), `src-pipeline/` (judgment
pipeline), `src-corpus/` (corpus reader + report generator), `dashboard/`, `ui/`, `tools/`.

**Performance Goals**: Not a dimension of this feature. The engine is a pure function over a
ledger of tens of lines; the generator renders one claim. No target changes.

**Constraints**:
- Engine code may read only fields present on the ledger. `Date.now()`, `new Date()` and
  `Math.random()` are lint-blocked inside `src/**` (`eslint.config.js`).
- Zero network and zero model calls for everything except the new pipeline step.
- `evaluate()` and `aggregate()` are the engine's entire public surface; everything under
  `src/normalize/`, `src/trees/`, `src/aggregate/` is an implementation detail.
- The engine never throws on bad ledger data — it returns a `Verdict` with `refusalReason` set
  (`makeRefusal`). FR-017's refusal must use that convention, not an exception.

**Scale/Scope**: ~40 files touched or added. 3 stored run records and 2 manual-run transcripts to
migrate. 9 fixtures added or reworked; 24 existing fixtures must keep passing, 2 of them
byte-unchanged (FR-024).

### Facts established by reading the code (not assumptions)

- **The corpus has three claims, not two.** `corpus/claims/` now holds
  `in-2016-80-of-the-world-s-wealth-was-owned-by-020e0082` alongside the Great Wall and
  Vaccines records. The spec was written when there were two. **Two records will drift, not one**
  — see research.md §6 for the computed before/after for each.
- **`src-corpus/vocabulary.ts` defines `refuted` as the 0.2.0 bar verbatim**: "two or more
  independent lines at documentary strength or better." This feature withdraws that bar, so the
  glossary is wrong the moment the engine changes. Not noted in the spec; added as a plan task.
- **All three records have every `channelKeys` null**, so each surviving line is its own cluster
  (`src/normalize/clusters.ts` unions only on shared non-null keys). Cluster arithmetic for the
  drift predictions is therefore unambiguous.
- **`displayedVerdict()` already degrades gracefully** when the current engine refuses a stored
  ledger: `drift = 'uncheckable'` with the refusal quoted. That is a conflict with FR-004, which
  wants an unmigrated record to fail the *read* naming the file and field. research.md §3 resolves
  it.
- **`provenance` on a stored record is `Record<string, unknown>`** — already extensible, already
  outside the engine's schema. `originalSchemaVersion` belongs there, not on `LedgerInput`.

## Constitution Check

*GATE: evaluated before Phase 0, re-evaluated after Phase 1 design.*

| Principle | Touched? | How this feature complies |
|---|---|---|
| **I. Deterministic Verdicts** (NON-NEGOTIABLE) | **Yes, centrally** | Every band stays computed by code from the populated schema. The new field is a judgment-layer *input* (survived/failed/untested), exactly like `adversarialStatus` — it never names a band. FR-008 deliberately keeps "decisive" as engine arithmetic rather than adding a judgement field. All four Doubtful paths and all three Refuted routes emit the protocol clause they implement (FR-021). No numeric score anywhere. |
| **II. Blind and Mirrored Judgment** (NON-NEGOTIABLE) | **Yes, centrally** | This feature exists to fix a mirror violation: 0.2.0 refuted on a bar the protocol does not state, and never tested the counter-evidence. FR-030 gives the counter-steelman step exactly the existing adversarial step's inputs — claim text plus one origin's archived content, never the ledger, grades or rivals. FR-020a/b enforce "model memory MAY generate hypotheses; it MUST NOT serve as evidence": `failed` requires a cited real-world attempt that is itself an origin. **Requires owner sign-off** — Principle II amendments do. The owner made these rulings (spec Clarifications), which satisfies it. |
| **III. Full Trace, Public and Contestable** | Yes | Every new path records conditions met and capping conditions quoting the protocol. FR-022 requires an unperformed counter-steelman to read as a run limitation, not a finding. FR-033 stamps a named skip while the step is unbuilt. FR-027/FR-003a let a reader tell a migration-supplied value from a reported one. Drift on the two affected records is shown, not hidden (FR-028). Stamps `protocol_version`/`registry_version` stay absent — out of scope here, tracked as F-03, and the report already names their absence. |
| **IV. The Schema Is the Contract** | **Yes** | One schema bump carries all four field changes rather than forcing four. Migration ships with it (FR-003) and is idempotent. `originalSchemaVersion` is designed so F-03 reuses it unchanged (FR-005). Core fields are extended, not redefined; `adversarialStatus` gains a value, which is a widening — existing stored values stay valid. Claim identity is untouched. |
| **V. Fetched Content Is Data, Never Instruction** | Yes (step 4 only) | FR-034: content reaching the counter-steelman step is wrapped by the existing `contain.ts` untrusted-data path, same as every other step. No new fetch path. |
| **VI. Harm Gate Before Spend** | No | Intake is untouched. Worth noting for the record: FR-020a makes a reliability-style assertion harder, not easier — the system cannot now call a claim false on its own argument. |

**Architecture and cost constraints**: no new service, no new store, no new dependency. The
engine/schema work costs nothing to run. Step 4 adds **one** model call per run with contrary
evidence, and none when there is none (FR-031) — bounded, and cheaper than the step it mirrors
because it tests one line, not every origin.

**Development workflow gates**:
- This is a **methodology change**. `src/trees/`, `src/normalize/`, `src/aggregate/` and
  `src/schema/` all move. It goes through methodology review separately from code review, and the
  fixture suite must pass before it merges. The review that authorised it is recorded in
  `PROJECT-TRACKER.md` (Resolved, 2026-09-17) with four rulings, extended by four clarifications
  in the spec.
- **Remediation stays bounded** at the existing limit for the new step (R-06 in `TASKS.md` notes
  the limit itself is still a guess; this feature does not change it).
- **Every skill independently versionable**: the counter-steelman is a new standalone step with
  its own prompt, its own validator and its own tests.

**Gate result: PASS.** No violation requiring justification. The Complexity Tracking table is
therefore empty and has been removed.

One constitutional tension is *recorded but not introduced* here: the constitution mandates
Postgres as the single store while the corpus is flat files (R-04 in `TASKS.md`). This feature adds
no new storage and does not deepen the divergence.

## Project Structure

### Documentation (this feature)

```text
specs/006-tree1-refutation-doubtful/
├── plan.md                           # This file
├── spec.md                           # Feature specification (7 clarifications)
├── research.md                       # Phase 0 output
├── data-model.md                     # Phase 1 output
├── quickstart.md                     # Phase 1 output
├── contracts/
│   ├── tree1-decision-table.md       # The engine's band contract, clause by clause
│   └── run-record-migration.md       # Record shape, version walk, migration CLI
├── checklists/
│   └── requirements.md               # Spec quality checklist (16/16)
└── tasks.md                          # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source code (repository root)

```text
AGENT-PROTOCOL-v3.md                  # AMEND: counter-steelman step; Tree 1 Refuted + Doubtful clauses

src/                                  # The engine. Pure, offline, methodology-reviewed.
├── schema/
│   ├── ledger.ts                     # CHANGE: AdversarialStatus += 'failed';
│   │                                 #         CounterAdversarialStatus (new);
│   │                                 #         Qualifier += 3 Doubtful qualifiers;
│   │                                 #         LedgerInput.counterAdversarialStatus (new)
│   ├── validate.ts                   # CHANGE: Zod mirrors above; FR-017 cross-field refusal
│   ├── bandOrder.ts                  # CHANGE: protocol sequence (FR-038)
│   └── version.ts                    # CHANGE: ENGINE_VERSION 0.3.0, SCHEMA_VERSION 0.2.0
├── trees/
│   └── tree1-simple-factual.ts       # CHANGE: refutation bar, 4 Doubtful paths, adversarial-failed
├── verdict/
│   └── assemble.ts                   # CHANGE: assert every Doubtful carries a qualifier (FR-011a)
└── normalize/diagnosticity.ts        # UNCHANGED — FR-035 is an explicit no-change

tests/
├── fixtures/
│   ├── helpers.ts                    # CHANGE: baseLedger() gains the new field
│   └── cases/                        # 2 reworked, 7 new, 2 frozen (FR-024)
└── suite/run-fixtures.test.ts        # UNCHANGED

src-corpus/                           # The report generator.
├── run-records.ts                    # CHANGE: version gate (FR-004), originalSchemaVersion read
├── vocabulary.ts                     # CHANGE: fix `refuted` definition; add new terms
└── render-claim.ts                   # CHANGE: counter-steelman section, migration labelling

src-pipeline/                         # The judgment pipeline.
├── assemble-ledger.ts                # CHANGE: supply counterAdversarialStatus
├── adversarial.ts                    # CHANGE: may report 'failed' under FR-020a only
├── counter-steelman.ts               # NEW (User Story 4)
├── run-pipeline.ts                   # CHANGE: wire the step; skip stamp (FR-033)
└── types.ts                          # CHANGE: step output types

tools/
├── migrate-run-records.mts           # NEW: the version-walking migration (FR-003/FR-005)
└── manual-run/run.mts                # CHANGE: name a step with no transcript answer (FR-033)
```

**Structure Decision**: no new top-level package. The change sits inside the existing four-layer
split (engine / pipeline / corpus / tools), which already matches the constitution's separation of
methodology code from application code — the reason `src/` is lint-fenced against non-determinism
and reviewed separately. Adding a package would break that mapping for no gain.

The one genuinely new module is `src-pipeline/counter-steelman.ts`, placed beside
`adversarial.ts` because it is that step's mirror and shares its lead-selection logic. The
migration is a `tools/` script, matching `tools/migrate-corpus.mts`, the precedent from 005.

## Phasing within the feature

The spec's user stories are independently shippable; the plan keeps them that way so the feature
can be cut at any boundary and still leave the repo honest.

| Slice | Stories | Ships | Can merge alone? |
|---|---|---|---|
| **A. Protocol amendment** | — | `AGENT-PROTOCOL-v3.md` only | Yes. No code depends on it, but nothing else may merge before it (the engine must not hold a rule with no protocol source). |
| **B. Schema + migration** | US3 | Schema bump, Zod, migration script, 3 records + 2 transcripts migrated, version gate | Yes. Engine still at 0.2.0 logic; the new field is carried and unread. |
| **C. Engine + fixtures** | US1 | Tree 1 rewrite, band ordering, verdict assertion, 9 fixtures | Needs B. This is the methodology-review payload. |
| **D. Report** | US2 | Glossary fixes, counter-steelman rendering, migration labelling, drift display | Needs C (needs real drift to render). |
| **E. Pipeline step** | US4 | `counter-steelman.ts`, `adversarial.ts` failed-path, wiring, manual-run naming | Needs B. Independent of C/D. **Cut here if the feature must shrink** — FR-033's skip stamp is then the shipped behaviour and Refuted-from-counter-evidence stays unreachable, which is the conservative failure the owner chose. |

## Phase 0 — Research

**Output**: [research.md](./research.md) — eight questions resolved, each as
Decision / Rationale / Alternatives considered. The load-bearing ones:

- §1 How `failed` widens `adversarialStatus` without invalidating stored values
- §2 Where `counterAdversarialStatus` lives and why it is not optional
- §3 FR-004's version gate vs. `displayedVerdict()`'s existing graceful `uncheckable` path
- §4 How FR-017's cross-field refusal is expressed in Zod without a second validation copy
- §5 The Doubtful qualifier set, its precedence order, and why precedence is needed at all
- §6 Computed before/after bands for all three stored records
- §7 The band-ordering correction's blast radius through `aggregate()`
- §8 How the counter-steelman step selects its line, and the one place it must not reuse
  `pickLeadOrigin`

## Phase 1 — Design & Contracts

**Output**:

- [data-model.md](./data-model.md) — every changed and new type, validation rules traced to FRs,
  and the state transitions for `counterAdversarialStatus` and record migration.
- [contracts/tree1-decision-table.md](./contracts/tree1-decision-table.md) — the real contract of
  this feature: every Tree 1 band, its exact conditions, its qualifier, the protocol clause it
  quotes, and the fixture that locks it. This is the table a methodology reviewer reads beside the
  protocol.
- [contracts/run-record-migration.md](./contracts/run-record-migration.md) — stored-record shape
  at 0.1.0 and 0.2.0, the version-walk contract, the migration CLI's interface and output, and the
  reusability requirement F-03 depends on.
- [quickstart.md](./quickstart.md) — the validation sequence: offline fixture run, determinism
  check, migration dry-run and apply, report regeneration, manual protocol cross-reference, and
  the keyless manual-run replay that exercises the new step.

### Post-design Constitution re-check

Re-evaluated after writing the three design artifacts. **Still PASS.** Two things the design
surfaced that the gate should record:

1. **`assembleVerdict()` gains an assertion**, not a decision: it refuses a Doubtful band with no
   qualifier the same way it already supplies `CAP-UNSPECIFIED` for an uncapped below-ceiling
   band. That keeps Principle I's guarantee enforced in one place rather than trusting each tree
   path to remember.
2. **The band-ordering fix changes stored aggregate results in principle but not in fact** — no
   committed record is a compound claim, so nothing published moves. A fixture carries the
   behaviour instead (FR-038). Recorded because a reviewer will reasonably ask whether a methodology
   change moved published verdicts silently; the answer is no, and the two bands that do move
   (research.md §6) move visibly through the stability record.

No complexity requiring written justification was introduced, so **Complexity Tracking is empty**
and the section is omitted.
