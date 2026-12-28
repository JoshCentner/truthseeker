---
templateVersion: 0.6.0
claimKind: claim
id: in-2016-fewer-than-100-of-the-world-s-richest-d619ab8d
canonicalRestatement: |
  In 2016, fewer than 100 of the world's richest people together owned as much wealth as the poorest half of the world's population.
protocolClean: no
provenance: |
  Written by hand on 2026-11-28 as the point behind the 2016 wealth claim, using only sources
  already graded for it and the figures their pages state. One session wrote every step, so blind
  grading (Constitution Principle II) held as a discipline, not by construction. Read it as a
  worked example, not a protocol-clean run.
point: none
quantity: number of the richest people whose combined wealth equals that of the poorest half of the world
quantityUnit: people
claimedValue: none
type: simple_factual
classificationConfidence: high
alternativeType: none
falsifiable: yes
extraordinary: no
adversarialStatus: untested
counterAdversarialStatus: untested
silenceFinding: none
steelmanPerformed: yes
steelmanRevisedAssessment: no
extraordinaryClusterSurvived: n/a
needs: none
---

## 1. Restatement and decomposition

**Ambiguity noted / reading chosen:** the point the circulating "80 people own 80% of the world's
wealth" was making, restated as its sources state it: a very small number of the richest people
own as much as the poorest half. "In 2016" is read as for the literal claim: data dated March 2015
to March 2016. "Wealth" is household net worth, assets minus debts, as every source here measures
it. "Fewer than 100" is a bound wide enough to cover every count the sources give, so the claim
does not depend on any one year's headcount.

**Falsifiability screen:** passes. A count of the richest fortunes against the poorest half's total
decides it.

**Prior-plausibility screen:** ordinary. It does not contradict settled knowledge: billionaire
fortunes in the tens of billions and a poorest half holding under 1% of world wealth are both on
the public record.

**Decomposition:** n/a: a single assertion.

## 2. Classification

**Order checked:** causal? no. Predictive? no. Complex-system? no. Simple factual.
**Result and why:** simple factual, high confidence.
**If two types plausible:** n/a.

## 3. Evidence ledger

### Lines

| Origin | Interested party | Created by party after stakes visible | D3 indirectness |
|---|---|---|---|
| oxfam-2016-62-people | yes | n/a | no |
| oxfam-2017-8-men | yes | n/a | no |

Oxfam campaigns on inequality and gains if this claim is believed, so it is an interested party, as
for the literal claim.

### Diagnosticity matrix

| Origin | claim | artifact |
|---|---|---|
| oxfam-2016-62-people | C | C |
| oxfam-2017-8-men | C | C |

### Notes on the marks

- **Both, claim C.** Each release states a count of the richest people, 62 and 8, whose combined
  wealth equals the poorest half's, both fewer than 100.
- **Both, artifact C.** Both counts are computed from the same wealth series. If that series
  understated the poorest half's wealth, both releases would still say exactly what they say. So
  neither can tell the claim apart from the artifact rival, and the engine sets both lines aside as
  non-diagnostic. That is the honest result of having one dataset behind every source.

### Values

| Origin | Low | High | How it was read |
|---|---|---|---|
| oxfam-2016-62-people | 62 | 62 | The release: 62 people own as much as the poorest half, on Credit Suisse 2015 and Forbes March 2015 data. |
| oxfam-2017-8-men | 8 | 9 | The release: eight men on March 2016 data. It also says the previous year's count would have been 9, not 62, on the revised data. |

## 4. Independence

Both lines share the `gwr-series` data channel and the Oxfam institution, method and motive
channels: one cluster. Nothing here is independent of the wealth series.

## 5. What is left out

**Contrary-evidence search:** no source in the record gives a count of 100 or more. None was
searched for beyond the literal claim's search (tools/manual-run/transcripts/wealth-80-to-8/).

**Silence check:** if the claim were true, Oxfam's annual comparison would report a small count
every year, and it does. Nothing expected is missing. `silenceFinding: none`.

## 6. Rivals

| Rival | Statement | Plausibility vs claim |
|---|---|---|
| chance | n/a: a stated statistic, not an observed association. | n/a |
| reverse-causation | n/a: no causal relation is asserted. | n/a |
| confounding | n/a: no causal relation is asserted. | n/a |
| artifact | The wealth series understates the poorest half's wealth, because it models data-poor countries and counts debt against assets, so in fact 100 or more of the richest would be needed to match it. | less_or_equal |
| fabrication | n/a: both releases state their inputs and method, which anyone can re-run. | n/a |
| mundane | n/a: this claim is itself the mundane reading of the circulating one. | n/a |

## 7. Adversarial history

**Specifics:** none found. Untested.

## 8. Steelman

### Against the claim

Every count rests on one family of wealth estimates. Those estimates model countries with little
data and count negative net worth, so the poorest half's total could be misstated, and the count
moves a lot when the data is revised (62 became 9). The claim is only as good as the series.

### For the claim, against its contrary evidence

n/a: there is no contrary evidence in the record. The revisions point the other way: better data
lowered the count from 62 to 9, further below 100.

## 9. Band

Computed by the engine, never written here. It is shown at the top of this record's page.

## 10. What would change this verdict

- An estimate of the poorest half's wealth from outside the Credit Suisse/UBS series (the World
  Inequality Database, or national household balance sheets): a second, independent cluster able to
  rule out the artifact rival.

## 11. Scope and non-inference

**Exactly what was banded:** whether, on data from March 2015 to March 2016, fewer than 100 of the
richest people held as much as the poorest half.
**Adjacent claims a reader may conflate with it** (each is unevaluated here unless linked):
- "80 people owned 80% of the world's wealth in 2016." The literal claim, banded separately.
- "Wealth inequality is rising." Not banded here.

## 12. In plain words

| Part | Words |
|---|---|
| why | Two reports say yes, but they use the same estimates, and one update cut the count from 62 people to 9. That's too shaky to settle it. |
| else | The poorest half may own more than the estimates say. |
| else | Then it could take over 100 rich people to match them. |
| change | A count of the poorest half's wealth from someone else |

| Origin | What it says about this claim |
|---|---|
| oxfam-2016-62-people | It counts 62 people owning as much as the poorest half. |
| oxfam-2017-8-men | It counts 8 men. It also says last year's 62 should have been 9. |
