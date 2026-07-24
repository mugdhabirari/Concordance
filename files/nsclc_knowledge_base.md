# NSCLC Molecular Biomarker Knowledge Base

**Product:** Molecular Test-Ordering Decision Support (flagship tumor type: NSCLC)
**Knowledge snapshot:** mid-2026 · **Owner:** _[you]_ · **Review cadence:** quarterly
**Primary sources:** NCCN NSCLC Guidelines (living, V.3.2025 and later), ASCO living guidelines for Stage IV NSCLC (with / without driver alterations), CAP–IASLC–AMP molecular testing guideline.

> **Status: educational concept, not a clinical tool.** Every record below is a general, guideline-level summary and is **not** a substitute for current NCCN / ASCO / CAP guidance, which is a *living* document that changes frequently. Prevalence figures are approximate and population-dependent. Drug names are representative, not exhaustive, and not a treatment recommendation. Verify against the current guideline version before any real-world use.

---

## 1. Testing strategy (the rules that sit above individual biomarkers)

These principles govern *how* testing should happen and are the backbone of the tool's logic:

- **Comprehensive panel over sequential single-gene.** A broad NGS panel captures the full driver set in one pass. Sequential single-gene testing exhausts limited tissue and detects fewer actionable drivers — broad panels are associated with higher matched-therapy use.
- **Results before first-line therapy.** For advanced disease, molecular results should ideally be available *before* committing to first-line treatment, so a targetable driver is not missed. Starting immunotherapy before a driver is ruled out can also increase toxicity if a targeted agent is later needed.
- **Tissue + plasma, often concurrently.** Tissue NGS is the reference; plasma ctDNA can be run concurrently or first to shorten turnaround, and is especially useful when tissue is limited. Two hard constraints: a **negative plasma result does not rule out a driver** (reflex to tissue), and **ctDNA must not be used for PD-L1** or in lieu of a histologic diagnosis.
- **Histology narrows the panel.** Non-squamous / NOS gets the full driver workup; squamous is lower-yield for drivers (PD-L1 remains the key test), though NGS is still worthwhile in never-smokers, small/mixed biopsies, or younger patients.
- **Stage changes the question.** Early-stage testing exists to unlock adjuvant/perioperative options (EGFR, ALK, PD-L1 at minimum); advanced-stage testing unlocks the full first-line targeted-therapy decision.

---

## 2. Biomarker records

### 2.1 Summary table

| Biomarker | Alteration class | Approx. prevalence | Decision it unlocks | Representative agents | Modality | Guideline status |
|---|---|---|---|---|---|---|
| **EGFR** (exon 19 del, L858R) | SNV / indel | ~15% (higher: never-smokers, Asian, adenoCA) | First-line EGFR TKI; adjuvant in resected disease | osimertinib; osimertinib + chemo; amivantamab + lazertinib | Tissue NGS / plasma / PCR | Category 1 (non-sq) |
| **EGFR exon 20 insertion** | insertion | ~2% | Exon 20–directed therapy (not classic EGFR TKI) | amivantamab-based | Tissue / plasma NGS | Recommended |
| **EGFR T790M / C797S** (resistance) | SNV | acquired | Next-line selection at progression on prior TKI | osimertinib (if TKI-naive to it); later-line strategies | Plasma / tissue at progression | Recommended |
| **ALK** rearrangement | fusion | ~4–5% | First-line ALK TKI; adjuvant alectinib (resected IB–IIIA) | alectinib, brigatinib, lorlatinib | IHC screen / FISH / NGS | Category 1 (non-sq) |
| **ROS1** rearrangement | fusion | ~1–2% | First-line ROS1-directed therapy | entrectinib, crizotinib, repotrectinib | FISH / NGS (IHC screen) | Recommended |
| **BRAF V600E** | SNV | ~2% | BRAF/MEK-directed therapy | dabrafenib + trametinib; encorafenib + binimetinib | Tissue / plasma NGS | Recommended |
| **MET exon 14 skipping** | splice | ~3% | MET-directed therapy | capmatinib, tepotinib | Tissue / plasma NGS | Recommended |
| **MET amplification** | CNV | variable | Driver *or* acquired resistance (e.g. post-osimertinib) | MET-directed strategies | NGS (CNV-capable) | Emerging / resistance |
| **RET** fusion | fusion | ~1–2% | RET-directed therapy | selpercatinib, pralsetinib | NGS | Recommended |
| **KRAS G12C** | SNV | ~13% (of all NSCLC) | Targeted option after prior therapy | sotorasib, adagrasib | Tissue / plasma NGS | Recommended |
| **NTRK1/2/3** fusion | fusion | <1% | Tumor-agnostic TRK-directed therapy | larotrectinib, entrectinib | NGS (fusion-capable) | Recommended |
| **HER2 (ERBB2)** mutation | SNV / indel | ~2–3% | HER2-directed therapy | trastuzumab deruxtecan; sevabertinib (previously treated) | Tissue / plasma NGS | Recommended |
| **NRG1** fusion | fusion | <1% | NRG1-directed therapy | zenocutuzumab | NGS (fusion-capable) | Added V.3.2025 |
| **PD-L1 expression** | protein (IHC) | n/a | Immunotherapy eligibility (mono vs combination) | pembrolizumab-based and others | **IHC only** (not ctDNA) | Category 1, before 1L |

### 2.2 Record detail (fields the tool consumes)

Each biomarker below carries the same fields so the reasoning engine can render them consistently: *what it detects → decision unlocked → why it matters → timing → modality → caveats.*

**EGFR (classic sensitizing — exon 19 deletion, L858R)**
- *Detects:* activating mutations in the EGFR tyrosine kinase domain.
- *Decision:* selects first-line EGFR TKI therapy; in resected disease, unlocks adjuvant osimertinib.
- *Why:* matched TKI therapy substantially outperforms chemotherapy/IO in this subset; missing it is a first-line-altering miss.
- *Timing:* before first-line. *Modality:* tissue NGS or plasma; single-gene PCR possible but panel preferred.
- *Caveat:* distinguish classic sensitizing mutations from exon 20 insertions — they take different drugs.

**EGFR exon 20 insertion**
- *Detects:* in-frame insertions in EGFR exon 20.
- *Decision:* directs to exon 20–specific therapy; classic EGFR TKIs are largely ineffective here.
- *Timing:* before first-line. *Modality:* NGS (some PCR panels miss these — NGS preferred).
- *Caveat:* easily conflated with classic EGFR mutations if only a hotspot PCR test is used.

**EGFR resistance mutations (T790M, C797S)**
- *Detects:* acquired resistance alterations after progression on an EGFR TKI.
- *Decision:* guides next-line therapy at progression.
- *Timing:* at progression (re-test). *Modality:* plasma or tissue.
- *Caveat:* resistance mechanism depends on prior agent; re-biopsy or plasma is warranted at progression.

**ALK rearrangement**
- *Detects:* ALK gene fusions.
- *Decision:* first-line ALK TKI; adjuvant alectinib in resected stage IB–IIIA.
- *Why:* real-world adjuvant uptake lags approvals — patients are started on chemo before ALK status is known, missing a more effective option.
- *Timing:* before first-line (advanced) / post-resection (early). *Modality:* IHC screen, FISH, or NGS.

**ROS1 rearrangement**
- *Detects:* ROS1 gene fusions.
- *Decision:* first-line ROS1-directed therapy.
- *Timing:* before first-line. *Modality:* FISH or NGS; IHC as a screen.

**BRAF V600E**
- *Detects:* BRAF V600E mutation.
- *Decision:* opens BRAF/MEK-directed therapy; carries prognostic weight.
- *Timing:* before first-line. *Modality:* NGS (tissue or plasma).

**MET exon 14 skipping**
- *Detects:* splice-site alterations causing exon 14 skipping.
- *Decision:* MET-directed therapy.
- *Timing:* before first-line. *Modality:* NGS (RNA-based fusion/splice detection improves sensitivity).

**MET amplification**
- *Detects:* increased MET copy number.
- *Decision:* can act as a primary driver or as an acquired resistance mechanism (e.g., after osimertinib).
- *Timing:* first-line and at progression. *Modality:* CNV-capable NGS.
- *Caveat:* interpretation depends on amplification level and context (de novo vs acquired).

**RET fusion**
- *Detects:* RET gene fusions.
- *Decision:* RET-directed therapy.
- *Timing:* before first-line. *Modality:* NGS (fusion-capable).

**KRAS G12C**
- *Detects:* the G12C point mutation (a specific subset of KRAS).
- *Decision:* opens a G12C-directed option, currently in the previously-treated setting.
- *Timing:* before first-line (to inform sequencing). *Modality:* NGS or plasma.
- *Caveat:* only the G12C subset is currently targetable; other KRAS mutations are not (yet).

**NTRK1/2/3 fusion**
- *Detects:* NTRK gene fusions.
- *Decision:* tumor-agnostic TRK-directed therapy.
- *Timing:* before first-line. *Modality:* fusion-capable NGS.
- *Caveat:* rare — best captured on a broad panel rather than sought individually.

**HER2 (ERBB2) mutations**
- *Detects:* activating ERBB2 mutations (distinct from HER2 amplification/overexpression in breast).
- *Decision:* HER2-directed therapy.
- *Timing:* before first-line / at progression. *Modality:* NGS.
- *Note:* landscape is actively expanding (e.g., newer oral TKI options for previously-treated disease).

**NRG1 fusion**
- *Detects:* NRG1 gene fusions.
- *Decision:* NRG1-directed therapy.
- *Timing:* before first-line. *Modality:* fusion-capable NGS (RNA-based improves detection).
- *Note:* added to NCCN in the January 2025 update — a good example of why the KB needs versioning.

**PD-L1 expression (immune biomarker)**
- *Detects:* PD-L1 protein expression (tumor proportion score) by IHC.
- *Decision:* immunotherapy eligibility and whether monotherapy vs combination is appropriate.
- *Timing:* before first-line (category 1). *Modality:* **IHC only — never ctDNA.**
- *Caveat:* assess *after* ruling out actionable drivers; initiating IO before a driver is excluded can raise toxicity if a targeted agent is later required.

---

## 3. Context-dependent recommendation rules

These are the explicit if-then rules that turn the flat biomarker list into context-aware reasoning. They are the seed for the tool's reasoning engine (Phase 3).

**Rule A — Advanced / metastatic · non-squamous · treatment-naive · adequate tissue**
→ Comprehensive tissue NGS panel (all drivers above) **+ PD-L1 IHC**. Flag: results before first-line.

**Rule B — Limited / insufficient tissue** (any advanced setting)
→ Elevate plasma ctDNA to *indicated*; run concurrently or plasma-first to avoid re-biopsy delay. Reflex to tissue if no driver found. Note: ctDNA cannot supply PD-L1.

**Rule C — Squamous histology**
→ PD-L1 IHC is the primary indicated test. Comprehensive NGS is *consider*, escalating to indicated in never-smokers, small/mixed biopsies, or younger patients.

**Rule D — Early-stage / resectable**
→ Minimum EGFR, ALK, PD-L1 (adjuvant osimertinib, adjuvant alectinib, perioperative IO). Broader panel increasingly relevant; test resected tissue or biopsy.

**Rule E — Progressed on targeted therapy**
→ Add resistance testing appropriate to the prior agent (e.g., EGFR T790M/C797S, MET amplification, histologic transformation). Re-biopsy or plasma at progression.

**Rule F — Progressed on IO / chemotherapy without prior genotyping**
→ Ensure comprehensive genotyping was completed; a driver may still be actionable and was potentially missed upfront.

---

## 4. Governance notes (why this document is structured this way)

- **Versioned & dated.** This is a mid-2026 snapshot. The January 2025 NCCN update (which added NRG1, FGFR1/2/3 and others) is the canonical example of why a static list decays — the maintenance model is part of the product, not an afterthought.
- **Sourced, not asserted.** Each record should ultimately link to a specific guideline version. A production KB would store the source + version + date per field and surface it in the tool (satisfying the transparency criterion that keeps the tool a non-device CDS).
- **Additive, never restrictive.** Records describe what is *indicated* and *why*; the tool suggests and explains, and defers to clinical judgment. It never tells a clinician not to do something.

---

## 5. Sources

- NCCN Clinical Practice Guidelines in Oncology — Non-Small Cell Lung Cancer (living guideline; V.3.2025 and later updates).
- ASCO Living Guidelines — Stage IV NSCLC with driver alterations; Stage IV NSCLC without driver alterations (updated through 2025–2026).
- CAP / IASLC / AMP — Molecular Testing Guideline for Selection of Lung Cancer Patients for Treatment with Targeted Tyrosine Kinase Inhibitors.
- Peer-reviewed and society-education summaries on biomarker testing utilization in NSCLC (2024–2026).

_Prevalence ranges and agent names are illustrative and population-dependent; confirm against the current guideline version._
