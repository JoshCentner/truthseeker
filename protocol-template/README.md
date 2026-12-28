# Protocol template

Fill-in files for one run of `AGENT-PROTOCOL-v3.md` (template 0.4.0). Every record in the project
lives in one flat folder, shared by all claims (`docs/adr/0001-git-markdown-data-store.md`):

```text
data/
├── claims/<claim-id>.md     # one per claim at ANY depth: top claim, sub-claim, sub-sub-claim
├── origins/<origin-id>.md   # one per evidence origin, shared by every claim that cites it
└── verdicts.lock.json       # GENERATED: input hashes and bands, for staleness. Never hand-edit.
```

There are no case folders. A claim that nothing needs is a top-level claim, and the site starts
from those. Worked examples: the wealth claims and the Great Wall claim in `data/claims/`.

## Commands

```text
npm run data -- id "<restatement>"   print the claim id a restatement derives
npm run data -- evaluate             validate, evaluate, write data/verdicts.lock.json
npm run data -- check                validate and report stale claims; writes nothing
npm run data -- build                check, then write the site and dataset to dist-site/
```

`check` and `build` exit non-zero when anything is invalid or stale. CI runs `check` on every pull
request (`.github/workflows/data.yml`).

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

7. **Every claim says how it was produced.** `protocolClean: yes | no` and a `provenance` block are
   required (0.3.0). `no` puts a warning above the evidence on the claim's page.

## Staleness

`data/verdicts.lock.json` stores, per claim, a hash of everything its band depends on: its own file, every
origin it cites, the hashes of every claim it needs (recursively), and the engine version. Change an
origin and every claim above it, all the way up, reports stale on `check` until `evaluate` is re-run.
A changed engine version makes everything stale.

## Frontmatter

A restricted subset, not YAML (`src-data/frontmatter.ts`): scalars, `|` block scalars,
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
| `counterAdversarialStatus` | `counterAdversarialStatus` (consumed by Tree 1 once spec 006 lands) |
| `protocolClean`, `provenance` | not read by the engine; shown on the site and in the dataset |
| `point` | not read by the engine; the named claim is banded on its own and shown beside this one |
| `quantity` + Values table | not read by the engine; the site shows the range the surviving origins support |
| Framing table (causal) | not read by the engine; the reader refuses a causal claim without it |
| "In plain words" tables | not read by the engine; the words on the site's claim picture. Optional |

Version history: 0.1.0 (first draft, no reader). 0.2.0: engine-complete fields, machine-read
tables, derived claim ids, computed clusters and rival rebuttal, Tree 2/3/4 fields, steelman for
the claim. 0.3.0: one project-wide `data/` folder instead of case folders; required
`protocolClean` and `provenance`; origin `retrieved` must be a date. 0.4.0: required `point` on
every claim and `quantity` on every claim that is not aggregated, with a Values table when it
states a figure. 0.5.0: optional "In plain words" tables on claims and origins, for the site's
claim picture, and a required Framing table on causal claims.
