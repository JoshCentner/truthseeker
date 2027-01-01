---
templateVersion: 0.6.0
claimKind: claim
id: children-whose-mothers-lived-within-about-2-km-0a86c2b1
canonicalRestatement: |
  Children whose mothers lived within about 2 km of agricultural pesticide spraying during pregnancy are diagnosed with autism somewhat more often than children in the same region whose mothers were not.
protocolClean: no
provenance: |
  Worked through by hand on 2027-01-01, following the protocol step by step with live web sources. One
  session did every step, so it was not blind (Constitution Principle II). The grades and marks are a
  draft and have not yet been validated by the owner.
point: none
quantity: none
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

**Ambiguity noted / reading chosen:** this is only the pattern: who gets diagnosed more often. It says nothing
about why, and nothing about whether the pesticide reached the child. "Near spraying" here means what the
studies actually measured: a home address within one to two kilometres of a field where a pesticide was
reported as applied. Whether any of it drifted to the house, or into the mother, is a separate question,
and it is the one the cause claim turns on.

**Falsifiability screen:** passes. Equal diagnosis rates in the two groups would show it false.

**Prior-plausibility screen:** ordinary.

## 2. Classification

**Order checked:** causal? no, it states a difference and not a reason. Predictive? no. Complex-system? no.
Simple factual.

## 3. Evidence ledger

### Lines

| Origin | Interested party | Created by party after stakes visible | D3 indirectness |
|---|---|---|---|
| von-ehrenstein-pesticides-autism-2019 | no | n/a | no |
| shelton-charge-pesticides-2014 | no | n/a | no |
| chamacos-op-proximity-traits-2018 | no | n/a | yes |
| tucker-bmj-response-multiple-testing-2019 | no | n/a | no |

### Diagnosticity matrix

| Origin | claim | chance | looked-differently |
|---|---|---|---|
| von-ehrenstein-pesticides-autism-2019 | N | C | N |
| shelton-charge-pesticides-2014 | C | I | N |
| chamacos-op-proximity-traits-2018 | I | N | N |
| tucker-bmj-response-multiple-testing-2019 | N | C | N |

### Notes on the marks

- **von-ehrenstein, claim N, chance C.** Its results fit the pattern, and they fit pure multiple testing
  just as well. Eleven pesticides across three periods against two outcomes is about 66 tests, of which
  roughly three would come out positive by chance; six did. That is more than chance predicts, but not by
  much, and the paper does not correct for it. Because it fits both stories equally, it cannot count
  towards the claim: it is marked N. That is a heavier judgment than it first looks, because it leaves
  the pattern resting on the other study.
- **shelton-charge, chance I.** Its families were recruited separately, years earlier, and it found larger
  gaps in the same direction. A second sample landing the same way is what chance does not readily
  produce. It is marked I for that reason, not because its own figures are precise: several of its
  intervals nearly touch 1.
- **chamacos-op-proximity-traits, claim I, D3 yes.** In the same children, the nearness measure came out
  essentially null. It is marked indirect because it scored autism-related traits at age 14 on a
  parent-reported scale, not a diagnosis, so it is not measuring quite the same thing as the other two.
- **tucker-bmj-response, claim N.** It is an argument about how to read the 2019 study, not a count of
  anybody's children, so it bears on the chance rival and not on the pattern itself.
- All three studies that measured nearness used the same source for it: California's mandatory Pesticide
  Use Report. They are recorded as sharing that channel, so they count once, not three times. If that
  dataset misrepresents who was really exposed, every one of them inherits the error.

## 4. Independence

The two supporting studies drew their children separately, one from a state registry and one by
recruiting families directly. They share their exposure dataset, which is why they are clustered
together. No study was found that establishes this pattern from a source other than California's
spraying records.

## 5. What is left out

**Contrary-evidence search:** the strongest contrary finding in the ledger is the null nearness result in
CHAMACOS. A 2021 pooled analysis of pregnancy pesticide exposure and autism
(https://pmc.ncbi.nlm.nih.gov/articles/PMC8181020) reports a combined odds ratio of 1.20 (1.02 to 1.39);
it was not graded as a separate line because it pools studies already here and the page could not be
read on the day, so nothing in this record rests on it. No study was found reporting fewer diagnoses
near spraying.

**Silence check:** `silenceFinding: none`.

## 6. Rivals

| Rival | Statement | Plausibility vs claim |
|---|---|---|
| chance | The handful of positive findings is what testing dozens of pesticide-and-period combinations produces when nothing is there. | less_or_equal |
| looked-differently | Children near farmland are found and diagnosed differently from children elsewhere, and that is what the gap measures. | less_or_equal |

## 7. Adversarial history

**Specifics:** no third-party attempt to overturn the pattern was found. The 2019 study drew a published
methodological objection on the journal's own site, which is in the ledger, and no reply from the authors
appears there. Recorded as `untested`.

## 8. Steelman

### Against the claim

Both supporting studies read exposure off the same state dataset, and neither knows whether any
pesticide reached the house, let alone the child. Nearness to a sprayed field is also nearness to
farm work, farm housing, farm traffic and a particular set of incomes and languages. The gaps are
small, the intervals nearly touch 1, and nobody corrected for the number of combinations tested.

### For the claim, against its contrary evidence

The null nearness finding in CHAMACOS scores traits on a parent-reported scale at 14, in one valley,
within 1 km. It is a weaker test of the same thing, not a contradiction of it. The two supporting studies
found their children by different routes, and the second found larger gaps than the first. Diagnosis in
farming communities tends to come later and less often, which would hide a pattern rather than create one.

## 9. Band

Computed by the engine, never written here. It is shown at the top of this record's page.

## 10. What would change this verdict

- Losing `shelton-charge-pesticides-2014`. Once the 2019 study is set aside as unable to separate the
  pattern from chance, this is the only line left carrying it, and without it the answer falls to
  Doubtful. Only part of it was read: its methods, result tables and limitations, not the whole paper.
- A study of this pattern outside California, with its own record of who was sprayed near. Everything
  here rests on one state's spraying reports, and none of the three papers was read in full:
  `von-ehrenstein-pesticides-autism-2019` and `chamacos-op-proximity-traits-2018` were read in part too.
- The 2019 study's findings with a correction for the number of tests run.
- A measure of how many children near a sprayed field actually end up with the chemical in them.

## 11. Scope and non-inference

**Exactly what was banded:** that the diagnosis rates differ between the two groups.
**Adjacent claims a reader may conflate with it** (each is unevaluated here unless linked):
- "Pesticides are the reason." Banded separately.
- "Pesticides in food cause autism." Not banded here. Nothing in this record is about eating them.

## 12. In plain words

| Part | Words |
|---|---|
| said | Children born near sprayed fields are diagnosed with autism more often. |
| why | Two Californian studies counted children near sprayed fields and found more diagnoses. The second found bigger gaps than the first. |
| else | The first one tested so many combinations that a few would come out positive anyway, so on its own it can't tell a real pattern from luck. That leaves the second one carrying it. |
| else | Could it be chance? They tested dozens of combinations, and a few would come out positive anyway. A second set of families landing the same way is harder to put down to luck. |
| else | Could it be that children near farms get diagnosed differently? Usually they get diagnosed later and less often, which would hide a gap, not make one. |
| change | The same count done somewhere other than California |

| Origin | What it says about this claim |
|---|---|
| von-ehrenstein-pesticides-autism-2019 | Of 38,331 Californian children, those near spraying were diagnosed about 1.1 times as often. One pesticide went the other way. |
| shelton-charge-pesticides-2014 | 970 families, recruited separately. Those near certain sprays were diagnosed about 1.6 times as often. |
| chamacos-op-proximity-traits-2018 | In one valley, living near spraying showed almost nothing. It scored traits at 14, not diagnoses. |
| tucker-bmj-response-multiple-testing-2019 | Test 66 things and about three come out positive by luck. Six did. |
