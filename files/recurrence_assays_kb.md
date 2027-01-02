# Breast Cancer Recurrence Assays — Knowledge Base

**Category:** Genomic recurrence-risk assays (early-stage HR+/HER2−, adjuvant-chemo decision)
**Snapshot:** July 2026 · **Review cadence:** quarterly
**Primary tests:** Oncotype DX · Prosigna · MammaPrint (+ lighter entries for EndoPredict, Breast Cancer Index)

> Reference/educational use — not a clinical tool. Company claims are labeled as claims, not neutral fact. Some numeric cutoffs come from package inserts not fetched here and are marked "verify."

**Sources:** S1 Prosigna site · S2 Exact Sciences/Oncotype provider pages · S3 Agendia/MammaPrint site + Landmark Trials · S4 ASCO 2022 Guideline (JCO) · S5 NICE DG58 (→HTG719, 2024) · S6 systematic review, GEP tests in node-positive disease (2024).

---

## The one concept that organizes everything: prognostic vs. predictive

- **Prognostic** = how likely the cancer is to come back (risk), independent of treatment.
- **Predictive** = whether chemotherapy specifically will change the outcome.

**The neutral verdict** (where ASCO, NICE, and the systematic review agree): *all* of these assays are prognostic. **Only Oncotype DX** has predictive evidence for chemo benefit — and even that, NICE rates as **uncertain**, while Exact Sciences markets it as definitive level-1 evidence. That gap between company claim and neutral verdict is the single most important honest point to carry into any comparison.

---

## Eligibility gates — the layer *before* fit

A test can be a perfect conceptual fit and still be **un-orderable** because a prerequisite isn't met. Eligibility (can this be ordered at all?) comes *before* appropriateness (is it the right choice?). The tool should say "not eligible (reason)" distinctly from "weaker fit." Gates are test- and tumor-specific.

**Category gates — true for all these recurrence assays:**
- Established **invasive breast cancer** diagnosis (pathology confirmed) — you can't risk-stratify a cancer not yet diagnosed.
- **HR-positive** (ER+ and/or PR+).
- **HER2-negative.**
- **Early-stage** (roughly Stage I–II; node limits are test-specific).
- Ordered **before adjuvant systemic therapy** (treatment-naïve for the chemo decision); prior neoadjuvant chemo generally makes chemo-decision assays inapplicable.

**Test-specific gates worth flagging:**
- **Prosigna** — **postmenopausal only** (a hard gate, not just a fit preference); treatment-naïve.
- **MammaPrint** — FDA use is node-negative, ≤5cm; best applied before systemic treatment (validated on untreated patients).
- **Oncotype DX** — invasive disease only; DCIS uses the *separate* DCIS Score product.
- **Breast Cancer Index — the exception that proves the rule:** it requires the **opposite** treatment gate — the patient must have *already completed ~5 years of endocrine therapy*, because it guides the extended-endocrine decision, not the upfront chemo decision. Gates can be test-specific to the point of being opposite — which is exactly why eligibility must be modeled per test.

---

## Two hard stops (both guidelines)

- **Not for HER2+ or triple-negative disease** — these assays are HR+/HER2− only.
- **Not for 4+ positive nodes** — no supporting evidence.

---

## The guideline disagreement (this is a feature, not a problem)

ASCO and NICE reach *different* conclusions from similar evidence, especially in node-positive disease. A neutral tool should surface the disagreement rather than fake a single right answer.

**ASCO 2022 — by menopausal × nodal status:**

| | Node-negative | 1–3 positive nodes |
|---|---|---|
| **Postmenopausal / >50** | Oncotype, MammaPrint, Prosigna, EndoPredict, BCI all usable | Oncotype, MammaPrint, EndoPredict recommended; **Prosigna "inconclusive"** |
| **Premenopausal / ≤50** | **Only Oncotype** | **No test** (chemo benefits regardless of score) |

**NICE HTG719 (replaced DG34 and DG58):**
- **Node-negative:** Oncotype, Prosigna, EndoPredict are options *only if intermediate risk* (by Predict or Nottingham Prognostic Index) and data is shared; **MammaPrint not recommended** for node-negative.
- **1–3 nodes:** after menopause, EndoPredict, Oncotype DX and Prosigna are options; before menopause none of them is. **MammaPrint not recommended.** (Corrected 2026-12-31: this line previously said Prosigna was not recommended.)

**A striking NICE number (with its mandatory caveat):** NICE's economic model estimated Oncotype would mean ~594 fewer women having chemo per 1,000 tested, vs ~40 for EndoPredict or Prosigna — **but NICE explicitly said there wasn't enough head-to-head evidence to compare the tests directly.** Never cite the number without the caveat.

---

## The three primary tests, side by side

| | **Oncotype DX** | **Prosigna** | **MammaPrint** |
|---|---|---|---|
| **Company** | Genomic Health / Exact Sciences (now Abbott) | Veracyte (NanoString nCounter) | Agendia |
| **Genes / method** | 21-gene, RT-PCR | PAM50 50-gene, nCounter | 70-gene, microarray/NGS |
| **Gene selection** | curated panel | intrinsic-subtype based | genome-wide, unbiased |
| **Score** | Recurrence Score 0–100 | ROR score | Index −1 to +1 |
| **Risk bands** | 3 → later 2 | 3 (low/int/high) | 2 (high/low) + UltraLow subset |
| **Also reports** | ER/PR/HER2 | Intrinsic subtype | (BluePrint adds subtyping) |
| **Regulatory** | LDT, **not** FDA-cleared | CE-marked | **FDA-cleared** + CE-marked |
| **Population** | HR+/HER2−, node-neg & 1–3 | **postmenopausal only** | node-neg (FDA) → 1–3 (CE); any ER/HER2 (CE) |
| **Prognostic/predictive** | claims both (predictive "uncertain" per NICE) | prognostic only | prognostic (label); pushing predictive |
| **Turnaround** | ~2 weeks | (not stated) | ~6 business days |
| **Signature trials** | TAILORx, RxPONDER, SEER | TransATAC, ABCSG-8 | MINDACT, STO-3, NBRST, B-42, IMPACt |

### Oncotype DX — detail
21-gene RT-PCR; reports Recurrence Score 0–100 plus underlying ER/PR/HER2. It's a **lab-developed test, not FDA-cleared**. Its evidence base is the strongest and most *prospective*: **TAILORx** (>10,000 node-negative), **RxPONDER** (>5,000 node-positive — the trial that extended it into 1–3 node disease, showing most *postmenopausal* N1 patients can safely omit chemo), and **SEER** (>6,000, mortality prognostication). The **RSClin** tool blends the score with clinicopathologic features for individualized estimates. Highest guideline standing of the three. Separate **DCIS Score** product exists for non-invasive disease.

### Prosigna — detail
PAM50-based 50-gene signature on the NanoString nCounter; reports an **ROR score**, a 3-band risk group, *and* the intrinsic molecular subtype (Luminal A/B, HER2-enriched, Basal-like) — the only one of the three that does this. **Postmenopausal by design.** Validated via **TransATAC** and **ABCSG-8**. Consistently positions itself as **prognostic only** — no chemo-benefit claim. Its weak spot: ASCO calls its node-positive use "inconclusive," and NICE recommends against it there.

### MammaPrint — detail
70-gene signature built by an **unbiased, genome-wide** approach; reports a −1 to +1 Index with a distinctive **four-tier** output including **UltraLow Risk**. **FDA-cleared** (node-negative, ≤5cm) with a broader CE mark (up to 3 nodes, any ER/HER2). Notably **developed on untreated patients**. Deep trial stack: **MINDACT** (independent RCT; ~46% spared chemo), **STO-3** (20-year data identifying ultra-indolent tumors), plus NBRST (neoadjuvant), NSABP B-42 (extended endocrine), and IMPACt (decision impact — ~60% chemo reduction). Fastest turnaround (~6 days). NICE is notably *unfavorable* to it (recommends against in both node-negative and 1–3 node settings) — a sharp contrast with its FDA clearance and ASCO support.

---

## Also in this category (lighter entries)

**EndoPredict (Myriad)** — EPclin score combining a 12-gene signature with tumor size and nodal status; <3.3 = low 10-yr recurrence risk. Mostly postmenopausal evidence. ASCO-recommended (postmenopausal, node-neg & 1–3); NICE option in node-negative if intermediate risk.

**Breast Cancer Index (Hologic)** — its differentiator is predicting benefit from **extended endocrine therapy**, not the chemo decision. ASCO recommends it specifically for the extended-endocrine question after 5 years of therapy — a distinct clinical job from the other four.

---

## Why this matters for the product

The tests **measure different genes, use different platforms, report different score structures, carry different regulatory status, and are validated in different populations** — and the two major guidelines *disagree* on when to use several of them. That means the same patient can get a different answer depending on which test is ordered. Surfacing that — neutrally, with each fact sourced — is precisely the value a comparison tool adds that no single company's marketing ever will.
