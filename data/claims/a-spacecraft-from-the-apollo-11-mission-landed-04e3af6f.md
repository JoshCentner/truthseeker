---
templateVersion: 0.6.0
claimKind: claim
id: a-spacecraft-from-the-apollo-11-mission-landed-04e3af6f
canonicalRestatement: |
  A spacecraft from the Apollo 11 mission landed on the Moon in July 1969.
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

**Ambiguity noted / reading chosen:** says nothing about people. Crewed or not, did a craft land?

**Falsifiability screen:** passes. An empty landing site, or no reflection from it, would count against it.

**Prior-plausibility screen:** ordinary. Robot craft had already landed on the Moon by 1969.

## 2. Classification

**Order checked:** causal? no. Predictive? no. Complex-system? no. Simple factual.

## 3. Evidence ledger

### Lines

| Origin | Interested party | Created by party after stakes visible | D3 indirectness |
|---|---|---|---|
| lunar-laser-ranging-apollo-11 | no | n/a | no |
| jodrell-bank-apollo-11-luna-15 | no | no | no |
| isro-ohrc-apollo-sites-2021 | no | n/a | no |
| lroc-apollo-11-m175124932r | yes | n/a | no |
| baysinger-apollo-11-reception-1969 | no | no | no |
| white-chandrayaan-critique | yes | n/a | no |

### Diagnosticity matrix

| Origin | claim | staged-on-earth | orbited-only |
|---|---|---|---|
| lunar-laser-ranging-apollo-11 | C | I | I |
| jodrell-bank-apollo-11-luna-15 | C | I | I |
| isro-ohrc-apollo-sites-2021 | C | I | I |
| lroc-apollo-11-m175124932r | C | I | I |
| baysinger-apollo-11-reception-1969 | N | I | C |
| white-chandrayaan-critique | I | C | N |

### Notes on the marks

- **lunar-laser-ranging-apollo-11.** The reflector answered from the surface on 1 August 1969. A craft
  that stayed on Earth, or only orbited, could not have put it there. It is not one of the Soviet mirrors: the first
  of those landed in November 1970, more than a year after this one first answered.
- **jodrell-bank-apollo-11-luna-15.** Checked: the Moon was about 16 degrees up in England at touchdown, so the
  telescope could see it.
- **baysinger-apollo-11-reception-1969.** The signal came from the Moon's direction, which rules out a
  studio. It does not rule out a craft in orbit, so the claim mark is N, changed from C: the same
  treatment the mirror gets in the claim about people.
- **white-chandrayaan-critique.** The one source found that argues against the claim with measurements.
  He first measured a screenshot. In April 2022 he opened India's raw file and still saw three legs
  (https://www.aulis.com/j_white_col4.htm); an earlier version of this record wrongly said nobody had.
  Its author makes films arguing the landings were faked, so he gains if believed and is an interested
  party. NASA is marked the same way. The protocol says an interested party's testimony cannot
  carry a side alone. Until engine 0.5.0 that rule was not applied, and this one line held the band at Probable.
  The marks were set before the band was computed and were not changed afterwards (TASKS.md, R-09).

## 4. Independence

The laser stations, the British observatory, the radio amateur, the Indian orbiter and NASA share no
dataset, institution or motive in the keys. Two dependences the keys cannot express: the laser work was
done alongside NASA, and both orbiter photographs use the same general technique.

## 5. What is left out

**Contrary-evidence search:** one search for hoax arguments and one critique of the Indian photographs.
The founding hoax book (Kaysing, 1976) was found only in secondary accounts, which report a "0.0017%"
chance of success with no working shown, so it is not in the ledger.

**Silence check:** if the claim were true, later orbiters from other countries should see the lander.
They do. `silenceFinding: none`.

## 6. Rivals

| Rival | Statement | Plausibility vs claim |
|---|---|---|
| chance | n/a: not an observed association. | n/a |
| reverse-causation | n/a: no causal relation asserted. | n/a |
| confounding | n/a: no causal relation asserted. | n/a |
| staged-on-earth | No craft landed. The landing was staged on Earth and reported as real. | less_or_equal |
| orbited-only | A craft flew to the Moon and circled it, but never touched down. | less_or_equal |

## 7. Adversarial history

**Specifics:** the Soviet Union had the skill, the motive and its own Moon soil to catch a fake. In
January 1971 Aleksandr Vinogradov, vice-president of the Soviet Academy of Sciences, reported on the soil
its robot Luna 16 had brought back; NASA's history of the conference records it as essentially similar to
Apollo 11's and 12's (https://www.nasa.gov/wp-content/uploads/static/history/SP-4214/ch12-8.html). The two
sides then swapped samples, and a Caltech paper on the Soviet grain thanks the Soviet Academy for it
(https://authors.library.caltech.edu/85009). Fake Apollo soil would not have matched. Recorded as
`survived`. **For the owner to check:** this is a rival's test of the samples, not of the landing itself,
and the account of it is NASA's.

## 8. Steelman

### Against the claim

NASA took part in the laser work and supplied the site's position, so the best evidence is not wholly
outside its reach. The Indian photograph was read through one enthusiast's account. The British page says
the lander was tracked, not how the touchdown was measured. Each gap is real, but one mistake would have to
have been made separately by five groups with nothing in common.

### For the claim, against its contrary evidence

His own figures shrink the gap. In the raw file he gives the craft as under 30 pixels wide at about 0.3 m each, so
up to about 9 m, and he quotes 9.4 m for the lander across its legs. The leg count is his reading of a few pixels.
`counterAdversarialStatus: untested`: a reply by another enthusiast exists but could not be opened here, and no
expert was found re-measuring the file.

## 9. Band

Computed by the engine, never written here. It is shown at the top of this record's page.

## 10. What would change this verdict

- Anyone without a stake reading white-chandrayaan-critique's three legs in India's file.
- The owner rejecting the stake rule (R-09): the band would fall back to Probable.
- An independent re-measurement of the released Indian file, either way.
- The reflector position turning out not to match the lander in the photographs.

## 11. Scope and non-inference

**Exactly what was banded:** that a craft from this mission touched down in July 1969.
**Adjacent claims a reader may conflate with it** (each is unevaluated here unless linked):
- "People walked on the Moon in 1969." Banded separately. This band does not carry over to it.

## 12. In plain words

| Part | Words |
|---|---|
| why | It left a mirror behind. Lasers were bouncing off it within two weeks, and still do. One sceptic reads India's photo differently, but he has a stake and nothing else backs him up. |
| else | It could have circled the Moon without landing. But then there would be no mirror on the ground. |
| change | An expert re-measuring India's photo, either way |
| change | The mirror turning out to be somewhere else |

| Origin | What it says about this claim |
|---|---|
| lunar-laser-ranging-apollo-11 | Lasers bounced straight back on 1 August 1969. It isn't a Russian mirror: their first one landed over a year later. |
| jodrell-bank-apollo-11-luna-15 | A British observatory followed the lander down as it happened, while also watching a Soviet robot crash nearby. |
| isro-ohrc-apollo-sites-2021 | India's orbiter photographed the bottom half of the lander still sitting there in 2021. |
| lroc-apollo-11-m175124932r | NASA's orbiter shows the lander and the gear around it. |
| baysinger-apollo-11-reception-1969 | He heard the astronauts, but only when his aerial pointed at the Moon. A craft circling it would sound the same. |
| white-chandrayaan-critique | He says India's photo shows a different craft. He checked the real file too. By his own numbers the size is close to right. |
