---
templateVersion: 0.5.0
claimKind: claim
id: in-2026-8-people-together-own-80-of-the-world-s-bcb97579
canonicalRestatement: |
  In 2026, 8 people together own 80% of the world's total personal wealth.
protocolClean: no
provenance: |
  Written in the claim template from the 2026-10-08 manual run (transcript and run record in
  tools/manual-run/transcripts/wealth-80-to-8/), then revised by hand against the fetched sources;
  section 3 names every mark that changed. One session answered every step, so blind grading
  (Constitution Principle II) held as a discipline, not by construction. Read it as a worked
  example, not a protocol-clean run.
point: in-2026-fewer-than-100-of-the-world-s-richest-df5e3df1
quantity: share of world household wealth held by the richest 8 people, in 2026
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

**Ambiguity noted / reading chosen:** "In 2026" read as the most recent data available in 2026:
year-end 2025 household wealth (UBS, June 2026) and billionaire wealth to 30 November 2025 (Oxfam,
January 2026).

**Falsifiability screen:** passes.

**Prior-plausibility screen:** EXTRAORDINARY, for the same reason as the 2016 half: it requires
individual fortunes in the tens of trillions.

**Decomposition:** n/a: a single assertion.

## 2. Classification

**Order checked:** causal? no. Predictive? no; it asserts the present state, not a forecast.
Complex-system? no. Simple factual.
**Result and why:** simple factual, high confidence.
**If two types plausible:** n/a.

## 3. Evidence ledger

### Lines

| Origin | Interested party | Created by party after stakes visible | D3 indirectness |
|---|---|---|---|
| ubs-gwr-2026 | no | n/a | no |
| oxfam-hk-2026 | yes | n/a | no |
| oxfam-2017-8-men | yes | n/a | The release measures March 2016. Using it for 2026 assumes the shares at the top did not shift a hundredfold in a decade; if they had, the 2016 snapshot would mislead about 2026. |

- UBS is a wealth manager, but nothing it sells depends on whether eight people own 80% of world
  wealth, so it is not an interested party for this claim. (The earlier manual run graded it as
  interested in general; this is the claim-relative call the template asks for.)
- oxfam-2017-8-men is cited here and by the 2016 sub-claim. It is the same origin with the same
  grade; only this claim adds the D3 step, because only this claim uses it as a proxy for another year.

### Diagnosticity matrix

| Origin | claim | mundane | borrowed-80-percent | fabrication |
|---|---|---|---|---|
| ubs-gwr-2026 | N | N | C | N |
| oxfam-hk-2026 | I | C | N | N |
| oxfam-2017-8-men | N | C | N | I |

### Notes on the marks

Each mark is made on what the origin's own page says, plus arithmetic. Nothing from memory.

- **ubs-gwr-2026, claim N. Changed from the earlier run's I.** The release sizes world wealth (per-adult
  averages and medians by market) but says nothing about individual fortunes, so on its own it is
  consistent with any split at the very top. Worked through: if eight people held 80%, every other
  adult would share the remaining 20%, and the release's averages and medians permit that unless the
  number of adults is also known. That figure is not on the page. **borrowed-80-percent C**: "over
  half of global personal wealth remained concentrated in the United States and mainland China" is
  the kind of share statistic that rival says was fused with a headcount.
- **oxfam-hk-2026, claim I. Changed from the earlier run's N.** From the page alone: the richest
  person holds about half a trillion dollars, so the eight richest hold at most about $4 trillion,
  while all billionaires together hold $18.3 trillion. Eight people cannot hold 80% of the world's
  wealth when they hold under a quarter of billionaires' wealth. **mundane C**: it is the January
  2026 instance of the same "richest versus bottom half" comparison.
- **oxfam-2017-8-men, claim N**: on its own it cannot bound world wealth shares (see the 2016
  sub-claim), and for 2026 it is a decade-old proxy besides. It is the origin of the circulating "8",
  which is why fabrication is I and mundane is C. After D2 and D3 it grades at testimony, which still
  survives, so its I against fabrication counts.

### Values

| Origin | Low | High | How it was read |
|---|---|---|---|
| oxfam-hk-2026 | — | 22 | The richest person holds about $0.5 trillion, so the richest 8 hold at most about $4 trillion, while billionaires alone hold $18.3 trillion. $4 trillion is at most 22% of billionaire wealth, and world household wealth is far larger, so the real share is well under this. |

A loose upper bound: the page gives no total for world household wealth. The Forbes 2026 list and a
world wealth total from a source outside the wealth series would tighten it a great deal.

## 4. Independence

ubs-gwr-2026 and oxfam-2017-8-men share the `gwr-series` data channel; oxfam-hk-2026 joins through
the Oxfam institution, method and motive channels. One cluster.

oxfam-hk-2026's arithmetic rests on Forbes data, keyed `forbes-billionaires`, and does not touch the
wealth series. With one key per channel it still joins the cluster through Oxfam. If the Forbes
inference were sourced from a non-Oxfam origin, it would be a second cluster.

## 5. What is left out

**Contrary-evidence search:** as for the 2016 sub-claim; nothing supporting was found. The cheapest
independent line would be the Forbes 2026 list itself, fetched directly (richest individual near
$0.5 trillion), which shares no channel with the wealth series.

**Silence check:** as for the 2016 sub-claim; the expected trillion-dollar fortunes are absent, and
that absence is already counted as the contrary lines. `silenceFinding: none`.

## 6. Rivals

| Rival | Statement | Plausibility vs claim |
|---|---|---|
| chance | n/a: a single stated statistic. | n/a |
| reverse-causation | n/a: no causal relation asserted. | n/a |
| confounding | n/a: no causal relation asserted. | n/a |
| artifact | n/a: taken as the case for the claim in section 8. | n/a |
| fabrication | The figure was invented outright, with no published source behind it. | less_or_equal |
| mundane | A re-dated retelling of Oxfam's January 2017 comparison: eight men own as much as the poorest HALF, on March 2016 data. The "8" is a decade old and never meant 80% of all wealth. | more |
| borrowed-80-percent | The "80%" comes from a share statistic about countries or population groups, fused with Oxfam's headcount of 8. | more |

## 7. Adversarial history

**Specifics:** none found. Untested.

## 8. Steelman

### Against the claim

Billionaire wealth in total was $18.3 trillion in late 2025 and the richest single fortune about
$0.5 trillion, so the eight richest hold at most about $4 trillion: under a quarter of what
billionaires alone hold, before counting anyone else's wealth. The "8" is Oxfam's 2017 headcount on
2016 data, re-dated.

The weakness is the evidence, not the argument: the only line that carries it is one interested
party's release at testimony grade. A non-Oxfam source for the same Forbes figures would carry it
properly.

### For the claim, against its contrary evidence

The 2026 lines are an advocacy release whose method note was not fetched and a bank's marketing
release with no world total on the page; neither was written to test this claim. But any defence has
to put world household wealth under about $5 trillion, below the $18.3 trillion billionaires alone
hold. No reading of either source allows it.

**Recorded as `untested`**, as for the 2016 sub-claim.

## 9. Band

Computed by the engine, never written here. It is shown at the top of this record's page.

## 10. What would change this verdict

- The Forbes 2026 list fetched as its own origin: a second, independent cluster.
- Oxfam's 2026 methodology note fetched: oxfam-hk-2026 likely regrades from testimony to re_testable.
- A blind counter-steelman recorded as survived (spec 006).

## 11. Scope and non-inference

**Exactly what was banded:** whether 8 people's combined net worth is 80% of world household wealth
on the most recent data available in 2026.
**Adjacent claims a reader may conflate with it** (each is unevaluated here unless linked):
- "In 2017, eight men owned as much as the poorest half of the world." Not banded here.
- "Billionaire wealth rose by $2.5 trillion in 2025." Not banded here.

## 12. In plain words

| Part | Words |
|---|---|
| why | Even a generous sum puts the richest 8 at 22% at most, and the real share is far lower. |
| else | It looks like an old number. In 2017 Oxfam counted 8 men who owned as much as the poorest half. |
| else | That was never 80% of everything. |
| change | The 2026 rich list itself |
| change | How Oxfam did its 2026 sums |

| Origin | What it says about this claim |
|---|---|
| oxfam-hk-2026 | The richest 8 hold about $4 trillion at most. Billionaires alone hold $18.3 trillion. |
| ubs-gwr-2026 | It covers all the world's wealth but doesn't single out 8 people. |
| oxfam-2017-8-men | It is about 2016, not 2026. |
