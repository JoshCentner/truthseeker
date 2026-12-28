# Round 2

- **Judge:** Claude Sonnet, a fresh agent, not told that F was new. **Designer:** Claude Opus 5.6.
- **Judged:** commit 0637796, approaches B, F, A and D.
- **Viewing order (shuffled):** B, F, A, D.
- The judge's reply is below, unedited. It is an AI judge, not a reader.

---

## Cold read

Viewing order: b, f, a, d. Home and claim screens were judged before I opened the brief or rubric.

| | Purpose | Can / cannot | Answer and reason | Feel |
|---|---|---|---|---|
| b | Check if things are true, via stones? | Pick a claim. Own claims off, "need your own copy" (of what?) | Doubtful: astronaut needed a lens, eyes would need to be 8x sharper | Work. Grey, striped, flat |
| f | Check if something is true, with clues both ways | Pick one. Own claims need it run on your computer (clearest) | Doubtful, same reason | Pull |
| a | Check if something is true | Pick one. Own claims off | Doubtful, same reason. "2 / 0 / 2" looks like a score | Pull at home, neutral on claim |
| d | "Is it true?" | Pick one. Own claims off | Doubtful, same reason, but only after four taps | Pull, then work |

## Gates

| Approach | ORDER | WORDS | MIRROR | PLAIN | PHONE | PRIVATE |
|---|---|---|---|---|---|---|
| b | pass | pass | FAIL | pass | pass | pass |
| f | pass | pass | pass, narrowly | pass | pass | pass |
| a | pass | FAIL | FAIL | pass | pass | pass |
| d | FAIL | pass | pass on what is shown | pass | pass | pass |

- **b MIRROR:** on "Contested", two separate stones sit under For and nothing sits anywhere else. Cover the words and it says "yes, twice". The capsule round them explains nothing.
- **a WORDS and MIRROR:** big count tiles are a scoreboard. "0 Against, 2 For" beside "Contested" declares For the winner.
- **d ORDER:** "How it works" sits above the claim box, the first link you meet.
- **Limits:** contrast is unmeasured, judged by eye. 320 px was not measured for parts or how screens. d's two-for and parts shots show only the opening card, so their answer pictures are unjudged.

## Grades

| | CALM | PICTURE | FIVE SECONDS | FIND | ANSWER | REVEAL | HONEST | HOLDS UP |
|---|---|---|---|---|---|---|---|---|
| b | Weak | Weak | Good | Good | Good | Good | Good | Weak |
| f | Good | Good | Strong | Good | Strong | Good | Weak | Weak |
| a | Good | Weak | Good | Good | Weak | Weak | Good | Weak |
| d | Strong | Weak | Good | Good | Weak | Weak | Good | Weak |

## Critique

**f-stones-on-water**

Best: claim, word, clues by side and reason on one screen. "None found" and the dashed unopened paper are honest and readable. "2 reports, same data" stacked is the best idea in the set.

Worst: the picture only works with its labels, and the stones are identical blobs.

- HONEST fix: move "An example, checked by hand" directly under the reason. It is stranded at the bottom.
- HOLDS UP fix: beyond three clues per column, collapse to one pile per side with "show all". Twenty sources would bury the reason.

Every other flaw I can see:
1. On "Contested", the only stones are under For, so a glance still says yes. Draw the shared-data pile as visibly shaky or hollow.
2. The home cairn is a stack of three, which later means "copies of one source".
3. "Test your own claim" looks like a live field, not greyed out.
4. The search result covers the reason it is off, cutting "your computer" in half.
5. The full list clips "Richest vs poorest half, 2026" with no scroll cue.
6. Three near-identical "80 / 8 people" entries are baffling. Titles are fragments, not claims.
7. Nothing says the stones can be tapped.
8. The dish icon reads as wifi, the padlock as "paywalled".
9. In How, a tick sits in the Against column and reads as "correct".
10. How takes six taps. Slide 1 has no picture, "Weigh each one" shows no weighing, "Ten copies" shows three.
11. On the last How slide the highlight box cuts into its label.
12. The light beam spotlights "Can't tell" for no reason.
13. The same sunset eats a third of every claim screen, with dead space below the reason.
14. "eyes." wraps alone in the claim.
15. "Contested" is hard for a 10-year-old, and with nothing Against, "by whom?" The "same set of estimates" reason drops the concrete 62 to 9 jump that b and a show.

**b-stone-garden**

Best: "checked by hand. Tap a stone" sits right under the answer.

Worst: stripes, rings and grey make it look like a worksheet. Empty columns look unloaded.

- CALM fix: remove the stripes and the extra rings.
- PICTURE fix: add "None found", merge same-source stones into one pile, give each clue an icon. A selected Against stone also turns green, which reads as "good".
- HOLDS UP fix: collapse piles. Also, home shows only three stones with no sense there are more.

**d-one-breath**

Best: the quietest home, and "Clues for it? None found." gets a whole screen.

Worst: it withholds the answer. A bus reader leaves before card five.

- PICTURE fix: make the ring or icons show the sides. As it is, it is wallpaper, and nearly closed on "Doubtful" it can pass for an 85% dial.
- ANSWER and REVEAL fix: answer and reason on card one, clues after.
- HOLDS UP fix: one clue per line, detail on tap. Twenty centred paragraphs would be a wall.

Also, the search result covers the off reason, and five background colours look like they mean something.

**a-still-water**

Best: a lovely home and a very large answer word.

Worst: the landscape says nothing, and the only "evidence picture" is a scoreboard.

- PICTURE fix: replace the lower scenery with the clues themselves.
- ANSWER fix: drop the numerals, label the shared source.
- REVEAL fix: tapped detail is cut off behind the tab bar. Scroll it into view.
- HOLDS UP fix: named piles, not counts.

Reflection lines also run through "Contested" and "Doubtful", and search covers Download and GitHub.

## Ranking

1. f-stones-on-water
2. b-stone-garden
3. d-one-breath
4. a-still-water

Steal: b's honesty line placement and tap hint, d's sparse home and explicit "Clues for it?", a's large answer type on a dark ground.

## Is the first one ready for real readers?

**No.** It is clearly the best and close enough to build on, but first:
1. Make the "Contested" picture stop looking like a yes.
2. Make the disabled box look disabled.
3. Fix the covered text and clipped list.
4. Add a tap cue and move the "checked by hand" line up.
5. Remove the tick from the Against column.

Then test it on a few real people, including a child, with the Contested claim. These are still screenshots, so motion and tap behaviour are untested.

---

# The designer's answer

**Result: F is the one to build on.** Fixes made after judging, **not judged again**:

| Point | Answer |
|---|---|
| Contested looks like a yes | Done. Clues the engine could not count as support sink below the surface, on either side, labelled "too shaky" |
| The off box looks live | Done. Dashed outline, padlock, faded text |
| The list covers the off reason, clips, and has fragment titles | Done. Whole claims in the list; the text behind it hides while it is open |
| No tap cue, honesty line stranded | Done. Both sit under the reason |
| Tick in the Against column | Done. Now a magnifying glass |
| Cairn on the home page means "copies" elsewhere | Done. Three separate stones |
| Dish and padlock icons | Done. A satellite, and a page with a cross |
| Light beam on Can't tell | Done. Home only |
| How it works: no picture on step 1, "ten copies" shows three | Done |
| Twenty sources | Open. It shows two spots a side, then "3 more". Untested, as no record has that many |
| The sunset takes a third of the screen | Declined for now. It carries the claim and the answer, and it is the calm |
| "Contested" is a hard word | Open, for the owner. The band names are the method's |
