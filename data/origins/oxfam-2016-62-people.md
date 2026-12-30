---
templateVersion: 0.7.0
claimKind: origin
id: oxfam-2016-62-people
url: https://www.oxfam.org/en/press-releases/62-people-own-same-half-world-reveals-oxfam-davos-report
retrieved: 2026-10-07
retrievalStatus: retrieved
opened: full
readFrom: original
status: current
correctedFormOf: none
startingGrade: re_testable
reliability: mixed
by: oxfam
channelData: gwr-series
channelMethod: oxfam-richest-vs-bottom-half
channelInstitution: oxfam
channelMotive: oxfam-inequality-campaign
---

## Provenance

**What it is:** Oxfam International press release, January 2016, summarising "An Economy for the 1%".
**Chain** (downstream source -> ... -> origin): this release -> Credit Suisse Global Wealth Databook
2015 and the Forbes billionaires list, March 2015. Gives the year-by-year series (388, 177, 159, 92,
80, 62) and the richest 62's combined wealth, about $1.76 trillion.
**Status:** retrievable. Its own author later revised its headline count: the January 2017 release
(oxfam-2017-8-men) says that with better India and China data this comparison would have given 9,
not 62. That is a revision of the count, not a retraction or correction notice on this page, so the
status stays current and the revision is recorded here and in the D2 trigger.
**If mutated:** origin says 62 people own as much as the poorest half. The circulating version says
80 people owned 80% in 2016.

## Warrant

**Why this starting grade:** named public data, stated method, a disclosed robustness check on
negative wealth (top 1% share 50.1% vs 49.8% excluding debt). Re-runnable.
**Dead-end derivative?** no.

### Downgrade triggers

| Trigger | Fired | Mechanism |
|---|---|---|
| D1a comparison or control | n/a | Descriptive statistic. |
| D1b blinded, automated or independent measurement | no | Third-party inputs. |
| D1c selection method stated and non-arbitrary | no | Stated. |
| D1d outcomes specified before results | n/a | Not a hypothesis test. |
| D2 imprecision presented as precision | yes | '62' is a point count with no interval, obtained by matching Forbes estimates against a modelled bottom-half total. That total is a small residual of a much larger modelled distribution, so modest revisions to low-income countries' wealth move the count by large multiples, as the 62 -> 9 revision showed. |
| D4 internal inconsistency | no | Internally consistent. |

### Upgrades

| Upgrade | Verified | Where verified |
|---|---|---|
| independent replication | no | None found. |
| pre-registration | no | Not applicable. |

## Source reliability

**Basis:** as oxfam-2015-80-people. The later self-revision is disclosed good-faith error. Mixed.
**Intent evidence if fabricator:** n/a.

## In plain words

| Short name | Picture |
|---|---|
| Oxfam report, 2016 | report |
