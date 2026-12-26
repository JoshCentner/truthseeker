# UX judge rubric

Read by the `ux-judge` skill. Written and committed before any approach was drawn. The question it
answers: *would a stranger on a phone want to look at this, and leave understanding one claim?*

Grades are words, not numbers, for the same reason the engine's are: a 7.3 hides why.

- **Strong**: a stranger would remark on it
- **Good**: does the job, nothing in the way
- **Weak**: works, but costs the reader effort
- **Fail**: the reader is lost, bored or misled

## Step 1: cold read, before seeing this rubric's criteria

Looking only at the first screen, then only at the answer screen, write down:

1. What is this site for?
2. What can I do here? What can I not do, and why?
3. What is the answer for this claim, and what is the main reason?
4. How did it feel to look at: pull, neutral or work?

A wrong or missing answer is a finding, not a mistake by the reader.

## Step 2: gates (pass or fail, any fail must be fixed before the approach can win)

| Gate | Passes when |
|---|---|
| ORDER | First screen shows the greyed claim box and why it is off, download and GitHub links, and the claim picker; how it works is one tap or one scroll away, after those |
| WORDS | The answer is a word plus a reason. Nothing reads as a score, percentage or meter |
| MIRROR | For and against have equal size, prominence and wording. The picture does not declare a winner the band does not |
| PLAIN | No internal language in anything a visitor sees |
| PHONE | No sideways scroll at 390 and 320 px, no text under 13 px, tap targets at least 44 px, text contrast at least 4.5:1 |
| PRIVATE | Loads nothing from another site |

PHONE and PRIVATE come from `measure.cjs`, not from the judge's eye.

## Step 3: criteria (Strong, Good, Weak or Fail)

**CALM.** Is there one thing to look at? Space, few edges, slow or no motion.
Strong: the eye settles at once. Weak: tidy, but boxes compete. Fail: a form or a wall of text.

**PICTURE.** Does the picture carry meaning?
Strong: cover the words and you still get the gist. Weak: a pretty backdrop. Fail: no picture.

**FIVE SECONDS.** From the cold read: purpose, what I can do, what is switched off.
Strong: all three right. Weak: one missing. Fail: purpose missing.

**FIND.** Can I get to a claim I care about? Strong with 7 claims and still sensible with 100.
Weak: works for 7 only. Fail: the picker is hidden or confusing.

**ANSWER.** From the cold read: the right answer and the right reason, without opening anything.
Strong: both, and the reader could repeat it to a friend. Weak: the word but not the reason.
Fail: the wrong takeaway.

**REVEAL.** Does more appear when I ask, and only then?
Strong: each tap answers the question I had. Weak: detail shown too early, or buried.
Fail: dead end, or I lose my place.

**HONEST.** Does it say the examples were checked by hand, and avoid sounding surer than the
evidence? Strong: clear and unfussy. Weak: there but easy to miss. Fail: absent or overclaiming.

**HOLDS UP.** Will it survive a big claim made of parts, a claim with one source, one with twenty?
Strong: the picture still works. Weak: needs a special case. Fail: breaks.

## Step 4: verdict

- One line per criterion: grade, what on the screen earned it, and one fix for anything Weak or Fail.
- Rank all the approaches. CALM, PICTURE and ANSWER break ties, in that order, because they are what the owner
  asked for and what is being tested.
- Say what to steal from each approach that did not win.
- If nothing is good enough, say so. "Best of a weak field" is an acceptable result.

## Rules

- The judge runs on a different model from the designer, and does not know which one the designer
  prefers.
- Order of viewing is shuffled and noted.
- Judge the screens, not the intentions. The approach notes are not shown to the judge.
- Never propose reversing a standing decision in `brief.md`.
- A judge is not a reader. A win here earns a test with real people; it does not replace one.
