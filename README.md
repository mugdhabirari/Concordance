# Concordance

Which molecular test results should a breast or lung cancer patient have by now, and which are
missing? This page is the map of how Concordance decides.
**[Try the app](https://concordance-ten.vercel.app)** with an invented patient.

> **Educational concept, not for patient care.** No oncologist has reviewed it yet.

<picture>
  <source media="(max-width: 600px)" srcset="docs/map-phone.svg">
  <img src="docs/map.svg" width="840" alt="Map of the logic. A breast line and a lung line each pass six stops for where the patient is now, with the tests to have at each stop. Both lines then pass the same four checks, and every test ends in one answer: done, missing, waiting, repeat or finish, not needed, or can't tell. The same content is written out at the end of this page.">
</picture>

## How to read it

- **Each line is a cancer.** Nothing medical is shared between them, because one word can mean
  different things. HER2 sets the type of a breast cancer, but in lung it is one of ten genes to
  look for.
- **Each stop is where the patient is now.** The tests under it are the ones to have by then. Grey
  words say who a test is for. Some tests have further conditions, such as stage or age, which are in
  the tables linked below.
- **Every test at that stop goes through the same four checks** and ends in one plain answer.
  Several tests can be open at once.
- **The map is drawn from the code.** A test fails if the picture and the logic stop matching.

## What is where

| On the map | In this repo |
|---|---|
| Breast line | [`src/cancers/breast`](./src/cancers/breast): [the stops](./src/cancers/breast/tree.js), [the test table](./src/cancers/breast/testTable.js) |
| Lung line | [`src/cancers/lung`](./src/cancers/lung): [the stops](./src/cancers/lung/tree.js), [the test table](./src/cancers/lung/testTable.js) |
| The four checks | [`src/engine/checker.js`](./src/engine/checker.js), which names no cancer, gene or test |
| Sources | [`files/evidence`](./files/evidence): [sources](./files/evidence/sources.json), [claims](./files/evidence/claims.json), [rules](./files/evidence/rules.json), [review log](./files/evidence/review_log.md) |
| The app's form and results | [`src/components`](./src/components), with no medical logic in it |
| The map itself | [`scripts/make-map.mjs`](./scripts/make-map.mjs) |

## Why it exists

An oncologist keeps track of many tests, each with its own rules, guidelines and timing, and the
guidelines do not always agree. A missed test is a treatment option nobody gets to consider.

Concordance only checks what is missing. It never recommends a treatment.

- **Usefulness first.** It never asks for a test that cannot change the plan.
- **No guessing.** A blank answer is never read as "no". It says what is needed instead.
- **Disagreement stays visible.** Where ASCO, NCCN or NICE differ, each position is shown.
- **No AI in the decision.** The same patient on the same date always gets the same answer.

**When a guideline changes, one row changes.** In September 2026 the FDA approved camizestrant for
ESR1 mutations found during first treatment. One added row turns "nothing missing" into "repeat
ESR1" for a patient already in the system, and a test in this repo proves it.

## Evidence you can check

Every test links to a rule, the rule to claims, and each claim to a source with its page or section.
The registry holds **39 sources**, and the map counts the ones in use today. Each record says what was
actually read: several guidelines were read only as abstracts, patient versions or summaries. The
open questions are in the [review log](./files/evidence/review_log.md).

Checking a source is not clinical validation. The registry is marked
`PROTOTYPE_NOT_CLINICALLY_VALIDATED`.

## What is not done

No oncologist has reviewed either test table. Until one has, this is a design to
test on invented patients.

- **Not covered yet, and the app says so:** non-invasive cancer (DCIS), cancer
  that came back only in the breast or nearby nodes, and recurrence scores in
  locally advanced cancer. In lung: small cell lung cancer.
- **Not in the table yet:** Ki-67, PALB2 and other inherited genes, retesting
  when cancer remains after treatment given before surgery, and drug-safety
  tests.
- **Design choice without a guideline behind it:** once one gene change is found in
  lung cancer, the remaining genes are not chased. In one study 24 of 466 tumours
  with a change had two.
- **Placeholder:** ESR1 is flagged for repeat after 3 months, from how often the
  trial tested. No guideline states an interval.
- **Left out of this version:** the combined order list by sample, tissue
  shortage warnings and turnaround-time warnings that the D1–D7 version had.

## Run it

Needs Node 20.19+ or 22.12+.

```bash
npm install
npm run dev       # opens the app at http://localhost:5173/
npm test          # runs every test
npm run map       # redraws the map after the logic changes
```

The tests cover the limits of every row. They also run 1,500 made-up patients per cancer with each
answer blanked in turn, to prove that a gap in the record never looks like good news.

The task-by-task history is in [`BUILD_LOG.md`](./BUILD_LOG.md).

<details>
<summary><strong>The map as text</strong></summary>

**Breast cancer**

| Where the patient is | Tests checked |
|---|---|
| New diagnosis | ER, PR and HER2 · inherited BRCA1/2 |
| After surgery | ER, PR and HER2 · inherited BRCA1/2 · recurrence score |
| About 5 years into hormone therapy | Breast Cancer Index |
| Metastatic, starting treatment | ER, PR and HER2 on the new tumour · inherited BRCA1/2 · PD-L1 · PIK3CA, AKT1 and PTEN · broad DNA panel |
| Metastatic, on first treatment | ESR1 in blood · inherited BRCA1/2 · broad DNA panel |
| Metastatic, progressed | ESR1 in blood · PIK3CA, AKT1 and PTEN · HER2-low · inherited BRCA1/2 · broad DNA panel |

**Lung cancer** (non-small cell)

| Where the patient is | Tests checked |
|---|---|
| Can be removed by surgery, stage IB to IIIB | EGFR, ALK and RET · PD-L1 |
| Stage III, cannot be removed | EGFR |
| Metastatic, starting treatment | Ten-gene panel · PD-L1 |
| Metastatic, on treatment | Ten-gene panel, if it was never finished |
| Progressed on a targeted drug | Gene test again · new biopsy · MET protein · HER2 protein |
| Progressed after chemotherapy or immunotherapy | Ten-gene panel, if never finished · MET protein · HER2 protein · PD-L1 |

**Four checks on every test**

1. Does the test apply to this patient? If not: not needed.
2. Could it still change a decision? If not: not needed.
3. Is there a result? If not: missing. If ordered: waiting.
4. Can that result still be relied on? If not: repeat or finish. If yes: done.

A blank answer at any check gives "can't tell", with the name of what is needed.

</details>

---

Built with [Claude Code](https://claude.com/claude-code). Vite, React 19 and Vitest. The test tables are
dated snapshots, not living data.
