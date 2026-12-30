---
templateVersion: 0.7.0
claimKind: origin
id: nasa-earth-observatory-aster
url: https://earthobservatory.nasa.gov/images/1455/great-wall-of-china
retrieved: 2026-09-15
retrievalStatus: retrieved
opened: full
readFrom: original
status: current
correctedFormOf: none
startingGrade: physical_documentary
reliability: strong
by: none
channelData: none
channelMethod: none
channelInstitution: nasa
channelMotive: none
---

## Provenance

**What it is:** a NASA Earth Observatory image page. An ASTER (Advanced Spaceborne Thermal Emission
and Reflection Radiometer) sub-image acquired on 9 January 2001, covering 12 x 12 km of northern
Shanxi Province, taken at a low sun angle with light snow cover. The page now redirects to
science.nasa.gov.
**Chain** (downstream source -> ... -> origin): this page is the instrument's own output, published
by the agency that operates it.
**Status:** retrievable.
**If mutated:** n/a.

## Warrant

**Why this starting grade:** an instrument reading with a stated date, footprint and observing
conditions. It records what a named sensor recorded, not a summary of someone else's finding.
**Dead-end derivative?** no.

### Downgrade triggers

| Trigger | Fired | Mechanism |
|---|---|---|
| D1a comparison or control | no | Not fired in the 2026-09-15 run's grading. |
| D1b blinded, automated or independent measurement | no | Not fired: an automated instrument reading. |
| D1c selection method stated and non-arbitrary | no | Not fired in the 2026-09-15 run's grading. |
| D1d outcomes specified before results | no | Not fired in the 2026-09-15 run's grading. |
| D2 imprecision presented as precision | no | Not fired: no quantity is presented with unstated precision. |
| D4 internal inconsistency | no | Not fired: the record does not contradict itself. |

### Upgrades

| Upgrade | Verified | Where verified |
|---|---|---|
| independent replication | no | Not shown in the source. |
| pre-registration | no | Not applicable to an image. |

## Source reliability

**Basis:** recorded as strong in the run: NASA operates the instrument and publishes its output
directly.
**Intent evidence if fabricator:** n/a.

## Migration note

Migrated on 2026-11-22 from the stored manual run (`tools/manual-run/transcripts/great-wall/`). Every
value above is the run's own, except `channelInstitution: nasa`, which the run never assessed
(contamination channels were not yet a pipeline step). It is keyed because this page and
`nasa-chiao-iss-photo` come from the same institution, and counting them as independent would be
the lenient error.

## In plain words

| Short name | Picture |
|---|---|
| Satellite picture | satellite |
