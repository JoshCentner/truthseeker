---
templateVersion: 0.7.0
claimKind: origin
id: visual-acuity-calculation-pmc3972694
url: https://pmc.ncbi.nlm.nih.gov/articles/PMC3972694
retrieved: 2026-09-15
retrievalStatus: retrieved
opened: full
readFrom: original
status: current
correctedFormOf: none
startingGrade: re_testable
reliability: strong
by: none
channelData: none
channelMethod: none
channelInstitution: none
channelMotive: none
---

## Provenance

**What it is:** a peer-reviewed article on PubMed Central that calculates whether the wall could
be resolved by eye from orbit. It sets the angular size of the structure at stated distances
against published limits on human visual acuity, from foveal cone spacing (limit about 20/9) and
from pupil diffraction (limit about 20/4 at a 6 mm pupil and 555 nm), and derives the acuity that
would be needed: about 20/3, 7.7 times normal.
**Chain** (downstream source -> ... -> origin): the article is the origin of the calculation, and it
cites the primary literature for each constant.
**Status:** retrievable.
**If mutated:** n/a.

## Warrant

**Why this starting grade:** every input and every step is stated, so anyone can re-run the
calculation. That is the top of the warrant scale.
**Dead-end derivative?** no.

### Downgrade triggers

| Trigger | Fired | Mechanism |
|---|---|---|
| D1a comparison or control | n/a | A calculation, not an experiment. |
| D1b blinded, automated or independent measurement | n/a | A calculation, not a measurement. |
| D1c selection method stated and non-arbitrary | no | Not fired in the 2026-09-15 run's grading. |
| D1d outcomes specified before results | n/a | A calculation, not a hypothesis test. |
| D2 imprecision presented as precision | no | Not fired: the quantities carry stated derivations and cited sources. |
| D4 internal inconsistency | no | Not fired in the 2026-09-15 run's grading. |

### Upgrades

| Upgrade | Verified | Where verified |
|---|---|---|
| independent replication | no | Not shown in the source. |
| pre-registration | no | Not applicable to a calculation. |

## Source reliability

**Basis:** recorded as strong in the run: a peer-reviewed article whose constants each cite primary
literature.
**Intent evidence if fabricator:** n/a.

## Migration note

Migrated on 2026-11-22 from the stored manual run (`tools/manual-run/transcripts/great-wall/`), where
it was graded under the name `lopez-gil-optometry`. Every value above is the run's own. The run
recorded no trigger as fired and did not break the triggers down row by row; the three rows marked
n/a are triggers that cannot apply to a calculation, so the result is the same.

## In plain words

| Short name | Picture |
|---|---|
| Eyesight maths | sum |
