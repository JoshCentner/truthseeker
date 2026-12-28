# data/

Every claim Truthseeker has assessed, and every source behind them, as plain text files. This
folder is the source of truth. The website and the downloadable dataset are built from it.

```text
claims/<claim-id>.md      one file per claim, including sub-claims
origins/<origin-id>.md    one file per source, shared by every claim that cites it
verdicts.lock.json        generated: the band the engine computed for each claim
```

## Adding or changing a record

1. Copy `protocol-template/claim.template.md` (and `origin.template.md` for each new source) into
   the folders above. The comments at the top of each template explain every field.
2. Name the claim file after its id: `npm run data -- id "<the claim, exactly as written>"`.
3. Never write a band. Run `npm run data -- evaluate`: it checks every file, computes every band and
   updates `verdicts.lock.json`. Fix whatever it reports. It lists every problem at once.
4. Commit the files and the lock together and open a pull request. CI re-runs the check, and the
   site updates when the change is merged.

`npm run data -- build` writes the site to `dist-site/` so you can open it locally.

## Rules the tool enforces

- A claim's id comes from its wording. Changing the wording makes it a different claim: add a new
  file and leave the old one, so links to it keep working.
- A claim lists what it `needs` (its sub-claims). Nobody writes "needed by"; the tool works it out.
  Cycles are refused.
- Only the engine names a band. A file with a band in it is refused.
- Every claim says how it was produced (`protocolClean`, `provenance`).
- A source is graded once, in its own file, and every claim that cites it reuses that grade.

Field reference for the dataset: `docs/data-format.md`. Why it is built this way:
`docs/adr/0001-git-markdown-data-store.md`.

`band-changes.md` says why any committed answer moved. `logs/` holds the process log of each claim saved from an automatic run
(none yet).
