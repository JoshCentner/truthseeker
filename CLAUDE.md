# CLAUDE.md

Truthseeker: LLM judgment steps fill a typed evidence ledger, and a pure rule engine (no network,
no model) computes the band. Start with [README.md](README.md). The method is
[AGENT-PROTOCOL-v3.md](AGENT-PROTOCOL-v3.md). Architecture and phases are in
[GROUNDTRUTH-PLATFORM-BRIEF-v0.2.md](GROUNDTRUTH-PLATFORM-BRIEF-v0.2.md); the unversioned
`GROUNDTRUTH-PLATFORM-BRIEF.md` is v0.1, superseded. [The constitution](.specify/memory/constitution.md)
overrides every other document: name the principle a change touches.

## Checks

- `npm test` runs everything, keyless and offline. CI ([data.yml](.github/workflows/data.yml)) runs
  it plus `npm run data -- check`. For the engine, the merge gate is the fixture suite
  (`tests/suite/run-fixtures.test.ts` over `tests/fixtures/cases/`, one hand-worked case per file).
- `npm run data -- moves <old-lock>` (CI): a band that moved needs a line in `data/band-changes.md`.
- `npm run lint` covers `src/`, `src-data/` and `src-process/` only.
- `npx tsc -p tsconfig.test.json` is the typecheck. `npm run build` compiles `src/` alone. Neither
  reaches `tools/`: run a `tools/` script to prove it still loads.

## Map

| Path | Role |
|---|---|
| `src/` | Engine. Public surface: `evaluate()` and `aggregate()` in `src/index.ts` |
| `data/` | The records, and the only store ([data/README.md](data/README.md)) |
| `src-data/` | Reads `data/`, runs the engine, writes `data/verdicts.lock.json`, builds `dist-site/` (site + JSONL) |
| `protocol-template/` | Fill-in claim and origin templates ([README](protocol-template/README.md) maps fields to the engine) |
| `src-process/` | The one list of steps, the process log, the checks and the rule list ([ADR 0004](docs/adr/0004-process-list-and-log.md)). `npm run log -- show\|report` |
| `src-pipeline/` | LLM pipeline; only `runPipeline()` is public ([README](src-pipeline/README.md)) |
| `dashboard/`, `ui/` | Key-brokering server on :3001 and the Vite frontend ([README](dashboard/README.md)) |
| `tools/manual-run/` | Keyless replay of the real pipeline: `node --import tsx tools/manual-run/run.mts "<claim>" --slug <name>` writes `transcripts/<slug>/record.json` beside the transcript |
| `specs/NNN-*/` | Spec-kit artifacts; the next feature number is 007 |
| `docs/adr/` | Decision records |
| `docs/ux/` | Site design approaches, the UX judge and its critiques ([README](docs/ux/README.md)); the `ux-judge` skill runs it |

F-17 retired `corpus/`, `cases/`, `src-corpus/`, `src-case/` and `tools/migrate-corpus.mts`; their
code lives in `src-data/` now. Older specs, briefs and TASKS entries still name them.

## Owner decides

- **Methodology**: `src/trees/`, `src/normalize/`, `src/aggregate/`, `src-pipeline/registry.ts`.
  Build and test the change, then hand it to the owner for methodology review; the owner merges it.
- **Content**: the judgments in `data/` (grades, diagnostic marks, rival rebuttals). Present them
  for validation.
- **Storage** is decided: Markdown in git, no database, nothing paid
  ([ADR 0001](docs/adr/0001-git-markdown-data-store.md)). The constitution still names Postgres; the
  amendment drafted at the end of the ADR awaits the owner's sign-off (TASKS R-04). Treat the ADR
  as current.

## Rules the code doesn't confess

- **Determinism.** ESLint bans `Date.now()`, argument-less `new Date()` and `Math.random()` in
  `src/`, and the last two in `src-data/`, where the build time comes from
  `RenderOptions.generatedAt`. The engine reads ledger fields and nothing else.
- **Only the engine names a band.** No template has a band field, and the reader refuses one.
- **Versions are hand-bumped, separately, in the PR that changes the surface.**
  - `ENGINE_VERSION` (`src/schema/version.ts`): a bump makes every lock entry stale, so run
    `npm run data -- evaluate` and commit `data/verdicts.lock.json` in the same change.
  - `SCHEMA_VERSION`, for a stored-run field (Principle IV): also migrate the committed
    `tools/manual-run/transcripts/*/record.json`.
  - `TEMPLATE_VERSION` (`src-data/files.ts`), for a template field: see below.
- **The home page is one page of views** (`src-data/site/app.ts`): the address's `#fragment` picks one in
  CSS, and `SITE_SCRIPT` is the site's only script. The picture is read off the engine's result; only the
  words come from a record's optional "In plain words" tables.
- **Trust is a track record** (`data/sources/`, `src-data/track-record.ts`, ADR 0006). Nobody writes the grade; a finding counts only when a checked claim backs it.
- **Source ratings are for readers only** (`src-data/ratings.ts`, ADR 0005): never read by the engine, never totalled, never on an answer.
- **The site's process page is drawn from `src-process/steps.ts` and `rules.ts`.** Their words are read by visitors. A new
  pipeline step must be on the list or the run throws; a new rule needs a test for and against or it won't compile.
- **Every model call goes through `ProcessLog.watch()`** and says which step it is and why it ran. Never call a client directly.
- **An answer that leans on one source must name it** in the record's section 10, or `data check` refuses it.
- **A claim's id comes from its wording.** Reworded means a new claim: add a new file and keep the
  old one.
- **`src-data/tests/` use the real `data/` as fixtures.** Inventory checks read the folder, but
  the staleness and per-record tests name specific wealth and Great Wall claims and origins.
  Editing those records can mean updating the tests in the same commit.
- **A template field change is four edits:** `TEMPLATE_VERSION`, `protocol-template/`, every file
  in `data/`, and `docs/data-format.md` if the dataset gains a field. A test fails when the
  templates fall behind the reader. Nothing catches a stale `data-format.md`.
- **Manual-run records are not blind**, because one session graded everything. They keep
  `protocolClean: no` and their `blindnessCaveat` (R-07, R-08).
- **Keys** come from `GEMINI_API_KEY` or `--key-stdin`, never a CLI flag. `.env` is gitignored and
  holds a key due for rotation (H-01). The browser talks only to `/api`; the key stays server-side.
- **Live pipeline runs need Gemini billing**: the free tier dropped Search grounding (H-02). Use
  manual-run instead.
- **`gradeOrigin` takes no claim** (`src-pipeline/grade.ts`). Blind grading is a compile-time
  property (Principle II).

## Tracking

[TASKS.md](TASKS.md) is the ordered queue; its header defines the R-/F-/RF-/H- prefixes and the
Methodology and Schema tags. [PROJECT-TRACKER.md](PROJECT-TRACKER.md) is the log. Two gaps to keep
in mind: Trees 2–4 return conservative placeholders (F-01), and runs lack the `protocol_version`
and `registry_version` stamps (F-03).

## Environment

Windows, with PowerShell as the primary shell. Spec-kit skills are in `.claude/skills/`, and their
scripts are in `.specify/scripts/powershell/`.
