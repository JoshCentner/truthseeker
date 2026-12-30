---
templateVersion: 0.6.0
claimKind: claim
id: getting-the-mmr-vaccine-makes-a-child-more-f22ea257
canonicalRestatement: |
  Getting the MMR vaccine makes a child more likely to develop autism than if they had not had it.
protocolClean: no
provenance: |
  Worked through by hand on 2026-12-28, following the protocol step by step with live web sources. One
  session did every step, so it was not blind (Constitution Principle II). The owner approved
  publishing this answer on 2026-12-30. He has not reviewed each grade and mark one by one.
point: none
quantity: none
type: causal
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
temporality: absent
discriminatingCriterionMet: no
supportiveCriteriaCount: 0
needs:
  - children-who-get-the-mmr-vaccine-are-diagnosed-7c4ef73b | prerequisite
---

## 1. Restatement and decomposition

**Ambiguity noted / reading chosen:** "vaccines cause autism" is about dozens of vaccines at once. The one the
story began with, and the one with the most evidence, is MMR, so that is what was checked.

### Framing

| Ask | As people say it | As we checked it |
|---|---|---|
| How much of the cause? | Often "vaccines", meaning all of them | The MMR vaccine only. No other vaccine was checked here. |
| Compared with what? | Not said | The same child not having had it. |
| How big a difference? | Not said | None found. In Denmark, children who had it were diagnosed at 0.93 times the rate of those who had not, a gap small enough to be luck. |
| Does it always happen? | Not said | No. Almost every child who has the vaccine is never diagnosed with autism, and some who never have it are. |

**Falsifiability screen:** passes. A clear rise in risk after the vaccine would count for it.

**Prior-plausibility screen:** ordinary.

## 2. Classification

**Order checked:** causal? yes.

## 3. Evidence ledger

### Lines

| Origin | Interested party | Created by party after stakes visible | D3 indirectness |
|---|---|---|---|
| danish-mmr-cohort-2019 | yes | n/a | no |
| yokohama-mmr-withdrawal-2005 | no | n/a | no |
| us-siblings-mmr-2015 | no | n/a | no |
| wakefield-1998-retracted | yes | n/a | no |

### Diagnosticity matrix

| Origin | claim | timing | rare-few |
|---|---|---|---|
| danish-mmr-cohort-2019 | I | N | N |
| yokohama-mmr-withdrawal-2005 | I | N | N |
| us-siblings-mmr-2015 | I | N | I |
| wakefield-1998-retracted | N | C | N |

### Notes on the marks

- **yokohama-mmr-withdrawal-2005, claim I.** Taking the supposed cause away did not lower the effect.
- **us-siblings-mmr-2015, rare-few I.** It looked at children already at higher risk, where a vulnerable group would be
  easiest to find, and saw no rise.
- **wakefield-1998-retracted, claim N.** It fits the timing story just as well.

### Tree 2 fields

- **Temporality, absent:** the vaccine often comes before a diagnosis, but no rise in risk was found after it.
- **Discriminating criterion, no. Supportive criteria, 0.**

## 4. Independence

As for the pattern this rests on.

## 5. What is left out

**Contrary-evidence search:** as for the pattern. Biological theories were not assessed, since there was no pattern to explain.

**Silence check:** `silenceFinding: none`.

## 6. Rivals

| Rival | Statement | Plausibility vs claim |
|---|---|---|
| chance | n/a: taken in the claim this one rests on. | n/a |
| timing | MMR is given at about the age when signs of autism are first noticed. | more |
| rare-few | It affects so few children that large studies cannot see it. | less_or_equal |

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

With no higher rate among vaccinated children, there is nothing for the vaccine to be the cause of.

### For the claim, against its contrary evidence

**The strongest live objection** comes from the American health agency, the CDC. Its page on autism and vaccines, updated
on 22 July 2026 (https://www.cdc.gov/vaccine-safety/about/autism.html), says MMR studies have been criticised for serious
flaws, only observe rather than experiment, and could miss a small vulnerable group. The same page says reviews still
find "no association" for MMR with high strength of evidence. The Danish and American studies both looked at children at
higher risk and found no rise. A very small or very rare effect cannot be ruled out by any study of this kind.

## 9. Band

Computed by the engine, never written here. It is shown at the top of this record's page.

## 10. What would change this verdict

- The pattern underneath it being shown to exist.
- Evidence of a specific group of children in whom risk rises after MMR.

## 11. Scope and non-inference

**Exactly what was banded:** that the MMR vaccine raises the chance of autism.
**Adjacent claims a reader may conflate with it** (each is unevaluated here unless linked):
- "Vaccines cause autism." Not banded: other vaccines were not checked. The CDC page says there are no studies settling the
  question for several other infant vaccines, which is a gap in evidence and not evidence of harm.
- "We know what causes autism." Not banded.

## 12. In plain words

| Part | Words |
|---|---|
| said | The MMR vaccine causes autism. |
| why | A cause needs a pattern first, and there isn’t one. Children who had the jab weren’t diagnosed any more often. |
| else | Could it harm just a few children? Researchers looked at those most at risk and saw no rise. An effect too small to measure can’t be ruled out. |
| change | Finding a group of children whose risk goes up after the jab |

| Origin | What it says about this claim |
|---|---|
| danish-mmr-cohort-2019 | No rise at any time after the jab, in any group of children they looked at. |
| yokohama-mmr-withdrawal-2005 | If the jab caused it, stopping the jab should have helped. It didn’t. |
| us-siblings-mmr-2015 | They checked the children most at risk. The jab made no difference. |
| wakefield-1998-retracted | Parents noticed problems after the jab. But that’s also the age when signs first show. |
