> **Superseded on 2026-12-31 (CON-021).** The D1–D7 logic below is no longer used. The current
> logic is the test table in `src/cancers/breast/testTable.js` with its evidence in `files/evidence/`.
> This file is kept for history.

# Concordance — Decision Logic Specification
### Molecular test completeness at the point of order

**Version:** 2.1 · **Snapshot:** July 2026 · **Tumor type:** Breast
**Supersedes:** decision_logic_spec.md v1.0 (recurrence-assay only), v2.0

---

## 0. What this product is

Concordance is **not** a teaching tool and does not tell an oncologist which tests exist. It answers one question:

> **For this patient, at this moment — is there a pending treatment decision with an unordered test behind it?**

### 0.1 The positioning that governs every design choice

**Superhuman at recall and consistency. Subordinate on judgment.**

| The system is better than a clinician at | The clinician is better than the system at |
|---|---|
| Never forgetting a decision exists | Knowing whether this patient can tolerate chemotherapy |
| Checking all seven decisions on patient 30 as carefully as patient 1 | Weighing comorbidity, frailty, and patient preference |
| Noticing a result is stale relative to a reclassification | Interpreting an equivocal or discordant result |
| Tracking which specimen each pending test needs | Deciding what to do with the answer |
| Applying a guideline rule identically every time | Knowing when the guideline doesn't fit this patient |

Every capability in the left column is mechanical. **None of them require clinical judgment, and all of them degrade under fatigue and caseload.** That is precisely why a specialist benefits from them — the same reason surgical checklists improve outcomes in the hands of experienced surgeons.

**Design consequence:** the system never argues with a clinician, never overrides an order, and never asserts a judgment the left column doesn't support. Where judgment is required, it surfaces the input and asks (`patient_declines_chemotherapy`, `chemotherapy_already_indicated`) rather than inferring. **An inferred clinical judgment is the single most damaging thing this system could produce.**

It is a completeness and timing check at the order moment. The failure modes it targets are the ones that persist despite full expertise:

| Failure mode | Example |
|---|---|
| **Omission under load** | Recurrence assay ordered; germline BRCA not |
| **Serial ordering** | Three tests ordered across three visits — three turnarounds stacked |
| **Stale result reused** | HER2 "negative" from 2021 never re-read for HER2-low |
| **Timing miss** | ESR1 drawn at diagnosis instead of at progression — false negative |
| **Rare-target blindspot** | MSI/TMB/NTRK never considered in a refractory patient |
| **Tissue exhaustion** | Sequential single-gene tests consume the block; NGS then impossible |

**Architecture: deterministic rule engine. No LLM in the decision path.** The same patient input and the same injected evaluation date return the same clinical result. Without an injected date, `evaluateSession()` uses the current date, so `evaluated_at` and date-dependent timing may vary. Every statement traces to a numbered rule and a knowledge-base source ID. Nothing is generated at runtime.

---

## 1. Organizing principle

Tests are not the unit. **Decisions are.** A test exists only as an answer to a pending question.

```
Patient state
   → which decisions are PENDING?
      → for each: is the decision genuinely OPEN?        (R-0, utility)
         → which test(s) inform it?
            → can this patient have that test?           (eligibility)
               → which specific assay fits?              (guideline fit)
                  → will the result arrive in time?      (timing)
```

A decision that is not open needs no test, however eligible the patient. **R-0 runs before eligibility.** This is the single most important rule in the system: it is what prevents Concordance from recommending a test that will not change management — the fastest way to lose a specialist's trust.

### 1.1 Implementation tiers — READ BEFORE BUILDING

The architecture accommodates seven decisions. **The knowledge base currently supports one.** Building D2–D7's clinical logic against unsourced content would violate the prime directive and produce exactly the fabrication this system exists to prevent.

| Tier | Decisions | Build |
|---|---|---|
| **TIER 1 — fully implemented** | D1 (adjuvant chemo) | Trigger, R-0, eligibility gates, ASCO + NICE fit, timing, claim provenance. Complete and tested. |
| **TIER 2 — trigger only** | D2, D3, D4, D5, D6, D7 | `trigger()` only — it determines whether the decision is *pending*, which is what the completeness verdict counts. Eligibility, fit, and per-test logic are **explicitly stubbed and disabled**. |

**Why Tier 2 still matters.** A matched Tier-2 trigger is a useful provisional signal, but
it is not a confirmed omission. Concordance reports it as `POTENTIALLY_PENDING` and keeps it
out of confirmed omission totals and proposed orders until the complete clinical criteria
and test-selection guidance are implemented and verified.

A Tier 2 decision renders as:
```
D2 — Is this hereditary?           PENDING · no germline test on record
     Test selection guidance not yet available (knowledge base incomplete).
```
That is honest, useful, and does not fabricate. **Never** populate a Tier 2 decision with eligibility gates or assay recommendations from model knowledge.

Promoting a decision from Tier 2 to Tier 1 is a knowledge-base task, not an engineering one — the same sourcing process already completed for D1.

---

## 2. Patient data model

Fields marked **[req]** block evaluation of at least one decision if unknown. Everything else is optional and degrades gracefully.

### 2.1 Identity — display only, never used in logic
`patient_name` · `mrn` · `date_of_birth` · `sex` · `ordering_physician` · `institution`

### 2.2 Demographics & history
| Field | Type | Feeds |
|---|---|---|
| `age` **[req]** | integer | D1 utility, D2 risk criteria, ASCO age rules |
| `menopausal_status` **[req]** | `pre` \| `post` \| `unknown` | D1 fit, Prosigna gate |
| `family_history_breast_ovarian` | `none` \| `limited` \| `significant` \| `unknown` | D2 trigger |
| `ancestry_high_risk_founder` | boolean \| `unknown` | D2 trigger — ask only if D2 pending |
| `personal_history_prior_breast_ca` | boolean | D1 exclusion, D2 trigger |
| `ecog_performance_status` | 0–4 \| `unknown` | R-0 (chemo candidacy) |
| `significant_comorbidity` | boolean | R-0 (chemo candidacy) |
| `patient_declines_chemotherapy` | boolean | R-0 hard stop for D1 |
| `chemotherapy_feasibility` | `feasible` \| `not_feasible` \| `uncertain` \| `unknown` | D1 R-0 clinician assertion; never derived |

### 2.3 Pathology — from the report
| Field | Type | Feeds |
|---|---|---|
| `diagnosis_confirmed` **[req]** | boolean | all decisions |
| `histology` | `IDC` \| `ILC` \| `other` \| `unknown` | context |
| `invasive` **[req]** | boolean | D1 gate (DCIS excluded) |
| `histologic_grade` **[req for D1]** | 1 \| 2 \| 3 \| `unknown` | Oncotype size exception |
| `tumor_size_cm` **[req for D1]** | decimal | MammaPrint label, Oncotype exception |
| `er_status` **[req]** | `positive` \| `negative` | subtype derivation |
| `pr_status` | `positive` \| `negative` | recorded |
| `her2_status` **[req]** | `positive` \| `negative` \| `low` \| `ultralow` \| `unknown` | subtype, D3 |
| `her2_ihc_score` | `0` \| `1+` \| `2+` \| `3+` \| `unknown` | **D3 — required to distinguish low/ultralow** |
| `her2_ish_result` | `amplified` \| `not_amplified` \| `not_done` | D3 |
| `node_status` **[req]** | `negative` \| `micrometastasis` \| `1_to_3` \| `4_plus` \| `unknown` | R-0, D1 gates and fit |
| `ki67_percent` | integer \| `unknown` | R-0 supporting signal |
| `lvi` (lymphovascular invasion) | boolean \| `unknown` | R-0 supporting signal |
| `margin_status` | `negative` \| `positive` \| `n/a` | context |
| `specimen_type` | `core_biopsy` \| `surgical_excision` \| `fna_cytology` | tissue adequacy |
| `specimen_date` | date | staleness detection |
| `archival_block_available` | boolean \| `unknown` | tissue stewardship |
| `tissue_adequacy` | `adequate` \| `limited` \| `exhausted` \| `unknown` | modality selection |

### 2.4 Disease setting
| Field | Type | Feeds |
|---|---|---|
| `setting` **[req]** | `early_operable` \| `locally_advanced` \| `metastatic` | decision routing |
| `clinical_stage` | I–IV \| `unknown` | context — **must tolerate `unknown`; staging is frequently incomplete at order time** |
| `metastatic_sites` | list \| `unknown` | biopsy feasibility for D4 |
| `date_of_metastatic_diagnosis` | date \| `unknown` | timing |

### 2.5 Treatment history
| Field | Type | Feeds |
|---|---|---|
| `treatment_naive` **[req]** | boolean | D1 gate |
| `prior_neoadjuvant_therapy` | boolean | D1 exclusion |
| `prior_adjuvant_chemotherapy` | boolean | D1 exclusion |
| `completed_5yr_endocrine` | boolean | BCI inverse gate |
| `current_line_of_therapy` | integer \| `n/a` | D5, D7 |
| `progressing_on_endocrine_therapy` | boolean | **D5 trigger** |
| `prior_endocrine_agent` | `AI` \| `SERD` \| `tamoxifen` \| `none` | D5 context |
| `prior_adc_exposure` | boolean | D3 relevance |
| `chemotherapy_already_indicated` | boolean \| `unknown` | R-0 |
| `surgery_planned` | boolean \| `unknown` | **D2 timing urgency** |
| `treatment_start_target_date` | date \| `unknown` | timing feasibility |

### 2.6 Existing results — the omission-detection layer
| Field | Type | Purpose |
|---|---|---|
| `recurrence_assay_ordered` | `none` \| test id | D1 resolved? |
| `germline_testing_done` | `none` \| `brca_only` \| `panel` \| `unknown` | D2 resolved? |
| `somatic_ngs_done` | `none` \| `tissue` \| `ctdna` \| `both` | D4, D7 resolved? |
| `somatic_ngs_date` | date | staleness for re-test triggers |
| `pdl1_done` | boolean | D6 resolved? |
| `esr1_tested_this_progression` | boolean | **D5 — per-progression, not once-ever** |
| `her2_reassessed_for_low` | boolean | **D3 — the stale-result trap** |

### 2.7 Administrative
`payer` · `institution_formulary_preference` · `send_out_capability`
*(Coverage materially determines which assay is orderable. Modeled as advisory only — see §7.)*

### 2.8 Derived — never asked, always computed
```
subtype =
  her2_status IN (positive)                          → HER2_POSITIVE
  (er+ OR pr+) AND her2 IN (negative,low,ultralow)   → HR_POS_HER2_NEG
  er- AND pr- AND her2 IN (negative,low,ultralow)    → TNBC
  otherwise                                          → INDETERMINATE
```
Never ask for subtype directly. It is a consequence of receptor fields, and asking for it invites contradiction with the pathology report.

### 2.9 Structured clinical-history migration

The runtime model also supports additive structured history collections:

```text
progression_events[] + current_progression_event_id
specimens[]
molecular_tests[]
```

A progression event is a dated clinical occurrence. A specimen is collected material with
its own type, site, availability, and explicitly recorded adequacy. A molecular-test record
is an order and lifecycle record that may reference one event and one specimen. Its result
availability, result adequacy, and panel/analyte coverage are separate states.

The common test lifecycle is `NOT_ORDERED`, `ORDERED`, `SPECIMEN_PENDING`, `COLLECTED`,
`PROCESSING`, `RESULTED`, `FAILED`, `CANCELLED`, `INSUFFICIENT`, or `UNKNOWN`. An order does
not imply a result; a result does not imply coverage of every analyte; specimen adequacy does
not imply result availability; and none of these facts alone establishes decision
resolution.

This is a compatibility architecture, not a new clinical rule. Existing scalar fields in
§§2.3, 2.5, and 2.6 remain available to the current decision modules. Legacy normalization
may create `legacy_derived` specimen or test records only where an explicit recorded value
supports them. It must not fabricate progression events, dates, identifiers, specimens,
adequacy, or analyte coverage. D5 remains Tier 2 and trigger-only. D5 trigger and G-8
signals resolve from structured history when those collections are present; this does not
add assays, eligibility, fit, timing, or other recommendations.

#### 2.9.1 Authority, fallback, and conflict contract

Structured history and legacy scalar fields use the following strict precedence:

1. When a structured collection is supplied and passes validation, it is authoritative.
   An explicit empty array is a supplied, authoritative empty history.
2. Legacy fields are fallback-only for patient objects where the corresponding structured
   collection is absent.
3. A present but invalid structured collection fails validation. It must not be replaced or
   obscured by a legacy-derived collection.
4. A legacy boolean cannot override contradictory structured records. A legacy `true` must
   never be converted into a test linked to a fabricated progression event, specimen,
   identifier, or date, and it must not imply a result, adequacy, or analyte coverage.
5. A direct contradiction produces a structured `LEGACY_STRUCTURED_CONFLICT` warning. An
   unsafe or one-to-many mapping produces `LEGACY_STRUCTURED_AMBIGUITY`. Once a decision
   consumes structured history, a conflict relevant to that decision must yield
   `INDETERMINATE` until reconciled rather than a guessed answer.

Normalization records the source of each collection as `STRUCTURED`, `LEGACY_DERIVED`,
`ABSENT`, or `INVALID`. D5 converts relevant conflict/ambiguity warnings and invalid
`progression_events` / `molecular_tests` collections to `INDETERMINATE`. Other decisions
do not consume structured history yet.

---

## 3. Global rules

**G-1 — No inference on missing data.**
```
IF field required by a rule == unknown:
    decision_status = NEEDS_INFORMATION
    output = "Cannot evaluate [decision]: [field] required. (Rule [id])"
```
Never default. Never guess. `clinical_stage == unknown` must not block anything.

**G-2 — Diagnosis prerequisite.** All decisions require `diagnosis_confirmed == TRUE`. No molecular testing is recommended on an unconfirmed diagnosis.

**G-3 — Tissue stewardship.** When multiple decisions are pending and `tissue_adequacy IN (limited, exhausted)`, the engine must:
- prefer one comprehensive assay over sequential single-gene tests,
- prefer ctDNA where validated for that analyte,
- emit an explicit tissue-conflict warning naming the competing decisions.

**G-4 — Batch, don't serialize.** Fully implemented, confirmed recommendations are
presented as **one order set** with a combined turnaround estimate. Provisional Tier-2
findings remain in a separate verification review. Serial ordering across visits is a named
failure mode, not an acceptable output.

**G-5 — Guideline disagreement is displayed, never resolved.** ASCO and NICE positions are separate fields. Do not average, rank, or reconcile.

**G-6 — Claim provenance.** Company claims and neutral guideline positions are distinct fields, visually distinguished. A company's predictive claim is never rendered as a guideline position.

**G-7 — Timing feasibility.**
```
IF treatment_start_target_date != unknown:
    IF (today + test_turnaround_days) > treatment_start_target_date:
        flag = RESULT_MAY_ARRIVE_AFTER_DECISION_POINT
```
A result that lands after the decision has been made has no clinical value. Say so.

**G-8 — Re-test triggers.** A decision previously RESOLVED reopens when:
- new progression event (D5 — ESR1 is per-progression),
- new specimen from a different site (D3, D4),
- `somatic_ngs_date` predates a materially expanded panel (advisory only).

**G-9 — Additive posture.** Concordance surfaces pending decisions and unordered tests. It never instructs against a test the clinician has ordered, and never issues a treatment directive.

---

## 4. Decision registry

Seven decisions. Each has: trigger, utility gate (R-0), informing tests, eligibility, timing, and omission signature.

---

### D1 — Adjuvant chemotherapy in early HR+/HER2− · **TIER 1 — BUILD FULLY**
> *"Endocrine therapy alone, or add chemotherapy?"*

**Trigger**
```
PENDING_D1 =
    setting == early_operable
AND subtype == HR_POS_HER2_NEG
AND invasive == TRUE
AND treatment_naive == TRUE
AND personal_history_prior_breast_ca == FALSE
AND prior_neoadjuvant_therapy == FALSE
AND prior_adjuvant_chemotherapy == FALSE
```

**R-0 — Utility gate (runs first)**
```
DECISION_OPEN_D1 = NOT (chemo_certain OR chemo_excluded)

chemo_certain =
    node_status == 4_plus
 OR chemotherapy_already_indicated == TRUE
 OR (menopausal_status == pre AND node_status == 1_to_3)      ← RxPONDER; ASCO says do not test

chemo_excluded =
    patient_declines_chemotherapy == TRUE
 OR ecog_performance_status >= 3
 OR chemotherapy_feasibility == not_feasible

chemotherapy_feasibility IN (uncertain, unknown)
    → NEEDS_INFORMATION when no supported utility gate has already closed D1
```
`chemotherapy_feasibility` is asserted by the treating clinician. It is never derived from
age, grade, tumor size, ECOG alone, comorbidity alone, or any combination of patient
characteristics. Grade and tumor size remain available only to existing assay eligibility
rules.
FAIL → `"Recurrence assay not indicated — the chemotherapy decision is not open for this patient. [reason]"`
Rationale: a genomic score that cannot change management is cost, delay, and tissue for nothing.

**Eligibility gates** (only if R-0 passes)
| Rule | Condition | On failure |
|---|---|---|
| E1-1 | `invasive == TRUE` | DCIS → separate DCIS assay, not this category |
| E1-2 | `er+ OR pr+` AND `her2 IN (negative,low,ultralow)` | not indicated — HR+/HER2− only (ASCO hard stop) |
| E1-3 | `node_status != 4_plus` | no evidence with 4+ nodes (ASCO hard stop) |
| E1-4 | Prosigna: `menopausal_status == post` | not eligible — postmenopausal only |
| E1-5 | MammaPrint FDA label: `node IN (negative,micrometastasis)` AND `size ≤ 5.0` | off-label in US; CE extends to 1–3 nodes |
| E1-6 | Oncotype: `size > 1.0` OR `grade IN (2,3)` OR `node == micrometastasis` | ≤1cm/grade 1/node-neg — low absolute benefit |
| E1-7 | BCI: `completed_5yr_endocrine == TRUE` | **inverse gate** — BCI answers extended-endocrine, not this decision |

**Guideline fit — ASCO 2022**
```
post + node_negative/micromet  → Oncotype, MammaPrint, Prosigna, EndoPredict: RECOMMENDED
post + nodes_1_to_3            → Oncotype, MammaPrint, EndoPredict: RECOMMENDED
                                 Prosigna: INCONCLUSIVE
pre  + node_negative/micromet  → Oncotype: RECOMMENDED; others: NOT_RECOMMENDED
pre  + nodes_1_to_3            → ALL NOT_RECOMMENDED (blocked at R-0)
```

**Guideline fit — NICE DG58/HTG719** *(displayed alongside, never merged)*
```
node_negative → Oncotype, Prosigna, EndoPredict: OPTION if intermediate clinical risk
                (by Predict or Nottingham Prognostic Index)
                MammaPrint: NOT_RECOMMENDED
nodes_1_to_3  → MammaPrint, Prosigna: NOT_RECOMMENDED
                pre-menopausal: ALL NOT_RECOMMENDED
```

**Claim provenance** — Oncotype claims prognostic **and** predictive (TAILORx/RxPONDER); NICE rates the predictive evidence **uncertain**. Prosigna and EndoPredict: prognostic only. MammaPrint: FDA label prognostic-only; company argues predictive from newer registry data. Display all three positions distinctly.

**Timing** — Oncotype ≈2 weeks; MammaPrint ≈6 business days; others vary. Apply G-7 against `treatment_start_target_date`.

**Omission signature** — `PENDING_D1 == TRUE AND recurrence_assay_ordered == none`.

---

### D2 — Hereditary predisposition · **TIER 2 — TRIGGER ONLY**
> *"Is this germline — and does it change surgery, systemic therapy, and the family?"*

> **Build note.** Implement `trigger()` and the surgery-timing urgency flag only. Do **not** implement panel selection or eligibility — the trigger criteria below are simplified and require sourcing to a current NCCN version (§8.1). The pending/unordered detection and the surgery urgency flag are both sourced and safe to build.

The highest-leverage single test in breast cancer: one result can move **three** decisions simultaneously.

**Trigger** *(criteria simplified — see §8, requires NCCN verification)*
```
PENDING_D2 =
    diagnosis_confirmed == TRUE
AND germline_testing_done == none
AND ( age <= 50
   OR subtype == TNBC
   OR family_history_breast_ovarian == significant
   OR personal_history_prior_breast_ca == TRUE
   OR sex == male
   OR ancestry_high_risk_founder == TRUE
   OR setting == metastatic )
```

**R-0 — Utility gate**
```
DECISION_OPEN_D2 = TRUE unless germline_testing_done != none
```
Always open when untested — because it informs at least one of: PARP eligibility, surgical extent, family cascade testing. Rarely closed by utility.

**Eligibility** — germline testing requires a blood or saliva specimen. **A tumor NGS panel does not substitute.** This is a common and consequential conflation: somatic panels may incidentally flag BRCA variants but cannot establish germline status.

**Timing — critical**
```
IF surgery_planned == TRUE AND germline_testing_done == none:
    URGENCY = HIGH
    reason = "A germline result may alter surgical extent. Ordering after surgery
              forecloses that option."
```
This is the sharpest timing dependency in the entire system.

**Omission signature** — `PENDING_D2 == TRUE`, especially when D1 was ordered and D2 was not. **The single most common completeness gap this product exists to catch.**

---

### D3 — HER2-low / ultralow reassessment · **TIER 2 — TRIGGER ONLY**
> *"This says HER2-negative — but where on the spectrum?"*

> **Build note.** Implement `trigger()` and the stale-result detection only. Do **not** implement the IHC-score-to-category mapping below as a clinical determination — the ultralow definition requires confirmation against current CAP/ASCO guidance (§8.6). Flagging "HER2 status has not been reassessed for low/ultralow" is sourced and safe; *assigning* a category is not.

**Trigger**
```
PENDING_D3 =
    setting == metastatic
AND her2_status IN (negative, unknown)
AND her2_reassessed_for_low == FALSE
```

**R-0 — Utility gate**
```
DECISION_OPEN_D3 = prior_adc_exposure == FALSE
```
If the patient has already had the relevant ADC, reclassification may not change the next decision.

**What "reassessment" means** — often **re-reading existing IHC**, not a new specimen. If `her2_ihc_score` is recorded, the answer may already exist in the archived report.
```
her2_ihc_score == 0 with faint incomplete staining  → ULTRALOW
her2_ihc_score IN (1+)                              → LOW
her2_ihc_score == 2+ AND ish == not_amplified       → LOW
```

**Eligibility** — tissue IHC only. **Never ctDNA.** A liquid biopsy cannot answer this.

**Omission signature** — the **stale-result trap**: a report filed as "HER2 negative" before the low/ultralow categories carried therapeutic weight. Nobody re-orders it, because the chart already says negative. Highest-value catch in the metastatic setting.

---

### D4 — Targetable alteration in metastatic HR+/HER2− · **TIER 2 — TRIGGER ONLY**
> *"Is there a PI3K/AKT-pathway target?"*

> **Build note.** Implement `trigger()` and the tissue-vs-ctDNA modality rule (both sourced). Do **not** implement panel selection or vendor comparison — no panel-level knowledge base exists.

**Trigger**
```
PENDING_D4 =
    setting == metastatic
AND subtype == HR_POS_HER2_NEG
AND somatic_ngs_done == none
```

**R-0 — Utility gate**
```
DECISION_OPEN_D4 = ecog_performance_status <= 2
```
If the patient cannot receive systemic therapy, the target is academic.

**Analytes** — PIK3CA (~35–40% of this subtype), AKT1, PTEN.

**Modality**
```
IF tissue_adequacy IN (limited, exhausted) → ctDNA preferred
IF ctDNA negative for PIK3CA              → REFLEX TO TISSUE  (ctDNA-negative ≠ absent)
Prefer a metastatic-site specimen where feasible — alterations may be absent in the primary.
```

**Omission signature** — `PENDING_D4 == TRUE` in a patient already on second-line endocrine therapy who has never been profiled.

---

### D5 — Endocrine resistance mechanism · **TIER 2 — TRIGGER ONLY**
> *"Why did endocrine therapy stop working?"*

**The only decision with a hard temporal dependency.**

> **Build note.** Implement `trigger()`, the per-progression reset (G-8), and the ctDNA modality rule — all sourced and all high-value. This is the **highest-priority Tier 2 decision**: its omission signature (a "tested" flag carried forward across progressions) is catchable without any assay-selection knowledge.

**Trigger**
```
PENDING_D5 =
    setting == metastatic
AND subtype == HR_POS_HER2_NEG
AND progressing_on_endocrine_therapy == TRUE
AND esr1_tested_this_progression == FALSE
```

**R-0 — Utility gate**
```
DECISION_OPEN_D5 = a further endocrine-based line is being considered
```

**Critical timing rule**
```
ESR1 mutations are ACQUIRED under endocrine (especially AI) pressure.
Testing at diagnosis or before progression yields a FALSE NEGATIVE.
Test AT progression, and RE-TEST at each subsequent progression.
`esr1_tested_this_progression` is per-progression — never a once-ever flag.
```

**Modality** — **ctDNA preferred.** The mutation is often subclonal and may be absent from an older tissue block. Archival tissue is the wrong specimen here.

**Omission signature** — ESR1 recorded as "already tested" from a prior line, causing the current progression to go untested. G-8 reopens this decision on every new progression event.

---

### D6 — Immunotherapy in metastatic TNBC · **TIER 2 — TRIGGER ONLY**
> *"Is this patient a PD-L1 candidate?"*

> **Build note.** Implement `trigger()` and the tissue-IHC-only constraint. Do **not** implement assay-to-agent mapping (§8.4) — it is agent-specific and unsourced. Display the warning that PD-L1 assays are not interchangeable across agents; do not attempt to say which one applies.

**Trigger**
```
PENDING_D6 =
    setting == metastatic
AND subtype == TNBC
AND pdl1_done == FALSE
```

**R-0 — Utility gate**
```
DECISION_OPEN_D6 = immunotherapy is a candidate line for this patient
```

**Eligibility & specimen** — IHC only, never ctDNA. **The assay is drug-specific and antibody-clone-specific — results are not interchangeable across agents.** The engine must state which assay corresponds to the intended agent rather than reporting a generic "PD-L1 positive."

**Omission signature** — metastatic TNBC without PD-L1, where TNBC has few alternative targets.

---

### D7 — Tumor-agnostic options · **TIER 2 — TRIGGER ONLY**
> *"Anything that works regardless of subtype?"*

> **Build note.** Implement `trigger()` and retain the fold-into-D4 relationship as a
> provisional review note. It must not become a confirmed order recommendation while D7
> remains Tier 2.

**Trigger**
```
PENDING_D7 =
    setting == metastatic
AND current_line_of_therapy >= 2
AND somatic_ngs_done == none
```

**R-0 — Utility gate**
```
DECISION_OPEN_D7 = ecog_performance_status <= 2
```

**Analytes** — MSI-high / dMMR, TMB-high, NTRK fusion. Individually rare in breast cancer.

**Design note** — these are the **forgettable-because-rare** targets. The provisional review
may note the intended D4/D7 consolidation, but it must not emit a standalone or confirmed
order while the decision remains Tier 2.

**Omission signature** — a refractory patient never comprehensively profiled.

---

## 5. Cross-decision resolution

After all decisions are evaluated:

**5.1 Confirmed order-set consolidation (G-4)** — group only fully implemented, confirmed
pending recommendations by specimen requirement. Tier-2 provisional findings do not enter
the confirmed proposed order set:
```
TISSUE_IHC   : HER2 reassessment (D3), PD-L1 (D6)
TISSUE_NGS   : PIK3CA/AKT + tumor-agnostic panel (D4 + D7 — one panel)
CTDNA        : ESR1 (D5), PIK3CA if tissue limited (D4)
GERMLINE     : BRCA/PALB2 (D2) — blood/saliva, independent of tumor specimen
TUMOR_RNA    : recurrence assay (D1)
```
Present as a **single order set** with a combined turnaround estimate — not as a list of independent recommendations.

**5.2 Tissue conflict (G-3)**
```
IF tissue_adequacy IN (limited, exhausted) AND count(TISSUE_* decisions) > 1:
    emit TISSUE_CONFLICT naming the competing decisions,
    propose the ctDNA-eligible subset,
    identify which decision genuinely requires tissue (D3, D6 — IHC-only).
```

**5.3 Timing summary (G-7)** — one line per confirmed pending decision: turnaround vs.
`treatment_start_target_date`, with any implemented test whose result may arrive too late
explicitly flagged.

**5.4 Completeness verdict** — the headline output:
```
confirmed_pending · confirmed_omissions · potential_pending · potential_omissions ·
needs_information · outside_scope · timing_risks · tissue_conflicts
```

---

## 6. Output contract

**Per decision**
```
{
  decision_id, decision_question
  decision_status: PENDING | POTENTIALLY_PENDING | NEEDS_INFORMATION | RESOLVED |
                   NOT_APPLICABLE | CLOSED_BY_UTILITY | OUTSIDE_SCOPE | INDETERMINATE
  implementation_status: IMPLEMENTED | PARTIALLY_IMPLEMENTED
  provenance: { rule_id, claim_ids[], source_ids[] }
  utility: { open: bool, rule_id, reason, provenance }
  trigger_trace: [ { condition, patient_value, met } ]
  tests: [ {
      test_id, role
      eligibility: ELIGIBLE | NOT_ELIGIBLE | INDETERMINATE
      failed_gate: rule_id | null
      gate_checklist: [ { rule_id, requirement, patient_value, met,
                          claim_ids[], source_ids[] } ]
      asco_fit, nice_fit, guidelines_disagree
      claim_type, claim_source
      specimen_required, turnaround_days, timing_flag
      kb_source_ids: [S1..S6]
  } ]
  omission_flag: bool                 // confirmed findings only
  potential_omission_flag: bool       // provisional Tier-2 findings only
  urgency: ROUTINE | HIGH
}
```

**Session-level**
```
{
  patient_summary, decisions[], order_set[],
  tissue_conflicts[], timing_risks[], completeness_verdict,
  kb_version, evaluated_at
}
```

**The `gate_checklist` is the anti-vagueness mechanism.** Every line shows the requirement, **the patient's actual value**, and whether it was met. The clinician watches the rule execute against their patient — never a generic statement of policy.

### 6.1 Claim-level evidence foundation

Clinical and operational concepts are stored separately:

```text
Source → publication or document
Claim  → one independently reviewable statement supported by a source
Rule   → executable behavior supported by one or more claims
Test   → assay, modality, or testing concept involved in a decision
```

The structured trace is `UI statement → rule ID → claim ID → source ID + exact source
locator`. Legacy `kb_source_ids` remain in the output for compatibility; the new
`provenance` objects add claim-level links without changing visible wording or evaluation
behavior.

The current registry is an architectural migration of repository-existing `S1`–`S6`
information only. Its sources are `UNVERIFIED`, its claims are `AUTHOR_REVIEWED`, its rules
are `NOT_CLINICALLY_REVIEWED`, and its knowledge snapshot is
`PROTOTYPE_NOT_CLINICALLY_VALIDATED`. These labels must not be strengthened without
documented review. Unknown metadata remains `null`.

Evidence validation is pure and independent of patient evaluation. Errors or warnings about
missing links, duplicate IDs, statuses, reviewers, or supersession never alter a patient
outcome. Metadata alone cannot promote D2–D7, add an assay recommendation, or change
eligibility or completeness counts.

---

## 7. Coverage & administrative

Payer coverage frequently determines which assay is orderable, independent of guideline fit. Modeled as **advisory only**: coverage data is regional, volatile, and cannot be maintained to the same standard as guideline content. Concordance may surface *known* constraints, clearly dated and marked advisory. **It must never present coverage as a clinical recommendation, and never suppress a clinically indicated test on coverage grounds.**

---

## 8. Explicitly unresolved — requires verification before build

Flagged honestly rather than assumed:

1. **D2 germline trigger criteria** — simplified above. Real criteria are NCCN's, are detailed, and change. **Must be sourced to a current NCCN version before implementation.**
2. **R-0 `chemo_certain` thresholds — resolved by removal.** `grade 3 AND size >5cm` was
   unsourced and is not an automatic exclusion. No replacement clinical rule was inferred.
3. **Numeric assay cutoffs** — Recurrence Score and ROR band boundaries live in package inserts not yet retrieved. Absent from this spec by design.
4. **D6 PD-L1 assay/agent mapping** — assay-specific and agent-specific; requires per-agent sourcing.
5. **Chemotherapy feasibility — resolved as explicit input.** The undefined
   `chemo_not_feasible` concept was replaced by clinician-asserted
   `chemotherapy_feasibility`; it is never derived.
6. **HER2 ultralow definition** — the operational IHC-0-with-faint-staining criterion should be confirmed against current CAP/ASCO guidance.
7. **Neoadjuvant pathway** — this spec addresses adjuvant and metastatic settings. The neoadjuvant decision path (including post-neoadjuvant residual-disease decisions) is **out of scope for v2.0** and must not be silently approximated.

---

## 9. Implementation requirements

1. All decision logic in **one module**. No clinical reasoning anywhere else in the codebase.
2. Rule order is fixed: **G-2 → trigger → R-0 → eligibility → fit → timing.** R-0 never runs after eligibility.
3. Every displayed statement carries a `kb_source_id`. **No source, no display.**
4. Zero runtime text generation. All text is a template populated from the knowledge base.
5. The rule module is pure: patient object in → result out. No I/O, no network, no model call. Fully unit-testable.
6. Every rule in this document requires a test case, including each `unknown`-field path.
7. Knowledge-base version is stamped on every session output.
8. Items in §8 must be resolved or explicitly disabled before any clinical-facing use.
9. **Tier discipline (§1.1).** Tier 2 decisions implement `trigger()` and their
   explicitly-noted sourced rules only. A matched Tier-2 trigger returns
   `POTENTIALLY_PENDING` with `PARTIALLY_IMPLEMENTED`; unavailable eligibility, assay
   selection, fit, and timing sections return `NOT_IMPLEMENTED`. No Tier 2 decision may
   emit an assay recommendation or enter confirmed omission totals.
10. **No inferred judgment (§0.1).** Any input requiring clinical judgment is asked, never
    derived. If a judgment field is `unknown`, the dependent rule returns
    `NEEDS_INFORMATION` and names the field. `INDETERMINATE` is reserved for malformed or
    contradictory input. The system does not estimate performance status, chemotherapy
    tolerance, or patient preference.
