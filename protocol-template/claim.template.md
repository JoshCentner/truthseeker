---
templateVersion: 0.6.0
claimKind: claim
id: <derived from canonicalRestatement; run: npm run data -- id "<restatement>">
canonicalRestatement: |
  <the claim in its most precise, testable form - one sentence if possible>
protocolClean: <yes | no>
provenance: |
  <who or what produced this record, when, from what, and anything that weakens it>
point: <none | claim-id of the point this claim was making, with figures the evidence supports>
quantity: <none | what the claim's figure measures, in words>
quantityUnit: <unit, e.g. % or people; omit when quantity is none>
claimedValue: <the figure the claim states, a plain number, or none; omit when quantity is none>
type: <compound | simple_factual | causal | predictive | complex_system>
classificationConfidence: <high | medium | low>
alternativeType: <none | simple_factual | causal | predictive | complex_system>
falsifiable: <yes | no>
extraordinary: <yes | no>
adversarialStatus: <survived | untested>
counterAdversarialStatus: <survived | failed | untested>
silenceFinding: <none | weak | strong>
steelmanPerformed: <yes | no>
steelmanRevisedAssessment: <yes | no>
extraordinaryClusterSurvived: <yes | no | n/a>
needs:
  - <claim-id> | <load_bearing | supplementary | prerequisite>
---

<!--
FILL-IN RULES
- One file per claim, at any depth, in data/claims/. File name = <id>.md. The id is derived from
  the restatement, so change the restatement and the id changes with it. A reworded claim is a new
  file; the old one stays, so links to it keep working.
- protocolClean: yes only when every step was answered blind, each by a separate context that saw
  only its own inputs (Constitution Principle II). A person or a single session answering every
  step is `no`, and the site says so above the evidence. provenance says how, in plain words.
- `needs` points DOWN at sub-claims. Never write who depends on this claim; the tool derives that.
  No sub-claims: write `needs: none`.
- `point` names a separate claim: this one's point, restated with the figures the evidence supports
  (protocol Step 1, strongest reasonable reading). It is banded on its own evidence and shown beside
  this claim's band, and it never feeds this claim's band: a wrong number must not borrow
  credibility from a true point. It is never also in `needs`. No such claim: `point: none`.
- `quantity` is required on every claim that is not aggregated: `quantity: none` when the claim
  states no figure. With a quantity, fill the Values table in section 3.
- The origins this claim cites are the rows of the Lines table in section 3. There is no separate list.
- Never write a band, a final warrant grade, a cluster, or whether a rival is rebutted. The engine
  computes all four from what you write here and in origins/.
- Tables whose header row matches the template exactly are READ BY THE TOOL. Keep the header row
  byte-for-byte, one row per item, no `|` inside a cell. Everything else is prose for the reader.
- Write "n/a: <why>" rather than leaving a prose section blank. Delete this comment block.

WHICH FIELDS APPLY
- type: compound    -> `needs` only (load_bearing / supplementary). No Lines, matrix, rivals,
                       quantity fields or Values.
                       The band is the aggregation of the sub-claims (protocol: Aggregation).
- simple_factual    -> Lines, matrix, rivals. `needs: none`.
- causal            -> as simple_factual, plus exactly one `prerequisite` need (the underlying
                       factual claim, banded on Tree 1) and the three Tree 2 fields below.
- predictive        -> as simple_factual, plus meetsEstablishedShapedConditions.
- complex_system    -> decomposable: yes -> `needs` carry the sub-claims, aggregated like compound.
                       decomposable: no  -> whyNoHonestBand and evidenceThatWouldChangeIt.

Tree 2 (causal) only - add to frontmatter:
  temporality: <established | absent>
  discriminatingCriterionMet: <yes | no>
  supportiveCriteriaCount: <0 | 1 | 2 | 3 | 4>
Tree 3 (predictive) only:
  meetsEstablishedShapedConditions: <yes | no>
Tree 4 (complex_system) only:
  decomposable: <yes | no>
  whyNoHonestBand: |
    <...>
  evidenceThatWouldChangeIt: |
    <...>

FIELD NOTES
- classificationConfidence: medium is recorded as written and treated as low by the engine, so a
  named alternativeType runs both trees and reports the lower band (protocol Step 1.5).
- counterAdversarialStatus: the steelman FOR the claim against its contrary evidence (spec 006).
  untested when there is no contrary evidence.
- extraordinaryClusterSurvived: n/a unless extraordinary is yes.
-->

## 1. Restatement and decomposition

**Ambiguity noted / reading chosen:** <...>

**Falsifiability screen:** <what observation could show this false?>

**Prior-plausibility screen:** <contradicts settled background knowledge? If yes, EXTRAORDINARY - say what it contradicts>

**Decomposition:** <why each `needs` entry exists, and why it is load_bearing / supplementary / prerequisite>

### Framing

Causal claims only (delete otherwise). "X causes Y" leaves these four things out. Keep the questions
word for word and answer all of them. "Not said" is an answer.

| Ask | As people say it | As we checked it |
|---|---|---|
| How much of the cause? | <Not said, or what is said> | <...> |
| Compared with what? | <...> | <...> |
| How big a difference? | <...> | <plain figures from a source in the ledger or the claim this rests on> |
| Does it always happen? | <...> | <...> |

## 2. Classification

**Order checked:** causal? -> predictive? -> complex-system? -> simple factual.
**Result and why:** <...>
**If two types plausible:** <name the alternative in alternativeType; the tool runs both>

## 3. Evidence ledger

Claim-relative judgments only. Origin-intrinsic facts (provenance, warrant, D1/D2/D4, reliability,
contamination channels) live in the origin file.

### Lines

| Origin | Interested party | Created by party after stakes visible | D3 indirectness |
|---|---|---|---|
| <origin-id> | <yes / no> | <yes / no / n/a> | <no / the named mechanism by which the proxy could mislead> |

- Interested party: does this source gain if THIS claim is believed (or disbelieved)?
- Created by party after stakes visible: only for contemporaneous_record origins from an interested
  party; otherwise n/a.
- D3 fires one downgrade step on this line for this claim only, when you can name the mechanism.

### Diagnosticity matrix

| Origin | claim | <rival-id> |
|---|---|---|
| <origin-id> | <C / I / N> | <C / I / N> |

C consistent, I inconsistent, N not applicable. One column per live rival from section 6, headed by
its id. The claim column also gives the line's direction: C supports, I opposes, N neither.
The engine excludes a line marked C for the claim and C for any unrebutted rival (non-diagnostic),
and counts a rival as rebutted when any surviving line marks it I.

### Notes on the marks

<why each non-obvious mark is what it is>

### Values

Only when `quantity` is not none. One row per cited origin that states the figure.

| Origin | Low | High | How it was read |
|---|---|---|---|
| <origin-id> | <number, or — for no lower bound> | <number, or — for no upper bound> | <how the figure was read off the origin's own page, including any arithmetic> |

A single figure has Low = High. Every origin must be in the Lines table. Plain numbers only: no
commas or units. The site shows the spread across the origins that survive grading, so a source
that is set aside does not widen it. If no origin states the figure, keep the header with no rows
and say so here.

## 4. Independence

Clusters are computed from the origins' contamination channels; nothing to fill here except any
dependence the channel keys cannot express (an origin resting on two datasets, for instance).

<...>

## 5. What is left out

**Contrary-evidence search** (what you searched, where, what you found; each find becomes an origin and a Lines row):
- <...>

**Silence check** (if true, what evidence should exist; is it absent; how strongly expected). Record the result in `silenceFinding`:
- <...>

## 6. Rivals

| Rival | Statement | Plausibility vs claim |
|---|---|---|
| chance | <specific to this claim, or n/a: why> | <more / less_or_equal / n/a> |
| reverse-causation | | |
| confounding | | |
| artifact | <selection or measurement artifact> | |
| fabrication | | |
| mundane | | |

Rows marked n/a are recorded and kept out of the engine; every other row must have a column in the
matrix. Add rows for claim-specific rivals with a short kebab-case id.

## 7. Adversarial history

Record the result in `adversarialStatus`.

**Specifics:** <who tried, with what competence, access and mandate; when; what happened>

## 8. Steelman

### Against the claim

<Strongest case against the claim, full strength. If writing it changed an earlier step, say which
and what you re-ran, and set steelmanRevisedAssessment: yes.>

### For the claim, against its contrary evidence

<Strongest case that the contrary evidence is wrong. Record the result in counterAdversarialStatus:
survived (the contrary evidence held), failed (it did not), untested (not done, or no contrary
evidence).>

## 9. Band

Computed by the engine, never written here. It is shown at the top of this record's page.

<!-- Run `npm run data -- evaluate` to compute it and update data/verdicts.lock.json. -->

## 10. What would change this verdict

- <the cheapest piece of evidence that would move the band, and which way>

## 11. Scope and non-inference

**Exactly what was banded:** <...>
**Adjacent claims a reader may conflate with it** (each is unevaluated here unless linked):
- <...>

## 12. In plain words

What the site's picture says, for a reader aged about 10. Optional: delete this section and the site
falls back to the record's own fields. It retells the record and adds no judgement: nothing here
reaches the engine, and nothing here may say more than the sections above. `said` is the claim as
people usually put it, when that differs from what was checked. `said` and `why` appear once;
`else` (what else could explain it) and `change` (what could change the answer) may repeat.

| Part | Words |
|---|---|
| said | <the claim as people usually say it> |
| why | <the main reason for the answer, in one or two short sentences> |
| else | <another explanation, from section 6 or 8> |
| change | <a missing piece of evidence, from section 10, in a few words> |

| Origin | What it says about this claim |
|---|---|
| <origin-id from the Lines table> | <one short sentence> |
