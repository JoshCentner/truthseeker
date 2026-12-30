# ADR 0005: Three ratings for a source, none for an answer

**Status:** built on the owner's request of 2026-12-30. The rating rules below await his review.
**Touches:** Principle I (no numeric score on a verdict). Not the engine: no rating is read by it.

## Why

A visitor opening "Look for sources" saw "4 sources." and nothing else. The owner asked for each source's summary, a link,
and scores for trust, warrant and provenance.

## Decision

`src-data/ratings.ts` works out three ratings, each out of 3, from fields already in the record.

| Rating | 3 | 2 | 1 | 0 |
|---|---|---|---|---|
| Provenance | the original, read in full | the original, read in part | someone else's account, or not traced | could not be opened |
| Warrant (the engine's final grade) | anyone can redo it, a photo, or a physical record | written down at the time | someone's account | a bare say-so, or withdrawn |
| Trust ([ADR 0006](0006-track-records.md)) | keeps being right | makes mistakes, fixes them | has misled people | can't be relied on, or withdrawn |

- **Never added up, never on an answer.** Principle I forbids a score on a verdict, and a total would be read as one. A test checks this.
- **Provenance is a level, not a likelihood.** The owner described it as a likelihood. Nobody has measured how often a source like
  this is the original, so a percentage would be invented.
- **One new field, `readFrom`:** `original`, `account` or `untraced`. `TEMPLATE_VERSION` is 0.7.0. A saved pipeline run writes `untraced`.

## Limits

- Most sources have no trust level, because nobody has looked up their track record. The card says so and shows no score, not a zero.
- "Has a stake" does not say what the stake is. The reason is in the claim's prose, where no program reads it.
- The 37 `readFrom` values were filled in from each record's own "Chain" line. They are content, for the owner to check.
