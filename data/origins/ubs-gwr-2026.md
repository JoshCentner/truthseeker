---
templateVersion: 0.7.0
claimKind: origin
id: ubs-gwr-2026
url: https://www.ubs.com/global/en/media/display-page-ndp/en-20260630-gwr-2026.html
retrieved: 2026-10-07
retrievalStatus: retrieved
opened: full
readFrom: original
status: current
correctedFormOf: none
startingGrade: physical_documentary
reliability: strong
by: none
channelData: gwr-series
channelMethod: none
channelInstitution: ubs
channelMotive: none
---

## Provenance

**What it is:** UBS media release, 30 June 2026, for the 17th edition of the Global Wealth Report.
**Chain** (downstream source -> ... -> origin): this release -> UBS household balance-sheet
estimates across 56 markets "estimated to represent over 92% of the world's wealth", published as
a table of average and median wealth per adult (North America about USD 660,000 per adult).
**Status:** retrievable. The release gives no world total; scale follows from the per-adult averages
together with adult population, which is public record.

**Why the data channel is shared with the Oxfam origins.** The release says the report has run for
seventeen years, which makes it the continuation of the Credit Suisse Global Wealth Report series
the Oxfam releases and the fact-check rest on. Same series, same estimation lineage: an error in how
that series sizes global wealth would pass into every one of them. Keyed `gwr-series` accordingly.

## Warrant

**Why this starting grade:** a documentary statistical record, not a re-runnable dataset: the model
and full inputs are not on the page.
**Dead-end derivative?** no.

### Downgrade triggers

| Trigger | Fired | Mechanism |
|---|---|---|
| D1a comparison or control | n/a | Descriptive statistic. |
| D1b blinded, automated or independent measurement | no | Compiled from national balance-sheet statistics. |
| D1c selection method stated and non-arbitrary | no | 56 markets, coverage stated. |
| D1d outcomes specified before results | n/a | Not a hypothesis test. |
| D2 imprecision presented as precision | yes | Growth (10.8%), per-adult averages and medians are given to the dollar or decimal with no interval, although the 56 markets are only 'estimated' to cover over 92% of world wealth, so part of the picture is modelled. Unintervalled estimates built partly on imputation can overstate how precisely global wealth is known. |
| D4 internal inconsistency | no | Internally consistent. |

### Upgrades

| Upgrade | Verified | Where verified |
|---|---|---|
| independent replication | no | None verified for this case. |
| pre-registration | no | Not applicable. |

## Source reliability

**Basis:** a long-running annual series that analysts and fact-checkers use as the reference
estimate of global household wealth (the fact-check politifact-2016 relies on its predecessor).
UBS is a wealth manager and the release doubles as marketing; that interest is recorded per claim,
not here. Strong.
**Intent evidence if fabricator:** n/a.

## In plain words

| Short name | Picture |
|---|---|
| Bank wealth report, 2026 | report |
