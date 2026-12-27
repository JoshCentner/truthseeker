---
templateVersion: 0.5.0
claimKind: claim
id: in-2026-fewer-than-100-of-the-world-s-richest-df5e3df1
canonicalRestatement: |
  In 2026, fewer than 100 of the world's richest people together own as much wealth as the poorest half of the world's population.
protocolClean: no
provenance: |
  Written by hand on 2026-11-28 as the point behind the 2026 wealth claim, using only sources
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

**Ambiguity noted / reading chosen:** the point the circulating "8 people own 80% of the world's
wealth in 2026" was making, restated as its sources state the comparison. "In 2026" is read as for
the literal claim: the most recent data available in 2026. "Wealth" is household net worth.

**Falsifiability screen:** passes.

**Prior-plausibility screen:** ordinary, as for the 2016 point.

**Decomposition:** n/a: a single assertion.

## 2. Classification

**Order checked:** causal? no. Predictive? no; it asserts the present state. Complex-system? no.
Simple factual.
**Result and why:** simple factual, high confidence.
**If two types plausible:** n/a.

## 3. Evidence ledger

### Lines

| Origin | Interested party | Created by party after stakes visible | D3 indirectness |
|---|---|---|---|
| oxfam-hk-2026 | yes | n/a | no |
| oxfam-2017-8-men | yes | n/a | The release measures March 2016. Using it for 2026 assumes the count did not grow more than tenfold in a decade; if it had, the 2016 figure would mislead about 2026. |

### Diagnosticity matrix

| Origin | claim | artifact |
|---|---|---|
| oxfam-hk-2026 | N | N |
| oxfam-2017-8-men | C | C |

### Notes on the marks

- **oxfam-hk-2026, claim N.** The page puts the poorest half's wealth at about $2.5 trillion and
  the richest person's at about $0.5 trillion, but it gives no combined figure for the richest 100,
  or for any other count. So from the page alone it cannot say how many of the richest would match
  the poorest half.
- **oxfam-2017-8-men, claim C, with D3.** Eight people matched the poorest half in 2016. Unless that
  count grew more than tenfold by 2026, it is still under 100. That is an assumption, which is what
  the D3 step records. **artifact C**: it rests on the same wealth series, as for the 2016 point.

### Values

| Origin | Low | High | How it was read |
|---|---|---|---|

No source in the record states a 2026 count, so the evidence supports no figure yet.

## 4. Independence

Both lines join one cluster through the Oxfam institution, method and motive channels.

## 5. What is left out

**Contrary-evidence search:** none beyond the literal claim's search.

**Silence check:** Oxfam's January 2026 report is the expected place for a current count. The
release fetched here does not state one; the report's methodology note was not fetched. That is a
gap in what was fetched, not evidence of absence, so `silenceFinding: none`.

## 6. Rivals

| Rival | Statement | Plausibility vs claim |
|---|---|---|
| chance | n/a: a stated statistic, not an observed association. | n/a |
| reverse-causation | n/a: no causal relation is asserted. | n/a |
| confounding | n/a: no causal relation is asserted. | n/a |
| artifact | The wealth series understates the poorest half's wealth, so in fact 100 or more of the richest would be needed to match it. | less_or_equal |
| fabrication | n/a: the sources state their inputs. | n/a |
| mundane | n/a: this claim is itself the mundane reading of the circulating one. | n/a |

## 7. Adversarial history

**Specifics:** none found. Untested.

## 8. Steelman

### Against the claim

The only line that supports it is a decade-old count used as a proxy. Billionaire wealth rose
sharply to 2025, which would lower the count, but that is an inference, not a measurement.

### For the claim, against its contrary evidence

n/a: there is no contrary evidence in the record.

## 9. Band

Computed by the engine, never written here. It is shown at the top of this record's page.

## 10. What would change this verdict

- Oxfam's January 2026 methodology note, fetched and graded: it should state the current count.
- The Forbes 2026 list fetched directly, summed against a poorest-half total from outside the
  wealth series.

## 11. Scope and non-inference

**Exactly what was banded:** whether, on the latest data available in 2026, fewer than 100 of the
richest people hold as much as the poorest half.
**Adjacent claims a reader may conflate with it** (each is unevaluated here unless linked):
- "8 people own 80% of the world's wealth in 2026." The literal claim, banded separately.

## 12. In plain words

| Part | Words |
|---|---|
| why | The only report that fits is about 2016. That is too old to back up a claim about 2026. |
| else | The poorest half may own more than the estimates say. |
| else | Then it could take over 100 rich people to match them. |
| change | Oxfam's own count for 2026 |
| change | The 2026 rich list, checked against a different count |

| Origin | What it says about this claim |
|---|---|
| oxfam-2017-8-men | It fits the claim, but it measured 2016. |
| oxfam-hk-2026 | It is about 2026 but doesn't give this count. |
