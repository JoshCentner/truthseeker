---
templateVersion: 0.6.0
claimKind: claim
id: the-great-wall-of-china-is-visible-from-space-3df4fb19
canonicalRestatement: |
  The Great Wall of China is visible from space with the naked eye.
protocolClean: no
provenance: |
  Migrated on 2026-11-22 from the 2026-09-16 manual run (transcript and run record in
  tools/manual-run/transcripts/great-wall/). Every grade, mark and status is that run's own; the one
  addition is that the two NASA pages are keyed as sharing an institution, which the run never
  assessed. One session answered every step, so blind grading (Constitution Principle II) held as a
  discipline, not by construction. Read it as a worked example, not a protocol-clean run.
point: none
quantity: none
type: simple_factual
classificationConfidence: high
alternativeType: none
falsifiable: yes
extraordinary: yes
adversarialStatus: untested
counterAdversarialStatus: untested
silenceFinding: none
steelmanPerformed: yes
steelmanRevisedAssessment: yes
extraordinaryClusterSurvived: no
needs: none
---

## 1. Restatement and decomposition

**Ambiguity noted / reading chosen:** "from space" spans altitudes from about 100 km to the Moon.
Read here as the altitudes astronauts actually observe from: low Earth orbit, around the
International Space Station's height. "With the naked eye" means unaided vision, no lens.

**Falsifiability screen:** passes. Astronaut observations and the optics of human vision at orbital
altitude decide it.

**Prior-plausibility screen:** EXTRAORDINARY. The wall is a few metres wide and close in colour to
the ground around it, and resolving a few metres from about 400 km is far beyond normal human
acuity. Flagged as contradicting settled knowledge of human vision; not rejected on that basis.

**Decomposition:** n/a: a single assertion.

## 2. Classification

**Order checked:** causal? no. Predictive? no. Complex-system? no. Simple factual.
**Result and why:** simple factual, high confidence.
**If two types plausible:** n/a.

## 3. Evidence ledger

### Lines

| Origin | Interested party | Created by party after stakes visible | D3 indirectness |
|---|---|---|---|
| nasa-earth-observatory-aster | no | n/a | no |
| nasa-chiao-iss-photo | no | n/a | no |
| visual-acuity-calculation-pmc3972694 | no | n/a | no |
| tandfonline-doi-10824000609480619 | no | n/a | no |

### Diagnosticity matrix

| Origin | claim | misidentification | definitional |
|---|---|---|---|
| nasa-earth-observatory-aster | N | N | C |
| nasa-chiao-iss-photo | I | C | N |
| visual-acuity-calculation-pmc3972694 | I | C | I |
| tandfonline-doi-10824000609480619 | N | N | N |

### Notes on the marks

All marks are the run's, made on what each page says.

- **nasa-earth-observatory-aster, claim N.** An instrument resolving the wall at about 15 m per pixel
  says nothing about what an unaided eye can resolve. It fits the definitional rival: under ideal
  contrast (low sun, snow outlining the wall) some linear feature is detectable from orbit.
- **nasa-chiao-iss-photo, claim I.** The astronaut needed high-powered lenses, and the agency states
  that the wall is difficult or impossible to see without them.
- **visual-acuity-calculation-pmc3972694, claim I.** Seeing it would take about 7.7 times normal
  acuity. The run also marked it I for the definitional rival but recorded no reason; that mark is
  the first one a reviewer should check, since it is what rules the rival out.
- **tandfonline-doi-10824000609480619, N everywhere.** Never read (HTTP 403), so it bears on nothing.
  The run marked only the claim column; the rival columns are N for the same reason.

## 4. Independence

The two NASA pages share an institution, so the engine counts them as one cluster. The calculation
shares no channel with them. No dependence here falls outside what the keys can express.

## 5. What is left out

**Contrary-evidence search:** the run's search covered astronaut observation, NASA's account, the
optics, and one peer-reviewed paper arguing the opposite. That paper could not be retrieved. An
encyclopedia article the search also returned was refused by the source registry before grading,
because encyclopedias summarise evidence rather than being evidence. Its underlying astronaut
statements were not traced to their originals (TASKS.md, F-02).

**Silence check:** if the claim were true, astronauts would routinely report seeing the wall
unaided. The run did not record a silence finding, so `silenceFinding: none`.

## 6. Rivals

| Rival | Statement | Plausibility vs claim |
|---|---|---|
| misidentification | Reported sightings are misidentifications: observers resolve rivers, roads, canals or other linear landscape features and take them for the Wall, or are recalling telephoto photographs rather than unaided views. | more |
| definitional | The dispute is definitional rather than factual: "space" spans altitudes from roughly 100 km to lunar distance, and at the very bottom of that range under ideal contrast (such as snow outlining the wall) some linear feature may be marginally perceptible, so both "visible" and "not visible" are defensible readings. | more |

The run generated these two claim-specific rivals and did not assess the standard ones (chance,
reverse causation, confounding, artifact, fabrication, mundane), so they are not listed.

## 7. Adversarial history

**Specifics:** no third-party attempt to establish the claim or to test its refutation was found.
The run's own attack on the lead evidence found genuine weaknesses (section 8). A model's own
attack can never set `failed`, so the status is `untested`.

## 8. Steelman

### Against the claim

The run attacked its lead evidence twice. First it attacked the ASTER image, and found that it
conflates instrument detection with unaided vision, relies on selected high-contrast conditions,
and does not verify that the line it shows is the wall. That made the image unfit to lead, which is
the revision recorded in `steelmanRevisedAssessment`: the lead moved to the astronaut photograph.

It then attacked the photograph. The photograph is a record, but the sentence doing the work ("difficult
or impossible to see without the lenses") is an editorial caption with no stated method, and its
"or" spans two different answers. It is one observer on one occasion, and NASA has a standing
public-communication interest in correcting a famous myth. None of this reverses the direction the
evidence points: the independent optics calculation reaches the same conclusion by a different route.

### For the claim, against its contrary evidence

The first run predates this step. Its attack on the calculation found
the strongest point for the claim: visual acuity measures telling two points apart, while spotting
one long, high-contrast line is a different task with a much finer threshold, which is why roads and
contrails are visible far below the acuity limit. That was not a blind test.

On 2026-12-29 fresh Claudes, shown only the claim and one source, ran it blind (tools/manual-run/counter-steelman/2026-12-29.md). Two took the
astronaut's photo: its page says "difficult or impossible", and only "impossible" contradicts the claim. Two took the calculation:
the article itself says thin-line detection is not the barrier, so contrast decides it, and it never measures contrast. All four
found a genuine weakness. On 2026-12-30 two more saw both sources together (tools/manual-run/counter-steelman/2026-12-30.md) and found the same
gap: neither one closes it. So `counterAdversarialStatus: untested`.

## 9. Band

Computed by the engine, never written here. It is shown at the top of this record's page.

## 10. What would change this verdict

- Fetching and grading the unread paper (`tandfonline-doi-10824000609480619`): the only source in
  the record arguing for the claim.
- A measurement of how much the wall stands out from the ground around it, seen from orbit. The blind test found that is the gap.
- Astronaut first-hand statements traced to their originals, in either direction.

## 11. Scope and non-inference

**Exactly what was banded:** whether the Great Wall can be seen by an unaided human eye from low
Earth orbit.
**Adjacent claims a reader may conflate with it** (each is unevaluated here unless linked):
- "The Great Wall is visible from the Moon." Not banded here; far less plausible.
- "The Great Wall can be photographed from orbit." True per the NASA photograph, and not the claim.

## 12. In plain words

| Part | Words |
|---|---|
| why | An astronaut needed a powerful lens to photograph it. The maths says you'd need eyes nearly 8 times sharper. |
| else | People may have spotted a river, a road or a canal instead. |
| else | And "space" can mean just above the air, or as far as the Moon. |
| change | The paper we couldn't open |
| change | Astronauts' own words, first hand |
| change | A fair test: are long thin lines easier to spot? |

| Origin | What it says about this claim |
|---|---|
| nasa-chiao-iss-photo | Taken from the space station. NASA says the wall is hard or impossible to see without a powerful lens. |
| visual-acuity-calculation-pmc3972694 | To spot it you'd need eyes about 7.7 times sharper than normal. Anyone can redo the sum. |
| nasa-earth-observatory-aster | A camera took it, not a person. So it can't tell us what eyes can see. |
| tandfonline-doi-10824000609480619 | Nobody here could read it, so it counts for nothing. |
