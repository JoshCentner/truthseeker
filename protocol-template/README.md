# Protocol template

Fill-in files for one run of `AGENT-PROTOCOL-v3.md`. A case is a folder of two file types, both flat:

```text
cases/<case>/
├── claims/<claim-id>.md     # one per claim at ANY depth: top claim, sub-claim, sub-sub-claim
├── origins/<origin-id>.md   # one per evidence origin, shared by every claim that cites it
├── README.md                # what the case is and how it was produced (hand-written)
├── REPORT.md                # GENERATED: bands, conditions, dependence map. Never hand-edit.
└── case.lock.json           # GENERATED: input hashes and bands, for staleness. Never hand-edit.
```

Worked example: [`cases/wealth-80-to-8/`](../cases/wealth-80-to-8/).

## Commands

```text
npm run case -- id "<restatement>"         print the claim id a restatement derives
npm run case -- evaluate cases/<case>      validate, evaluate, write REPORT.md and case.lock.json
npm run case -- check cases/<case>         validate and report stale claims; writes nothing
```

`check` exits non-zero when anything is invalid or stale, so it can gate a commit.

## Rules

1. **The graph is stored upward only.** A claim lists what it `needs` (frontmatter) and what it
   cites (rows of its Lines table). Nobody writes "who depends on me": the tool derives that, so it
   cannot drift. A cycle is refused.
2. **A sub-claim is just a claim.** Same template at every level. Two parents can `need` the same
   sub-claim; it is written and graded once. This is a DAG, not a tree.
3. **Edge roles** (on each `needs` line, after the pipe): `load_bearing`, `supplementary`
   (Aggregation section of the protocol), `prerequisite` (Tree 2: the underlying factual claim; its
   computed band becomes the causal claim's `underlyingFactualBand`).
4. **Computed, never written.** Bands, final warrant grades, clusters and rival rebuttal are all
   computed by the engine (`src/`) from the filled files. The templates have no place to write them.
5. **Claim-independent vs claim-relative.** Provenance, warrant, D1/D2/D4, reliability and
   contamination channels are facts about the origin: they go in the origin file. D3 indirectness,
   interested-party status and the diagnostic marks depend on which claim the origin is being used
   for: they go in the claim's Lines table and matrix.
6. **Machine-read tables are recognised by their header row.** Keep it byte-for-byte. Everything
   outside those tables and the frontmatter is prose for the human reader; the tool ignores it.

## Staleness

`case.lock.json` stores, per claim, a hash of everything its band depends on: its own file, every
origin it cites, the hashes of every claim it needs (recursively), and the engine version. Change an
origin and every claim above it, all the way up, reports stale on `check` until `evaluate` is re-run.
A changed engine version makes everything stale.

## Frontmatter

Same restricted subset as `corpus/` (`src-corpus/frontmatter.ts`): scalars, `|` block scalars,
lists of literal strings; keys `[A-Za-z][A-Za-z0-9_]*`; no comments, no nesting, no coercion.

## How the fields map to the engine

| Template | Engine (`src/schema/ledger.ts`) |
|---|---|
| `classificationConfidence` high / medium / low | `high` / `low` / `low` |
| `falsifiable` yes / no | `screens.falsifiability` `pass` / `fired` |
| `extraordinary` yes / no | `screens.priorPlausibility` |
| origin `startingGrade` re_testable | `physical_documentary` (one grade at the top of the scale) |
| origin `reliability` strong / unknown | `reliable` / `not_rated` |
| origin channel keys | the citing line's `channelKeys` |
| Lines table interested party, D3 | the citing line's `interestedParty`, an extra downgrade trigger |
| Diagnosticity matrix | `diagnosticityEntries` |
| Rivals table (non-n/a rows) | `rivals` (`rebutted` is recomputed by the engine from the matrix) |
| `needs` load_bearing / supplementary | `aggregate()` sub-claims |
| `needs` prerequisite | `Tree2Extension.underlyingFactualBand` (computed band of that claim) |
| `counterAdversarialStatus` | carried and validated; not consumed until engine 0.3.0 (spec 006) |

Version history: 0.1.0 (first draft, no reader). 0.2.0: engine-complete fields, machine-read
tables, derived claim ids, computed clusters and rival rebuttal, Tree 2/3/4 fields, steelman for
the claim.
