# Quickstart: Validating Engine 0.3.0

**Feature**: `006-tree1-refutation-doubtful` | **Date**: 2026-10-23

The validation sequence for this feature. Everything in Parts 1–5 runs **offline, with no
credentials and at zero cost** — that is a property of the engine, not a convenience, and if any
part of it needs a key something has gone wrong. Part 6 needs a human but still no key.

Prerequisites: Node 24, `npm install` done. Always invoke TypeScript entry points as
`node --import tsx …`; `--loader` is deprecated and will warn or fail.

---

## Part 1 — The merge gate

The fixture suite is the correctness foundation for every engine change (constitution,
Development Workflow). It must pass before this feature merges.

```bash
npx vitest run                        # whole suite — 338 tests before this feature
npx vitest run tests/suite            # the fixture suite alone
npx tsc -p tsconfig.json --noEmit
npx eslint src src-corpus
```

**Expected**: all green. The suite grows by 9 fixtures (FR-023) plus unit tests for the migration
and the version gate.

### The nine fixtures and what each proves

| Fixture | Proves | FR |
|---|---|---|
| `tree1-refuted-by-counter-evidence` *(reworked)* | Refuted needs a `physical_documentary` opposing cluster **and** a survived counter-steelman | FR-006 |
| `tree1-doubtful-no-surviving-support` *(renamed from `tree1-unsupported-counter-below-bar`)* | No support + surviving opposition is Doubtful, not Unsupported | FR-011b |
| `tree1-doubtful-counter-outweighs` | Opposition outweighing support lands at Doubtful, not Contested | FR-011 |
| `tree1-doubtful-physical-counter-untested` | A physical opposing cluster with no counter-steelman caps at Doubtful | FR-012 |
| `tree1-doubtful-physical-counter-failed` | A failed counter-steelman caps at Doubtful, never above | FR-013 |
| `tree1-refuted-adversarial-failed` | The protocol's third Refuted route works; its ledger carries the cited attempt as an origin | FR-020, FR-020a |
| `tree1-doubtful-strong-silence` | The second half of the protocol's Doubtful clause is reachable | FR-015 |
| *(the 0.2.0-bar fixture)* | Two opposing clusters at `contemporaneous_record` **no longer** refute | FR-007, SC-003 |
| `aggregate-doubtful-below-contested` | Doubtful ranks below Contested in aggregation | FR-038 |

### The two frozen fixtures

```bash
git diff --exit-code tests/fixtures/cases/tree1-contested-conflicting-evidence.ts \
                     tests/fixtures/cases/tree1-counter-evidence-blocks-established.ts
```

**Expected**: no output. FR-024 requires both to pass **unmodified**. If either fails during
implementation, **stop and raise it** — editing the fixture to match new behaviour would discard
the regression it was written to catch.

---

## Part 2 — Determinism

```bash
npx vitest run tests/suite -t determinism
```

Same ledger in, same verdict out, every time. The engine may read only fields present on the
ledger; `Date.now()`, `new Date()` and `Math.random()` are lint-blocked inside `src/**`.

---

## Part 3 — Migration

Contract: [contracts/run-record-migration.md](./contracts/run-record-migration.md).

```bash
# 3a. Dry run (the default — writes nothing).
node --import tsx tools/migrate-run-records.mts
```

**Expected**: three records planned, `0.1.0 → 0.2.0`, each gaining
`counterAdversarialStatus="untested"` and `provenance.originalSchemaVersion="0.1.0"`. Zero
failures.

```bash
# 3b. Apply.
node --import tsx tools/migrate-run-records.mts --write

# 3c. Inspect the diff — it should be exactly three additions per file plus one version change.
git diff --stat corpus/
git diff corpus/claims/the-great-wall-of-china-is-visible-from-space-3df4fb19/

# 3d. Idempotence.
node --import tsx tools/migrate-run-records.mts --write
```

**Expected at 3d**: `0 records migrated, 3 skipped`. Nothing written, no diff.

```bash
# 3e. The version gate fires on an unmigrated record.
npx vitest run src-corpus/tests
```

**Expected**: a test asserting the read fails with a message naming the file, the found version,
the supported set, and the migration command (FR-004, FR-037). Verified against a fixture record,
never by un-migrating the real corpus.

---

## Part 4 — Report regeneration and the expected drift

```bash
node --import tsx src-corpus/cli.ts the-great-wall-of-china-is-visible-from-space-3df4fb19
node --import tsx src-corpus/cli.ts in-2016-80-of-the-world-s-wealth-was-owned-by-020e0082
node --import tsx src-corpus/cli.ts vaccines-cause-autism-ffbbbb39
```

Output lands in `dist-site/` (gitignored). Open each page.

### Two bands move — this is designed, not a regression

| Claim | Recorded band (0.2.0) | Current band (0.3.0) | Page must show |
|---|---|---|---|
| Great Wall | Refuted | **Doubtful — nothing supports it, and evidence points against** | Both bands, both engine versions, marked **superseded**; the counter-steelman named as the capping condition |
| 80% of wealth | Refuted | **Doubtful — nothing supports it, and evidence points against** | The same |
| Vaccines (causal) | Contested | Contested | No drift; Tree 2 reads only its extension |

The arithmetic behind these predictions is in [research.md](./research.md) §6. If a third band
moves, or either of these moves somewhere else, **stop** — the engine is not doing what this plan
says.

### What a reader must be able to tell from the page alone (SC-005, SC-006b, FR-022, FR-027)

- [ ] The claim is **not** marked false.
- [ ] The reason is that the evidence against it has not been stress-tested in the claim's favour.
- [ ] That is a limitation of **the run**, not a finding about the claim.
- [ ] The value was **supplied by migration** — the step did not exist when the run was made.
- [ ] The record itself is unmodified; the previous verdict is still visible with its engine version.
- [ ] No number, score or percentage appears anywhere on the page.

### Glossary check (FR-026, data-model §5)

- [ ] `refuted`'s definition no longer recites the withdrawn 0.2.0 bar ("two or more independent
      lines at documentary strength or better"). It names the protocol's three routes.
- [ ] `doubtful` covers all three routes that now reach it.
- [ ] The three new qualifiers and the counter-steelman term are defined, each with the exact
      protocol term shown beside its plain-language rendering.

---

## Part 5 — Manual protocol cross-reference

The methodology review step. No command; a person reads two documents side by side.

Open [contracts/tree1-decision-table.md](./contracts/tree1-decision-table.md) beside
`AGENT-PROTOCOL-v3.md`'s Tree 1 clauses and `src/trees/tree1-simple-factual.ts`, then confirm:

- [ ] For every row: conditions match the engine, the quoted clause appears **verbatim** in the
      protocol, and the named fixture exists and asserts that band.
- [ ] For every Tree 1 clause in the protocol: a row implements it. Zero unmatched in either
      direction (SC-001).
- [ ] The evaluation order matches the contract — particularly the three ordering facts the
      contract flags (adversarial-failed first; conflict before refutation; burden before weight).
- [ ] Nothing in the engine has no protocol source. A rule without a clause is a defect, not a
      judgement call.
- [ ] `AGENT-PROTOCOL-v3.md` carries the counter-steelman step and the amended Refuted and Doubtful
      clauses, dated and citing this feature (SC-007, FR-019).

---

## Part 6 — The pipeline step (slice E only)

Needs a human answering prompts. **No API key.** Skip this part if slice E was cut — FR-033's skip
stamp is then the shipped behaviour and the trace will say so.

```bash
node --import tsx tools/manual-run/run.mts --transcript great-wall
```

The harness replays the real orchestration with a person answering each step.

**Expected** (SC-008):

| Counter-steelman answer | Band | Why |
|---|---|---|
| `survived` | **Refuted** | The opposing cluster is `physical_documentary` and decisive |
| `failed` | **Doubtful** | FR-013 |
| `untested` | **Doubtful** | FR-012 |

Also confirm:

- [ ] The step appears on the trace with every remediation attempt (FR-032).
- [ ] An exhausted remediation budget yields `untested`, **never** `survived` (FR-032).
- [ ] A claim with no `inconsistent` line makes **no model call** and records `untested` with the
      reason "no contrary evidence to test" (FR-031).
- [ ] The step's prompt contains the claim and exactly one opposing origin's content, wrapped as
      untrusted data — and **no** ledger, grades, other origins or rivals (FR-030, FR-034).
- [ ] Replaying a transcript with no answer for the new step names the step (FR-033).

```bash
# Still true after the feature: causal claims never consult evidence.
node --import tsx tools/manual-run/probes/causal-band-is-constant.mts

# Still true: contrary evidence can never establish a claim.
node --import tsx tools/manual-run/probes/contrary-evidence.mts
```

---

## Part 7 — Record the outcome

Not optional; the methodology trail is part of the deliverable.

- [ ] `PROJECT-TRACKER.md`: move the 0.2.0 review entry's build to Resolved, naming the commit and
      the two records that drifted.
- [ ] `TASKS.md`: move **F-16** to Done with its commit hash.
- [ ] `corpus/README.md`: its "Aggregators are refused" and "Bands move when the engine moves"
      sections both cite examples; add this engine move, since it is now the second one and the
      more consequential.
- [ ] If slice E was cut, add an open item for it rather than leaving FR-029–FR-034 unbuilt and
      untracked.

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `ledger schemaVersion "0.1.0" is not supported` | The record is unmigrated | Run Part 3b. Working as designed (FR-004). |
| A page shows `drift: uncheckable` | A record at a **supported** version whose contents the engine refuses — most likely FR-017's contradiction | Read the quoted refusal. This is a real finding about the record, not a build error. |
| A frozen fixture fails | The engine changed behaviour FR-024 says must not change | **Stop.** Do not edit the fixture. Raise it. |
| `--loader` warnings | Wrong invocation | Use `node --import tsx …`. |
| A fixture filename with a colon | Illegal on Windows | Never put an ISO timestamp in a filename. |
| Multi-line patch mangles a template literal | Backticks in a double-quoted shell string | Write the script to a file and run it with `node`; never inline with `node -e "…"`. |
