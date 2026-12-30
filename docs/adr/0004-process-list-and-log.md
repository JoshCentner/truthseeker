# ADR 0004: One list of steps, and a log of everything that runs

**Status:** built on `feat/012-ux-approaches`, 2026-12-28, at the owner's direction. Awaiting his review.
Serves Principles I (rules decide), III (full trace) and IV (the schema is the contract).

## Decision

1. **One list of steps** (`src-process/steps.ts`): what each step does, who does it (`rule` or `ai`), what decides
   whether it runs, and its weak spot. The pipeline cannot log, and so cannot run, a step that is not on it. The
   site's process page is drawn from it.
2. **Rules call the AI, never the reverse.** A step may be generative; whether it runs is always decided by code,
   and the reason is logged with it.
3. **Every rule and every model call is logged** (`src-process/log.ts`) as it happens, to `runs/logs/<run-id>.jsonl`:
   step, who, why, start, duration, hash of what went in and came out, a one-line result, and the full detail. For a
   model call that is the prompt, the reply, the pages found and the tokens used. A run whose log cannot be written fails.
4. **Entries are chained.** Each holds the hash of the one before, so an edited or missing entry shows. This proves
   a log is consistent, not who wrote it: someone could rebuild a whole log.
5. **Saved runs carry their log** to `data/logs/<claim-id>.jsonl`. The text of web pages is replaced by its
   fingerprint, because it is other people's writing. The full copy stays on the machine that ran it.
6. **A flagged check can send the run back once** (`follow-up`). The rule in `src-process/checks.ts` picks the
   follow-up. The search is told to bring back evidence "whichever way it points" (the mirror rule). New pages are
   graded blind like the others, and the log records the band before and after.
7. **`npm run log -- report`** ranks steps by time, tokens and retries, counts sources that ended up carrying no
   weight, and says how often a second look changed the answer. It sets no pass mark: any cut-off would be arbitrary.

## Limits

- No live run has used this yet. It was tested with scripted model replies only (live runs need Gemini billing, H-02).
- The records already in `data/` were worked by hand. Their judgement steps have no log and the site says so.
- Causal, predictive and complex claims still skip the evidence steps (F-01), so they skip the checks as well.
- The counter-steelman was built on 2026-12-29 (F-16 part 4). It logs which source it tested, whether a test ran, and
  what it found. It can never report `failed`: a model's own argument can stop a claim being refuted, but it cannot
  throw contrary evidence out (spec 006, FR-020b).
