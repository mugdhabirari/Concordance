# Concordance

**Patient-specific molecular-testing decision support for breast cancer.** Concordance uses a
patient's documented clinical history, disease state, prior treatments, existing results, and
available specimens to determine which molecular-testing decisions may need consideration, which
are already covered, and which facts are still missing before the next treatment decision.

Concordance answers:

> **For this patient and decision point, which molecular information is relevant, what is already
> covered or pending, and what still needs review?**

The default workspace is **Molecular workup**. It evaluates the D1–D7 molecular-testing pathways
and presents every pathway once under a patient-facing workup status. **Record readiness** remains
available as Layer 1: it validates whether explicit pathology, ER/PR/HER2, specimen, and stage facts
are usable, missing, conflicting, pending, or unknown before those facts are trusted downstream.

Concordance flags molecular-testing decisions for physician consideration. It does not place
orders, diagnose, calculate stage, select treatment, or interpret a holistic workup as ordering
every possible test. The physician retains final review and ordering authority.

> ⚠️ **Educational concept — not a clinical tool and not for use in patient care.**
> Guideline- and label-level summary, point-in-time snapshot. Verify against current
> NCCN / ASCO / CAP / NICE guidance. Defer to a qualified clinician.

---

## What it does

The primary molecular-workup flow is:

```text
patient information
  → Layer 1: record validation
  → Layer 2: deterministic D1–D7 decision evaluation
  → Layer 3: patient-specific molecular workup
```

The output groups every D1–D7 decision as **Consider ordering**, **Already complete**, **Pending**,
**Needs more information**, **Not currently applicable**, or **May need reassessment**. Because
D2–D7 are not yet mature enough to emit definitive recommendations, a matched Tier-2 trigger uses
the additional safety state **Potential gap — verify**. **Pending** and **Already complete** require an
explicit structured link between the test record and its D1–D7 decision; Concordance never assumes
coverage from a test name alone. Each decision exposes patient facts, satisfied and unsatisfied
prerequisites, the rule used, rationale, evidence source, and pathway implementation status.

The supporting Record readiness layer accepts a normalized `DiagnosticCase` and runs five
independent checks:

1. confirmed breast primary;
2. pathology characterization;
3. ER / PR / HER2 result detail and internal consistency;
4. active specimen traceability and adequacy;
5. documented stage and supporting T/N/M record.

It returns one aggregate status — `DOCUMENTATION_COMPLETE`, `INCOMPLETE`, `CONFLICTING`,
`NOT_CONFIRMED`, or `OUT_OF_SCOPE` — plus field-level facts, missing fields, conflicts, review
flags, next review actions, a deterministic rule trace, and source IDs. It never calculates stage
or infers a diagnosis, receptor result, specimen suitability, or treatment.

The D1–D7 engine is the core product layer. D1 additionally reports assay eligibility, separate
ASCO and NICE positions, and modeled timing. D2–D7 remain trigger-only and do not provide complete
eligibility, assay-selection, guideline-fit, or turnaround evaluation. That boundary is
intentional and visible in both the workup summary and detailed trace.

The seven decisions:

| ID | Decision | Tier |
|----|----------|------|
| **D1** | Adjuvant chemotherapy in early HR+/HER2− (recurrence assay) | **Tier 1 — fully built** |
| D2 | Hereditary predisposition (germline) | Tier 2 — trigger only |
| D3 | HER2-low / ultralow reassessment | Tier 2 — trigger only |
| D4 | Targetable alteration in metastatic HR+/HER2− (PIK3CA/AKT) | Tier 2 — trigger only |
| D5 | Endocrine resistance mechanism (ESR1) | Tier 2 — trigger only |
| D6 | Immunotherapy in metastatic TNBC (PD-L1) | Tier 2 — trigger only |
| D7 | Tumor-agnostic options (MSI/TMB/NTRK) | Tier 2 — trigger only |

**Tier scoping is intentional.** The knowledge base currently supports D1 in depth.
D2–D7 implement `trigger()` (which is enough to flag "this decision may be pending and no
test is on record") plus explicitly supported helper information. A matched Tier-2 trigger
is `POTENTIALLY_PENDING`, not a confirmed omission. They are not fully
implemented decisions: eligibility, assay selection, guideline fit, per-test output, and
turnaround modeling are explicitly unavailable. No Tier-2 decision emits an assay
recommendation from unsourced content. Promoting a decision to Tier 1 is a knowledge-base
sourcing task, not only an engineering task.

---

## Architecture

**Deterministic rule engine. No LLM in the decision path.** Given the same patient and the
same evaluation date, the clinical rules return the same result. `evaluateSession()` uses
the current date unless `today` is injected, so `evaluated_at` and date-dependent timing
results can vary across runs. D1 test statements carry the applicable numbered rules and
claim-level provenance that resolves through claim IDs to knowledge-base source IDs
(`S1`–`S6`) and exact repository locators. Tier-2 output is explicitly labeled
trigger-only. Nothing is generated by a model at runtime.

The rule engine performs no I/O, network request, or model call. Its date dependency is
injectable, making it fully testable with zero UI and reproducible under a fixed `today`.

The three product layers remain distinct. Record readiness never substitutes for the molecular
decision engine, and a complete readiness review does not mean the molecular workup is complete.
Likewise, an applicable decision does not prove that an order should be placed; that remains a
physician judgment.

Fixed evaluation order (never varies): **G-2 → trigger → R-0 utility → eligibility → fit →
timing.** R-0 (does this decision genuinely change management?) runs *before* eligibility —
the single most important ordering rule, so Concordance never recommends a test that cannot
change management.

```
src/
  engine/                 pure rule engine (no React)
    status.js             STATUS / ELIGIBILITY / URGENCY / SPECIMEN enums
    globalRules.js        G-1..G-9 (missing-data, diagnosis, tissue, batching,
                          guideline-disagreement, provenance, timing, re-test, additive)
    triLogic.js           3-valued (Kleene) comparators + trigger resolver
    decisions/            one module per decision (D1 full; D2–D7 trigger-only)
    evaluateDecision.js   runs the fixed pipeline for one decision
    crossDecision.js      order-set consolidation, tissue conflict, timing, verdict
    evaluate.js           evaluateSession() — the session-level entry point
  data/
    patientModel.js       58-field patient model, derived subtype, `unknown` first-class
    clinicalHistory.js    event/specimen/test records, normalization, and pure lookups
    clinicalHistoryValidation.js pure structural and referential validation
    kb.js                 compatibility-preserving KB and evidence loader facade
    evidence.js           independent evidence records and rule-provenance lookup
    evidenceValidation.js pure registry validation (no I/O or outcome changes)
    intakeVisibility.js   progressive-disclosure logic for the intake form
  adapters/                local FHIR → normalized-case adapters (no network)
    fhirToPatient.js       local FHIR → D1–D7 patient adapter
    fhirToDiagnosticCase.js local diagnostic-readiness adapter
  diagnostics/             diagnostic-readiness model, rules, provenance, evaluator
    diagnosticCase.js      nested Layer 0 case with explicit unknown/pending states
    diagnosticEvidence.js  rule → claim → source metadata for the diagnostic pathway
    evaluateDiagnosticReadiness.js five-check deterministic evaluator
  components/             intake + results UI (no clinical logic)
  styles/index.css        clinical, dense styling; semantic colour only

files/                    source of truth (read-only reference)
    concordance_decision_logic_v2.md   authoritative D1–D7 specification (molecular completeness)
    diagnostic_readiness_spec.md       diagnostic-readiness pathway contract
    recurrence_assays_kb.json          D1 assay facts, eligibility, ASCO/NICE rules (S1–S6)
    breast_cancer_kb.json              biomarker records
    evidence/                          structured provenance foundation
      sources.json                     publication/document records (S1–S6 migrated)
      claims.json                      atomic, independently reviewable statements
      rules.json                       executable rule-to-claim metadata
      tests.json                       assays kept distinct from claims and sources
      kb_snapshot.json                 version/cutoff/review-status metadata
    BUILD_BRIEF.md                     the build instructions this repo was built against
```

### Design invariants

- **No inference on missing data (G-1).** Every field can be `unknown`, a first-class
  value. A rule needing an unknown field returns `NEEDS_INFORMATION` and names the field —
  never a default, never a guess. `INDETERMINATE` is reserved for malformed or
  contradictory input.
- **Additive, never restrictive (G-9).** Surfaces pending decisions and unordered tests;
  never instructs against a test already ordered, never issues a treatment directive.
- **Test-recommendation, never treatment-recommendation.** Drug names appear only inside a
  rationale ("why order this"), never as a directive.
- **Guideline disagreement is displayed, never resolved (G-5).** ASCO and NICE positions
  are separate fields; company claims are visually distinct from guideline positions (G-6).
- **`subtype` is derived, never asked** — computed from receptor fields (§2.8).
- **Clinical judgment is explicit.** `chemotherapy_feasibility` is asserted by the treating
  clinician as `feasible`, `not_feasible`, `uncertain`, or `unknown`; it is never inferred
  from age, grade, size, ECOG alone, comorbidity alone, or combined characteristics.

### Record-readiness pathway

The supporting validation layer follows:

```text
local synthetic FHIR Bundle
  → fhirToDiagnosticCase()
  → nested DiagnosticCase
  → evaluateDiagnosticReadiness()
  → readiness status + five checks + rule trace
```

The evaluator distinguishes `UNKNOWN`, `PENDING`, `NOT_PERFORMED`, and `INDETERMINATE`.
`DOCUMENTATION_COMPLETE` means the supplied record is complete enough for qualified clinical
review; it does not mean the software diagnosed, staged, or selected treatment. Source-backed
ER/HER2 handling and the no-stage-inference boundary are defined in the cited
[`diagnostic_readiness_spec.md`](./diagnostic_readiness_spec.md) contract.

The first diagnostic source registry is deliberately marked `UNVERIFIED` and
`NOT_CLINICALLY_REVIEWED`. Sources and claims are visible in each check, but they are not a
substitute for clinical validation.

### Clinical-history foundation

The patient model supports three independent structured histories:

- A **clinical event** records when a progression occurred and which event is current.
- A **specimen** records collected material, its source, availability, and explicitly
  recorded adequacy. Multiple specimens can coexist.
- A **molecular test** records an order and its lifecycle, links to an event and specimen,
  and separately records result availability, result adequacy, and panel/analyte coverage.

These concepts are deliberately not interchangeable. An order is not a result; a resulted
test does not prove that every analyte was covered; an adequate specimen does not prove that
the test produced a usable result; and none of those states alone resolves a clinical
decision. `src/data/clinicalHistoryValidation.js` reports structured errors and warnings
without mutating records or evaluating decisions.

Legacy scalar fields remain available to the current D1–D7 modules. Normalization derives
conservative, `legacy_derived` specimen or test records only where a legacy value explicitly
supports them, and never invents dates, identifiers, progression events, or coverage. The
new history model is an architecture foundation only: it does not deepen D5, promote D2–D7,
or change clinical recommendations or completeness semantics.

#### Structured authority and legacy fallback

The migration follows a fail-closed precedence contract:

1. A supplied structured collection is authoritative after validation. Presence matters:
   an explicit `[]` means an authoritative empty history.
2. Legacy fields are fallback-only when the corresponding structured collection is absent.
3. Invalid structured input produces validation errors and never activates legacy fallback.
4. Legacy booleans cannot override contradictory structured records. A legacy `true` can
   produce only an unlinked `legacy_derived` record when fallback is needed; it cannot
   fabricate an event, specimen, identifier, date, result, adequacy, or coverage.
5. Comparable contradictions emit `LEGACY_STRUCTURED_CONFLICT`; unsafe one-to-many mappings
   emit `LEGACY_STRUCTURED_AMBIGUITY`. A future decision that depends on either condition
   must return `INDETERMINATE` until the records are reconciled rather than guessing.

`clinical_history_sources` records `STRUCTURED`, `LEGACY_DERIVED`, `ABSENT`, or `INVALID`
for each collection so this precedence survives repeated normalization. Conflict validation
is implemented now; decision-level enforcement is a prerequisite for, not an implementation
of, future D5 work. Current D1–D7 outputs remain unchanged.

### Safety status model

Decision status and implementation status are separate:

- `PENDING` means a fully implemented rule confirms an open, unaddressed testing decision.
- `POTENTIALLY_PENDING` means a provisional Tier-2 trigger matched and requires verification.
- `NEEDS_INFORMATION` means required information is missing or unknown.
- `INDETERMINATE` is reserved for malformed, contradictory, or uninterpretable input.
- `OUTSIDE_SCOPE` means the specification explicitly excludes that pathway; it is not a
  synonym for `NOT_APPLICABLE`.
- D1 is `IMPLEMENTED`; D2–D7 are `PARTIALLY_IMPLEMENTED`. Their unavailable detailed
  sections report `NOT_IMPLEMENTED` without changing the patient-specific decision status.

Completeness output separates confirmed and potential findings. Tier-2 potential omissions
do not increase `confirmed_omissions` and never enter the confirmed proposed order set.

### Frontend workflow design

The frontend opens on **Molecular workup** and shows the three product layers explicitly:
**Validate record → Evaluate D1–D7 → Review molecular workup**. Molecular intake is organized around
patient/disease context, treatment/progression, and prior testing/specimens. The result begins with
patient-facing status counts and grouped D1–D7 decisions; each actionable item has an expandable
**Why is this test being suggested?** trace. The lower technical view retains the full evaluator
contract for auditability.

The Record readiness layer keeps case context visible and presents its five checks as a review
queue. Public Tempus Next, Trapelo Health, Flatiron Assist, and Elsevier ClinicalPath materials
informed the persistent-context and point-of-review patterns; the evidence and comparison limits are recorded in
[`files/frontend_competitor_patterns.md`](./files/frontend_competitor_patterns.md).

Concordance does not claim their EHR integration, population dashboards, ordering, treatment,
prior-authorization, or AI capabilities. The frontend remains local, synthetic, deterministic, and
an unvalidated prototype.

---

## Running

Requires Node 20.19+ / 22.12+ (Vite 8; developed on Node 24).

```bash
npm install       # first time only
npm run dev       # Vite dev server with HMR → http://localhost:5173/
```

The app opens on **Molecular workup**. Load the local synthetic D5 / ESR1 case or enter documented
facts manually, then press **Evaluate molecular workup** to classify all D1–D7 pathways. Nothing is
evaluated until Evaluate is pressed. Switch to **Record readiness** to exercise the supporting
five-check diagnostic validation layer.

```bash
npm run build     # production build
npm run preview   # preview the production build
npm test          # run the unit tests once (vitest)
npm run coverage  # tests with coverage report
```

---

## Local MVP demos

The default intake includes **Load synthetic D5 / ESR1 demo**. It loads
`src/data/demoFixtures/d5-esr1-progression.json` through the pure local patient adapter, then runs
the D1–D7 engine. The fixture intentionally produces D5 `POTENTIALLY_PENDING`, displayed as
**Potential gap — verify**, because D5 is Tier-2 trigger-only. It does not make a clinical assay
recommendation.

The Record readiness intake includes **Load synthetic diagnostic case**. It loads the local FHIR Bundle
`src/data/demoFixtures/newly-diagnosed-breast-readiness.json` through
`src/adapters/fhirToDiagnosticCase.js`, then routes it through
`evaluateDiagnosticReadiness()`. The fixture is intentionally complete and produces five
satisfied checks so the report can be understood immediately. It is fictional, local, and
not connected to an EHR.

## Tests

`npm test -- --reporter=dot` → **248 passing** across 19 files, verified 2026-09-14. The engine
carries deep coverage; the React tree has full-render smoke tests for both layers, the three-stage
product hierarchy, all-seven-decision workup classification, explanation content, explicit structured-order
pending classification, and local demo entry points. Every diagnostic rule retains complete, incomplete, conflict, unknown, and
boundary-path coverage.

---

## Scope, stubs, and what a human must verify

This build **matches the spec as written. It does not establish clinical validity — that
requires human review.**

Items the spec (§8) flagged as unresolved are **disabled, not fabricated**:

- The unsourced R-0 grade-3 / >5 cm automatic hard stop was removed; grade and size remain
  only in existing sourced assay-eligibility rules.
- The undefined `chemo_not_feasible` concept was replaced by the explicit clinician-provided
  `chemotherapy_feasibility` field. Significant comorbidity does not imply infeasibility.
- D2 simplified NCCN risk criteria — disabled; D2 fires on the sourced core
  (`diagnosis_confirmed AND germline_testing_done == none`).
- D3 IHC-score → low/ultralow category mapping — flags "not reassessed", never assigns a category.
- D6 PD-L1 assay/agent mapping — warns assays are not interchangeable; never says which applies.
- G-8 NGS panel-staleness verdict — no sourced reference date; advisory only.

The explicitly unsupported locally advanced/neoadjuvant D1 pathway renders as
**`OUTSIDE_SCOPE`**. Metastatic-only decisions that do not apply to a locally advanced
patient remain **`NOT_APPLICABLE`**; the two meanings are not conflated.

See [`BUILD_LOG.md`](./BUILD_LOG.md) for the full task-by-task log, every judgment call, and
the complete list of what to verify.

---

## Provenance

Concordance keeps four concepts separate:

```text
Source (publication/document)
  → Claim (one reviewable statement)
    → Rule (executable behavior)
      → Test (assay/modality involved in a decision)
```

Structured D1 output can now trace a displayed statement as `rule_id → claim_ids →
source_ids`; each claim also stores an exact locator into the existing repository evidence.
The diagnostic-readiness checks expose the same shape through the local
`src/diagnostics/diagnosticEvidence.js` registry and link to the NCI/CAP/ASCO-CAP source
records used to define the documentation checks. The legacy KB files and `kb_source_ids`
remain compatible. The validator reports missing references, duplicate IDs, invalid statuses,
supersession cycles, missing reviewers, and Tier-2 implementation violations without changing
patient outcomes.

This is an architectural foundation, not new evidence or clinical validation. All six
migrated sources are currently `UNVERIFIED`; claims are only `AUTHOR_REVIEWED`; rules are
`NOT_CLINICALLY_REVIEWED`; and the snapshot is
`PROTOTYPE_NOT_CLINICALLY_VALIDATED`. D2–D7 remain partially implemented. Future evidence
must be added as versioned source and atomic claim records, receive documented review, and
then be linked to rule metadata before it can support executable behavior.

Built with [Claude Code](https://claude.com/claude-code). Vite + React 19, no UI framework,
Vitest for tests. Knowledge bases are dated, point-in-time snapshots, not living data.
