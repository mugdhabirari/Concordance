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

## 2026-12-31 — Test table sources (S14–S24) and corrections (CON-021)

The D1–D7 rules were retired and replaced by the test table. Each row now has a rule, claims
and sources. Eleven sources were added: the FDA companion diagnostic list (S14), the FDA
camizestrant approval (S15), ASCO metastatic biomarkers 2022 (S16), ASCO-SSO germline testing
2024 (S17), ASCO tumour DNA in blood 2026 (S18), ESMO tumour sequencing 2024 (S19), two NCCN
patient guides (S20, S21), a secondary summary of NCCN v4.2026 (S22), the SERENA-6 trial (S23)
and a secondary summary of S18 (S24).

**What was actually read.** S16–S19 and S23 as abstracts, S20 and S21 in part, S14 and S15 on
the FDA's own pages, S22 and S24 as secondary summaries. `VERIFIED` means the citation was
checked. It does not mean the full text was read.

### Corrections made

- **NICE, Prosigna, 1–3 positive nodes:** was `not_recommended`. HTG719 lists EndoPredict,
  Oncotype DX and Prosigna as options after menopause, and none of them before it. The matrix
  now splits by menopause. This closes the open item from 2026-11-13, and the key is renamed
  from `nice_dg58_S5` to `nice_htg719_S5`.
- **ASCO, Breast Cancer Index, 1–3 positive nodes:** was `not_addressed`. ASCO 2022 includes it
  with 0–3 positive nodes after menopause or over 50.
- **ESR1:** was "at progression" only. The FDA approval of 4 September 2026 adds testing during
  first-line aromatase inhibitor plus CDK4/6 inhibitor treatment.
- **Inherited BRCA1/2:** the superseded v2 specification used age 50 or under. ASCO-SSO 2024 says
  65 or under.

### Still open

- `CLM-PROSIGNA-PROGNOSTIC` and `CLM-D1-NODE-LIMIT` reach their review date today. OPTIMA
  (S10) has not been rechecked in this pass, so both stand unchanged: the table still says a
  recurrence score is not supported with 4 or more positive nodes.
- The ESR1 repeat interval of 3 months comes from how often the trial tested. No guideline
  interval was found.
- "Limited" family history over age 65 is treated as enough to check inherited BRCA1/2. ASCO-SSO
  leaves this to judgement and gives no threshold in its abstract.
- ASCO-SSO also supports inherited testing after treatment has finished, for people diagnosed at
  65 or younger. The table has no row for that yet.
- ESMO published a new early breast cancer guideline (10.1016/j.annonc.2026.11.003). Not read yet.
- Every row needs checking against full guideline text, then review by a breast oncologist.

## 2027-01-01: lung cancer (CON-026)

Sources S25–S39 added. S14 (FDA test list) and S18 (ASCO on tumour DNA in blood) are also used.

**What was actually read.** S25, S26, S29 and S30 through a page-reading tool, S27, S28 and S37 as secondary
summaries, S31–S35 and S38 as search extracts, S36 as abstract plus a search of the paper. S39 could not be opened
and was read through S28. The full NCCN and ASCO texts were not read.

### Corrected during the recheck, before anything was built

- **HER2 protein:** the draft asked everyone for it after chemotherapy or immunotherapy. NCCN recommends it for
  non-squamous types once the cancer grows after starting treatment, and decides case by case for squamous. It now also
  applies after a targeted drug, and squamous has its own row.
- **MET protein:** now also applies after a targeted drug. The approval is for any earlier systemic treatment.
- **Genes before immunotherapy:** the draft said starting early could make later treatment more toxic. The sources
  read say immunotherapy works less well in these cancers, so the wording follows that.
- **Blood in stage I to III:** the sample line now says blood does not replace tissue.
- **RET around surgery:** confirmed by the NCCN summary and by a phase III trial in stage IB to IIIA (S38).

### Still open

- Stopping once one gene change is found is a design choice. 24 of 466 tumours with a change had two (S36).
- MET protein is not asked for with an EGFR change, because the trial excluded those patients. The FDA's approved
  wording does not repeat that limit.
- The S28 summary asks for broad testing in all non-small cell lung cancer without naming squamous.
- S30 reports that ESMO 2025 uses stage IB to IIIC for EGFR and stage II to IIIA for ALK. The table follows NCCN.
- A DNA-only report can miss gene fusions. The form does not ask whether RNA was tested.
- Not covered: small cell lung cancer, and cancer that comes back only in the chest.
- Every row needs checking against full guideline text, then review by a lung oncologist.
