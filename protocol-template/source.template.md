---
templateVersion: 0.7.0
claimKind: source
id: <source-id: short kebab-case; file name = <id>.md>
name: <the person or organisation, as a reader would know them>
---

<!--
One file per person or organisation, in data/sources/. It is the track record that trust is worked out from
(ADR 0006). An origin names it in `by`. Nobody writes a grade here: src-data/track-record.ts works it out.

Kind is one of:
- held up: something it said was checked and turned out right.
- corrected: it got something wrong and put it right itself.
- not corrected: it got something wrong and left it standing.
- lied: it was shown to have said something it knew was false, or to have made it up.

Claim is the id of a claim in data/claims/ that checks this finding, or none. Praise and blame need the same proof:
held up, not corrected and lied count only when that claim comes out Established or Probable. Until then the
finding is shown as reported and changes nothing. corrected needs no claim, because the source said it itself.
One row per event. Two reports of one lie are one row. Public figures and organisations only (Principle VI).
-->

## Findings

| Date | What happened | Kind | Claim | Proof |
|---|---|---|---|---|
| <YYYY-MM-DD> | <one plain sentence> | <held up / corrected / not corrected / lied> | <claim-id / none> | <https address> |

## Notes

<what was and was not looked through>
