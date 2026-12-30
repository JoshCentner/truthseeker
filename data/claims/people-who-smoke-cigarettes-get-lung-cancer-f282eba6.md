---
templateVersion: 0.7.0
claimKind: claim
id: people-who-smoke-cigarettes-get-lung-cancer-f282eba6
canonicalRestatement: |
  People who smoke cigarettes get lung cancer more often than people who have never smoked.
protocolClean: no
provenance: |
  Worked through by hand on 2026-12-27, following the protocol step by step with live web sources. One
  session did every step, so it was not blind (Constitution Principle II). The grades and marks are a
  draft and have not yet been validated by the owner.
point: none
quantity: none
type: simple_factual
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
needs: none
---

## 1. Restatement and decomposition

**Ambiguity noted / reading chosen:** this is only the pattern: who gets it more often. It says nothing
about why. The cause is a separate claim that rests on this one.

**Falsifiability screen:** passes. Equal rates in the two groups would show it false.

**Prior-plausibility screen:** ordinary.

## 2. Classification

**Order checked:** causal? no, it states a difference and not a reason. Simple factual.

## 3. Evidence ledger

### Lines

| Origin | Interested party | Created by party after stakes visible | D3 indirectness |
|---|---|---|---|
| british-doctors-study-2004 | no | n/a | no |
| uk-smoking-cessation-2000 | no | n/a | no |
| mrfit-smoking-1990 | no | n/a | no |
| framingham-smoking-2018 | no | n/a | no |

### Diagnosticity matrix

| Origin | claim | chance | looked-harder |
|---|---|---|---|
| british-doctors-study-2004 | C | I | I |
| uk-smoking-cessation-2000 | C | I | N |
| mrfit-smoking-1990 | C | I | N |
| framingham-smoking-2018 | C | I | N |

### Notes on the marks

- **looked-harder, british-doctors I.** Lung cancer diagnoses were specially checked until 1971, and the
  checks rarely changed the recorded cause.
- Three of the four count deaths and one counts cases. Lung cancer was usually fatal in these years, so
  deaths are taken as cases here.

## 4. Independence

The two British studies share researchers and count once. The two American studies stand alone.

## 5. What is left out

**Contrary-evidence search:** no study was found where never-smokers had the higher rate.

**Silence check:** `silenceFinding: none`.

## 6. Rivals

| Rival | Statement | Plausibility vs claim |
|---|---|---|
| chance | The gap between the groups is luck. | less_or_equal |
| reverse-causation | n/a: no causal relation is asserted. | n/a |
| confounding | n/a: no causal relation is asserted. | n/a |
| looked-harder | Doctors looked harder for lung cancer in smokers, so they found more of it. | less_or_equal |

## 7. Adversarial history

**Specifics:** the cigarette companies had the money, the scientists and every reason to show the link was
wrong. In court they argued for years that it was unproven. They then gave way: Liggett accepted that
smoking causes lung cancer in March 1997, Philip Morris stated its agreement in newspaper inserts in
November 2002, and Lorillard's chairman said it can in August 2003
(https://pmc.ncbi.nlm.nih.gov/articles/PMC2563590). Two of that paper's authors were paid for work in tobacco
lawsuits, which is noted; the companies' statements are public record. Recorded as `survived`.

## 8. Steelman

### Against the claim

Smoking was self-reported, the British doctors were all men, and their non-smoker rates came from another
study. None of these could turn a gap of about sixteen times into nothing.

### For the claim, against its contrary evidence

n/a: no contrary evidence in the ledger.

## 9. Band

Computed by the engine, never written here. It is shown at the top of this record's page.

## 10. What would change this verdict

- Losing `british-doctors-study-2004`. It alone rules out doctors looking harder at smokers, so without it the band
  falls to Contested. It was read through an extract, not in full.
- A large study recording smoking first and finding equal rates.

## 11. Scope and non-inference

**Exactly what was banded:** that the rates differ.
**Adjacent claims a reader may conflate with it** (each is unevaluated here unless linked):
- "Smoking is the reason." Banded separately.

## 12. In plain words

| Part | Words |
|---|---|
| why | Three separate groups wrote down who smoked, then watched for years. Smokers got lung cancer far more often every time. |
| else | Luck? Not this many times over, in three separate groups. |
| else | Doctors might look harder at smokers. But when the records were checked, they hardly changed. |
| change | A big study that wrote down smoking first and found no gap |

| Origin | What it says about this claim |
|---|---|
| british-doctors-study-2004 | Smokers had 218 lung cancer deaths. At non-smokers' rates you'd expect about 14. |
| uk-smoking-cessation-2000 | By 75, about 16 in 100 British men who smoked had died of it. For those who never smoked it was fewer than 1 in 100. |
| mrfit-smoking-1990 | 119 men died of lung cancer. None of them had never smoked. |
| framingham-smoking-2018 | Current smokers got it about seven times as often as people who never smoked. |
