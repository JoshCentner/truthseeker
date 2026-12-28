# The approaches

Five ways to lay out the same content. Each is one page that loads once; moving around only shows and
hides. All share `prototypes/claims.js`, so what differs is the design. Open any `.html` file in
`prototypes/` in a browser: they work offline.

## What every approach has to hold

| Thing | How often it is wanted | So it should be |
|---|---|---|
| Test your own claim (off), download, GitHub | Once | Seen first, small |
| Pick a claim | Always | One tap, type to filter |
| The answer and the main reason | Always | Seen without asking |
| Clues for, against, can't tell | Often | One tap |
| One clue in detail, and its source | Sometimes | Two taps |
| How it works | Once | One tap, never in the way |
| The full working | Rarely | A link to the existing claim page |

## A. Still water

**Idea.** A lake at dusk. The question sits in the sky, the answer in the water.
**Structure: three rooms.** Ask, Answers and How, in a bar under the thumb.
**Reveal.** Three buttons (against, for, can't tell) open their clues below.
**Bet.** Mood does the calming, familiar app navigation does the rest.
**Risk.** The picture is scenery. It says nothing about the claim.

```
Ask ── Answers ── How
          └ claim ── against | for | can't tell ── clue
```

## B. Stone garden

**Idea.** Raked sand. Claims are stones; open one and its clues are stones too, against on the left,
for on the right. A bigger stone is a stronger kind of clue. Copycats share one bed.
**Structure: a map.** You go into a claim and back out.
**Reveal.** Tap a stone and its story replaces the answer at the bottom.
**Bet.** The evidence itself is the picture.
**Risk.** A garden with 100 stones is gravel. Needs groups, or the search box carries it.

```
garden ── claim ── clue stone
   └ how it works
```

## C. The scales

**Idea.** Every claim is weighed on a balance you can see.
**Structure: a deck.** The site opens on a real answer. Swipe for the next.
**Reveal.** Tap a weight and a sheet slides up.
**Bet.** Everyone knows what scales mean, with no reading.
**Risk.** Scales say "winner". A contested claim with clues on one side only still tips.

```
[off box, picker] always on top
claim ⇄ claim ⇄ claim     (sheets: clue, how it works)
```

## D. One breath

**Idea.** One brush circle, one thought per screen, one colour per thought. The circle closes as you go.
**Structure: a story.** Claim, clues against, clues for, can't tell, answer. "How it works" is told the same way.
**Reveal.** Tap for the next screen.
**Bet.** The least on screen at once, and the reader follows the reasoning in order.
**Risk.** The answer comes last. People in a hurry leave before it.

```
home ── claim → against → for → can't tell → answer
  └ how it works → 1 → 2 → 3 → 4 → 5 → 6
```

## E. Ink and seal

**Idea.** White space, an ink landscape, and the answer stamped with a red seal.
**Structure: one sheet.** No navigation. The search box stays and the answer unfolds beneath it.
**Reveal.** Lines that open in place.
**Bet.** Calm by leaving things out.
**Risk.** It is still black text on white, which is the complaint.

```
one page: off box ── picker ── answer ── against | for | can't tell
```

## The current page

Kept in the judging as the baseline (`screens/current-*.jpg`): a form, a list and six
illustrated steps, down one long page.

## F. Stones on water (round 2)

**Idea.** The clues are the picture. Each is a stone on still water, against on the left, for on the
right, can't tell in the light between them. Copies of one source pile up on one spot, so a pile takes
one place, the same as a single stone. The water is always level.
**Structure: one place, two depths.** Home, then a claim. No tab bar.
**Reveal.** The answer and reason are there at once. Tap a stone and its story takes the reason's
place while the picture stays put. "How it works" is this same picture being built, step by step.
**Taken from** A (mood, big answer), B (tap a stone), C (sides), D (one thought at a time).
**Risk.** Beyond three spots a side it falls back to "2 more".

```
home ── claim ── stone (in place) ── source
  └ how it works: the same picture, built in six steps
```

### F: what opens when you pick a claim

Owner chose F on 2026-12-26. Every state below is a working page in `prototypes/f-stones-on-water.html`.

| Depth | Page | What it answers |
|---|---|---|
| Surface | The claim, the answer, the stones, the reason | Is it true, and why? |
| Tap a stone | Its story replaces the reason; the picture stays | What does this clue say? |
| Go deeper | One page that darkens as you scroll | |
| - 1 | What kind of clues are they? | How strong is each to begin with |
| - 2 | What else could explain it? | The likely mix-up behind the claim |
| - 3 | What could change this? | Clues still missing, drawn as empty stones |
| - 4 | A closer claim, the original record, suggest a fix | Where next |

**Rules of the picture**

- Floating stone: a clue that counts. Sunk stone: read, but too shaky. Dashed stone: could not be opened.
- Pile: copies that share a root. It counts once. Three stones are drawn at most; the label has the real number.
- An empty ripple means none found. The water never tilts, and every answer has the same sky.

`#sample-*` pages are invented, to test answers the records do not have yet (Established, Refuted,
Probable, clues both ways, 14 clues). They are labelled as made up and never appear in the picker.
The plain wording in `prototypes/deeper.js` is drawn from sections 6, 8, 10 and 11 of each record and
needs the owner's check.
