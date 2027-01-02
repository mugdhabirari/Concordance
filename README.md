# Concordance

**Finds the molecular test a cancer patient should have had by now, but hasn't.**

<p>
<picture>
  <source media="(max-width: 600px)" srcset="docs/idea-phone.svg">
  <img src="docs/idea.svg" width="840" alt="One invented patient with lung cancer that has spread, not treated yet. Should have by now: 11 results. Has: 3 results, EGFR, ALK and PD-L1. Missing: 8 results, ROS1, BRAF, KRAS, NTRK, MET, RET, HER2 and NRG1. The gene report says nothing found, but it looked at only 2 of the 10 genes.">
</picture>
</p>

A missing test is easy to overlook, because nothing in the file says it is missing. Among 3,474 US
patients with metastatic lung cancer, 90% had at least one key test, but only 46% had all five
([Robert 2022](https://doi.org/10.1016/j.lungcan.2022.03.004), patients from 2018 to 2020).

Concordance points to the gap. The oncologist decides what to do.

**[Try it with an invented patient](https://concordance-ten.vercel.app)**

## The logic

The doctor enters which cancer it is and where the patient is now. That picks the tests that matter at
this point. Each one then goes through four checks.

<p>
<picture>
  <source media="(max-width: 600px)" srcset="docs/logic-phone.svg">
  <img src="docs/logic.svg" width="840" alt="Should they have it by now? First: does this test fit this patient? If no, not needed. Second: could it still change the plan? If no, not needed. Do they have it? Third: is there a result? If no, missing, or waiting if it is ordered. Fourth: can we still rely on it? If no, repeat or finish. If yes to all four, done.">
</picture>
</p>

- **It never guesses.** If a fact is not in the file, it says "can't tell" and names what it needs.
- **No AI decides.** The same patient on the same day always gets the same answer.
- **Every test has a source.** Each one links to where it comes from.

## Look closer

| To see | Open |
|---|---|
| Every stage and every test, on one map | [The full map](./docs/full-map.md) |
| The medicine | [Breast tests](./src/cancers/breast/testTable.js), [lung tests](./src/cancers/lung/testTable.js) |
| The four checks in code | [checker.js](./src/engine/checker.js) |
| The sources | [Evidence folder](./files/evidence), [open questions](./files/evidence/review_log.md) |

## Where it stands

It covers breast cancer and non-small cell lung cancer. It is an educational concept, **not for patient
care**, and no oncologist has reviewed it yet. [What is not done](./docs/full-map.md#what-is-not-done)
lists the limits.

<details>
<summary>Run it on your computer</summary>

Needs Node 20.19+ or 22.12+.

```bash
npm install
npm run dev       # opens the app at http://localhost:5173/
npm test          # runs every test
npm run map       # redraws the pictures after the logic changes
```

</details>

Built by Mugdha Birari with [Claude Code](https://claude.com/claude-code).
