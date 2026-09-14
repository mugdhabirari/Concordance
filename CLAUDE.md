# CLAUDE.md

This file provides repository guidance for coding assistants working on Concordance.

## What this is

Concordance is an evidence-grounded, patient-specific molecular-testing decision-support
prototype for breast cancer. It uses documented disease context, treatment/progression history,
existing results, and specimen context to determine which D1–D7 testing decisions apply, what is
already covered, and what needs more information before the next treatment decision. Record
readiness is the supporting validation layer, not the end product. It is not for patient care.

The current application replaces the older Assay Navigator implementation. Do not expect
the removed Assay Navigator components or its live recommendation-list architecture to be
present under `src/`. Historical and unrelated reference artifacts remain under `files/`.

## Scope and safety

- Never invent clinical content. Clinical rules must trace to
  `files/concordance_decision_logic_v2.md`, `files/recurrence_assays_kb.json`, or
  `files/breast_cancer_kb.json`.
- Keep sources, atomic claims, executable rules, and tests/assays as separate records.
  A source ID alone does not establish rule support: the rule must link to a claim, and
  the claim must link to an existing source and exact locator.
- D1 is Tier 1: it implements the complete pipeline defined by the current specification.
- D2-D7 are Tier 2 and trigger-only. They may detect a potentially pending/unordered decision and expose
  explicitly supported helper information, but they do not implement complete eligibility,
  assay selection, guideline fit, per-test recommendations, or turnaround modeling.
- Preserve `NEEDS_INFORMATION`, `INDETERMINATE`, `NOT_IMPLEMENTED`, and `OUTSIDE_SCOPE` outcomes when the
  provided sources do not support a stronger result.
- Recommend tests, never treatments. Keep guideline positions and company claims distinct.
- The physician retains final review and ordering authority. Never imply that Concordance places
  orders or that a holistic molecular workup means ordering every possible test.
- Keep the three product layers explicit: record readiness → D1–D7 decision engine →
  patient-specific molecular workup.

## Running and verification

Requires a Node version supported by Vite 8 (Node 20.19+ or 22.12+).

```bash
npm install       # first-time project-local dependency installation
npm run dev       # development server at http://localhost:5173/
npm run build     # production build
npm run preview   # preview the production build
npm test          # Vitest suite
npm run coverage  # Vitest with V8 coverage
```

The latest documented verification on 2026-08-05 is 209 passing tests across 11 test files.
Treat this as a dated result rather than a permanent invariant; rerun the suite after code
changes.

## Current application flow

1. `src/main.jsx` mounts `App`.
2. `src/App.jsx` opens on Molecular workup and owns the molecular patient, supporting diagnostic
   case, current layer, and evaluated results in browser memory.
3. `src/components/PatientIntake.jsx` groups progressive-disclosure inputs into patient/disease,
   treatment/progression, and testing/specimen context.
4. Nothing is evaluated live. The user presses **Evaluate molecular workup**.
5. `src/engine/evaluate.js` evaluates D1–D7 and assembles the deterministic session output.
6. `src/components/ResultsView.jsx` classifies all seven decisions exactly once into patient-facing
   workup groups, exposes the **Why** trace, and retains the detailed technical evaluator output.
7. `src/diagnostics/` and the diagnostic components provide the separate Layer-1 Record readiness
   workflow; `DOCUMENTATION_COMPLETE` never means the molecular workup is complete.

Patient state is browser-memory-only. There is no backend, persistence layer, API call,
EHR integration, authentication system, or LLM in the decision path.

## Repository structure

```text
src/
  App.jsx                     application state and intake/results navigation
  main.jsx                    browser entry point
  components/
    Field.jsx                 generic field controls
    PatientIntake.jsx         guided molecular patient-context intake
    ResultsView.jsx           grouped molecular workup + technical trace
    DiagnosticIntake.jsx      supporting record-readiness intake
    DiagnosticResultsView.jsx supporting record-readiness results
    labels.js                 display labels for engine/data tokens
  data/
    patientModel.js           58-field patient model and derived subtype
    clinicalHistory.js        structured history records, legacy normalization, pure helpers
    clinicalHistoryValidation.js pure history validation with errors and warnings
    intakeVisibility.js       progressive-disclosure form flow
    kb.js                     compatibility-preserving KB/evidence loader facade
    evidence.js               independent evidence records and provenance lookup
    evidenceValidation.js     pure registry validation
  engine/
    status.js                 shared output enums
    triLogic.js               three-valued comparisons and trigger resolution
    globalRules.js            global rules G-1 through G-9
    evaluateDecision.js       fixed per-decision evaluation pipeline
    crossDecision.js          batching, conflicts, timing, and verdict
    evaluate.js               session-level entry point
    decisions/                D1-D7 modules and registry
  diagnostics/                Layer-1 record-readiness model and evaluator
  styles/index.css            global clinical UI styling

files/
  BUILD_BRIEF.md                  implementation brief
  concordance_decision_logic_v2.md authoritative decision specification
  concordance_case_study.md       product intent
  recurrence_assays_kb.json       D1 assay and guideline facts
  breast_cancer_kb.json           breast-cancer biomarker reference
  evidence/                       structured sources, claims, rules, tests, and snapshot
  layer0_patient_profile_schema.json reference schema; not the active runtime model
  nsclc_*                         legacy/reference extension material; unused at runtime
  molecular_test_ordering.html    older standalone prototype; unused by the React app
  sample_ops_simulator.html       separate operations simulator; unrelated to runtime
```

Tests are colocated with the relevant `src/` modules. `dist/`, `coverage/`, and
`node_modules/` are generated and ignored by Git.

## Data model and intake

`src/data/patientModel.js` is the active runtime patient model. It contains 58 field
descriptors, `createPatient()`, the first-class `unknown` value, and `deriveSubtype()`.
Subtype is computed from receptor fields and is never directly collected.

`chemotherapy_feasibility` is a treating-clinician assertion with values `feasible`,
`not_feasible`, `uncertain`, or `unknown`. Never derive it from age, grade, tumor size,
ECOG alone, comorbidity alone, or any combination of patient characteristics.

`src/data/clinicalHistory.js` adds structured `progression_events`, `specimens`, and
`molecular_tests` collections plus `current_progression_event_id`. Keep clinical events,
collected specimens, test orders, result availability, adequacy, analyte coverage, and
decision resolution separate. In particular, `ORDERED` is not `RESULTED`, and `RESULTED`
does not establish coverage of an analyte.

The structured collections are an additive migration layer. Existing decision modules may
continue reading legacy scalar fields until a separately sourced and reviewed clinical-rule
task migrates them. Do not deepen D5 or reinterpret D1–D7 while changing this model. When
normalizing legacy data:

- never invent a progression event from `progressing_on_endocrine_therapy`;
- never invent dates, record IDs, specimens, adequacy, or analyte coverage;
- mark derived records `legacy_derived` and retain their `legacy_source_fields`;
- treat an explicitly supplied structured collection as authoritative, including `[]`;
- preserve unknown clinical information as `null`, `UNKNOWN`, or an empty collection—not
  as a false clinical conclusion.

`src/data/clinicalHistoryValidation.js` is pure. Validation errors or warnings must not
modify patient records, resolve decisions, or become new clinical rules.

### Structured-history precedence contract

Apply this order exactly:

1. A present, valid structured collection is authoritative, including explicit `[]`.
2. Use legacy fields only if the corresponding structured collection is absent.
3. If structured input is present but invalid, return validation errors; never fall back.
4. Never allow a legacy boolean to override contradictory structured history or create a
   fabricated progression, specimen, identifier, date, result, adequacy, or coverage link.
5. Emit `LEGACY_STRUCTURED_CONFLICT` for direct contradictions and
   `LEGACY_STRUCTURED_AMBIGUITY` when a legacy scalar cannot map safely to structured
   history. Any future decision that depends on such a warning must return
   `INDETERMINATE` until reconciled.

`clinical_history_sources` preserves whether each collection is `STRUCTURED`,
`LEGACY_DERIVED`, `ABSENT`, or `INVALID`. Do not remove or overwrite that provenance during
normalization. Before implementing structured D5 logic, add the decision-level conflict
gate and tests; the current validation policy does not authorize deeper D5 behavior.

`files/layer0_patient_profile_schema.json` is reference material, not a runtime import.
Keep this distinction explicit to avoid assuming that edits to the JSON schema
automatically change the form.

The intake uses progressive disclosure. This controls which questions are shown; it must
not become an independent source of clinical recommendations.

## Decision engine

The engine is independent of React. Its fixed evaluation order is:

```text
G-2 diagnosis prerequisite
  -> trigger
  -> R-0 utility (Tier 1)
  -> eligibility (Tier 1)
  -> guideline fit (Tier 1)
  -> timing (Tier 1)
```

D1 runs the full Tier-1 path and has implementation status `IMPLEMENTED`. D2-D7 return
after a provisional trigger as `POTENTIALLY_PENDING` with implementation status
`PARTIALLY_IMPLEMENTED`; their eligibility, assay-selection, fit, and timing sections
deliberately return `NOT_IMPLEMENTED` and emit no assay recommendations.

Missing inputs use three-valued logic. A rule that requires an unknown value returns
`NEEDS_INFORMATION` and must not silently treat it as false. `INDETERMINATE` is reserved
for malformed or contradictory input. A genuine applicability mismatch returns
`NOT_APPLICABLE`; an explicitly excluded pathway returns `OUTSIDE_SCOPE`.

`src/engine/crossDecision.js` puts only fully implemented confirmed recommendations into
the proposed order set, then builds separate confirmed/potential completeness counts.
Tier-2 findings remain a verification review and cannot create confirmed orders or inflate
confirmed omissions.

## Evidence governance

`files/evidence/` is the structured provenance layer. `sources.json` describes documents;
`claims.json` stores one independently reviewable statement per record; `rules.json` links
executable rule IDs to claims; `tests.json` describes assays without treating them as
sources or recommendations; and `kb_snapshot.json` records the prototype snapshot.

`src/data/evidenceValidation.js` is pure and must remain independent of patient evaluation.
Its errors and warnings never alter a clinical result. The current migration contains only
repository-existing `S1`–`S6` information: sources are `UNVERIFIED`, claims are
`AUTHOR_REVIEWED`, rules are `NOT_CLINICALLY_REVIEWED`, and the snapshot is
`PROTOTYPE_NOT_CLINICALLY_VALIDATED`.

Future evidence changes must preserve the trace `UI statement → rule ID → claim ID → source
ID + exact locator`, document reviewer identity before using `CLINICALLY_REVIEWED`, and
version or supersede records without deleting history. Metadata alone must never promote
D2–D7 or change patient outcomes.

## Determinism qualification

The clinical rules contain no network, model, or random input. Given the same patient and
the same injected evaluation date, they produce the same clinical result.

`evaluateSession(patient)` defaults `today` to the current date. Consequently,
`evaluated_at` and date-dependent timing results can vary across runs. Tests or workflows
that require strict reproducibility must call `evaluateSession(patient, { today })` with a
fixed date.

## Documentation hierarchy

- `README.md` is the current project overview.
- `files/concordance_decision_logic_v2.md` is the authoritative clinical decision
  specification.
- `files/BUILD_BRIEF.md` records the implementation requirements.
- `files/evidence/` is the structured provenance registry; legacy KB JSON remains supported.
- `BUILD_LOG.md` is the historical engineering record; preserve dated test counts and add
  new verification entries instead of rewriting history.
- `BOARD.md` is the lightweight task tracker.

Knowledge bases are dated snapshots. Clinical validity and currency require qualified
human review against current guidance.
