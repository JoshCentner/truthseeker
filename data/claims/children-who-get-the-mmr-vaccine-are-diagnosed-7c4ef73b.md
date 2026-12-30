---
templateVersion: 0.7.0
claimKind: claim
id: children-who-get-the-mmr-vaccine-are-diagnosed-7c4ef73b
canonicalRestatement: |
  Children who get the MMR vaccine are diagnosed with autism more often than children who do not.
protocolClean: no
provenance: |
  Worked through by hand on 2026-12-28, following the protocol step by step with live web sources. One
  session did every step, so it was not blind (Constitution Principle II). The owner approved
  publishing this answer on 2026-12-30. He has not reviewed each grade and mark one by one.
point: none
quantity: none
type: simple_factual
classificationConfidence: high
alternativeType: none
falsifiable: yes
extraordinary: no
adversarialStatus: untested
counterAdversarialStatus: survived
silenceFinding: none
steelmanPerformed: yes
steelmanRevisedAssessment: no
extraordinaryClusterSurvived: n/a
needs: none
---

## 1. Restatement and decomposition

**Ambiguity noted / reading chosen:** this is only the pattern: who gets diagnosed more often. The cause is a separate claim
that rests on it. MMR is one vaccine, against measles, mumps and rubella. No other vaccine is covered.

**Falsifiability screen:** passes. A higher rate among vaccinated children, in a study that wrote down vaccination first, would show it true.

**Prior-plausibility screen:** ordinary.

## 2. Classification

**Order checked:** causal? no. Predictive? no. Complex-system? no. Simple factual.

## 3. Evidence ledger

### Lines

| Origin | Interested party | Created by party after stakes visible | D3 indirectness |
|---|---|---|---|
| danish-mmr-cohort-2019 | yes | n/a | no |
| yokohama-mmr-withdrawal-2005 | no | n/a | no |
| us-siblings-mmr-2015 | no | n/a | no |
| wakefield-1998-retracted | yes | n/a | no |

### Diagnosticity matrix

| Origin | claim | chance | timing |
|---|---|---|---|
| danish-mmr-cohort-2019 | I | N | N |
| yokohama-mmr-withdrawal-2005 | I | N | N |
| us-siblings-mmr-2015 | I | N | N |
| wakefield-1998-retracted | N | N | C |

### Notes on the marks

- **danish-mmr-cohort-2019, claim I.** The rate was about the same, if anything slightly lower. Marked as interested
  because it was done by Denmark's public health institute, which supports the vaccine programme. The method gives no
  discount for a study others can repeat.
- **yokohama-mmr-withdrawal-2005, claim I.** Diagnoses kept rising after the vaccine stopped.
- **wakefield-1998-retracted, claim N.** Twelve children and nobody to compare them with cannot show a rate. It also fits
  the timing story, so it could not count for the claim even if it still stood. It is listed because it is where the
  claim came from. Wakefield was paid by lawyers suing over the vaccine, so he is marked as interested.

## 4. Independence

Denmark, Japan and the United States: different children, records and teams. Each stands alone.

## 5. What is left out

**Contrary-evidence search:** no study that compared rates and found more autism in children who had MMR was found and
used. The CDC page discusses findings about other vaccines and ingredients, which are outside this claim.

**Silence check:** `silenceFinding: none`.

## 6. Rivals

| Rival | Statement | Plausibility vs claim |
|---|---|---|
| chance | Any gap between the groups is luck. | less_or_equal |
| reverse-causation | n/a: no causal relation is asserted. | n/a |
| confounding | n/a: no causal relation is asserted. | n/a |
| timing | MMR is given at about the age when signs of autism are first noticed, so the two seem linked. | more |

## 7. Adversarial history

**Specifics:** the evidence against has been attacked by people with every reason to break it. About 5,000 families
brought autism cases to the United States vaccine court, and three were chosen as test cases for the theory that MMR
together with another ingredient caused autism. They had lawyers, experts and years to build the case. All three lost in
February 2009, and reviews and an appeal upheld the rulings
(https://www.uscfc.uscourts.gov/sites/cfc/files/wheeler_cedillo_decision.pdf,
https://www.nbcnews.com/health/health-news/no-link-between-vaccines-autism-appeals-court-rules-flna1c9477176).
Recorded as `counterAdversarialStatus: survived`. Accepted by the owner on 2026-12-30. The weak point: the court weighed the evidence of its day,
so it tested the kind of study used here, and the Yokohama one was already published; the two larger ones came later.

## 8. Steelman

### Against the claim

Three large studies in three countries, using different methods, found no higher rate.

### For the claim, against its contrary evidence

**The strongest live objection** comes from the American health agency, the CDC. Its page on autism and vaccines, updated
on 22 July 2026 (https://www.cdc.gov/vaccine-safety/about/autism.html), says MMR studies have been criticised for serious
flaws, only observe rather than experiment, and could miss a small vulnerable group. The same page says reviews still
find "no association" for MMR with high strength of evidence. The Danish and American studies both looked at children at
higher risk and found no rise. A very small or very rare effect cannot be ruled out by any study of this kind.

On 2026-12-29 a fresh Claude, shown only the claim and the Danish study, argued for the claim and judged that the study held up
(tools/manual-run/counter-steelman/2026-12-29.md).

## 9. Band

Computed by the engine, never written here. It is shown at the top of this record's page.

## 10. What would change this verdict

- A large study, with vaccination recorded first, finding more autism in vaccinated children.
- Evidence that the national records in these studies missed cases in one group more than the other.

## 11. Scope and non-inference

**Exactly what was banded:** that rates of autism diagnosis are higher after MMR.
**Adjacent claims a reader may conflate with it** (each is unevaluated here unless linked):
- "Vaccines cause autism." Not banded: only MMR was looked at.
- "MMR has no side effects." Not banded.

## 12. In plain words

| Part | Words |
|---|---|
| why | Studies in Denmark, Japan and America looked for more autism in children who had the jab. None found it. |
| else | So why do people link them? The jab is given at about the age when signs of autism first show. |
| change | A big study that found more autism in children who had the jab |

| Origin | What it says about this claim |
|---|---|
| danish-mmr-cohort-2019 | Of 657,461 children, those who had the jab were no more likely to be diagnosed. |
| yokohama-mmr-withdrawal-2005 | The city stopped the jab. Autism diagnoses kept going up. |
| us-siblings-mmr-2015 | Even with an autistic older brother or sister, the jab didn’t go with more autism. |
| wakefield-1998-retracted | It started the scare, with 12 children and nobody to compare them with. The journal withdrew it. |
