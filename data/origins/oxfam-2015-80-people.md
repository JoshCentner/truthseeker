---
templateVersion: 0.7.0
claimKind: origin
id: oxfam-2015-80-people
url: https://www.oxfam.org/en/press-releases/richest-1-will-own-more-all-rest-2016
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

**What it is:** Oxfam International press release, January 2015, summarising its paper "Wealth:
Having it all and wanting more".
**Chain** (downstream source -> ... -> origin): circulating "80 people" figure -> this release ->
Credit Suisse Global Wealth Databook 2014 (bottom-half and top-1% shares) and the Forbes
billionaires list, March 2014 (the richest 80's combined net worth, about $1.9 trillion).
**Status:** retrievable.
**If mutated:** origin says the richest 80 people own as much as the poorest half of the world
(under 1% of global wealth), and projects that the top 1% will own more than half of all wealth in
2016. The circulating version says 80 people owned 80% of the world's wealth in 2016. Band the
origin version only.

The release rests on two datasets. The data channel is keyed on the Credit Suisse series, which
fixes the size of global wealth; Forbes is the second dataset (see the claim files, section 4).

## Warrant

**Why this starting grade:** an advocacy release, traced through to two named, public, retrievable
datasets and a stated method (sum billionaire net worths until they equal the bottom-half total).
Anyone can re-run it.
**Dead-end derivative?** no.

### Downgrade triggers

| Trigger | Fired | Mechanism |
|---|---|---|
| D1a comparison or control | n/a | Descriptive statistic, not an intervention or comparison study. |
| D1b blinded, automated or independent measurement | no | Inputs are third-party datasets the publisher did not compile. |
| D1c selection method stated and non-arbitrary | no | The method (richest people by Forbes net worth, summed) is stated. |
| D1d outcomes specified before results | n/a | Not a hypothesis test. |
| D2 imprecision presented as precision | yes | The headline count ('80') and shares ('48 percent', '5.5 percent') are point figures with no stated interval, derived by matching Forbes net-worth estimates against a modelled global distribution. The release itself shows the sensitivity: a Credit Suisse methodology change alone moved the prior year's '85' to '90'. A count that sensitive, stated without an interval, can look more precise than its inputs allow. |
| D4 internal inconsistency | no | Figures are internally consistent. |

### Upgrades

| Upgrade | Verified | Where verified |
|---|---|---|
| independent replication | no | The 2016 fact-check (politifact-2016) re-derives it from the same inputs, which is a recomputation, not independent data collection. |
| pre-registration | no | Not applicable to an annual descriptive release. |

## Source reliability

**Basis:** transparent sourcing and a simple stated method, but a campaigning frame and counts that
are revised year to year as methodology changes (85 -> 90, and in 2017 its own 62 -> 9). Good-faith
revision, disclosed by the publisher: Mixed, not Poor.
**Intent evidence if fabricator:** n/a.

## In plain words

| Short name | Picture |
|---|---|
| Oxfam report, 2015 | report |
