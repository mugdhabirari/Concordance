# Evidence review log

Dated record of source-verification passes and evidence decisions for the
Concordance knowledge base. The registry (`sources.json`) is the source of
truth for citations; this log records the reasoning — what was checked, what
changed, and what is still open.

Source verification is not clinical validation. The snapshot review status
(`PROTOTYPE_NOT_CLINICALLY_VALIDATED`) is unchanged by a verification pass.

## 2026-11-13 — Full verification pass (S1–S6) + missing sources (S7–S13)

All six registered sources were `UNVERIFIED`, most with no URL or DOI. Each
was checked against the live source; all six are real. Changes:

- **S1 (Veracyte / Prosigna):** the registered URL `prosigna.com/why-prosigna`
  no longer resolves — Prosigna content moved to Veracyte's site. URL updated
  to the providers page.
- **S2 (Exact Sciences / Oncotype DX):** URL was a bare domain; now points at
  the Oncotype IQ provider portal. Turnaround note: the patient site says
  ~2 weeks; the physician guidelines say 7–10 days. The KB keeps ~2 weeks
  (patient-facing figure); the 7–10 day figure is recorded here for the next
  review.
- **S3 (Agendia / MammaPrint):** checks out cleanly — FDA 510(k) K201902 and
  the 6-business-day turnaround match the KB verbatim. URL now points at the
  MammaPrint page.
- **S4 (ASCO 2022):** still the current guideline (no newer update found;
  Guideline Central summary updated Sep 2026). Added DOI 10.1200/JCO.22.00069,
  PMID 35439025, full-text link. Note: a published correction exists
  (J Clin Oncol. 2022;40(22):2514).
- **S5 (NICE):** the registered framing "DG58 migrated to HTG719" understates
  it — HTG719 (9 May 2024) replaces both DG34 and DG58. Record updated to
  HTG719 with the guidance URL. The KB key `nice_dg58_S5` is now a stale name
  (see open items).
- **S6 (systematic review):** published 2025, not 2024 (received Oct 2024,
  accepted Dec 2024, published 3 Feb 2025). Added full title, DOI, PMC link.
  It was also orphaned — no claim cited it. It is now linked to the three
  claims it supports (NICE fit matrix, premenopausal 1–3 nodes, Oncotype
  neutral predictive view).

New sources registered (the KB was asserting these positions without them):

- **S7 — NCCN Breast Cancer guideline, v4.2025.** Pinned to v4.2025 because
  that is the version the assay-category summaries were verified against
  (Oncotype DX Category 1; MammaPrint Category 1 prognostic; Prosigna,
  EndoPredict, BCI Category 2A). Newer versions exist (v2.2026, Feb 2026);
  re-check at the next review. Full text requires free NCCN registration; no
  NCCN text is reproduced in this repository.
- **S8 — ESMO Early breast cancer CPG, 2024** (Loibl et al., Ann Oncol
  2024;35(2):159–182). Level of Evidence 1A for all genomic assays, no
  preferred assay.
- **S9 — FDA 510(k) K201902 (MammaPrint FFPE)**, decision 5 Nov 2020.
- **S10 — OPTIMA** (ASCO 2026, Abstract 500). See below.
- **S11 — TAILORx**, **S12 — RxPONDER**, **S13 — MINDACT**: the landmark
  trials, now first-class sources, linked from the KB's key-trials entries.

### OPTIMA — new evidence, flagged for review (not silently applied)

OPTIMA (Stein et al., ASCO 2026 Abstract 500; N=4,429) is the first
prospective phase III evidence that Prosigna can guide chemotherapy decisions:
test-directed treatment was non-inferior to chemotherapy in patients with
ROR ≤60, including up to 9 positive nodes; 68% avoided chemotherapy. It
challenges two KB positions:

1. `CLM-PROSIGNA-PROGNOSTIC` — Prosigna as "prognostic, not directly
   predictive of chemotherapy benefit".
2. `CLM-D1-NODE-LIMIT` — "no supporting evidence for recurrence assays in
   patients with four or more positive nodes" (sourced to ASCO 2022).

Both claims are flagged with a review due date of 2026-12-31. They are NOT
changed yet: OPTIMA is a conference abstract plus a Lancet preprint (SSRN
7551826) at the time of writing, and ASCO/NICE have not updated their
guidance on the back of it. The decision — whether to soften the hard stop
or the Prosigna stance — belongs to a guideline update, not to this pass.

### Open items found during this pass (not fixed here)

- **NICE node-positive matrix vs HTG719.** The KB's `nice_dg58_S5.nodes_1_to_3`
  marks Prosigna `not_recommended` and has no entries for Oncotype DX or
  EndoPredict, but HTG719 recommends all three as options for postmenopausal
  patients with 1–3 positive nodes. The matrix predates the HTG719
  consolidation and needs restructuring (it does not split 1–3 nodes by
  menopausal status) plus matching engine and test updates. Flagged, not
  fixed — it changes app behaviour.
- **Stale KB key:** `guideline_rules.nice_dg58_S5` (and its uses in the
  engine) still says DG58; rename to HTG719 when the matrix is reworked.
- **St. Gallen / AGO / AJCC** mentions in `guideline_standing` summaries are
  still manufacturer-sourced only. Either source them or trim the summaries.
- **Oncotype DX turnaround:** KB says ~2 weeks (patient site); physician
  guidelines say 7–10 days. Decide which figure the app should show.
- **Prosigna "ASCO rates node-positive use 'inconclusive'"** (guideline
  standing summary) is a soft paraphrase — ASCO 2022 makes no recommendation
  for Prosigna in node-positive disease. Reword on the next pass.
- **D2 germline criteria** still need a current NCCN Genetic/Familial
  High-Risk Assessment version before implementation (spec §8.1).
