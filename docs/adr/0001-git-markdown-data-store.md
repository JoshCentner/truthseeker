# ADR 0001 — Claims are Markdown files in git; the site and dataset are built from them

- **Status:** accepted by the owner, 2026-11-22
- **Supersedes:** the `corpus/` + `cases/` layout (features 005 and the case tool), and the
  constitution's "Postgres single store" constraint, pending the amendment below
- **Tracked as:** TASKS.md F-17

## Context

Two stores had grown side by side. `corpus/` held pipeline run records in JSON, linked child →
parent with a single `parentClaim`, so a sub-claim could have only one parent. `cases/` held
hand-filled templates, linked parent → child with `needs`, with sources as shared files. The same
claim existed in both, with different bands. A gitignore rule (`runs/`) had also kept every corpus
run record out of git, so a fresh clone held claims with no evidence.

The constitution named Postgres as the single store. Nothing used it. The project goes public in
about a month to a non-technical audience, must cost nothing, and must be easy for other people to
read and contribute to.

## What the data is

Five things, whatever store holds them:

| Thing | Made by | Property that matters |
|---|---|---|
| Claim: a proposition, identified by its exact wording | person or pipeline | identity never changes once evidence is attached |
| Origin: a source, with the facts about it that do not depend on any claim | person or pipeline | shared by every claim that cites it |
| Citation: an origin used for a claim (interested party, D3, diagnostic marks) | person or pipeline | belongs to the pair, not to either side |
| Edge: claim A needs claim B, with a role | person | a DAG: one sub-claim can serve many parents |
| Verdict: band, qualifier, conditions | the engine only | derived, never authored, reproducible |

## What the store must guarantee

Taken from the constitution, not from engineering taste:

1. Every change is attributable and reviewable: who changed which grade, when, and why.
2. Anyone can challenge a record in public.
3. Anyone can reproduce any verdict from the data alone, with no account and no key.
4. Identity and history cannot be rewritten quietly.
5. Only the engine names a band.
6. It is free, and readable by people who do not write code.

## Decision

**Markdown files in the public git repository are the source of truth.** Everything else is built
from them and never edited.

```text
data/claims/<claim-id>.md     one file per claim at any depth (fill-in template, protocol-template/)
data/origins/<origin-id>.md   one file per source, shared project-wide
data/verdicts.lock.json       generated: per claim, an input hash and the computed band
dist-site/                    generated, not committed: the HTML site + the JSONL dataset
```

- **One flat, project-wide folder, not a folder per case.** A claim's id is derived from its
  wording, so the same claim is the same claim everywhere. Per-case folders would let two cases hold
  different versions of one claim or one source, with nothing to say which is right. A "case" is
  just a top-level claim: one that nothing needs. The tool works that out, and the site starts from
  those.
- **Edges are declared by the parent (`needs`).** The parent is where the dependency is consumed, a
  child can serve many parents, and the reverse direction ("needed by") is derived so it cannot drift.
- **Provenance is part of every claim.** `protocolClean` and `provenance` are required. The site
  puts a not-protocol-clean warning above the evidence.
- **The lock is the record of what was published.** CI refuses a change whose computed bands differ
  from the committed lock, and the site build refuses to run in that state. The page and the
  repository therefore always agree. Git history replaces the old "recorded band vs current band"
  display.
- **The pipeline is one more author.** A pipeline or manual run writes a run record beside its
  transcript (`tools/manual-run/transcripts/<slug>/record.json`). The published record is a claim
  file written from it. Making the pipeline write claim files directly waits until the pipeline can
  run at all (billing, F-12).

### Why not a database

| | Markdown in git | Hosted database (e.g. Supabase) |
|---|---|---|
| Attributable history | built in, diffable | audit tables to build |
| Public challenge | a pull request is one | a review workflow to build |
| Reproducible by anyone | clone, run offline | account, credentials, live service |
| Tamper evidence | hash-chained history | whoever holds the admin key can edit silently |
| Cost | free for a public repository | free tier is capped and pauses idle projects |
| Readable without code | GitHub renders it | needs an app in front |
| Scale needed now | hundreds of claims, read in milliseconds | unlimited |

A database solves many concurrent writers, large data and complex queries, which are problems this
project does not have. It would cost the thing the audience is asked to trust: a public,
inspectable record. For a truth-seeking project, the git history is itself evidence.

### Dataset or Markdown?

Both, one direction only. Each build publishes `claims`, `origins`, `citations`, `edges` and
`verdicts` as JSONL beside the site (`docs/data-format.md`). Anyone who wants a database loads those
in an afternoon. That is the hand-off: the data already leaves in a shape someone else can take.

## When to revisit

Move to a database, as an index rebuilt from git rather than a replacement, when any of these is true:

- a full `npm run data -- check` takes more than about a minute (thousands of claims);
- people need to submit claims through a public form at volume (until then, a pull request, or a
  future issue template);
- contributors routinely hit merge conflicts on the same records.

## Consequences

- Retired: `corpus/`, `cases/`, `src-corpus/`, `src-case/`, `tools/migrate-corpus.mts`. The shared
  reader, identity and renderer code now live in `src-data/`.
- Migrated: the three wealth claims (moved) and the Great Wall claim (rewritten in the template from
  its run record). Not migrated: "Vaccines cause autism". Its run skipped every evidence step, so
  there is nothing to carry over, and publishing a band on that claim with no evidence would mislead.
  It stays as a transcript until it is re-authored (TASKS.md F-18).
- The old run records are committed beside their transcripts, and `runs/` in `.gitignore` is now
  anchored to the repository root so it cannot swallow nested folders again.
- Free hosting: GitHub Actions checks every pull request and push; GitHub Pages serves the site
  from `main`. One manual step: Settings → Pages → Source: GitHub Actions.

## Proposed constitution amendment (needs the owner's sign-off; not yet applied)

The constitution still says Postgres. Proposed MINOR amendment, 1.0.0 → 1.1.0, Architecture and
Cost Constraints:

> **Single store.** The claim graph lives in one place: Markdown files in the public git
> repository (`data/claims/`, `data/origins/`), with every computed band recorded beside them in
> `data/verdicts.lock.json`. Git history is the audit trail and a pull request is the review and
> challenge mechanism. Anything else (the site, the dataset export, any future database or search
> index) MUST be built from those files and MUST NOT become a second place a record can be edited.
> A database MAY be introduced only as an index rebuilt from the repository, and only when a
> trigger in ADR 0001 is met.
>
> **The graph is a DAG.** Cycle detection MUST run before any edge can be acted on: the data reader
> refuses a cycle on every read, and CI runs it on every pull request, which is the insert gate for
> a file-based store.
>
> **Hosting stays at the phase it needs.** Phase 1 is a static site built from the repository and
> served free (GitHub Pages), with the worker running locally or in CI; …(rest unchanged)

No principle changes and no stored verdict is invalidated. Tracked as TASKS.md R-04.
