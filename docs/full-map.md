# The full map

Every stage and every test in Concordance, with the real medical names. The short version, with none of
them, is on the [front page](../README.md). Two cancers are built so far: breast cancer and non-small cell
lung cancer.

<p>
<picture>
  <source media="(max-width: 600px)" srcset="map-phone.svg">
  <img src="map.svg" width="840" alt="A breast line and a lung line each pass six stops for where the patient is now, with the tests to have at each stop. Both lines then pass the same four checks. The same content is written out below.">
</picture>
</p>

## How to read it

- **Each line is a cancer.** Nothing medical is shared between them, because one word can mean different
  things. HER2 sets the type of a breast cancer, but in lung it is one of ten genes to look for.
- **Each stop is where the patient is now.** The tests under it are the ones to have by then. Grey words
  say who a test is for. Some tests have further conditions, such as stage or age, which are in the test
  tables for [breast](../src/cancers/breast/testTable.js) and [lung](../src/cancers/lung/testTable.js).
- **The pictures are drawn from the code** by [`scripts/make-map.mjs`](../scripts/make-map.mjs). A test
  fails if they stop matching the logic.

## The same map as text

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

## Why it matters

Among 3,474 US patients with metastatic lung cancer, 90% had at least one of five key tests, but only 46%
had all five ([Robert 2022](https://doi.org/10.1016/j.lungcan.2022.03.004), patients from 2018 to 2020).

The patient on the front page is a simple version of one of the app's examples: a lung cancer report that
says "nothing found" but looked at 2 of the 10 genes.

## When a guideline changes

One row of a table changes, and the checks stay the same. In September 2026 the FDA approved camizestrant
for ESR1 mutations found during first treatment. One added row turns "nothing missing" into "repeat ESR1"
for a patient already in the system, and a test in this repo proves it.

## Where the evidence comes from

Every test links to a rule, the rule to claims, and each claim to a source with its page or section. The
registry holds 39 sources, and the map counts the ones in use today. Each record says what was actually
read: several guidelines were read only as abstracts, patient versions or summaries.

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

## Run it on your computer

Needs Node 20.19+ or 22.12+.

```bash
npm install
npm run dev       # opens the app at http://localhost:5173/
npm test          # runs every test
npm run map       # redraws the pictures after the logic changes
```

## Where things live

| Part | Folder |
|---|---|
| One folder per cancer: questions, stages, test table | [`src/cancers`](../src/cancers) |
| The four checks, which name no cancer, gene or test | [`src/engine`](../src/engine) |
| The app's form and results, with no medical logic | [`src/components`](../src/components) |
| Sources, claims, rules and the review log | [`files/evidence`](../files/evidence) |
| The task-by-task history | [`BUILD_LOG.md`](../BUILD_LOG.md) |
