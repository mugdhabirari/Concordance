# Concordance — Breast Diagnostic Readiness Specification

**Version:** 0.1 · **Scope:** newly diagnosed breast-cancer documentation readiness · **Mode:** local educational demonstration

## Product boundary

Concordance evaluates whether a structured case contains a coherent, traceable diagnostic workup record. It does **not** diagnose cancer, interpret images, select treatment, calculate TNM stage, or replace pathology/oncology review.

The output is a deterministic review queue:

```text
local FHIR fixture or entered case
  → normalized diagnostic case
  → readiness checks
  → missing / conflicting / review-required findings
  → source and input trace
```

No value is inferred from a neighboring field. A documented stage group is carried through; Concordance does not derive it from T/N/M.

## Canonical case

The evaluator consumes `DiagnosticCase`:

- `case_id`
- `patient`: display-only name and MRN
- `diagnosis`: primary site, confirmation status, disease type, histology, invasive status, and grade.[1][3]
- `specimen`: specimen identifier/type/date, report identifier/date, adequacy, and archival-block state.[3][4]
- `biomarkers`: ER, PR, and HER2 result objects with result, method, quantitative value where applicable, controls, and report date.[2][4][5]
- `staging`: documented stage group, T/N/M categories, basis, status, and assessed date.[1][3]
- `evidence`: local input/provenance records

The sentinel `UNKNOWN` is first-class. `PENDING`, `NOT_PERFORMED`, and `INDETERMINATE` remain distinct from `UNKNOWN`.

## Readiness checks

| Check | Question | Blocking when unresolved |
|---|---|---|
| `DX-001` | Is a breast primary diagnosis explicitly documented? | Yes |
| `DX-002` | Is the core pathology characterization present and internally consistent? | Yes |
| `DX-003` | Are ER, PR, and HER2 results documented with enough detail to review? | Yes |
| `DX-004` | Is the active specimen traceable and adequate/flagged for review? | Yes |
| `DX-005` | Is stage documentation present without silently calculating it? | Yes |

Each check returns `SATISFIED`, `NEEDS_INFORMATION`, `CONFLICTING`, `REVIEW_REQUIRED`, `NOT_CONFIRMED`, or `OUT_OF_SCOPE`, plus field-level facts, actions, rule ID, claim IDs, and source IDs.

## Aggregate status

- `DOCUMENTATION_COMPLETE`: all blocking checks satisfied; special review flags may still be present.
- `INCOMPLETE`: one or more required facts are unknown, pending, not performed, or absent.
- `CONFLICTING`: the supplied record contains incompatible values that must be reconciled.
- `NOT_CONFIRMED`: the case does not explicitly document a confirmed diagnosis.
- `OUT_OF_SCOPE`: the supplied primary site is not breast.

`DOCUMENTATION_COMPLETE` means the record is complete enough for qualified clinical review. It never means the patient is diagnosed, staged, or treatment-ready by the software.

## Safety and provenance policy

- A source-backed rule may expose a review action; it may not turn a missing fact into a clinical conclusion.
- ER low-positive and unusual/discordant biomarker cases are surfaced for adjudication rather than collapsed into ordinary positive/negative values.[4]
- HER2 IHC 2+ without an explicit resolving ISH result is incomplete; status is not inferred from IHC alone.[5]
- Every check exposes its implementation status and clinical-review status. The initial implementation is `IMPLEMENTED` in software but `NOT_CLINICALLY_REVIEWED`.
- Sources are stored as a separate local registry and retain their URLs, access date, and verification status.

## Sources

[1] https://www.cancer.gov/types/breast/diagnosis — NCI — How Is Breast Cancer Diagnosed?
    > "A biopsy is the only sure way to diagnose breast cancer."
[2] https://www.cancer.gov/types/breast/diagnosis/breast-cancer-biomarker-tests — NCI — Tests for Breast Cancer Biomarkers
    > "Breast cancer cells are usually tested for certain biomarkers, including estrogen receptors, progesterone receptors, and HER2, to help determine the stage of the cancer and plan treatment."
[3] https://cap.org/protocols-and-guidelines/cancer-reporting-tools/cancer-protocol-templates — CAP — Cancer Protocol Templates
    > "The CAP Cancer Protocols provide guidelines for collecting the essential data elements for complete reporting of malignant tumors and optimal patient care."
[4] https://ascopubs.org/doi/10.1200/JCO.19.02309 — ASCO/CAP — ER/PgR Testing Guideline Update
    > "New reporting recommendations are made for cases with 1-10% ER expression to acknowledge the more limited data on endocrine responsiveness in this group and overlapping features with ER negative cancers."
[5] https://ascopubs.org/doi/10.1200/JCO.22.02864 — ASCO/CAP — HER2 Testing Guideline Update
    > "The 2018 ASCO-CAP recommendations for HER2 testing are affirmed."
