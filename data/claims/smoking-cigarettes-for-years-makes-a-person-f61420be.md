---
templateVersion: 0.5.0
claimKind: claim
id: smoking-cigarettes-for-years-makes-a-person-f61420be
canonicalRestatement: |
  Smoking cigarettes for years makes a person more likely to get lung cancer than if they had never smoked.
protocolClean: no
provenance: |
  Worked through by hand on 2026-12-27, following the protocol step by step with live web sources. One
  session did every step, so it was not blind (Constitution Principle II). The grades and marks are a
  draft and have not yet been validated by the owner.
point: none
quantity: none
type: causal
classificationConfidence: high
alternativeType: none
falsifiable: yes
extraordinary: no
adversarialStatus: survived
counterAdversarialStatus: untested
silenceFinding: none
steelmanPerformed: yes
steelmanRevisedAssessment: no
extraordinaryClusterSurvived: n/a
temporality: established
discriminatingCriterionMet: yes
supportiveCriteriaCount: 2
needs:
  - people-who-smoke-cigarettes-get-lung-cancer-f282eba6 | prerequisite
---

## 1. Restatement and decomposition

**Ambiguity noted / reading chosen:** "smoking causes lung cancer" can be heard as "smoking always gives you
lung cancer" or "only smoking does". Both are false, and neither is what the evidence is about. The reading
used says how much of the cause, compared with what, and that it is about chance.

### Framing

| Ask | As people say it | As we checked it |
|---|---|---|
| How much of the cause? | Not said | Cigarettes, for years. |
| Compared with what? | Not said | The same person never having smoked. |
| How big a difference? | Not said | By age 75, about 16 in 100 British men who smoked died of it, against fewer than 1 in 100 who never did. |
| Does it always happen? | Sounds like yes | No. Most smokers don't get it, and a few people who never smoked do. |

**Falsifiability screen:** passes. Identical twins with different habits having equal rates would count against it.

**Prior-plausibility screen:** ordinary.

**Decomposition:** a cause needs a real pattern first. That is its own claim, and this one rests on it.

## 2. Classification

**Order checked:** causal? yes.

## 3. Evidence ledger

### Lines

| Origin | Interested party | Created by party after stakes visible | D3 indirectness |
|---|---|---|---|
| nordic-twins-smoking-2017 | no | n/a | no |
| british-doctors-study-2004 | no | n/a | no |
| framingham-smoking-2018 | no | n/a | no |
| tobacco-dna-signature-2016 | no | n/a | no |
| mrfit-smoking-1990 | no | n/a | no |
| fisher-1958-cancer-and-smoking | no | n/a | no |

### Diagnosticity matrix

| Origin | claim | same-genes | illness-first |
|---|---|---|---|
| nordic-twins-smoking-2017 | C | I | I |
| british-doctors-study-2004 | C | N | I |
| framingham-smoking-2018 | C | I | I |
| tobacco-dna-signature-2016 | C | I | N |
| mrfit-smoking-1990 | N | N | I |
| fisher-1958-cancer-and-smoking | N | C | N |

### Notes on the marks

- **nordic-twins, same-genes I.** Identical twins share their genes. If genes did both, the twin who never
  smoked should be at the same risk.
- **framingham, same-genes I.** Risk fell after quitting. Quitting does not change anyone's genes.
- **mrfit, claim N.** It cuts both ways: more cigarettes went with more risk, but men who quit looked no safer
  after about ten years. The abstract does not settle whether that was too soon to show.
- **fisher, claim N.** A fair objection, not a finding about cancer.

### Tree 2 fields

- **Temporality, established:** smoking was recorded before the cancers in the doctors, twin and Framingham studies.
- **Discriminating criterion, yes:** the size of the gap, and risk falling after stopping.
- **Supportive criteria, 2:** consistent across separate groups; a known way for it to happen (DNA damage).
  Coherence and analogy were not assessed, so they are not counted.

## 4. Independence

Twins, British doctors, Framingham and the cancer DNA work share no key.

## 5. What is left out

**Contrary-evidence search:** Fisher's objection and the MRFIT quitting result are the strongest found, and both
are in the ledger. The Lung Health Study, which assigned quitting help at random, is described in summaries as
showing fewer lung cancer deaths. The page giving the result by group could not be read, so it is not used.

**Silence check:** `silenceFinding: none`.

## 6. Rivals

| Rival | Statement | Plausibility vs claim |
|---|---|---|
| chance | n/a: taken in the claim this one rests on. | n/a |
| illness-first | Early lung cancer makes people smoke, not the other way round. | less_or_equal |
| same-genes | The same genes make some people both smoke and get lung cancer. | less_or_equal |

## 7. Adversarial history

**Specifics:** the cigarette companies had the money, the scientists and every reason to show the link was
wrong. In court they argued for years that it was unproven. They then gave way: Liggett accepted that
smoking causes lung cancer in March 1997, Philip Morris stated its agreement in newspaper inserts in
November 2002, and Lorillard's chairman said it can in August 2003
(https://pmc.ncbi.nlm.nih.gov/articles/PMC2563590). Two of that paper's authors were paid for work in tobacco
lawsuits, which is noted; the companies' statements are public record. Recorded as `survived`.

## 8. Steelman

### Against the claim

Nobody can be told at random to smoke for thirty years, so the best kind of test does not exist. Genes do matter:
the twin study itself finds lung cancer partly inherited. And one large American study saw no gain from quitting
within about ten years.

### For the claim, against its contrary evidence

n/a: no line in the ledger is marked against the claim.

## 9. Band

Computed by the engine, never written here. It is shown at the top of this record's page. Cause claims cannot
go above Probable in the engine today, whatever the evidence: the rule for a higher answer is written in the
protocol and not yet built (TASKS.md, R-12).

## 10. What would change this verdict

- The engine gaining the protocol's full test for an Established cause.
- The Lung Health Study's lung cancer result by assigned group.

## 11. Scope and non-inference

**Exactly what was banded:** that years of smoking raise the chance of lung cancer.
**Adjacent claims a reader may conflate with it** (each is unevaluated here unless linked):
- "Every smoker gets lung cancer." False on the figures above.
- "Only smokers get lung cancer." False on the figures above.
- "Breathing other people's smoke causes lung cancer." Not banded here.

## 12. In plain words

| Part | Words |
|---|---|
| said | Smoking causes lung cancer. |
| why | When one identical twin smoked and the other never did, the smoker was about five times as likely to get it. Same genes, different habit. |
| else | Maybe the same genes make people smoke and get cancer. That was a fair question in 1958. The twins answer it. |
| change | A fair test of quitting, with people picked by chance |
| change | Our rules can't give a cause the top answer yet. That part isn't built. |

| Origin | What it says about this claim |
|---|---|
| nordic-twins-smoking-2017 | Identical twins share their genes. The one who smoked was about five times as likely to get lung cancer. |
| british-doctors-study-2004 | The earlier someone stopped smoking, the lower their risk. |
| framingham-smoking-2018 | Heavy smokers who quit had lower risk within five years than those who kept going. |
| tobacco-dna-signature-2016 | Smoke leaves its own pattern of damage in DNA, and smokers' lung cancers are full of it. |
| mrfit-smoking-1990 | More cigarettes meant more risk. But men who quit looked no safer after ten years, so it doesn't settle it. |
| fisher-1958-cancer-and-smoking | He asked if genes could cause both the smoking and the cancer. A good question, not a test. |
