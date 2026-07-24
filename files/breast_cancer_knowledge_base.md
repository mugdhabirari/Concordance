# Breast Cancer Molecular Biomarker Knowledge Base

**Product:** Molecular Test-Ordering Decision Support (flagship tumor type: breast cancer)
**Knowledge snapshot:** mid-2026 · **Owner:** _[you]_ · **Review cadence:** quarterly
**Primary sources:** NCCN Breast Cancer Guidelines (living), ASCO Guideline — Biomarkers for Systemic Therapy in Metastatic Breast Cancer (and updates), ASCO/CAP receptor testing guidelines (ER/PR, HER2), Ontario Health (CCO) multigene assay guideline.

> **Status: educational concept, not a clinical tool.** Every record below is a general, guideline-level summary and is **not** a substitute for current NCCN / ASCO / CAP guidance, which is a *living* body of work that changes frequently. Prevalence figures are approximate and population-dependent. Drug names are representative, not exhaustive, and not a treatment recommendation. Verify against the current guideline version before any real-world use.

---

## 1. Testing strategy (the rules that sit above individual biomarkers)

Breast cancer differs from NSCLC in an important way: the *foundational* biomarkers are tested almost universally, so the real decision complexity lives in two other places — **genomic recurrence-risk assays** for early-stage chemotherapy decisions, and the **sequence of actionable mutations** in metastatic HR+/HER2- disease.

- **Subtype is decided first, and it structures everything.** ER, PR, and HER2 (by IHC / ISH) define the subtype — HR+/HER2-, HER2+, or triple-negative (TNBC) — and every downstream test and therapy depends on which bucket the tumor falls in.
- **HER2 is now a spectrum, not a binary.** Beyond classic HER2-positive, the HER2-low (IHC 1+ or 2+ non-amplified) and HER2-ultralow (IHC 0 with faint staining) categories now carry therapeutic weight for antibody-drug conjugates. A HER2- result should be read for *where on the spectrum* it sits, not just "negative."
- **Early-stage HR+/HER2-: the question is chemo, yes or no.** A genomic recurrence-risk assay (multiple validated options exist) is the tool to answer it — a low-risk score can support safely omitting adjuvant chemotherapy.
- **Metastatic HR+/HER2-: NGS for the actionable pathway.** Tumor tissue or ctDNA NGS to find PIK3CA / AKT-pathway alterations, plus germline BRCA testing. ESR1 is tested specifically at progression on endocrine therapy, where it emerges.
- **Tissue vs plasma has biomarker-specific rules.** ctDNA is especially suited to ESR1 (which arises over time under treatment pressure) and convenient for PIK3CA; but if ctDNA is negative for PIK3CA, reflex to tissue, which catches additional patients. Test a *metastatic-site* specimen when possible, since mutations can arise after the primary was resected. HER2 and PD-L1 are IHC — never ctDNA.

---

## 2. Biomarker records

### 2.1 Summary table

| Biomarker | Setting | Approx. prevalence | Decision it unlocks | Representative agents / assays | Modality | Guideline status |
|---|---|---|---|---|---|---|
| **ER / PR** | all | ~65–70% HR+ | Endocrine-therapy backbone; defines subtype | endocrine therapy (AI, tamoxifen, fulvestrant) | IHC | Foundational, category 1 |
| **HER2** (incl. low / ultralow) | all | ~15–20% positive; ~50%+ of HER2- are "low" | HER2-directed therapy; ADC eligibility (incl. HER2-low/ultralow) | trastuzumab-based; trastuzumab deruxtecan | IHC / ISH | Foundational, category 1 |
| **Genomic recurrence assay** | early HR+/HER2- | n/a | Whether adjuvant chemo adds benefit; some inform endocrine duration | Oncotype DX, MammaPrint, Prosigna, EndoPredict, Breast Cancer Index | multigene expression (tissue) | Recommended |
| **PIK3CA** | metastatic HR+/HER2- | ~35–40% | PI3K-directed therapy | alpelisib + fulvestrant; inavolisib-based | tissue / ctDNA NGS | Recommended (strong) |
| **ESR1** | metastatic HR+/HER2- (at progression) | up to ~40% post-AI | ESR1-directed endocrine therapy | elacestrant | **ctDNA preferred**, at progression | Recommended |
| **AKT pathway** (PIK3CA / AKT1 / PTEN) | metastatic HR+/HER2- | ~50% (pathway-level) | AKT-inhibitor therapy | capivasertib + fulvestrant | tissue / ctDNA NGS | Recommended |
| **Germline BRCA1/2** (PALB2 emerging) | early high-risk & metastatic | ~5% of all breast cancer | PARP-inhibitor eligibility; adjuvant olaparib in high-risk early disease | olaparib, talazoparib | germline test (blood / saliva) | Recommended |
| **PD-L1** | metastatic TNBC | subset | Immunotherapy eligibility | pembrolizumab + chemo | IHC (specific assay) | Recommended (TNBC) |
| **MSI-H / dMMR · TMB-high · NTRK** | tumor-agnostic | rare in breast | Tumor-agnostic targeted / IO options | pembrolizumab; TRK inhibitors | NGS / IHC | Recommended (tumor-agnostic) |

### 2.2 Record detail (fields the tool consumes)

**ER / PR (hormone receptors)**
- *Detects:* estrogen and progesterone receptor expression by IHC.
- *Decision:* establishes HR status — the endocrine-therapy backbone and half of the subtype definition.
- *Why:* foundational; nearly every downstream decision in HR+ disease flows from this.
- *Timing:* at diagnosis. *Modality:* IHC.

**HER2 (including HER2-low and HER2-ultralow)**
- *Detects:* HER2 protein overexpression / gene amplification, and — newly consequential — the low and ultralow ranges.
- *Decision:* classic HER2+ unlocks HER2-directed therapy; HER2-low / ultralow now unlocks antibody-drug-conjugate eligibility even in "HER2-negative" disease.
- *Why:* the reclassification means a result once read as a simple "negative" now carries a treatment option — a subtle but high-impact interpretation change.
- *Timing:* at diagnosis and re-assessed in metastatic setting. *Modality:* IHC / ISH (never ctDNA).

**Genomic recurrence-risk assay (early-stage HR+/HER2-)**
- *Detects:* a multigene expression signature yielding a recurrence-risk score.
- *Decision:* whether adjuvant chemotherapy adds meaningful benefit; a low-risk result can support safely omitting it. Some assays (e.g. Breast Cancer Index) also inform extended endocrine-therapy duration.
- *Why:* de-escalates chemotherapy where genomic risk is low — a major quality-of-life and cost win, backed by large prospective trials.
- *Timing:* post-surgery, before adjuvant decisions. *Modality:* multigene expression on tumor tissue.
- *Caveat:* several validated assays exist; they are not interchangeable in every clinical scenario — node status and menopausal status shape which evidence applies.

**PIK3CA**
- *Detects:* activating PIK3CA mutations (commonly exons 7, 9, 20).
- *Decision:* opens PI3K-directed therapy in HR+/HER2- metastatic disease.
- *Why:* one of the most frequent actionable alterations in this subtype (~35–40%); now a predictive biomarker, not merely a marker of endocrine resistance.
- *Timing:* metastatic setting. *Modality:* tissue or ctDNA NGS — if ctDNA negative, reflex to tissue.
- *Caveat:* test even if an ESR1 mutation is already found — the two are distinct, non-mutually-exclusive resistance mechanisms.

**ESR1**
- *Detects:* acquired ESR1 mutations that emerge under endocrine-therapy (especially aromatase-inhibitor) pressure.
- *Decision:* directs to ESR1-targeted endocrine therapy after progression.
- *Why:* a resistance mechanism that develops over time — so timing and specimen type matter more than for a static driver.
- *Timing:* at progression on endocrine therapy. *Modality:* ctDNA preferred (captures the emergent, sometimes subclonal mutation).

**AKT pathway (PIK3CA / AKT1 / PTEN)**
- *Detects:* alterations across the PI3K/AKT/PTEN axis.
- *Decision:* opens AKT-inhibitor therapy in HR+/HER2- metastatic disease.
- *Why:* broadens the targetable population beyond PIK3CA alone; pathway-level alterations are common.
- *Timing:* metastatic setting. *Modality:* tissue or ctDNA NGS.

**Germline BRCA1/2 (PALB2 emerging)**
- *Detects:* inherited pathogenic BRCA1/2 variants.
- *Decision:* PARP-inhibitor eligibility in metastatic disease; adjuvant olaparib in high-risk early-stage germline-mutated disease. Carries family-screening implications.
- *Why:* distinct from tumor testing — a germline assay with hereditary counseling attached, and it changes both treatment and family risk.
- *Timing:* at diagnosis for high-risk early disease; in metastatic workup. *Modality:* germline test (blood / saliva).
- *Caveat:* germline ≠ somatic — a tumor NGS panel does not substitute for dedicated germline testing.

**PD-L1 (TNBC)**
- *Detects:* PD-L1 expression by IHC in triple-negative disease.
- *Decision:* immunotherapy eligibility in metastatic TNBC.
- *Timing:* metastatic TNBC workup. *Modality:* IHC — assay-specific, and not interchangeable across drugs.

**Tumor-agnostic markers (MSI-H / dMMR, TMB-high, NTRK fusion)**
- *Detects:* mismatch-repair deficiency / microsatellite instability, high tumor mutational burden, or NTRK fusions.
- *Decision:* opens tumor-agnostic immunotherapy or TRK-directed options.
- *Why:* rare in breast but worth capturing on a comprehensive panel, since they unlock options independent of subtype.
- *Timing:* advanced / refractory setting. *Modality:* NGS / IHC.

---

## 3. Context-dependent recommendation rules

The explicit if-then rules that turn the flat list into subtype- and stage-aware reasoning — the seed for the tool's reasoning engine (Phase 3). Note breast adds a **subtype** dimension NSCLC didn't have.

**Rule A — Any new diagnosis**
→ ER / PR + HER2 (IHC / ISH) first. These define subtype and gate every subsequent rule. Read HER2 for low / ultralow status, not just positive / negative.

**Rule B — Early-stage · HR+/HER2- · node-negative (or 1–3 nodes, postmenopausal)**
→ Genomic recurrence-risk assay to inform the adjuvant-chemotherapy decision. A low-risk result supports omitting chemo.

**Rule C — Early-stage · high clinical risk**
→ Germline BRCA1/2 testing (adjuvant olaparib eligibility in high-risk germline-mutated disease) with genetic-counseling referral.

**Rule D — Metastatic · HR+/HER2-**
→ NGS (tissue or ctDNA) for PIK3CA and AKT-pathway alterations, plus germline BRCA. Add ESR1 (ctDNA) specifically at progression on endocrine therapy. If ctDNA negative for PIK3CA, reflex to tissue.

**Rule E — Metastatic · TNBC**
→ PD-L1 IHC, germline BRCA, and comprehensive NGS for tumor-agnostic markers (MSI-H / dMMR, TMB-high, NTRK).

**Rule F — Any HER2- metastatic disease**
→ Assess HER2-low / ultralow status to determine antibody-drug-conjugate eligibility.

**Rule G — Limited tissue / suspected temporal evolution**
→ Favor ctDNA — essential for ESR1 (emergent), convenient for PIK3CA/AKT pathway. Test a metastatic-site specimen when possible. HER2 and PD-L1 still require tissue IHC.

---

## 4. Governance notes (why this document is structured this way)

- **Versioned & dated.** This is a mid-2026 snapshot. Fast-moving examples: inavolisib's October 2024 approval, the HER2-low / ultralow reclassification, and ESR1 moving from "insufficient data to test routinely" toward an actionable, at-progression test. These are the canonical illustrations of why a static list decays.
- **Sourced, not asserted.** Each record should ultimately link to a specific guideline version and store source + date per field — surfaced in the tool to satisfy the transparency criterion that keeps it a non-device CDS.
- **Additive, never restrictive.** Records describe what is *indicated* and *why*; the tool suggests and explains, and defers to clinical judgment.

---

## 5. Sources

- NCCN Clinical Practice Guidelines in Oncology — Breast Cancer (living guideline).
- ASCO — Biomarkers for Systemic Therapy in Metastatic Breast Cancer: Guideline (and subsequent updates).
- ASCO / CAP — Estrogen/Progesterone Receptor and HER2 Testing Guidelines.
- Ontario Health (Cancer Care Ontario) — Clinical Utility of Multigene Profiling Assays in Early-Stage Invasive Breast Cancer.
- Expert consensus and peer-reviewed sources on PIK3CA / ESR1 / AKT-pathway testing in HR+/HER2- disease (2024–2026).

_Prevalence ranges, assay names, and agent names are illustrative and population-dependent; confirm against the current guideline version._
