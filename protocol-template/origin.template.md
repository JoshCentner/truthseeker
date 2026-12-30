---
templateVersion: 0.7.0
claimKind: origin
id: <origin-id: short kebab-case, unique across data/origins/; file name = <id>.md>
url: <where the origin itself was fetched, not a downstream copy>
retrieved: <YYYY-MM-DD>
retrievalStatus: <retrieved | could_not_retrieve>
opened: <full | part | no>
readFrom: <original | account | untraced>
status: <current | retracted | corrected>
correctedFormOf: <none | origin-id this origin is the corrected version of>
startingGrade: <re_testable | physical_documentary | contemporaneous_record | testimony | assertion>
reliability: <strong | mixed | unknown | poor | fabricator>
by: <none | source-id, a file in data/sources/>
channelData: <none | key for the underlying dataset>
channelMethod: <none | key for the method or model>
channelInstitution: <none | key for the producing institution>
channelMotive: <none | key for the interest it shares with other origins>
---

<!--
FILL-IN RULES
- One file per ORIGIN (where the evidence first entered the record), in data/origins/. Grade it
  once; every claim in the project that cites it reuses the grade. Check data/origins/ before
  adding one: the same source must never have two files.
- Only claim-INDEPENDENT facts go here. Claim-relative judgments (interested party, D3
  indirectness, diagnostic marks) go in the citing claim's Lines table and matrix.
- Everything below must be verified by fetching at evaluation time. Memory is not evidence. If you
  could not verify it, write "unverified" and grade accordingly.
- Never write a final grade: the engine computes it from startingGrade, the fired triggers, the
  verified upgrades, and the citing claim's interested-party and D3 entries.
- Tables whose header row matches the template exactly are READ BY THE TOOL. Keep the header and
  the row labels byte-for-byte; no `|` inside a cell.

FIELD NOTES
- opened: how much of the source itself was read here. full = all of it that bears on the claim; part = an
  abstract, an extract, one table, or someone's account of it; no = could_not_retrieve. If an answer rests on a
  source that was not read in full, the claim must say so in its section 10.
- readFrom: what was actually read. original = the source's own paper, page, photo or recording, or its own
  abstract; account = someone else's report of it, which names it; untraced = nobody has checked whether this is
  where it began. With `opened`, it sets the provenance rating on the site. It never changes an answer.
- retrievalStatus could_not_retrieve: graded as bare assertion whatever startingGrade says.
- status retracted: the line is removed (and a load-bearing retraction refutes). status corrected:
  this origin was superseded; cite the corrected one (whose correctedFormOf names this id). The
  tool refuses a claim that cites a corrected origin.
- startingGrade re_testable and physical_documentary are one engine grade (the top of the scale);
  write the one that is true, so a reader sees which.
- by: who is speaking, as a file in data/sources/ (source.template.md). Their track record sets how far their word
  counts, and `reliability` must match what it works out to. none = nobody has started a record for them.
- Channel keys: two origins sharing ANY non-none key fall into one cluster (protocol Step 4). Use
  the same key for the same dataset, method, institution or motive across the whole project, e.g.
  channelData: credit-suisse-gwr. One key per channel; if an origin rests on two datasets, key the
  one that carries the claim and say so under Provenance.
-->

## Provenance

**What it is:** <study / filing / dataset / recording / person's account / ...>
**Chain** (downstream source -> ... -> origin): <...>
**Status:** <retrievable | not retrievable (=> bare assertion) | retracted | corrected | mutated downstream>
**If mutated:** origin says "<...>", circulating version says "<...>". Band the origin version only.

## Warrant

**Why this starting grade:** <...>
**Dead-end derivative?** <no | yes -> graded as testimony (own work) / assertion (others' untraceable work)>

### Downgrade triggers

| Trigger | Fired | Mechanism |
|---|---|---|
| D1a comparison or control | <yes / no / n/a> | <the named mechanism by which the missing safeguard could produce the result if the claim were false; required when yes> |
| D1b blinded, automated or independent measurement | | |
| D1c selection method stated and non-arbitrary | | |
| D1d outcomes specified before results | | |
| D2 imprecision presented as precision | | |
| D4 internal inconsistency | | |

For D1c and D1d, "cannot determine" counts as missing. A trigger fires only with a named mechanism.
D3 indirectness is claim-relative: record it in the citing claim.

### Upgrades

| Upgrade | Verified | Where verified |
|---|---|---|
| independent replication | <yes / no> | <what and where; required when yes> |
| pre-registration | <yes / no> | <what and where; required when yes> |

Upgrades cannot lift a line above physical_documentary.

## Source reliability

Record the grade in `reliability`.

**Basis** (verified lookups only; domain-relevant where possible): <...>
**Intent evidence if fabricator:** <...>

## In plain words

Optional: delete this section and the site shows the source's web address instead. The picture is one
of photo, sum, satellite, report, check, laser or radio.

| Short name | Picture |
|---|---|
| <what a reader would call it, in two to four words> | <photo / sum / satellite / report / check / laser / radio> |
