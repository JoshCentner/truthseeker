---
templateVersion: 0.6.0
claimKind: claim
id: living-near-agricultural-pesticide-spraying-0356409e
canonicalRestatement: |
  Living near agricultural pesticide spraying during pregnancy makes a child more likely to develop autism than if they had not lived near it.
protocolClean: no
provenance: |
  Worked through by hand on 2027-01-01, following the protocol step by step with live web sources. One
  session did every step, so it was not blind (Constitution Principle II). The grades and marks are a
  draft and have not yet been validated by the owner.
point: none
quantity: none
type: causal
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
temporality: established
discriminatingCriterionMet: no
supportiveCriteriaCount: 2
needs:
  - children-whose-mothers-lived-within-about-2-km-0a86c2b1 | prerequisite
---

## 1. Restatement and decomposition

**Ambiguity noted / reading chosen:** "pesticides cause autism" covers thousands of chemicals and every way
a person might meet them: sprayed on a field, sprayed in a kitchen, eaten on food. No record could check
all of that at once. What was checked is the version with the most evidence behind it, and the one the
studies are actually about: living near fields where pesticides were sprayed, while pregnant.

### Framing

| Ask | As people say it | As we checked it |
|---|---|---|
| How much of the cause? | Often "pesticides", meaning all of them everywhere | Agricultural spraying near the home during pregnancy only. Not food, not indoor sprays, not any one chemical on its own. |
| Compared with what? | Not said | The same child, in the same farming region, not living near sprayed fields. |
| How big a difference? | Not said | About 1.1 to 1.6 times the diagnosis rate, depending on the study. Not the doubling or more that the word "causes" usually suggests. |
| Does it always happen? | Sounds like yes | No. The great majority of children born near sprayed fields are never diagnosed with autism, and most children who are diagnosed were not born near one. |

**Falsifiability screen:** passes. Measuring the chemicals in mothers and finding no link to diagnosis in the
children would count against it, and that is part of what the ledger holds.

**Prior-plausibility screen:** ordinary. Several of these compounds damage nervous-system development in
animals, which is why they were picked for study in the first place.

**Decomposition:** a cause needs a real pattern first. That is its own claim, and this one rests on it.

## 2. Classification

**Order checked:** causal? yes.

## 3. Evidence ledger

### Lines

| Origin | Interested party | Created by party after stakes visible | D3 indirectness |
|---|---|---|---|
| von-ehrenstein-pesticides-autism-2019 | no | n/a | no |
| shelton-charge-pesticides-2014 | no | n/a | no |
| chamacos-op-proximity-traits-2018 | no | n/a | no |
| generation-r-dap-autism-2020 | no | n/a | yes |
| philippat-marbles-op-autism-2018 | no | n/a | no |
| bai-autism-heritability-2019 | no | n/a | yes |

### Diagnosticity matrix

| Origin | claim | different-families | not-the-chemical |
|---|---|---|---|
| von-ehrenstein-pesticides-autism-2019 | N | C | C |
| shelton-charge-pesticides-2014 | N | C | C |
| chamacos-op-proximity-traits-2018 | N | N | I |
| generation-r-dap-autism-2020 | I | N | C |
| philippat-marbles-op-autism-2018 | I | N | C |
| bai-autism-heritability-2019 | N | C | N |

### Notes on the marks

- **The two nearness studies, N for the claim.** This is the heart of it. Their findings fit the claim,
  and they fit just as well the idea that families near sprayed fields differ in other ways, and the idea
  that nearness is not measuring pesticide in anybody. Evidence that fits every story tells you nothing
  about which one is true, so it is marked N and counts towards none of them. Neither study measured a
  chemical in a person. These are the two studies usually cited as showing that pesticides cause autism,
  and this is the line that decides the answer.
- **chamacos, not-the-chemical I.** The one study that measured both things in the same children found
  they barely agreed: a rank correlation of 0.02 between the chemicals in the mothers' urine and how near
  they lived to spraying. That is the strongest single finding in this record, and it cuts against
  reading nearness as a measure of exposure.
- **generation-r and philippat-marbles, claim I.** Both measured the breakdown products in mothers'
  urine and found no link to the children's outcome. If the chemical is what does it, this is where it
  should have shown.
- **generation-r, D3 yes.** It scored autistic traits rather than diagnoses, so it is a step removed.
- **philippat-marbles, claim I but small.** 203 pairs, and everyone in it already had a brother or sister
  with autism, so it says less about other children. It is marked against because it confirmed its
  diagnoses properly and still found nothing.
- **bai, different-families C, D3 yes.** It is about autism in general, not about pesticides, so it is
  indirect. What it establishes is that most of the variation in who is diagnosed tracks inherited genes,
  which is what makes the different-families rival a live one rather than a debating point.

### Tree 2 fields

- **Temporality, established:** the spraying was recorded in state filings, and the addresses on birth
  records, before any of the children were diagnosed. Nobody was asked to remember.
- **Discriminating criterion, no.** Nothing in the ledger separates the pesticide from everything else
  about living near a farm. There is no dose-response result (the nearness studies treated exposure as
  present or absent, though dose data existed), no natural experiment where spraying stopped and
  diagnoses fell, and no study comparing siblings within the same family. The one study that checked
  whether nearness tracks the chemical in the body found it does not.
- **Supportive criteria, 2:** the nearness finding repeats across two separately recruited samples, and
  these compounds are known to harm nervous-system development in animals. Coherence and analogy were
  not assessed, so they are not counted.

## 4. Independence

The two supporting studies recruited their children separately but read exposure off the same state
dataset, so they count as one. The three studies that measured chemicals in people are independent of
that dataset and of each other, in three different populations, on two continents.

## 5. What is left out

**Contrary-evidence search:** the biomarker studies are the strongest contrary evidence and are in the
ledger. Animal work showing these compounds harm brain development was not graded, because it bears on
whether a cause is possible, not on whether it happened here. Studies of indoor and household pesticides
were not assessed, and that is a gap.

**Silence check:** `silenceFinding: none`.

## 6. Rivals

| Rival | Statement | Plausibility vs claim |
|---|---|---|
| different-families | Families living beside sprayed fields differ from other families in the same counties in income, work, housing, language and inherited risk, and that is what the gap tracks. | more |
| not-the-chemical | Nearness to a sprayed field does not measure how much pesticide got into anyone, so whatever the gap is, it need not be the chemical. | more |

## 7. Adversarial history

**Specifics:** no organised attempt to overturn this was found. The pesticide industry has every reason
and every resource to attack it and no published attempt was located here, which is itself unchecked.
The 2019 study drew a published methodological objection, and a correction was issued to that paper
because a coauthor had omitted a potentially perceived conflict of interest from the declaration form
(BMJ 2019;365:l4032). Recorded as `untested`.

## 8. Steelman

### Against the claim

Autism runs strongly in families, and living beside a farm is not randomly assigned. When the chemicals
were actually measured in mothers, in Rotterdam and in California, the link to a diagnosis did not appear.
And the study that measured both ways in the same children found that living near spraying tells you
almost nothing about what is in the mother. So the best-supported reading is that something about
living there tracks diagnosis, and there is no evidence yet that the something is the pesticide.

### For the claim, against its contrary evidence

The urine tests are a weaker instrument than they look. These compounds leave the body within days, so a
few samples across nine months can miss the exposure that mattered, and their breakdown products also
come from food, so the measure is noisy in both directions. The Rotterdam study scored traits rather than
diagnoses; the high-risk cohort had 203 pairs and 46 cases, too few to rule out a small effect. None of
that, though, explains why nearness and body burden fail to agree, and that gap is what the claim needs.

## 9. Band

Computed by the engine, never written here. It is shown at the top of this record's page.

## 10. What would change this verdict

- A study comparing brothers and sisters in the same family who were exposed differently. That would
  take the family out of it, which nothing here does.
- A measurement showing that living within 2 km of spraying does raise the amount of pesticide in a
  pregnant woman. Right now the one study that checked found it does not.
- Diagnosis rates falling in a region after a pesticide was withdrawn.
- A dose-response result from the nearness data, which the authors hold but did not report that way.
- Note that none of the six papers behind this record was read in full; all were read in part:
  `von-ehrenstein-pesticides-autism-2019`, `shelton-charge-pesticides-2014`,
  `chamacos-op-proximity-traits-2018`, `generation-r-dap-autism-2020`,
  `philippat-marbles-op-autism-2018` and `bai-autism-heritability-2019`.

## 11. Scope and non-inference

**Exactly what was banded:** that living near agricultural spraying while pregnant raises a child's chance
of autism.
**Adjacent claims a reader may conflate with it** (each is unevaluated here unless linked):
- "Pesticides cause autism." Not banded: only farm spraying near the home was checked, and only for
  autism. Pesticides in food, in the house, and at work were not checked here, and nor was any other
  effect on health.
- "Pesticides are safe." Not banded. Nothing here says that, and several of these compounds are
  restricted for other reasons.
- "Autism is caused by genes alone." Not banded. The heritability figure used here describes variation
  across a population, not any individual case.
- "Autism is rising because of pesticides." Not banded.

## 12. In plain words

| Part | Words |
|---|---|
| said | Pesticides cause autism. |
| why | Children born near sprayed fields are diagnosed a bit more often. That is where the idea comes from. Whether even that much is solid is itself unsettled. |
| else | But living near a farm comes with a lot of other things: the work, the housing, the money, the family. Nothing here separates the spray from the rest of it. |
| else | And when they measured the chemicals in mothers themselves, in Rotterdam and California, the link to a diagnosis didn't show up. |
| else | In the one study that did both, how near you lived told you almost nothing about what was in you. |
| change | Comparing brothers and sisters in the same family who were exposed differently |
| change | Showing that living near spraying does put the chemical into a pregnant woman |

| Origin | What it says about this claim |
|---|---|
| von-ehrenstein-pesticides-autism-2019 | Near spraying, about 1.1 times as many diagnoses. It never measured a chemical in anyone. |
| shelton-charge-pesticides-2014 | Near spraying, about 1.6 times as many. Same kind of measure, separate families. |
| chamacos-op-proximity-traits-2018 | How near you lived and what was in your urine barely matched at all. |
| generation-r-dap-autism-2020 | 784 mothers' urine tested in Rotterdam. No link to the children's autistic traits. |
| philippat-marbles-op-autism-2018 | Urine tested through pregnancy in families already at risk. No link to a diagnosis. |
| bai-autism-heritability-2019 | Across five countries, most of the difference in who is diagnosed tracks inherited genes. |
