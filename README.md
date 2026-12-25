# Truthseeker

Truthseeker assesses claims against their evidence with a published method, and shows its working.
Each claim gets a **band** (Established, Probable, Contested, Doubtful, Unsupported, Refuted,
Unresolvable, Unfalsifiable). A deterministic rule engine computes the band from a written evidence
record. No model chooses it, and it is never a score.

Every record is a plain text file in this repository. Anyone can read exactly why a claim landed
where it did, follow it down to the sub-claims and sources it rests on, and propose a correction
with a pull request.

## Where things are

| Path | What's there |
|---|---|
| [`data/`](data/) | **The records.** One Markdown file per claim and per source, plus the computed bands. Start here. |
| [`protocol-template/`](protocol-template/) | Fill-in templates for a new claim or source, with every field explained |
| [`AGENT-PROTOCOL-v3.md`](AGENT-PROTOCOL-v3.md) | The method: how evidence is graded and how a band is reached |
| [`src/`](src/) | The rule engine: pure functions from an evidence record to a band. No network, no model |
| [`src-data/`](src-data/) | Reads `data/`, runs the engine, builds the website and the dataset |
| [`src-pipeline/`](src-pipeline/) | The automated pipeline that gathers and grades evidence with an LLM (needs a paid key) |
| [`docs/`](docs/) | Decision records and the dataset field reference |
| `proposals/` | Claim trees people have proposed. Not assessed yet |
| [`TASKS.md`](TASKS.md) | What is being worked on, in order |

## Run it yourself

Needs Node 20 or later.

```bash
npm install
npm start          # opens the claim tree page in your browser
```

Press "Try an example" to see a recorded claim and its sub-claims with no API key. A claim that is
not in the repo yet needs your own Gemini key, which stays on your machine apart from the call to
Google. Confirming a tree writes it to `proposals/`: commit that file and open a pull request.
The tree page only previews; it does not assess evidence yet.

To assess a claim, open `/dashboard.html` in the same app. It needs a Gemini key with billing
enabled. A completed run on a simple factual claim is written into `data/`: commit those files and
open a pull request. A saved run file can also be added with `npm run data -- import <run.json>`.

## Checks and the static site

```bash
npm install
npm test                      # the engine's fixture suite and everything else; no key, no network
npm run data -- check         # validate every record and confirm every band is current
npm run data -- build         # write the website and dataset to dist-site/
```

No API key is needed for any of these, and nothing costs money.

## How the data works

- The Markdown files in `data/` are the source of truth. The website and a downloadable dataset
  (JSONL, see [`docs/data-format.md`](docs/data-format.md)) are rebuilt from them on every change.
- A claim lists the sub-claims it rests on. The site links every claim to its sub-claims and back
  to the claims that rest on it, and every source to every claim that cites it.
- Only the engine names a band. `data/verdicts.lock.json` records each one. CI refuses a change
  whose bands are not recorded there, so the site always shows what the repository says.
- There is no database. Git history is the audit trail and a pull request is the way to challenge
  a record. Why: [`docs/adr/0001-git-markdown-data-store.md`](docs/adr/0001-git-markdown-data-store.md).

## Contributing

To add or correct a record, see [`data/README.md`](data/README.md). Changes to `src/trees/`,
`src/normalize/` or `src/aggregate/` are **methodology changes**. They go through methodology
review, not ordinary code review ([`.specify/memory/constitution.md`](.specify/memory/constitution.md)).

## The engine on its own

```ts
import { evaluate, aggregate } from './src/index.js';

const verdict = evaluate(someLedgerInput);
console.log(verdict.band, verdict.tree, verdict.cappingConditions);
```

`evaluate()` and `aggregate()` are the engine's whole public surface. Contract:
[`specs/001-rule-engine-core/contracts/engine-api.md`](specs/001-rule-engine-core/contracts/engine-api.md).
