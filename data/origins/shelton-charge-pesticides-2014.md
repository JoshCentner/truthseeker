---
templateVersion: 0.6.0
claimKind: origin
id: shelton-charge-pesticides-2014
url: https://pmc.ncbi.nlm.nih.gov/articles/PMC4181917/
retrieved: 2027-01-01
retrievalStatus: retrieved
opened: part
status: current
correctedFormOf: none
startingGrade: re_testable
reliability: unknown
channelData: california-pur
channelMethod: pesticide-proximity
channelInstitution: none
channelMotive: none
---

## Provenance

**What it is:** the CHARGE study, 970 California children recruited by the researchers themselves: 486 with
autism spectrum disorder, 168 with developmental delay and 316 developing typically. Exposure came from
California's Pesticide Use Report, within 1.25, 1.5 and 1.75 km of the addresses lived at during
pregnancy. For organophosphates at 1.25 km it reports an odds ratio for autism of 1.60 (95% interval 1.02
to 2.51) for any exposure during pregnancy, and 1.99 (1.11 to 3.56) for the third trimester. For
chlorpyrifos at 1.5 km in the second trimester it reports 3.31 (1.48 to 7.42). For pyrethroids at 1.5 km
before conception, 1.82 (1.00 to 3.31).
**Chain** (downstream source -> ... -> origin): the paper itself (Shelton and others, Environmental Health Perspectives, 2014), read in part through PubMed Central: the methods, result tables and limitations.
**Status:** retrievable.
**If mutated:** n/a.

## Warrant

**Why this starting grade:** the method is stated and the exposure data are public records, so another team
could redo it. Reported from the paper, not re-analysed here. It draws its cases and controls separately
from the 2019 study, but measures exposure from the same state dataset.
**Dead-end derivative?** no.

### Downgrade triggers

| Trigger | Fired | Mechanism |
|---|---|---|
| D1a comparison or control | no | Not fired: a typically developing comparison group was recruited. |
| D1b blinded, automated or independent measurement | no | Not fired: exposure came from state records, and diagnoses were confirmed with standard instruments. |
| D1c selection method stated and non-arbitrary | no | Not fired: recruitment is described. The authors note the developmental delay group was unmatched and differed from the referents, and call those findings less robust; the autism findings are the ones used here. |
| D1d outcomes specified before results | yes | Several pesticide classes were tested at three distances across four time windows. The authors state that exposures are correlated in space and time, so no single window or compound is pinned down. A scatter of positive findings can arise from the number of combinations tried. |
| D2 imprecision presented as precision | no | Not fired: intervals are given, and several lower bounds sit at or just above 1. |
| D4 internal inconsistency | no | Not fired: no internal contradiction found. |

### Upgrades

| Upgrade | Verified | Where verified |
|---|---|---|
| independent replication | no | Not claimed here. |
| pre-registration | no | Not applicable. |

## Source reliability

**Basis:** no track-record lookup was done, so this is the default, unknown.
**Intent evidence if fabricator:** n/a.

## In plain words

| Short name | Picture |
|---|---|
| Families interviewed, California | report |
