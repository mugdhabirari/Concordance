# Concordance

**Finds the test a cancer patient should have had by now, but hasn't.**

<p>
<picture>
  <source media="(max-width: 600px)" srcset="docs/idea-phone.svg">
  <img src="docs/idea.svg" width="840" alt="One invented patient. Should have by now: 6 gene tests, A to F. Has: 2 gene tests, A and B. Missing: 4 gene tests, C to F. The lab report says nothing found, but it only looked at 2 of the 6 genes.">
</picture>
</p>

## What it is

Doctors use tests to choose a cancer treatment. There are many tests, and the right ones change as the
illness changes. A test that was never done is easy to miss, because a patient's file only shows what
was done.

Concordance compares what a patient should have with what they have, and points to the gap. The doctor
decides what to do about it.

**[Try it with an invented patient](https://concordance-ten.vercel.app)**

## The logic

The doctor enters a few facts about the patient. Concordance then takes each test and asks four questions.

<p>
<picture>
  <source media="(max-width: 600px)" srcset="docs/logic-phone.svg">
  <img src="docs/logic.svg" width="840" alt="Should they have it by now? First: does this test fit this patient? If no, not needed. Second: could it still change the plan? If no, not needed. Do they have it? Third: is there a result? If no, missing, or waiting if it is ordered. Fourth: can we still rely on it? If no, repeat or finish. If yes to all four, done.">
</picture>
</p>

- **It never guesses.** If a fact is not in the file, it says "can't tell" and names what it needs.
- **No AI decides.** It follows fixed rules, and every test has a medical source behind it.
- **The questions never change.** Each cancer has its own list of tests, and the same four questions run on
  all of them.

---

[More detail](./docs/full-map.md): every test, the sources, the limits and how to run it.

Built by Mugdha Birari with [Claude Code](https://claude.com/claude-code). A learning project, not for real
patient care.
