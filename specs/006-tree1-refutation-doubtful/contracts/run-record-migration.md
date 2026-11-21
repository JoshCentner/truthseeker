# Contract: Stored Run Record 0.2.0 and the Migration

**Feature**: `006-tree1-refutation-doubtful` | **Date**: 2026-10-23
**Implements**: `tools/migrate-run-records.mts` (new), `src-corpus/run-records.ts` (version gate)
**Requirements**: FR-002, FR-003, FR-003a, FR-004, FR-005, FR-027, FR-037

Two contracts in one document because they are two halves of one guarantee: what a record must
look like at schema 0.2.0, and the only sanctioned way an existing record gets there.

---

## 1. Record shape

A record is one completed (or verdict-less) pipeline run, at
`corpus/claims/<claim-id>/runs/<run-id>.json`. Only the fields this feature touches are shown;
everything else is unchanged from 005's
[`claim-record.md`](../../005-claim-corpus-report/contracts/claim-record.md).

### 1.1 At schema `0.1.0` (as committed today)

```jsonc
{
  "result": {
    "ledger": {
      "schemaVersion": "0.1.0",
      "adversarialStatus": "untested"
      // no counterAdversarialStatus
    }
  },
  "provenance": {
    "producedBy": "tools/manual-run"
    // no originalSchemaVersion
  }
}
```

### 1.2 At schema `0.2.0` (after migration)

```jsonc
{
  "result": {
    "ledger": {
      "schemaVersion": "0.2.0",              // CHANGED
      "adversarialStatus": "untested",       // unchanged — the widened union still accepts it
      "counterAdversarialStatus": "untested" // ADDED
    }
  },
  "provenance": {
    "producedBy": "tools/manual-run",
    "originalSchemaVersion": "0.1.0"         // ADDED — immutable from now on
  }
}
```

### 1.3 Field contracts

| Field | Type | Required | Who may write it |
|---|---|---|---|
| `result.ledger.schemaVersion` | string, semver | yes | The pipeline at creation; the migration on each step |
| `result.ledger.counterAdversarialStatus` | `'survived' \| 'failed' \| 'untested'` | **yes** | The pipeline's counter-steelman step; the migration (as `untested` only) |
| `result.ledger.adversarialStatus` | `'survived' \| 'failed' \| 'untested'` | yes | The pipeline's adversarial step. `failed` only under FR-020a |
| `provenance.originalSchemaVersion` | string, semver | yes (after migration) | **Written once, never changed.** The pipeline at creation; the migration for pre-existing records |

**`counterAdversarialStatus` is required, not optional.** An absent field is a parse failure that
names the field, never a silent default (FR-004). This is the same discipline the corpus already
applies to an authored band: refuse out loud rather than accept-and-ignore. See research.md §2.

**`originalSchemaVersion` never changes.** A later migration that rewrites it would destroy the one
fact it exists to carry. This is the field F-03 reuses rather than adding its own (FR-005).

---

## 2. Why `originalSchemaVersion` lives on `provenance`

Not on the ledger, for a reason that is load-bearing: **the engine must never read it.** A band
that varied with a record's age would break Principle I's guarantee that the band is a pure
function of the ledger. `provenance` is already `Record<string, unknown>` in
`src-corpus/run-records.ts`, so this is a corpus-layer addition that needs no engine-schema change.

How the report uses it (FR-027): a field introduced after a record's `originalSchemaVersion` is by
definition migration-supplied. One immutable field answers the question for every future addition,
with no per-field provenance map to maintain and no writer obliged to keep one accurate.

```text
field introduced at 0.2.0, record.originalSchemaVersion = 0.1.0  →  label "supplied by migration"
field introduced at 0.2.0, record.originalSchemaVersion = 0.2.0  →  label nothing; a run reported it
```

For the counter-steelman status specifically, the page must say the contrary evidence was never
tested **because the step did not exist when the run was made** — not that a test returned nothing
(FR-027, FR-022).

---

## 3. Migration CLI

```bash
# Report what would change; writes nothing. The default.
node --import tsx tools/migrate-run-records.mts

# Apply.
node --import tsx tools/migrate-run-records.mts --write

# Narrow to one claim (optional).
node --import tsx tools/migrate-run-records.mts --write --claim <claim-id>
```

Dry-run is the default deliberately: this writes to version-controlled data, and a contributor
should see the plan before the diff.

### 3.1 Behaviour

| Input state | Action | Exit |
|---|---|---|
| `schemaVersion` is a known older version | Apply each step in sequence up to current; report the file and the steps applied | 0 |
| `schemaVersion` is current | Skip; report as already current | 0 |
| `schemaVersion` is unknown or absent | **Fail**, naming the file and the version found (FR-037). Write nothing — including for files already processed in this run | non-zero |
| File is not valid JSON | **Fail**, naming the file and the parse error | non-zero |
| Record is `auth_failed` | **Fail**, naming the file — such records must not be in the corpus at all (005 FR-009b) | non-zero |

**All-or-nothing.** Every file is read and planned before any file is written, so a failure
anywhere leaves the corpus untouched. A half-migrated corpus is worse than an unmigrated one
because the version gate then fires on some records and not others, and the contributor cannot tell
whether the migration ran.

### 3.2 Invariants

| Invariant | Requirement | How it is verified |
|---|---|---|
| **Idempotent** — a second `--write` changes zero files | FR-003 | Test: run twice, assert the second pass reports zero changes and the bytes are identical |
| **Nothing else changes** — only the three fields in §1.2 | FR-003 | Test: deep-diff before and after; assert exactly the expected key additions and the one version change |
| **Reports every file** — changed and skipped, with a total | FR-003 | A migration whose output is silence is indistinguishable from one that did nothing |
| **Reusable version walk** | FR-005 | Steps are a table of `{ from, to, apply }`; F-03 adds `0.2.0 → 0.3.0` as a row, not a second script |
| **Names the file and the field on every failure** | FR-037 | Contributors read these messages and cannot see the code |

### 3.3 The version-walk structure

The shape FR-005 requires — a table of steps, not a special case:

```ts
interface MigrationStep {
  from: string;
  to: string;
  /** Mutates a parsed record in place. Must touch nothing outside its own fields. */
  apply(record: RawRecord, file: string): void;
}

const STEPS: MigrationStep[] = [
  { from: '0.1.0', to: '0.2.0', apply: addCounterAdversarialStatus },
  // F-03 appends { from: '0.2.0', to: '0.3.0', apply: addProvenanceStamps }
];
```

A record at `0.1.0` with three steps on the table walks all three in order. This is the mechanism
FR-005 asks to be reusable, and the reason the migration is a `tools/` script rather than logic
inside the reader.

### 3.4 Expected output on today's corpus

Three records, all at `0.1.0`:

```text
corpus/claims/in-2016-80-of-the-world-s-wealth-was-owned-by-020e0082/runs/6701836a-….json
  0.1.0 → 0.2.0  + counterAdversarialStatus="untested"  + provenance.originalSchemaVersion="0.1.0"
corpus/claims/the-great-wall-of-china-is-visible-from-space-3df4fb19/runs/b604f5a0-….json
  0.1.0 → 0.2.0  + counterAdversarialStatus="untested"  + provenance.originalSchemaVersion="0.1.0"
corpus/claims/vaccines-cause-autism-ffbbbb39/runs/2cc229e5-….json
  0.1.0 → 0.2.0  + counterAdversarialStatus="untested"  + provenance.originalSchemaVersion="0.1.0"

3 records migrated, 0 skipped, 0 failed.
```

Two of the three will then display a band change (research.md §6) — expected, visible through the
stability record, and not the migration's doing.

---

## 4. Read-time version gate

```ts
// src-corpus/run-records.ts
export const SUPPORTED_LEDGER_SCHEMA_VERSIONS = ['0.2.0'] as const;
```

`parseRunRecord()` checks `result.ledger.schemaVersion` against this set **before** any other
interpretation and throws `RunRecordError` on a miss:

```text
corpus/claims/<id>/runs/<run>.json: ledger schemaVersion "0.1.0" is not supported by this reader
  (supported: 0.2.0). The record predates a schema change and must be migrated:
  node --import tsx tools/migrate-run-records.mts --write
```

The message names the file, the field, the value found, the values accepted, and the command that
fixes it (FR-004, FR-037).

### 4.1 This is a build failure, not a page

An unmigrated record means the repository is in a state the contributor must fix. It is not a
finding about a claim and must never render. By contrast, `displayedVerdict()`'s existing
`drift: 'uncheckable'` path stays exactly as it is — it handles a record at a *supported* version
whose **contents** today's engine refuses (FR-017's cross-field contradiction is a new way for that
to happen), which is a real and publishable fact about the record.

The distinction is **schema-shape versus ledger-contents**. Conflating them would mean either an
unmigrated record silently publishing a degraded page, or a genuine content refusal crashing the
generator — and 005 deliberately decided against the second. research.md §3.

### 4.2 Why a set rather than an equality test

`SUPPORTED_LEDGER_SCHEMA_VERSIONS` is a set, not `=== SCHEMA_VERSION`. A reader that supports
exactly one version makes every schema bump a flag-day for the whole corpus; a set lets the bump
land, the migration run, and an old version be dropped in a later commit. Today it holds only
`0.2.0` — deliberately **not** `0.1.0`, because a 0.1.0 record genuinely cannot be evaluated: the
required field is absent and the engine would refuse it.

---

## 5. Manual-run transcripts are not migrated

`tools/manual-run/transcripts/<name>/transcript.json` is a list of prompt/answer pairs, not a
ledger. It carries no schema version and no ledger field, so there is nothing to migrate and the
migration must not touch `tools/`.

What does change: replaying an old transcript against a pipeline that has a new step finds no
answer for that step. FR-033 requires the harness to say so by name —

```text
transcript has no answer for step "counter-steelman" (added in schema 0.2.0).
Add an entry whose `when` matches the step's prompt, or re-record the transcript.
```

— rather than failing obscurely on a missing key.

---

## 6. Verification

```bash
# 1. Dry run on the real corpus; expect 3 records planned, 0 failures.
node --import tsx tools/migrate-run-records.mts

# 2. Apply.
node --import tsx tools/migrate-run-records.mts --write

# 3. Idempotence: expect "0 records migrated, 3 skipped".
node --import tsx tools/migrate-run-records.mts --write

# 4. Every record still reads and renders.
node --import tsx src-corpus/cli.ts the-great-wall-of-china-is-visible-from-space-3df4fb19
node --import tsx src-corpus/cli.ts in-2016-80-of-the-world-s-wealth-was-owned-by-020e0082
node --import tsx src-corpus/cli.ts vaccines-cause-autism-ffbbbb39

# 5. The gate fires on an unmigrated record (fixture, not the real corpus).
npx vitest run src-corpus/tests
```

Full validation sequence, including what each page should then say, is in
[../quickstart.md](../quickstart.md).
