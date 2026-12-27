---
templateVersion: 0.5.0
claimKind: claim
id: in-2016-80-people-together-owned-80-of-the-e390ee93
canonicalRestatement: |
  In 2016, 80 people together owned 80% of the world's total personal wealth.
protocolClean: no
provenance: |
  Written in the claim template from the 2026-10-08 manual run (transcript and run record in
  tools/manual-run/transcripts/wealth-80-to-8/), then revised by hand against the fetched sources;
  section 3 names every mark that changed. One session answered every step, so blind grading
  (Constitution Principle II) held as a discipline, not by construction. Read it as a worked
  example, not a protocol-clean run.
point: in-2016-fewer-than-100-of-the-world-s-richest-d619ab8d
quantity: share of world household wealth held by the richest 80 people, in 2016
quantityUnit: %
claimedValue: 80
type: simple_factual
classificationConfidence: high
alternativeType: none
falsifiable: yes
extraordinary: yes
adversarialStatus: untested
counterAdversarialStatus: untested
silenceFinding: none
steelmanPerformed: yes
steelmanRevisedAssessment: no
extraordinaryClusterSurvived: no
needs: none
---

## 1. Restatement and decomposition

**Ambiguity noted / reading chosen:** "In 2016" read as any point in calendar 2016, which admits
both the January 2015 release (projecting 2016) and data dated March 2015 to March 2016.

**Falsifiability screen:** passes. Published estimates of the richest people's net worth and of
total household wealth decide it.

**Prior-plausibility screen:** EXTRAORDINARY. 80% of world household wealth (hundreds of trillions
of dollars) held by 80 people means an average fortune in the trillions, against a public billionaire
record whose richest individual held under $100 billion in 2016. Flagged as contradicting the
uncontested public record of individual fortunes; not rejected on that basis.

**Decomposition:** n/a: a single assertion.

## 2. Classification

**Order checked:** causal? no. Predictive? no (2016 is past). Complex-system? no. Simple factual.
**Result and why:** simple factual, high confidence.
**If two types plausible:** n/a.

## 3. Evidence ledger

### Lines

| Origin | Interested party | Created by party after stakes visible | D3 indirectness |
|---|---|---|---|
| oxfam-2015-80-people | yes | n/a | no |
| oxfam-2016-62-people | yes | n/a | no |
| oxfam-2017-8-men | yes | n/a | no |
| politifact-2016 | no | n/a | no |

Oxfam campaigns on inequality and gains if a more extreme inequality claim is believed, so it is an
interested party here. Its lines are re-testable, which the protocol does not discount.

### Diagnosticity matrix

| Origin | claim | mundane | borrowed-80-percent | fabrication |
|---|---|---|---|---|
| oxfam-2015-80-people | I | C | C | I |
| oxfam-2016-62-people | I | C | C | N |
| oxfam-2017-8-men | N | C | N | I |
| politifact-2016 | I | C | C | I |

### Notes on the marks

Each mark is made on what the origin's own page says, plus arithmetic. Nothing from memory.

- **oxfam-2015-80-people, claim I.** The top 1% held 48% of global wealth in 2014, projected to pass
  50% in 2016. 80 people are inside the top 1%, so they cannot hold 80%.
- **oxfam-2016-62-people, claim I.** Same argument: the top 1% held 50.1% (49.8% excluding debt).
- **politifact-2016, claim I.** Total personal wealth about $263 trillion; holding 80% would take
  about $210 trillion, against the richest 80's combined wealth on the Forbes list of under $2 trillion.
- **oxfam-2017-8-men, claim N. Changed from the earlier run's I.** The page lists the eight richest
  (Gates first, at $75 billion) but gives no world total and no shares, so on its own it cannot
  bound what 80 people held as a share of world wealth. It stays in the ledger because it bears on
  the rivals.
- **fabrication, I where the line shows the circulating numbers already existed.** An outright
  invention would not reproduce an existing published series' "80" (oxfam-2015, and the 2016
  fact-check of that figure) and "8" (oxfam-2017). oxfam-2016 shows 62, which bears on neither.
- **mundane, all C**: each line is a link in the very series the mundane rival says was garbled.
- **borrowed-80-percent**: C where the line also carries a population-share statistic that could be
  the source of "80%" (the top 1% near half; "the other 80 percent share 5.5 percent"); N for the
  2017 release, whose headline does not.

### Values

| Origin | Low | High | How it was read |
|---|---|---|---|
| oxfam-2015-80-people | — | 1 | The richest 80 own as much as the poorest half, which the page puts at under 1% of global wealth. |
| politifact-2016 | — | 0.76 | The richest 80 hold under $2 trillion of about $263 trillion in total personal wealth: under 0.76%. |

oxfam-2016-62-people and oxfam-2017-8-men give no figure for 80 people, so they state no value here.

## 4. Independence

Every line shares the `gwr-series` data channel (the Credit Suisse wealth series, which sizes global
wealth), and the Oxfam lines also share institution, method and motive. The engine therefore sees
one cluster. That is the honest count: the fact-check re-derives Oxfam's figure from Oxfam's own
inputs.

One dependence the keys cannot express: every line also rests on the Forbes billionaire estimates,
a second dataset. With one key per channel it is not keyed here. It does not change the count, since
the lines already form one cluster.

## 5. What is left out

**Contrary-evidence search:** the 2026-10-08 manual run searched for sources relevant to the claim
in either direction (transcript `tools/manual-run/transcripts/wealth-80-to-8/`). Everything it
found is contrary. No independent estimate of total world wealth (e.g. the World Inequality
Database, or national balance sheets such as the US Federal Reserve's Z.1) was fetched. One would be
the cheapest second cluster.

**Silence check:** if the claim were true, the published billionaire rankings would list fortunes
in the trillions. They do not, but that evidence is already in the ledger as the contrary lines
(the richest 80's stated total). Recording it again as silence would count one fact twice, so
`silenceFinding: none`.

## 6. Rivals

| Rival | Statement | Plausibility vs claim |
|---|---|---|
| chance | n/a: a single stated statistic, not an observed association. | n/a |
| reverse-causation | n/a: no causal relation is asserted. | n/a |
| confounding | n/a: no causal relation is asserted. | n/a |
| artifact | n/a: the argument that the wealth estimates are themselves wrong is the case FOR the claim against its contrary evidence, taken in section 8. | n/a |
| fabrication | The figure was invented outright, with no published source behind it. | less_or_equal |
| mundane | A garbled retelling of Oxfam's annual comparison: the richest 80 (January 2015 release) own as much as the poorest HALF of humanity, a group holding under 1% of global wealth, not 80% of all of it. | more |
| borrowed-80-percent | The "80%" comes from a population-share statistic (the top 1% near half; "the other 80 percent share 5.5 percent") fused with Oxfam's headcount of 80 people. | more |

## 7. Adversarial history

**Specifics:** no third-party attempt to establish the claim, and none to test its refutation, was
found. Untested.

## 8. Steelman

### Against the claim

On every source cited here, the richest 80 held about $1.7 to 1.9 trillion in 2015 to 2016, out of
total household wealth of roughly $250 to 265 trillion: under 1%. Holding 80% would require each of
the 80 to average about $2.6 trillion, some thirty times the richest person's fortune at the time.
The numbers in the claim are real but come from a different comparison (as much as the poorest
half), so the claim is a misdescription of its own source, not an independent finding.

### For the claim, against its contrary evidence

The strongest case for the claim attacks the contrary evidence's shared data. (1) It is one family
of estimates: the Credit Suisse series models data-poor countries and counts negative net worth, so
it could misstate the distribution. (2) The Oxfam counts are unstable by the publisher's own account
(62 became 9 on revised data). (3) The fact-check recomputes Oxfam rather than testing it.

None of this reaches the claim. The weaknesses all concern the bottom of the distribution, which
decides the "poorest half" comparison. The refutation needs only the top: the Forbes total for the
richest 80 against any plausible world total. To rescue the claim, world household wealth would have
to be under about $2.4 trillion, less than a hundredth of the $263 trillion the series reports and
below the $7.6 trillion oxfam-2016 says sits offshore alone. The 2026-10-08 manual run's
adversarial answers made the same attempt on each Oxfam origin and the fact-check, and reached the
same result.

**Recorded as `untested`, pending an owner ruling** (TASKS.md, R-08): that attempt was made by
the same session that graded everything else, so it was not blind.

## 9. Band

Computed by the engine, never written here. It is shown at the top of this record's page.

## 10. What would change this verdict

- An independent estimate of total world household wealth (World Inequality Database, or national
  balance sheets) as an origin: a second cluster, sharing no channel with the Credit Suisse series.
- A blind counter-steelman (spec 006) recorded as survived: under engine 0.3.0 that, with the
  physical-grade cluster, is the route to Refuted.

## 11. Scope and non-inference

**Exactly what was banded:** whether 80 people's combined net worth was 80% of world household
wealth at some point in 2016.
**Adjacent claims a reader may conflate with it** (each is unevaluated here unless linked):
- "In 2016 the richest 62 (or 80) people owned as much as the poorest half." Not banded here.
- "The top 1% owned about half of global wealth in 2016." Not banded here.

## 12. In plain words

| Part | Words |
|---|---|
| why | The reports say those 80 people owned under 1%. That is as much as the poorest half of the world, not 80% of everything. |
| else | It looks like a mix-up. Oxfam said 80 people own as much as the poorest half of the world. That half owns under 1%. |
| else | Somewhere along the way, "the poorest half" became "80%". |
| change | A count of the world's wealth from someone else |
| change | A fair go at proving the claim right |

| Origin | What it says about this claim |
|---|---|
| oxfam-2015-80-people | The richest 80 own as much as the poorest half, which is under 1% of all wealth. |
| oxfam-2016-62-people | It counts 62 people owning as much as the poorest half. |
| politifact-2016 | The richest 80 held under 0.76% of all personal wealth. |
| oxfam-2017-8-men | It counts 8 men, a different question from this claim. |
