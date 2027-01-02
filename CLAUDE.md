# CLAUDE.md

This file provides repository guidance for coding assistants working on Concordance.

## What this is

Concordance is a molecular-test completeness checker for oncologists. It covers breast
cancer and non-small cell lung cancer, each in its own folder. For each test that matters it asks: should this patient have this result by now, and do they? It is
an educational concept, not a clinical tool and not for use in patient care.

The earlier D1–D7 decision modules were replaced in CON-021 by one test table, one tree and
one checker. Do not reintroduce decision codes or per-decision modules. Historical and
unrelated reference artifacts remain under `files/`.

## Scope and safety

- Never invent clinical content. Everything medical lives in `src/cancers/<cancer>/`. A row is
  allowed in only if the FDA lists the test as a companion diagnostic, or a guideline body
  (ASCO, NCCN, ESMO, NICE) recommends it for a decision in that cancer.
- Cancers never share medicine. Each has its own questions, tree, test table, row ids and
  sources. Two cancers may not use the same question name, even for a test with the same
  name. `src/cancers/separation.test.js` checks this for every cancer listed.
- The first question is always which cancer it is. Never guess it from the other answers. A
  cancer without a table gets "not covered", never an empty all-clear.
- Every row needs a rule with the same id in `files/evidence/rules.json`, linked to claims
  and sources. A test fails if it is missing.
- Nothing in `src/engine/` names a cancer, a gene or a test. Adding a test, a guideline or a
  cancer must never need a change there.
- A blank field is never treated as "no". It gives "can't tell" and names what is needed.
- The results screen uses plain words and shows no internal codes.
- Recommend tests, never treatments. Show ASCO and NICE side by side, never merged or ranked.
- No model call in the checker. AI may read reports or draft table rows only when a person
  confirms the output.

## Running and verification

Requires a Node version supported by Vite 8 (Node 20.19+ or 22.12+).

```bash
npm install       # first-time project-local dependency installation
npm run dev       # development server at http://localhost:5173/
npm run build     # production build
npm run preview   # preview the production build
npm test          # Vitest suite
npm run coverage  # Vitest with V8 coverage
npm run map       # redraw the pictures in docs/ after changing a tree, a test table or the evidence
```

The latest documented verification on 2027-01-01 is 285 passing tests across 15 test files.
Treat this as a dated result rather than a permanent invariant; rerun the suite after code
changes.

## Current application flow

1. `src/main.jsx` mounts `App`.
2. `src/App.jsx` owns the patient, current view and evaluated session in React state.
3. `src/components/PatientIntake.jsx` renders one form. `src/data/intakeVisibility.js` asks
   which cancer first. That cancer's `form.js` then shows only what its tree needs, and what
   the table rows in play need.
4. Nothing is evaluated live. The user presses **Check tests**.
5. `src/engine/evaluate.js` runs the tree and the checker and builds the session.
6. `src/components/ResultsView.jsx` shows the patient, a one-line answer, then each test.

Saved patients live in this browser's local storage only. There is no backend, API call, EHR
integration, authentication system, or LLM in the decision path.

## Repository structure

```text
src/
  App.jsx                       application state and navigation
  components/
    PatientIntake.jsx, Field.jsx, CaseRail.jsx
    ResultsView.jsx             results in plain words, sources one click away
    labels.js                   display text for stored values and answers
  data/
    patientModel.js             shared fields, plus the fields of every cancer
    intakeVisibility.js         which questions the form shows
    unknown.js                  the one "not answered" value
    examplePatients.js          the invented patients of every cancer
    upgradeSavedPatient.js      one-time upgrade for patients saved before CON-021
    caseLibrary.js, sessionPersist.js   local storage
    clinicalHistory.js          structured history records and pure helpers
    clinicalHistoryValidation.js
    kb.js, evidence.js, evidenceValidation.js   evidence loaders and checks
  cancers/
    index.js                    the list of cancers; add a new one here
    separation.test.js          proves cancers do not mix
    breast/
      index.js                  everything the engine needs to know about breast cancer
      fields.js                 its questions
      form.js                   which of them to show
      type.js, tree.js          cancer type, and where the patient is
      testTable.js              ITS TEST TABLE
      recurrenceAssays.js       ASCO and NICE positions side by side
      examples.js               five invented patients
    lung/                       the same parts; lung_ in front of every question name
  engine/                       shared by every cancer, names none of them
    checker.js                  the same four checks on every row
    conditions.js               yes, no(reason), unsure(what is needed)
    rowFields.js                the questions the rows in play bring along
    history.js                  reads a test's state from structured history or the form
    evaluate.js                 entry point, headline and sources
    triLogic.js, dates.js       unknown-safe comparisons and dates

files/
  recurrence_assays_kb.json     recurrence-test facts and guideline positions
  breast_cancer_kb.json         biomarker reference
  evidence/                     sources, claims, rules, tests, snapshot, review log
  concordance_decision_logic_v2.md   superseded D1–D7 specification, kept for history
  other files                   older briefs, prototypes and unrelated reference material
```

Tests are colocated with the relevant `src/` modules. `dist/`, `coverage/`, and
`node_modules/` are generated and ignored by Git.

## Data model and intake

`src/data/patientModel.js` is the active runtime patient model: the shared fields, the fields of
every cancer, and `createPatient()`. `cancer` is asked first. Patients saved before that
question existed are breast cancer patients.

In breast cancer the type is computed from ER, PR and HER2 (`src/cancers/breast/type.js`) and is
never asked. HER2 2+ without an ISH
result, or a status that contradicts the IHC or ISH result, leaves the type unsettled.

Every test on file is stored the same way: `not_done`, `ordered`, `on_file` (or a result) and
`failed`. `not_done` is an answer; `unknown` is not.

`chemotherapy_decision` is stated by the treating clinician (`open`, `given`, `ruled_out`).
Never derive it from age, grade, tumor size, ECOG, comorbidity or any combination.

Older answers such as `recurrence_assay_ordered` stay in the field list for saved patients
and the structured-history rules. The form does not show them and the checker does not read
them.

`src/data/clinicalHistory.js` adds structured `progression_events`, `specimens`, and
`molecular_tests` collections plus `current_progression_event_id`. Keep clinical events,
collected specimens, test orders, result availability, adequacy, analyte coverage, and
decision resolution separate. In particular, `ORDERED` is not `RESULTED`, and `RESULTED`
does not establish coverage of an analyte.

`src/engine/history.js` reads the structured collections when they were supplied, and the
form answers otherwise. When normalizing legacy data:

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
   history. A test that depends on such a warning must return "can't tell" until
   reconciled.

`clinical_history_sources` preserves whether each collection is `STRUCTURED`,
`LEGACY_DERIVED`, `ABSENT`, or `INVALID`. Do not remove or overwrite that provenance during
normalization. `history.js` turns relevant conflicts and invalid collections into "can't
tell", never into "missing" or "done".

`files/layer0_patient_profile_schema.json` is reference material, not a runtime import.
Keep this distinction explicit to avoid assuming that edits to the JSON schema
automatically change the form.

The intake uses progressive disclosure. This controls which questions are shown; it must
not become an independent source of clinical recommendations.

## Decision engine

The engine is independent of React.

```text
tree (situation + cancer type) -> rows of the test table -> four checks on each row
  1. Does it apply to this patient?        no -> NOT_NEEDED        blank -> CANT_TELL
  2. Could the result still change a decision?   no -> NOT_NEEDED
  3. Is there a result?                    none -> MISSING         ordered -> WAITING
  4. Can that result still be relied on?   no -> REPEAT            yes -> DONE
```

Rows are independent, so several tests can be open at once. Everything runs again on every
check, because one result can open the next question.

`NOT_COVERED` marks situations the table does not handle yet (DCIS, cancer back only in the
breast or nearby nodes, recurrence scores in locally advanced cancer, small cell lung cancer).
`NOT_YET_RECOMMENDED` shows a test with the reason it is not suggested (MRD).

To add a test or follow a new guideline:

1. Add sources and claims in `files/evidence/`, and a rule whose id matches the row.
2. Add or edit the row in that cancer's `testTable.js`. List any new questions in `asks`.
3. Add the fields to that cancer's `fields.js`, and tests for the row's boundaries.

To add a cancer:

1. Write its tree and test table in a document and have Mugdha approve them first.
2. Add its folder with the same parts as `breast/`, and its sources, claims and rules. Each rule
   carries the cancer it belongs to.
3. List it in `src/cancers/index.js`. Add tests for its own boundaries.

In lung cancer a gene report counts only for the genes ticked in `lung_genes_reported`, and nothing
ticked means unknown. Once one gene change is found the rest are not chased: a design choice, not a
guideline rule (`CLM-LUNG-ONE-DRIVER`). Rows for squamous cancer are separate because NCCN decides
them case by case; keep both positions visible.

The ESR1 repeat interval (3 months) is a placeholder taken from trial practice. No guideline
states one.

## Evidence governance

`files/evidence/` is the structured provenance layer. `sources.json` describes documents;
`claims.json` stores one independently reviewable statement per record; `rules.json` links
executable rule IDs to claims; `tests.json` describes assays without treating them as
sources or recommendations; and `kb_snapshot.json` records the prototype snapshot.

`src/data/evidenceValidation.js` is pure and must remain independent of patient evaluation.
Its errors and warnings never alter a clinical result. Sources `S1`–`S39` are `VERIFIED`,
which means the citation was checked, not that the full text was read: each record's
`license_notes` says what was read. Claims are `AUTHOR_REVIEWED`, rules are
`NOT_CLINICALLY_REVIEWED`, and the snapshot is `PROTOTYPE_NOT_CLINICALLY_VALIDATED`. The 41
D1–D7 and global rules are kept with a `retired` note and are not in use.

Future evidence changes must preserve the trace `UI statement → rule ID → claim ID → source
ID + exact locator`, document reviewer identity before using `CLINICALLY_REVIEWED`, and
version or supersede records without deleting history. Metadata alone must never change
patient outcomes.

## Determinism qualification

The clinical rules contain no network, model, or random input. Given the same patient and
the same injected evaluation date, they produce the same clinical result.

`evaluateSession(patient)` defaults `today` to the current date. Consequently,
`evaluated_at` and date-dependent timing results can vary across runs. Tests or workflows
that require strict reproducibility must call `evaluateSession(patient, { today })` with a
fixed date.

## Documentation hierarchy

- `README.md` is the front page, written for people outside biology. It says only what Concordance is and how
  the logic works: no real gene names, no cancer types, no status section (a test checks the names). Detail
  belongs in `docs/full-map.md`. Every picture in `docs/` is drawn by
  `scripts/make-map.mjs` and `scripts/front-page.mjs`; never edit the SVG files by hand.
- `src/cancers/<cancer>/testTable.js` with `files/evidence/` is the authoritative clinical logic.
- `files/concordance_decision_logic_v2.md` and `files/BUILD_BRIEF.md` are superseded history.
- `files/evidence/` is the structured provenance registry; legacy KB JSON remains supported.
- `BUILD_LOG.md` is the historical engineering record; preserve dated test counts and add
  new verification entries instead of rewriting history.
- `BOARD.md` is the lightweight task tracker.

Knowledge bases are dated snapshots. Clinical validity and currency require qualified
human review against current guidance.
