# Concordance

**Molecular test completeness at the point of order.** A clinical decision-support
concept for molecular test ordering in breast and lung cancer.

> **The question it answers:** for every test that matters, should this patient
> have this result by now, and do they?

> ⚠️ **Educational concept — not a clinical tool, not for use in patient care.**
> Guideline- and label-level summary, point-in-time snapshot. Verify against
> current NCCN / ASCO / ESMO / NICE guidance. Defer to a qualified clinician.

---

## The problem

When a breast cancer patient walks into clinic, the oncologist is keeping track
of up to nine kinds of test: receptors, recurrence scores, inherited BRCA,
HER2-low, PD-L1, ESR1, PIK3CA and more. Each has its own rules, its own
guidelines and its own timing.
And the guidelines don't always agree: ASCO and NICE reach different conclusions
from similar evidence, especially in node-positive disease. The test makers'
claims and the neutral evidence don't always match either.

A missed test isn't a paperwork problem. It's a treatment option nobody gets to
consider.

## How it thinks

Concordance is a completeness check, not a recommender. It doesn't tell the
oncologist what to do — it makes sure nothing gets forgotten, and it shows its
work. Five ideas shape every design decision:

1. **Usefulness before eligibility.** The first question is always "would this
   test change management?" — before checking whether the patient qualifies.
   Concordance never asks for a test that can't change the plan.
2. **Never guesses.** Every field can be `Unknown`, and unknown is a first-class
   value. If a rule needs a field that isn't known, it says so and names the
   field. No defaults, no inference from age or comorbidity, no silent
   assumptions.
3. **Shows disagreement instead of resolving it.** ASCO and NICE positions are
   displayed side by side; company claims are visually distinct from guideline
   positions. When the evidence is genuinely contested, the honest answer is to
   surface the disagreement.
4. **Every test traces to a source.** A test is in the table only if the FDA
   lists it or a guideline recommends it. Each one links through a claim to a
   registered source, one click away in the app.
5. **Additive only.** It surfaces pending decisions and unordered tests. It
   never argues against a test already ordered and never issues a treatment
   directive.

The engine is **deterministic, with no LLM in the decision path**: the same
patient and the same evaluation date always produce the same result. It performs
no I/O, no network request, no model call — pure rules, fully testable.

---

## What it does

**A tree** works out where the patient is and which type of cancer it is. That
picks the rows of **a test table**. Then **four checks** run on every row:

1. Does the test apply to this patient?
2. Could the result still change a decision?
3. Is there a result?
4. Can that result still be relied on?

Each test ends in one plain answer: done, missing, repeat, waiting, not needed,
or can't tell (with the name of the missing fact). Several tests can be open at
once.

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

Lung is checked **gene by gene**. A report that covers only EGFR and ALK is on
file but not finished, and the result names the genes still missing.

**The medicine is data, not code.** All of it sits in one table per cancer:
[breast](./src/cancers/breast/testTable.js) and
[lung](./src/cancers/lung/testTable.js). When a guideline
changes, a row changes and the engine doesn't. Example: in September 2026 the
FDA approved camizestrant for ESR1 mutations found during first treatment. One
added row turns "nothing missing" into "repeat ESR1" for a patient already in
the system, and a test in this repo proves it.

**Cancers are kept apart.** The form asks which cancer first. Each cancer has its
own questions, tree and test table, and every patient and result carries its name,
because the same test can mean different things in different cancers. HER2 sets the
type of a breast cancer, but in lung it is one of ten genes to look for. Choosing a
cancer without a table gives "not covered", never an all-clear.

The app ships with ten invented patients, saves patients in the browser, and
prints.

---

## Evidence you can check

The evidence registry (`files/evidence/`) holds **39 sources**: NCCN, ASCO,
ESMO and NICE guidelines, the FDA companion diagnostic list and approvals, and
the landmark trials. Each carries its URL or DOI, the date it was checked, and
what was actually read. Several guidelines were read only as abstracts or
patient versions, and their records say so.

New evidence is handled the same way the rest of the app thinks — out in the
open, not silently. When the OPTIMA trial (ASCO 2026, N=4,429) produced the
first prospective phase III evidence that Prosigna can guide chemotherapy
decisions, it challenged two existing positions in the knowledge base. Rather
than quietly rewriting them, the trial was recorded as a new source and both
claims were flagged for review with a due date. The reasoning is recorded in
[`files/evidence/review_log.md`](./files/evidence/review_log.md), along with
the open items found during verification.

Source verification is not clinical validation: the snapshot review status
remains `PROTOTYPE_NOT_CLINICALLY_VALIDATED`.

---

## Running

Requires Node 20.19+ / 22.12+ (Vite 8; developed on Node 24).

```bash
npm install       # first time only
npm run dev       # Vite dev server with HMR → http://localhost:5173/
```

The app opens on the intake form. Try one of the invented patients, or fill in
your own: the form only asks what that patient's tests need. Press **Check
tests** to see the answer.

```bash
npm run build     # production build
npm run preview   # preview the production build
npm test          # run the unit tests once (vitest)
npm run coverage  # tests with coverage report
```

---

## Tests

Vitest covers every row's boundaries, and two checks worth knowing about:

- 1,500 made-up patients per cancer are run with each answer blanked in turn. No open test
  may disappear, and the headline may never read as all clear.
- Whatever the checker still needs, the form must be asking for, and a question
  the form hides may never change the answer.

Run `npm test` for the current count.

---

## Project layout

```text
src/
  cancers/                one folder per cancer, nothing medical shared
    breast/, lung/        its questions, tree, test table and examples
  engine/                 shared engine (no React, no I/O), names no cancer or test
    checker.js            the same four checks on every row
    history.js            reads a test's state from the patient record
    evaluate.js           evaluateSession(), the entry point
  data/                   patient model, form flow, examples, evidence loaders
  components/             form and results screen (no clinical logic)

files/
  evidence/               sources, claims, rules, tests, snapshot, review log
  recurrence_assays_kb.json, breast_cancer_kb.json   reference facts
  concordance_decision_logic_v2.md   superseded D1–D7 specification (history)
```

---

## What's deliberately not done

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

See [`BUILD_LOG.md`](./BUILD_LOG.md) for the full task-by-task log, every
judgment call, and the complete list of what to verify.

---

Built with [Claude Code](https://claude.com/claude-code). Vite + React 19, no UI
framework, Vitest for tests. Knowledge bases are dated, point-in-time
snapshots, not living data.
