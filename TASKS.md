# Tasks

The working backlog: reviews that need a human, features to build, refactors, and housekeeping.
Ordered by priority within each section. Last revised 2026-11-22 on branch `feat/flat-data-store`
(F-17).

How this relates to the other tracking documents:

- `PROJECT-TRACKER.md` is the **log** — where a feature deliberately deferred something, and what
  got resolved. It is the source for many items here and stays the place a spec-kit session writes
  to. This file does not replace it; it turns its Open items (plus defects found by reading the
  code) into an ordered, actionable list.
- `specs/*/tasks.md` are per-feature task lists produced by `/speckit-tasks`. Once a feature below
  is specified, its detailed tasks live there and the entry here becomes a one-line pointer.
- `.specify/memory/constitution.md` wins over everything on this page. Each entry names the
  principle it serves so a reviewer can check the claim.

Conventions:

- **ID prefixes**: `R-` review (a person decides), `F-` feature (goes through
  `/speckit-specify → clarify → plan → tasks → implement`), `RF-` refactor (no behaviour change,
  fixture suite unchanged), `H-` housekeeping.
- **Methodology** tag: touches `src/trees/`, `src/normalize/`, `src/aggregate/`, or
  `src-pipeline/registry.ts`. Needs methodology review, not just code review (constitution,
  Development Workflow). Never merged on an assistant's say-so.
- **Schema** tag: changes a stored-run field. Requires a version bump and a migration for the two
  committed runs and the manual-run transcripts (Principle IV).
- Status is `[ ]` open, `[~]` in progress (name the branch), `[x]` done (name the commit). Move
  done items to the bottom section rather than deleting them.

---

## R — Reviews (need a human decision, not more code)

These are ordered by consequence. Nothing in section F that carries the **Methodology** tag should
merge until R-01 and R-02 are settled, because they define the baseline it would be measured
against.

- [x] **R-01 · Engine 0.2.0 methodology review** — decided 2026-09-17, see Done. Build is F-16.

- [ ] **R-02 · Registry additions review** — *Methodology · Principle VI*
  `SEED_REGISTRY` gained `wikipedia.org` (all subdomains), `wikiwand.com`, `britannica.com`,
  `encyclopedia.com`, `fandom.com`, `scholar.google.com`, `researchgate.net`, `yahoo.com` as
  `aggregator` on 2026-09-17. The defence is that these are structural classes, not reliability
  grades. Reviewer should confirm each domain individually and decide:
  - whether `scholar.google.com` and `researchgate.net` are aggregators or want a distinct
    "index / mirror" class (the constitution names four classes; adding a fifth is an amendment);
  - whether `yahoo.com` is right given Yahoo Finance and Yahoo News do publish some original
    reporting (`msn.com` has the same problem and predates this batch).
  Output: each entry either confirmed, reworded, or removed; `registry_version` (F-03) bumped.

- [ ] **R-03 · FR-029 constitutional tension (spec 005)** — *Principle III*
  The displayed band on a report IS the most recent run, which Principle III's wording forbids.
  FR-029a's adjacent stability record carries the compliance argument. Owner already chose this;
  it wants a second reader to say whether the argument holds or the constitution wording should
  be amended (PATCH) to say what it actually means.

- [ ] **R-04 · Constitution vs. flat-file corpus** — *Architecture and Cost Constraints* —
  **storage decided by the owner 2026-11-22 (git + Markdown, no database; ADR 0001). Remaining:
  sign off on, or reword, the amendment text drafted at the end of the ADR, then apply it to
  `.specify/memory/constitution.md` (1.0.0 → 1.1.0).** Original note:
  The constitution mandates "Postgres with pgvector holds the claim graph, run schemas as jsonb,
  traces, snapshots, and embeddings" and forbids a separate store. Feature 005 built a flat-file
  git corpus (`corpus/claims/*/`) with no database at all. That is a good Phase-1 decision and it
  is also non-compliant as written. Decide: amend the constraint (MINOR — "single store" becomes
  "single store; a git-tracked flat file corpus is that store until the graph needs a database"),
  or record the corpus as a deliberate interim with a trigger for migrating. Either way, write it
  down; today the two documents contradict each other.

- [ ] **R-05 · Lenient placeholders in `assembleLedger`** — *Principle I, II*
  `src-pipeline/assemble-ledger.ts` writes fixed values for fields no step populates:
  `screens.falsifiability: 'pass'`, `silenceFinding: 'none'`, `channelKeys` all `null`, every
  rival `rebutted: false`. The first two are in the **lenient** direction — a strong-silence
  finding would cap a band, and an unfalsifiable claim should never reach Tree 1. The harm gate
  does reject non-falsifiable-shaped claims, so `'pass'` is defensible, but `silenceFinding` is
  not a finding, it is an assumption. Decide whether the engine should treat an absent silence
  finding as `'none'` (current) or refuse/cap until F-11 lands. Relates to the causal-skip
  precedent: unrun steps should be visible in the trace, not defaulted.

- [ ] **R-06 · Remediation attempt limit** — *Development Workflow*
  `MAX_REMEDIATION_ATTEMPTS = 2` in `src-pipeline/remediate.ts`. The constitution says the limit
  "MUST be set from observed failure modes, not guessed." Nobody has observed anything yet (no
  billed runs). Decision: leave at 2 and record it as provisional in the code comment, or make it
  a run option so measurement (F-14) can vary it. Do not silently keep a guessed constant.

- [ ] **R-07 · Status of manual-run records in the corpus** — *Principle II*
  Both committed claims were produced through `tools/manual-run/` and carry a `blindnessCaveat`.
  They are worked examples, not protocol-clean runs, and the report says so. Decide whether the
  public corpus should hold them as claim records at all, or whether they belong under
  `tests/fixtures/` until a real run replaces them. Affects F-06 (site index) — an index whose
  only two entries are caveated is a credibility question. **2026-11-22:** the site now exists
  (F-17) and shows both remaining records as "worked example, not protocol-clean", with the
  caveat above the evidence. Decide before the public launch whether that is enough.

- [ ] **R-08 · Can a non-blind counter-steelman count?** — *Principle II*
  `data/claims/in-2016-80-people-together-owned-80-of-the-e390ee93.md` §8 records a full attempt to
  rescue the claim against its contrary evidence, which failed. It is recorded as
  `counterAdversarialStatus: untested` because the same session that graded everything else
  wrote it. Rule whether such an attempt may ever be recorded as `survived`, or must always wait
  for a blind run. Under spec 006 this decides whether the record can reach Refuted.

---

- [x] **R-09 · Validate the stake rule** — *Methodology*
  Approved by the owner, 2026-12-28.
  The protocol (Step 3) says an interested party's testimony has "corroboration value only". The engine did not apply
  that until 0.5.0, built on 2026-12-27 with the owner's go-ahead. A side resting only on such testimony now gives way
  to a side that something else carries, for or against alike. With nothing carried against it, it keeps its small
  weight, so the claim is not called Unsupported. It moves one claim, "a craft landed" (Probable to Established), and
  the Moon landing over it. The first draft, on `feat/013-stake-rule`, wrongly moved two wealth claims and is superseded.

- [ ] **R-14 · Review the checks and the process log** — *Methodology*, *Schema*
  Built on 2026-12-28: [ADR 0003](docs/adr/0003-checks-on-the-records.md) (five checks) and
  [ADR 0004](docs/adr/0004-process-list-and-log.md) (one list of steps, a log of every rule and model call, one second
  look when a check asks for it). To check: the second look's two search instructions (`SECOND_LOOK` in
  `src-pipeline/run-pipeline.ts`), and the `opened` value given to each source. Sources read through an extract were
  marked `part`; older sources were marked `full` from what their records say.

- [x] **R-17 · Validate four new claims, and decide whether a myth nobody serious defends can be Refuted** — *Content*, *Methodology*
  Approved by the owner to merge, 2026-12-30, with the counter-steelman step (F-16 part 4). Still worth doing: trace the injury
  and stimulation studies behind the brain article, and run MMR with all its sources together.
  Drafted by hand on 2026-12-28 from live sources, most read in abstract or extract: MMR and autism (the pattern and the
  cause), 10% of the brain, flat Earth; eleven sources. Check first: `counterAdversarialStatus: survived` on MMR (the
  2009 vaccine-court test cases) and on flat Earth (believers' own filmed test).
  "We use 10% of our brains" comes out Doubtful, like the Great Wall, though everything found is against it. Refuted needs
  the contrary evidence to have survived a serious attempt to save the claim, and nobody with the skill to test it was
  found trying. So the least defended myths cannot reach Refuted. The counter-steelman step (F-16) is the protocol's
  own answer: the process makes the best case for the claim itself. Built 2026-12-29, and
  run the same day with fresh Claudes instead of Gemini (tools/manual-run/counter-steelman/2026-12-29.md). Shown
  one source, it found a gap in the brain, Great Wall and flat Earth evidence. Shown all of it (R-18), the brain and flat Earth held up.
  Check first now: the brain claim's `survived`, and the new survey source under flat Earth.

- [x] **R-18 · Should the counter-steelman see one source or all of them?** — *Methodology · Principle II*
  **Decided by the owner 2026-12-30: all of them together**, still without grades or rivals. FR-030 amended. Three new claims with
  answers written down first all came out as expected, then the old ones ran (tools/manual-run/counter-steelman/2026-12-30.md).
  Brain Doubtful to Refuted. Flat Earth stays Refuted, now on three sources. Great Wall stays Doubtful.
  Spec 006 FR-030 (owner, 2026-09-17) gave it one source. The protocol says to attack "the opposing lines". Seen
  alone, the 2012 brain study has a gap that the other sources might cover, and so does the horizon study. Options: keep
  one source; show all the sources against the claim together, still without grades or rivals; or ask a second question, whether the
  weakness stops the source counting against the claim. Decide before looking at which claims it would move, and test on new ones.
  Also: the engine's condition text says the step "was not performed" when it ran and found a weakness. Fix with the next engine bump.

- [ ] **R-16 · Validate the withdrawn-source rule** — *Methodology · mirror rule*
  Found by check 5, built 2026-12-28 with the owner's go-ahead. A retracted source against a claim is dropped (engine
  0.6.0). A retracted source for it refutes only if the band would be lower without it, all retracted sources taken
  together (engine 0.7.0). The protocol now defines "load-bearing" that way. No committed band moved.
  Still to decide: a claim that loses needed support comes out Refuted ("false"), even when one good source is left.
  The protocol asks for that, but it also says losing support is not proof of falsity (Unsupported).
  Not open: Refuted needing one decisive cluster where Established needs two. The owner decided that on 2026-09-17
  (PROJECT-TRACKER, spec 006). An earlier version of this entry wrongly listed it.

- [ ] **R-15 · Validate the Oxfam regrade** — *Content*
  Its 2026 method note was opened, so `oxfam-hk-2026` went from testimony to re-testable. "8 people own 80%" stays
  Doubtful, now against 0.54% at most (was 22%). The 2026 "fewer than 100" claim and the one over both years went from
  Unsupported to Contested, because the note gives a 2026 count of 12.

- [ ] **R-10 · Can one physical record alone reach Probable?** — *Methodology*
  The protocol's Tree 1 allows Probable on "one physical/re-testable cluster". The engine asks for two
  clusters of any kind. No current record turns on it. Found while grading the Moon landing.

- [ ] **R-11 · Validate the Moon landing records** — *Content*
  `survived` on people walking: approved by the owner, 2026-12-28. The rest is still a draft.
  Four claims and eight sources, drafted by hand on 2026-12-27 from live web sources. Check first: `survived` on
  people walking (changed from `untested` after finding the Soviet tracking account and a sceptic's own look at
  India's raw file; made knowing it would raise the band), the mirror and voices no longer counting for people, `survived`
  on the landing (a Soviet test of the samples, as told by NASA's history), the Indian photographs graded
  down to testimony because the raw files were not opened, and NASA's and India's photographs counted as
  independent.

- [ ] **R-12 · Let a cause claim reach Established** — *Methodology* (part of F-01)
  The protocol's Tree 2 says what Established needs: cause before effect, experimental evidence with a
  retrievable method, consistency across two or more independent settings, confounding ruled out, and a
  survived attack. The engine stops at Probable whatever the evidence ("smoking causes lung cancer" does
  too). To decide with it: does an experiment have to be on people? Nobody can assign smoking at random, so
  read strictly, smoking itself might not pass. The engine also reads only four fields for a cause claim and
  ignores its evidence lines, so nothing checks that the lines support those fields.

- [ ] **R-21 · Validate the cooking oil record** — *Content*
  Run on 2027-01-02 at the owner's request. Comes out **Doubtful (outweighed)**. Three judgments to check:
  1. `de-alzaa-modern-olives-heating-2018` marked N for the claim. It is the source of the widely repeated
     "extra virgin olive oil is the most stable cooking oil" line. Its authors are all from Modern Olives
     Laboratory Services, owned by Cobram Estate Olives Limited, Australia's largest olive oil producer;
     author Leandro Ravetti is that company's co-chief executive. Its result fits the claim and fits the
     seller-ran-it rival equally, so it counts for neither. This is the call that decides the record.
  2. `berasategi-avocado-olive-heating-2012` is graded on its abstract: the full text is paywalled. It is
     the only clean line **for** the claim, and D1c is fired conservatively because the abstract does not
     state how the oils were chosen. Opening the full text could change both.
  3. The reading chosen is virgin against virgin. Grade decides the answer: in the 2024 study, virgin
     avocado 11.4%, minimally refined 19.7%, refined 23.9%, virgin olive 18.5% polar compounds.
- [ ] **R-22 · Check whether the avocado oil on sale is actually avocado oil** — *Content*
  Flagged in section 11 of the cooking oil record as an adjacent claim that does not follow. UC Davis
  reported at least 82% of US commercial avocado oil samples stale before expiry or mixed with other
  oils, three labelled "pure" or "extra virgin" being near 100% soybean oil. A laboratory result for
  virgin avocado oil says nothing about a bottle that is not virgin avocado oil. Worth its own record,
  and it is what decides the practical question.

- [ ] **R-13 · Validate the smoking records and the framing rule** — *Content*
  Two claims and seven sources, drafted by hand on 2026-12-27; several papers were read only in abstract or
  excerpt, as each record says. The framing rule is new: a cause claim must answer four questions (how much
  of the cause, compared with what, how big a difference, does it always happen) or the reader refuses it.
  It never touches the band. If approved, Step 1 of the protocol should say the same.

## F — Features (go through spec-kit; next feature number is 007)

Priority order. Depends-on lines are hard blockers; everything else can be reordered.

- [x] **F-17 · One flat data store in git, a navigable site, a dataset export** — *Architecture ·
  Principle III* — merged to `main` as `d1bf8e3` on 2026-11-28. Open follow-ups: R-04 (constitution
  sign-off), R-07, R-08, F-18, and enabling Pages (step 6). Owner-directed on 2026-11-22, outside spec-kit:
  the design record is `docs/adr/0001-git-markdown-data-store.md`. Decision: Markdown files in
  git are the source of truth; the site and a JSONL dataset are build outputs; no database. Every
  step was cut to what the system needs in order to work. Steps:
  - [x] 1. Flat `data/claims/` + `data/origins/` + `data/verdicts.lock.json`; the wealth claims
        moved there. "Case" folders are dropped: a top-level claim (one nothing needs) is the entry
        point, which the tool works out for itself. Template 0.3.0 adds required `protocolClean`
        and `provenance`.
  - [x] 2. Great Wall rewritten in the template, carrying the stored run's judgments exactly, plus
        one addition flagged for review: both NASA pages keyed `channelInstitution: nasa`. Band is
        unchanged at Refuted. Vaccines-autism is **not** migrated (F-18).
  - [x] 3. Retired `corpus/`, `cases/`, `src-corpus/`, `src-case/`, `tools/migrate-corpus.mts`.
        Shared code is now in `src-data/`. The untracked run JSONs are committed as
        `tools/manual-run/transcripts/<slug>/record.json`, `runs/` in `.gitignore` is anchored to
        the root, and manual-run writes there now.
  - [x] 4. Static HTML site (`src-data/site/`): an index of top-level claims plus every claim and
        source, one page per claim (verdict, provenance warning, sub-claim cards, "part of" links
        back up, evidence, clusters, rivals, the full authored record), one page per source with
        "cited by". `npm run data -- build`. Checked in a browser. Tests assert every internal link
        resolves and hostile markup renders inert.
  - [x] 5. Dataset export (`claims`, `origins`, `citations`, `edges`, `verdicts` as JSONL) inside
        the site; field reference in `docs/data-format.md`.
  - [x] 6. CI (`.github/workflows/data.yml`): tests + `data check` on every PR and push; Pages
        deploy on push to `main`. **Owner, once:** Settings → Pages → Source: GitHub Actions.
  - [ ] ~~7. Issue templates for non-git contributors~~ — out of scope for MVP (owner, 2026-11-22).
  - [x] 8. ADR 0001, `data/README.md`, root and template READMEs. The constitution amendment is
        drafted in the ADR, not applied: it needs owner sign-off (R-04).

- [ ] **F-18 · Re-author "Vaccines cause autism" in the template** — *Content · Principle I, II*
  Its 2026-09-15 run skipped every evidence step (causal claims did), so the stored record has an
  empty ledger, and it was not migrated in F-17. A causal claim needs a `prerequisite` factual
  sub-claim with its own evidence, plus the Tree 2 fields (temporality, discriminating criterion,
  supportive criteria). The transcript (`tools/manual-run/transcripts/vaccines-autism/`) holds
  grades and marks for four sources from an earlier pass, which are a starting point, not a
  finished record. Needs owner content review before it is published.

- [ ] **F-01 · Real Tree 2/3/4 judgment depth** — *Methodology · Schema · Principle I*
  The highest-value unbuilt feature. Today `evaluateTree2/3/4` receive only their
  `treeExtension`, `buildTreeExtension()` supplies a constant per claim type, and
  `run-pipeline.ts` short-circuits non-simple-factual claims past every evidence step. The band
  for a causal claim is a constant. Scope, in the order the trees demand it:
  - **Tree 2 (causal).** `underlyingFactualBand` needs a decomposed factual sub-claim evaluated
    on Tree 1 first — this is the first real use of the graph (`parentClaim` / `load_bearing`)
    and of bounded recursion (depth 2–3). Then a temporality step (does the cause precede the
    effect in the evidence?), the discriminating-criterion step, and the supportive-criteria
    count. Tree 2's "full Established condition set" is unspecified beyond FR-025–027; specifying
    it is methodology work that must happen in the spec, not in code.
  - **Tree 3 (predictive).** A step that tests Established-shaped conditions against evidence;
    the Probable cap stays.
  - **Tree 4 (complex-system).** A decomposition step producing `subClaimIds` as real corpus
    sibling claims, then `aggregate()` over their bands.
  - Remove the `skip-evidence-steps` branch and the probe `causal-band-is-constant.mts` (which
    should start failing — that is the acceptance test).
  Depends on: R-01 (baseline), F-13 (parent recompute) or build it inside. Consider splitting
  into 006 (Tree 2 + decomposition) and 007 (Trees 3, 4).

- [ ] **F-02 · Aggregator trace-through** — *Principle I, V*
  The warrant rubric says trace a derivative source to what it rests on. The gate can only
  refuse, and in the Great Wall re-run that cost a real line of evidence. Build: when
  `partitionCandidates` excludes an aggregator, fetch it anyway into the snapshot store (never
  into the ledger), extract outbound citations from the archived content deterministically
  (reference-list links, `<cite>`, DOI patterns), screen and enqueue those as candidates, and
  record the substitution on the trace (`aggregator → original` with both URLs). The aggregator
  itself still never becomes an origin. Acceptance: the Great Wall re-run recovers the astronaut
  statements without a human adding the URL.

- [ ] **F-03 · `protocol_version` and `registry_version` on every run** (the log now stamps the engine, the schema, and fingerprints of the step list and source list; the stored trace does not) — *Schema · Principle III*
  Two of the six required stamps are missing from every stored run. Add `PROTOCOL_VERSION` (from
  AGENT-PROTOCOL-v3.md — decide who bumps it and when) and `REGISTRY_VERSION` (bumped on every
  `SEED_REGISTRY` change, enforced by a test that hashes the registry and compares to a committed
  value). Bump `SCHEMA_VERSION`, write the migration for the two committed runs, update
  `render-claim.ts` to stop naming the absence. Small, unblocked, and every later run without it
  is another record to migrate — do this early.

- [ ] **F-04 · Deterministic checks pass, run on every run** (partly built, see R-14) — *Principle III, V; Dev Workflow*
  The constitution lists nine checks that "run on every run". Some hold structurally inside the
  engine (zero-weight assertions, non-diagnostic exclusion, Tree 3 cap) but none are reported,
  and several are unimplemented: every origin has URL + fetch timestamp + content hash; cluster
  count equals partitions; every fired trigger has a named mechanism; band matches engine
  recompute; Tree 2 has a temporality finding. Build `src-pipeline/checks.ts` as pure functions
  over `(ledger, trace, fetchRecords)` returning named findings; run after `assembleLedger`;
  stamp results on the trace; render on the report. Add a CLI mode that re-checks every corpus
  record offline (this is the "revalidate from snapshots" requirement). Depends on: F-05 for the
  hash check.

- [ ] **F-05 · Snapshots and content hashes into the record** — *Schema · Principle V*
  (2026-11-22: the gitignore half is fixed by F-17; `/runs/` is root-only and run records are
  committed beside their transcripts. Hashes and snapshots are still missing.)
  `runs/` is gitignored, so the fetch archive (hash, status, final URL, timestamp) never reaches
  the repo. A cloner cannot offline-revalidate any committed record, and `evidenceFingerprint()`
  in `src-corpus/run-records.ts` cannot see a source that changed content at the same URL. Carry
  `contentHash`, `fetchedAt`, `httpStatus`, `finalUrl` into the run record's origin entries, and
  decide where archived text lives (`corpus/claims/<id>/snapshots/<hash>.txt` is the obvious
  answer; size and licensing of archived pages need a paragraph in the spec). Schema bump +
  migration.

- [x] **F-06 · Site-wide index across claims** — *Principle III* — delivered by F-17 (the index
  page lists top-level claims, every claim with its band and parents, and every source).
  Original note:
  Explicitly out of scope in 005. A landing page listing every claim with its band (with
  definition inline, never a number), claim type, run date, caveats (manual-run, superseded,
  missing stamps), and parent/child links. Same renderer discipline as 005: escape at the
  boundary in `html.ts`, allowlisted tags only. Blocked by R-07 for what it should show.

- [ ] **F-07 · Challenge mechanism** — *Principle III, VI*
  Contest a specific schema node. 005 made every protocol term citable (the precondition).
  Design as an authored file per challenge (`corpus/claims/<id>/challenges/<n>.md` with
  frontmatter naming the node path, e.g. `warrants[nasa-page].startingGrade`), a resolution
  section, and a rendered permanent attachment on the report — rejected challenges stay visible
  with their reason. Adjudication is human for now; the feature is the record and the rendering.
  This also unblocks the constitution's requirement that Poor/Fabricator reliability grades be
  claim nodes contestable the same way (Phase 3 in the brief).

- [ ] **F-08 · Harm-gate review-queue workflow** — *Principle VI*
  `runs/review-queue.jsonl` accumulates `needs_review` outcomes with nowhere to go. Build the
  minimal loop: list the queue, a human records accept/reject with the rule that fired, and the
  resolution feeds a re-run that skips the gate for that exact canonical restatement (byte-
  identical, per Principle IV). Track how long unresolved items sit.

- [ ] **F-09 · Adversarial-testing feedback into the warrant** — *Principle II*
  `revisionOccurred: true` is recorded but nothing re-grades. Re-run `gradeOrigin` for the lead
  origin with the surfaced weakness appended as untrusted data (it must not carry claim
  direction — check this against the blindness contract before designing). Both grades stay on
  the trace. Decide in the spec whether the re-grade can only lower.

- [ ] **F-10 · Interactive resume for `needs_clarification`** — *Principle IV*
  Needs persisted in-progress run state and an extension to `remediate()` to accept
  human-supplied context. Deferred by 004. Do after F-08, which builds the first persisted
  human-in-the-loop record and should share its shape.

- [ ] **F-11 · The judgment steps that are never run** — *Methodology-adjacent · Principle I, II*
  Each of these is a field the engine consumes and the pipeline hard-codes (see R-05). Each is a
  separate blind skill and can ship independently; grouped here so they are not forgotten:
  - **a. Contamination-channel calls** (`channelKeys.data/method/institution/motive`). The
    constitution assigns these to the judgment layer explicitly. Without them the
    interested-party table cannot fire correctly.
  - **b. Expected-silence finding** (`silenceFinding`). Would this claim, if true, have left
    evidence that is absent? Must not see the ledger; sees the claim and the origin set.
  - **c. Rival rebuttal** (`rivals[].rebutted`). Currently every rival survives forever.
  - **d. Extraordinary-cluster adversarial survival.** Extraordinary claims are always capped
    because `extraordinaryClusterSurvivedAdversarialTesting` is hard-coded `false`. Wire the
    adversarial step's result through when `isExtraordinary`.
  - **e. `correctedFormOfId`** — corrections detected by `detectRetractionOrCorrection` never
    link to the corrected origin.
  Until each lands, stamp `skip-step:<name>` on the trace the way the causal skip does, so the
  omission is visible (that stamping is a small change and could be an RF).

- [ ] **F-12 · Provider abstraction and step-level model tiering** — *Architecture (token cost)*
  `llm-client.ts` is Gemini-only, and Gemini's free tier no longer covers grounding. The
  constitution requires model tiering by step and prompt caching, decided by measurement. Split
  `LlmClient` into a provider-neutral interface with `generateJson` / `generateWithSearch`, add
  a second provider (Anthropic Claude with web search is the natural candidate — load the
  `claude-api` skill before choosing model IDs), and make the model per step a `RunOptions`
  field so F-14 can measure. The manual-run harness already proves the seam exists.

- [ ] **F-13 · Parent band recomputation from sub-claim bands** — *Architecture (staleness)*
  `aggregate()` exists in the engine; nothing in the corpus calls it. When a child's band
  changes, the parent recomputes at zero API cost. Needs DAG cycle detection at the point a
  `parentClaim` edge is read (`src-corpus/graph.ts`), and the `previous`-argument recompute
  convention from 001's contract. Prerequisite for F-01's Tree 4 path; can ship first.

- [ ] **F-14 · Measure real cost per claim** — *Architecture (token cost)*
  Blocked on billing (H-02). Once one paid run is possible: token counts per step on the trace,
  a `tools/cost-report.mts` over stored traces, and a written tiering decision. R-06's limit
  gets set here too.

- [x] **F-16 · Engine 0.3.0: Tree 1 refutation per protocol, Doubtful reachable, symmetric
  steelman** — *Methodology · Schema · Principle I, II* — **DONE 2026-12-30; supersedes the 0.2.0
  counter-evidence path.** Outcome of R-01. Three parts, in this order because each is a
  precondition for the next:
    *2026-12-25, merged to `main`:* parts 1 to 3 built, approved by the owner
  to merge (engine stamped 0.4.0, because 0.3.0 was already stamped on verdicts using the old rule).
  Part 4, the pipeline counter-steelman step, was built on 2026-12-29 on `feat/014-more-claims`, tested with scripted
  replies and with fresh Claudes. Approved by the owner to merge, 2026-12-30.

1. **Protocol amendment** to AGENT-PROTOCOL-v3.md: add a symmetric steelman step ("strongest
     case FOR the claim against the contrary evidence") with output Survived / Failed / Untested,
     and note that Refuted-from-evidence requires it Survived. Nothing else in the protocol text
     changes — (a) and (b) are the engine catching up to what it already says.
  2. **Schema** (`src/schema/ledger.ts`): add `counterAdversarialStatus: 'survived' | 'failed' |
     'untested'`; bump `SCHEMA_VERSION`; migrate the two corpus runs and the two manual-run
     transcripts with `'untested'`.
  3. **Engine** (`src/trees/tree1-simple-factual.ts`, `ENGINE_VERSION` → 0.3.0):
     - Refuted-from-evidence = one opposing cluster at `physical_documentary` AND
       `counterAdversarialStatus === 'survived'`. Drop the 2-cluster mirror.
     - Opposition outweighs support on grade or count → **Doubtful** (currently
       Contested-insufficient). Opposition clears the physical bar but is untested → Doubtful with
       a capping condition naming the missing steelman.
     - Fixtures: rework `tree1-refuted-by-counter-evidence` (now needs physical + survived),
       `tree1-unsupported-counter-below-bar`, add `tree1-doubtful-counter-outweighs`,
       `tree1-doubtful-physical-counter-untested`. `tree1-contested-conflicting-evidence` and
       `tree1-counter-evidence-blocks-established` should pass unchanged — if they don't, stop and
       ask.
     - Expected corpus drift: Great Wall `refuted → doubtful`, shown as superseded on its report.
  4. **Pipeline**: a `counter-steelman` step in `src-pipeline/` that receives the opposing
     origins only (blind to the ledger, same discipline as `gradeOrigin`), populates the field;
     stamp `skip-step:counter-steelman` until it exists.
  **Specified and clarified** as `specs/006-tree1-refutation-doubtful/` (2026-10-23); seven
  clarifications grew the scope beyond the four rulings, all sharing this feature's single schema
  bump rather than forcing later ones:
     - **Doubtful gains a mandatory qualifier** (no surviving support / outweighed / strong
       silence), the pattern Contested already uses, so the burden axis and the evidential axis are
       both carried. Unsupported now means nothing survives on EITHER side; no support plus
       surviving contrary evidence is Doubtful, not Unsupported.
     - **Band ordering corrected** to the protocol's sequence (`bandOrder.ts` places Doubtful above
       Contested today, so aggregation picks the wrong minimum).
     - **`failed` carries an evidentiary constraint**: only a cited, retrievable record of a
       real-world serious attempt may set it, and that record must itself be an origin. A model's
       own steelman yields `untested` with the weakness on the trace. Refuted is never reachable on
       model reasoning alone.
     - **Strong silence reaches Doubtful** (the second half of the protocol's Doubtful clause).
     - **`originalSchemaVersion`** on every record, immutable, so any field introduced later is
       known to be migration-supplied — one field covers F-03's stamps too.
     - **Decisive is arithmetic**, not a new judgement field.
  Next: `/speckit-plan`. The spec quotes the protocol clauses it implements so a reviewer can diff
  engine against spec line by line.

- [ ] **F-15 · Amend 003's research.md** — small
  §1's premise that a Flash-tier model stays inside the free tier no longer holds. Amend when
  F-12 touches the client; note it here so it is not forgotten.

- [ ] **F-19 - Claim tree preview, first version** - *Architecture (token cost)*
  Owner direction, 2026-12-25. When someone submits a claim, show its sub-claim tree **as a visual
  tree, not a list**, before any evidence work, and ask them to confirm it is the right breakdown.
  Kept plain: each node shows its depth, whether it already exists in the corpus or is new, and an
  estimated token cost. People bring their own API keys, so the cost is seen before it is spent.
  Depth is capped at 1-2 levels for this version (constitution allows 2-3); anything deeper is
  marked "not yet examined". Each sub-claim is banded on its own evidence and feeds the claims
  above it. To settle in the spec:
  - "Confidence" in the outcome must not be a number or percentage (constitution, Principle III
    area: no numeric score). Possible form: which nodes are assessed and which could still move
    the band. Before a run it is a projection and must be labelled so.
  - How a new sub-claim is matched to an existing one, since a claim's id comes from its wording.
  - The decomposition step that proposes the tree does not exist yet (relates to F-01).
  - Token estimates have no measured basis until F-14; bring-your-own-key relates to F-12.

- [~] **F-26 - A site that is far more visual and far calmer**
  Owner direction, 2026-12-26: the page is text heavy, black on white, and feels like work. Six
  approaches prototyped and judged in two rounds ([docs/ux/](docs/ux/README.md)); F, Stones on water,
  ranks first and is the owner's pick. Its claim pages are drawn. Built into the site
  (`src-data/site/app.ts`), with the plain words in each record (template 0.5.0). Open: owner checks the
  plain words and merges, then real readers try it. The Moon landing now
  gives it a claim that comes out Probable (R-11), and the smoking pattern the first that
  comes out Established (R-13).

- [~] **F-25 - Home page: test a claim, pick a claim, how it works**
  Owner direction, 2026-12-26. The new-claim box is shown switched off, with download and GitHub
  links; existing claims are picked from a type-to-filter list. Adds the site's one script (home
  page only, fixed text), which relaxes "no executable content" for that page.

- [~] **F-23 - A claim page people can understand**
  Owner direction, 2026-12-26: the thing to validate now is that people can read an existing claim
  and understand it. Claim pages lead with the verdict and a brief "why", with the working folded
  away. Open: test it with real readers.

- [~] **F-22 - Good experience on a phone**
  Owner direction, 2026-12-26: most people will use it on a phone. Layout of the tree and check
  pages fixed for narrow screens (2026-12-26). Open: the app runs only on the computer it was
  started on, so reaching it from a phone needs a hosting or home-network decision.

- [~] **F-21 - Save a completed run as a claim record** - *Principle III*
  Built 2026-12-26 for simple factual claims (dashboard and `data -- import`). Causal, predictive
  and complex-system runs are refused until F-01. Not yet tried on a live run.
  Owner direction, 2026-12-25: claims people run are saved to the public repo by pull request.
  Today a pipeline run is not written in the `data/` template. Build the export: claim and origin
  files plus the lock update, marked with who ran it and whether it is protocol-clean.

- [ ] **F-20 - Claim tree: node selection and highlighting** - after F-19
  Include or exclude nodes and see the expected confidence and token cost change. Glow on nodes
  to be assessed, the next best nodes in yellow, lower-value nodes in grey, existing claims marked
  with their claim reference. Recompute as results come back.

---

## C - Content (public writing)

- [~] **C-01 - Infographic on the rationale** - a plain "How it works" picture is on the site's
  home page (2026-12-26). Still open for LinkedIn: Cover why the method works this way,
  the claim tree, and seeing the cost before committing tokens.
- [ ] **C-02 - Articles on the rationale** - for Josh to post on LinkedIn.

---

## RF - Refactors (no behaviour change; 338 tests stay green, fixtures untouched)

- [ ] **RF-01 · Remove the unreachable aggregator NOTE in `grade.ts`**
  `src-pipeline/grade.ts:187-191` still builds a prompt note for `registryClass === 'aggregator'`.
  Since `source-policy.ts` gates aggregators before retrieval and `assembleLedger` asserts, that
  branch cannot execute. Replace with an assertion (`throw` if an aggregator reaches grading) so
  a future bypass fails loudly, matching the gate's own philosophy. Keep the non-aggregator
  registry note — `preprint`/`press_release` are real grading context.

- [ ] **RF-02 · Extract trace assembly in `run-pipeline.ts`**
  The `RunTrace` literal is built twice (skip branch and full path) with identical fields.
  Extract `finishTrace()` so the next stamp (F-03 adds two, F-04 adds check results) is added
  once. Do this before F-03.

- [ ] **RF-03 · Make unrun steps visible in the trace** (companion to F-11, R-05)
  Add a `skippedSteps` list (or reuse the `skip-…` stamp convention) covering every hard-coded
  ledger field in `assembleLedger`. Render on the report under the process view. No band changes.

- [x] **RF-04 · Split `src-corpus/render-claim.ts`** — obsolete: the file was retired in F-17;
  its successor is `src-data/site/pages.ts`. Original note:
  One module per report section (`sections/verdict.ts`, `provenance.ts`, `evidence.ts`,
  `process.ts`, `stability.ts`), each a pure function returning the same allowlisted node
  structure `html.ts` accepts. Precondition for F-06 and F-07, which each add sections. Keep the
  escape-at-the-boundary rule: no section module may emit a raw string.

- [ ] **RF-05 · Lint the whole repo**
  `eslint.config.js` only covers `src/**`; `package.json`'s `lint` is `eslint src`. Extend to
  `src-pipeline`, `src-corpus`, `dashboard`, `ui`, `tools` with the standard TS rules, keeping the
  determinism rules (`Date.now`, `new Date()`, `Math.random`) scoped to `src/**` where they
  belong. Fix what it finds in the same PR.

- [ ] **RF-06 · Single `RegistryClass` block list source**
  `RunTrace.excludedSources[].registryClass` is typed `string | null` while `SourceScreening`
  uses `RegistryClass | null`. Align the types so a renamed class fails compilation at the trace.

- [ ] **RF-07 · Manual-run harness test**
  `tools/manual-run/` has no test. Add one that replays `transcripts/great-wall` through
  `runOrchestration` with the manual client and asserts the band the corpus record carries.
  This turns the two committed records into regression fixtures for the whole orchestration —
  cheap insurance for F-01's removal of the skip branch.

- [ ] **RF-08 · `package.json` identity**
  Still `@groundtruth/rule-engine` at `0.1.0`, described as the engine only, with `main` pointing
  at `dist/index.js`. The repo is now five packages in one. Either rename to the platform and
  drop `main`/`types`, or leave and add a `README.md` line explaining the name is historical.
  Not urgent; confusing for a newcomer.

---

## H — Housekeeping

- [ ] **H-01 · Rotate the Gemini key in `.env`.** It was pasted into a prior chat. Rotate at
  aistudio.google.com, replace the value, confirm `.env` is still gitignored (it is:
  `.gitignore` line 5). Nothing else references the key by value.
- [ ] **H-02 · Decide on Gemini billing** (or not). Without it no live 003 run is possible; with
  it, 5,000 grounded searches/month are free. Gates F-14 and the first non-caveated corpus
  record. Alternative is F-12.
- [ ] **H-03 · Remove the SYNC IMPACT REPORT comment** from the top of
  `.specify/memory/constitution.md` — it says "remove before commit" and was committed.
- [ ] **H-04 · Move `.specify/feature.json`** to the next feature when one is specified; it still
  points at `specs/005-claim-corpus-report`.
- [ ] **H-05 · Brief checkboxes.** `GROUNDTRUTH-PLATFORM-BRIEF-v0.2.md` §18 still shows every
  Phase 0/1 item unticked though most are built. Tick what is done, so the brief and this file
  agree on state.

---

## Suggested sequence

Fastest route to a working version (2026-12-25, proposed): **F-16**, then **F-19**, then F-20.
C-01 and C-02 can run alongside. The list below is the earlier sequence.

1. ~~R-01~~ done → **F-16** (engine 0.3.0) is the next build. **R-02, R-04** alongside.
2. **H-01** (five minutes), **RF-02, RF-01, RF-05** — cheap, and they make the next changes smaller.
3. **F-03** — closes the provenance gap while there are only two records to migrate. Share
   F-16's schema bump and migration so the corpus runs are migrated once, not twice.
4. **RF-03 + R-05** — make every unrun step visible before adding real ones.
5. **F-05 → F-04** — snapshots into the record, then the checks pass that reads them.
6. **F-13 → F-01** — parent recompute, then real Tree 2/3/4 depth (the big one; split it).
7. **F-02** in parallel with 6 — it only touches discovery/retrieval.
8. **RF-04 → F-06, F-07** — split the renderer, then the index and the challenge record.
9. **F-08 → F-10, F-09, F-11, F-12/F-14** as capacity allows.

---

## Done

(Move completed items here with the commit hash.)

- [x] **R-01 · Engine 0.2.0 methodology review** — decided 2026-09-17 by the owner (uncommitted at
  time of writing). Rulings: (a) refutation bar follows the protocol text — one decisive opposing
  cluster at `physical_documentary`, the 2-cluster mirror is dropped; (b) Doubtful becomes
  reachable — opposition outweighing support on grade or count lands there, per the protocol;
  (c) Refuted-from-evidence additionally requires the counter-evidence to survive a symmetric
  steelman, which needs a protocol amendment, a schema field and a pipeline step — blocked until
  they ship, meanwhile counter-evidence caps at Doubtful; (d) non-diagnostic asymmetry accepted as
  the burden of proof working correctly. Full reasoning in PROJECT-TRACKER.md → Resolved. Build
  is F-16.
