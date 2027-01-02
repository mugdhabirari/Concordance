# BUILD LOG — Concordance

Autonomous build against `files/BUILD_BRIEF.md` and `files/concordance_decision_logic_v2.md`.
This log is the first thing the human reads. Written after every task.

---

## CURRENT VERIFICATION (2026-09-09)

- `npm test -- --reporter=dot` passes: **222 tests across 12 test files**.
- `npm run build` passes with Vite 8.1.5 (50 modules transformed).
- The 2026-08-05 count of **209 tests across 11 test files** remains the historical
  pre-CON-017 result and is not rewritten.

### D5 structured-history binding (CON-017)

- D5 trigger and G-8 now resolve `progressing_on_endocrine_therapy` and
  `esr1_tested_this_progression` from structured `progression_events` /
  `molecular_tests` when those collections are present, including explicit `[]`.
- Legacy booleans remain fallback-only when the corresponding collection is absent or
  legacy-derived. Invalid D5 collections never fall back.
- ESR1 is tested this progression only when a current-progression molecular test covers
  ESR1 (`testCoversAnalyte` or `test_id` `esr1`) and `isTestResultAvailable`. ORDERED /
  PROCESSING does not count; a prior-progression result does not count.
- `evaluateDecision` maps D5-relevant `LEGACY_STRUCTURED_CONFLICT` /
  `LEGACY_STRUCTURED_AMBIGUITY` warnings to `INDETERMINATE` with `invalid_field` set.
  The gate is D5-only and does not change D1–D4/D6/D7.
- D5 remains Tier-2 trigger-only. No assays, eligibility, fit, or timing were added.

---

## CURRENT VERIFICATION (2026-08-05)

- `npm test -- --reporter=dot` passes: **209 tests across 11 test files**.
- `npm run build` passes with Vite 8.1.5 (48 modules transformed).
- Earlier counts below are retained as historical results from their respective build
  stages: T10 completed with 116 tests, and the 2026-07-30 post-build fixes brought the
  suite to 128 tests.
- Determinism is conditional on the evaluation date: the clinical rules are reproducible
  for the same patient and injected `today`, while `evaluateSession()` otherwise uses the
  current date for `evaluated_at` and timing calculations.
- D1 is the only fully implemented decision. D2–D7 are Tier-2 trigger-only decisions;
  complete eligibility, assay selection, guideline fit, per-test recommendations, and
  turnaround modeling remain `NOT_IMPLEMENTED` by design.

### Priority 1 safety semantics refactor (CON-012)

- Added clinician-asserted `chemotherapy_feasibility` (`feasible`, `not_feasible`,
  `uncertain`, `unknown`) to the patient model and early-disease intake. Legacy objects
  missing the field normalize to `unknown`; the value is never inferred.
- Removed the unsourced grade-3/tumor-size automatic D1 hard stop and its runtime warning.
  Grade and tumor size remain only in existing assay-eligibility rules.
- Replaced the undefined `chemo_not_feasible` concept with the explicit clinician input.
  `not_feasible` closes D1; `uncertain`/`unknown` return `NEEDS_INFORMATION`; malformed
  values return `INDETERMINATE`. Existing ECOG behavior was preserved without expansion.
- Separated patient decision status from implementation status. D1 is `IMPLEMENTED`;
  D2–D7 are `PARTIALLY_IMPLEMENTED`; their unavailable detailed sections report
  `NOT_IMPLEMENTED`.
- Tier-2 matches now return `POTENTIALLY_PENDING` and `potential_omission_flag`. They do
  not increment confirmed omissions, emit assay recommendations, enter the confirmed
  proposed order set, or create confirmed tissue conflicts.
- Completeness output now separates confirmed pending/omissions, potential
  pending/omissions, needs-information, outside-scope, timing-risk, and tissue-conflict
  counts.
- `OUTSIDE_SCOPE` applies to the explicitly unsupported locally advanced/neoadjuvant D1
  pathway. Metastatic-only D3–D7 remain `NOT_APPLICABLE` for that patient state.

### Priority 2 evidence foundation (CON-013)

- Added independent structured registries for 6 existing sources, 21 atomic claims, 41
  executable-rule metadata records, 5 existing D1 tests/assays, and one knowledge snapshot.
- Migrated only repository-existing `S1`–`S6` information. Unknown bibliographic metadata
  remains `null`; no evidence was researched, downloaded, invented, or treated as clinically
  validated.
- Added the pure `validateEvidenceRegistry()` utility. It reports referential-integrity,
  duplicate-ID, invalid-status, missing-reviewer, supersession-cycle, unsupported-rule, and
  Tier-2 implementation problems without network access, file mutation, or patient-outcome
  changes.
- Extended structured decision output with `rule_id → claim_ids → source_ids` provenance
  while preserving existing clinical wording, legacy `kb_source_ids`, D1 behavior,
  completeness counts, and the confirmed proposed order set.
- The snapshot review status is `PROTOTYPE_NOT_CLINICALLY_VALIDATED`. All 6 migrated sources
  remain `UNVERIFIED`, claims default to `AUTHOR_REVIEWED`, and rules remain
  `NOT_CLINICALLY_REVIEWED`. Validation therefore returns 27 intentional warnings: 6
  unverified sources and 21 rules that still lack supporting claims.
- D2–D7 remain `PARTIALLY_IMPLEMENTED`, trigger-only, and unable to become fully implemented
  through metadata alone. No commercial assay recommendation was added.

### Priority 3 clinical-history model (CON-014)

- Added additive structured collections for progression events, specimens, and molecular
  test history, including an explicit current-progression reference, test lifecycle,
  specimen/event links, result and adequacy states, and panel/analyte coverage.
- Added pure lookup helpers for current progression, test history, progression/specimen
  linkage, analyte coverage, active orders, and available results. These helpers are not
  yet used to deepen D5 or any other clinical decision.
- Added conservative legacy normalization. Existing scalar fields remain available to
  D1–D7; explicit structured arrays are authoritative; no progression event is fabricated
  from the legacy endocrine-progression boolean; and derived records never invent dates,
  identifiers, specimens, or coverage.
- Added pure validation for duplicate IDs, missing references, lifecycle and chronology
  errors, specimen requirements, analyte and panel shape, adequacy, and contradictory
  states. Validation returns structured errors and warnings and cannot change an outcome.
- Kept clinical events, specimens, orders, results, adequacy, coverage, and decision
  resolution as separate concepts. No clinical rule, guideline interpretation, assay,
  omission classification, evidence record, or recommendation changed.

### Structured-history authority policy (CON-015)

- Defined and tested an explicit precedence contract: valid supplied structured histories
  are authoritative, including `[]`; legacy fields are fallback-only; and malformed
  structured input fails validation without activating fallback.
- Added `clinical_history_sources` provenance with `STRUCTURED`, `LEGACY_DERIVED`, `ABSENT`,
  and `INVALID` states so authority survives repeated normalization.
- Added pure conflict detection. Directly comparable contradictions return
  `LEGACY_STRUCTURED_CONFLICT`; legacy scalar data that cannot map safely to structured
  records returns `LEGACY_STRUCTURED_AMBIGUITY`.
- Confirmed that a legacy true value can create only an explicitly uncertain, unlinked
  fallback record and cannot fabricate progression, specimen, identifier, date, result,
  adequacy, or coverage relationships.
- This is a prerequisite contract for future D5 integration, not D5 implementation. A
  future decision affected by a conflict must return `INDETERMINATE`; current D1–D7
  behavior remains unchanged.

---

## POST-BUILD FIXES (2026-07-30)

Three fixes requested after review. All committed with tests; at that point the full suite
was **128 passing**.

- **Fix 1 — G-1 in trigger precedence.** `resolveTrigger` previously let *any* false
  condition short-circuit to NOT_APPLICABLE, which could let a definitively-false **state**
  field mask an **unknown** required field (e.g. `esr1_tested==true` masking an unknown
  `progressing_on_endocrine_therapy`). Reworked precedence: conditions are now tagged
  `applicability` (setting, subtype, hard exclusions) vs `state`. Order is
  **applicability-false → NOT_APPLICABLE**, then **any unknown → INDETERMINATE (named)**,
  then **state-false → NOT_APPLICABLE**, then PENDING. Routing (wrong setting/subtype)
  still yields NOT_APPLICABLE; a missing state field can no longer disappear a decision.
  Audited and tagged all D1–D7 triggers. (The originally-cited D2 germline-unknown case
  already returned INDETERMINATE; the real gap was the state-masks-applicability case,
  now fixed and tested.)
- **Fix 2 — `SETTING_NOT_COVERED`.** Added the status + `UNCOVERED_SETTINGS =
  ['locally_advanced']`. Setting-routed decisions (D1, D3–D7, tagged `meta.setting_routed`)
  now return SETTING_NOT_COVERED with a §8-item-7 reason for a locally-advanced/neoadjuvant
  patient, instead of a misleading NOT_APPLICABLE. D2 (setting-independent) still evaluates.
- **Fix 3 — verdict distinguishes zero from unknown.** `completenessVerdict` now reports
  `fully_evaluated`, `indeterminate_count`, `setting_not_covered_count`, `blockers`, and
  `blocking_reasons`. When anything is INDETERMINATE or SETTING_NOT_COVERED the results
  header shows "Evaluation incomplete — counts withheld" with the blocking reasons instead
  of a clean `0 · 0 · 0 · 0` (a nonzero pending count is still shown as a real finding).
  "Zero is a finding; unknown is not."

---

## COMPLETED

- **T1 — Foundation** — Verified the Vite/React app builds and `npm run dev` serves
  (HTTP 200 on :5173). Created the target folder structure `src/engine/`,
  `src/engine/decisions/`, `src/data/`, `src/components/`, `src/styles/`. Added
  `src/data/kb.js` — the single point where the raw KB JSON (`recurrence_assays_kb.json`,
  `breast_cancer_kb.json`) enters the app, exposing the S1–S6 source catalog and a KB
  version stamp. Removed the old Assay Navigator `src/` clinical logic and components
  (see DECISIONS) and replaced `App.jsx` with a Concordance shell. — commit: (see git log)

- **T2 — Types & data model** — `src/data/patientModel.js`: `UNKNOWN` sentinel,
  `FIELD_CATALOG` (57 fields grouped/ordered per spec §2.1–2.7 with type, options,
  req/reqFor, and `feeds`), `createPatient()` (every non-identity field defaults to
  `UNKNOWN` — no silent defaults), `isUnknown()`, and `deriveSubtype()` (spec §2.8).
  Verified: all-unknown patient constructs without throwing; subtype derives to
  INDETERMINATE when receptors are unknown/partial, and correctly for HER2+, HR+/HER2−,
  TNBC. `subtype` is computed, never an input field.

- **T3 — Global rules G-1..G-9** — `src/engine/status.js` (STATUS/ELIGIBILITY/URGENCY/
  TIMING_FLAG/TIER/SPECIMEN enums) and `src/engine/globalRules.js`. Algorithmic rules
  implemented fully: G-1 `requireFields` (INDETERMINATE naming the field), G-2
  `diagnosisPrerequisite`, G-7 `timingFeasibility` (injectable `today`, never fabricates
  a date), G-8 `esr1ReopensOnProgression`. Cross-decision/display rules expose testable
  primitives reused in T5/T8: G-3 `tissueConflict`, G-4 `combinedTurnaround` (MAX not sum
  — parallel, not serial), G-5 `guidelinesDisagree` (never merges), G-6 `isCompanyClaim`,
  G-9 `isAdditiveOnly`. Added vitest; `npm test` wired. 23 unit tests pass (≥1 per rule).
  **Note:** G-8 NGS panel-staleness verdict is DISABLED, not guessed — the
  "materially expanded panel" reference date is unsourced (§8). Logged under VERIFY.

- **T4 — Decision registry D1..D7** — `src/engine/triLogic.js` (Kleene 3-valued
  comparators + `resolveTrigger`), `src/engine/decisions/` one file per decision plus
  `index.js` registry. **D1 (Tier 1)** built fully: `trigger`, `utilityGate` (R-0),
  `eligibility` (E1-1..E1-7 per test with gate_checklists), `fit` (ASCO+NICE read from
  KB `guideline_rules`, kept separate, disagreement flagged), `claims` (company vs
  neutral distinct), `timing` (KB turnaround + G-7), `omission`. **D2–D7 (Tier 2)**:
  `trigger()` plus each decision's explicitly-sourced helper (D2 surgeryUrgency, D3
  stale-result + specimen constraint, D4/D5 modality, D5 per-progression reset, D6
  interchangeability warning, D7 fold-into-D4); eligibility/fit/timing return
  NOT_IMPLEMENTED. 64 tests pass (statuses PENDING/NOT_APPLICABLE/CLOSED_BY_UTILITY/
  INDETERMINATE covered; disabled rules verified).
  **Disabled per prime directive / §8:** R-0 grade-3/size-5cm exclusion (R0-c4),
  R-0 comorbidity/chemo_not_feasible (R0-e3), D2 simplified NCCN risk criteria, D3
  IHC→category mapping, D6 assay/agent mapping. See DECISIONS + VERIFY.

- **T5 — Cross-decision resolution** — `src/engine/evaluateDecision.js` runs the fixed
  §9.2 pipeline (G-2 → trigger → R-0 → eligibility → fit → timing; R-0 never after
  eligibility) and emits the §6 per-decision object. `src/engine/crossDecision.js`:
  `consolidateOrderSet` (§5.1 — groups pending tests by specimen bucket; D4+D7 collapse
  to one TISSUE_NGS panel), `tissueConflictReport` (§5.2 — names competitors, proposes
  ctDNA subset, marks IHC-only D3/D6 as tissue-required), `timingSummary` (§5.3),
  `completenessVerdict` (§5.4 headline). Verified: a metastatic patient with 5 pending
  decisions yields ONE consolidated order set (4 buckets, D4+D7 merged), a tissue
  conflict, and the correct headline counts. 5 tests pass.

- **T6 — Output contract** — `src/engine/evaluate.js` `evaluateSession(patient, {today})`
  emits the exact §6 session structure: `patient_summary` (subtype derived, never asked),
  `decisions[]` (sorted omissions→HIGH urgency→routine), `order_set[]`, `tissue_conflicts[]`,
  `timing_risks[]`, `completeness_verdict`, `kb_version`, `evaluated_at`. The clinical
  evaluation is reproducible when `today` is injected; without it, the current date is
  used for timestamps and timing calculations. Verified with the D1 worked example: every
  `gate_checklist` line carries `rule_id`/`requirement`/`patient_value`/`met`
  (anti-vagueness); ASCO & NICE separate and disagreement flagged; company claim vs neutral
  view distinct; every displayed test carries `kb_source_ids`. All-unknown patient → all
  decisions INDETERMINATE, 0 pending, nothing fabricated. 12 T6 tests; full suite 81 pass.

- **T7 — Intake UI (Layer 0)** — `src/data/intakeVisibility.js` (progressive disclosure:
  core routing fields always; D2 germline + D1-early or D3–D7-metastatic domains revealed
  by setting once diagnosis confirmed; administrative omitted). `src/components/Field.jsx`
  (renders each field by type; **no pre-selected default** — value is UNKNOWN until chosen;
  explicit "Unknown" control on every clinical field), `labels.js` (option display text),
  `PatientIntake.jsx` (single continuous grouped form, one Evaluate button, no live update),
  and `App.jsx` (intake → Evaluate → results switch; results is a distinct screen).
  `subtype` is never a field. 6 tests verify no-defaults, progressive disclosure, and
  subtype-never-asked. (ResultsView is a stub here; built out in T8.)

- **T8 — Results UI** — `src/components/ResultsView.jsx` (distinct screen): patient
  summary header (subtype shown as derived), completeness verdict headline, consolidated
  order set grouped by specimen bucket, and per-decision cards in the sorted order
  (omissions → HIGH urgency → routine). Each card shows the question, status badge,
  utility verdict + reason, and per test a `gate_checklist` table exposing requirement /
  patient value / met. Ineligible tests show the failed gate inline (never hidden). ASCO
  and NICE rendered as separate columns with an explicit "guidelines disagree" note (G-5);
  company claims in a distinct amber block vs neutral/guideline in a separate block (G-6);
  every test lists its `kb_source_ids`. Tier-2 cards render the sourced note/constraints/
  modality/warnings and state plainly that no assay recommendation is made. Full-tree
  render smoke test (renderToStaticMarkup) passes (5 tests).

- **T9 — Visual design** — Rewrote `src/styles/index.css` for a clinical, dense, precise
  aesthetic: no emoji, squared corners, IBM Plex Mono for all values/IDs/sources, Inter for
  prose. Semantic colour used only for meaning — eligible (green) / not-eligible (red) /
  indeterminate (amber) / guideline-disagreement (purple) / company-claim (orange) — never
  decoration. Persistent dark header carries the "educational concept, not for patient care"
  notice. Gate checklists render as bordered data tables; ASCO/NICE as separate columns;
  company vs neutral claims as distinct coloured blocks. Build clean; 92 tests pass.

- **T10 — Tests & coverage** — `npm test` (vitest) green: **116 tests across 7 files**.
  Added `src/engine/unknownPaths.test.js` (24 tests) covering every unknown-field path:
  Kleene combinators, `deriveSubtype` indeterminacy, D1 trigger/R-0/eligibility/fit unknown
  paths, every Tier-2 trigger INDETERMINATE, and all Tier-2 eligibility/fit/timing
  NOT_IMPLEMENTED surfaces. The engine is fully testable with zero UI (patient object in →
  result out); the React tree has a `renderToStaticMarkup` smoke test.

  **Coverage (`npm run coverage`):**
  - All files: 93.1% stmts · 78.4% branch · 94.5% funcs · 95.5% lines
  - `src/engine`: **96.9% stmts · 85.5% branch · 98.4% funcs · 97.7% lines**
  - `src/engine/decisions`: 92.7% stmts · 100% funcs · 95.1% lines
  - `patientModel.js`: 96/96/100/100. `triLogic.js`: 97.9/92.9/100/100.
  UI components are exercised by the render smoke test rather than line-by-line unit tests
  (the engine, which must be correct, carries the deep coverage per T10's intent).

---

## BLOCKED

_(none — no task required clinical content beyond the source files.)_

---

## DECISIONS

- **Brief version / task count.** The session goal references `BUILD_BRIEF_v2.md` and
  "T1 through T11". The repo contains `files/BUILD_BRIEF.md` (no `_v2`) defining T1–T10.
  Treated `files/BUILD_BRIEF.md` as the authoritative brief. The goal's "D2–D7 are
  trigger-only per the tier scoping" matches `concordance_decision_logic_v2.md` §1.1
  (Tier 2) exactly, so that scoping is followed. Mapped "T11" to the final `## SUMMARY`
  deliverable (the brief's "WHEN FINISHED" section), since no eleventh task is defined.
- **D2 trigger built as sourced-core-only (no risk narrowing).** The spec's D2 trigger
  includes a simplified risk-criteria OR-clause (age≤50, TNBC, family history, prior
  breast ca, male sex, founder ancestry, metastatic). §8 item 1 and the prime directive
  say these simplified NCCN stand-ins must be sourced before implementation and must not
  be implemented from model knowledge. The D2 build note authorizes the "pending/unordered
  detection" as sourced and safe. Resolution: D2 fires on `diagnosis_confirmed == TRUE AND
  germline_testing_done == none` (the fully-sourced core, spec §1.1) and the risk-narrowing
  OR-clause is DISABLED (`meta.disabled_criteria`). This is the safe direction — it can
  only over-flag a pending germline decision, never miss one; implementing the simplified
  criteria could *exclude* a patient who warrants testing (a missed omission — the exact
  failure the product exists to prevent). Flagged in VERIFY.
- **Historical Tier-2 behavior (superseded by CON-012).** At the original build, the
  completeness verdict counted a Tier-2 decision as pending purely from `trigger()`; no R-0 utility gate was applied to D2–D7
  (their R-0s depend on judgment inputs like "immunotherapy is a candidate line" that are
  asked, not derived). D1 alone runs the full G-2→trigger→R-0→eligibility→fit→timing chain.
- **Fresh Concordance app supersedes Assay Navigator.** The prior `src/` was the older
  "Assay Navigator" product (live-updating recommendation list). Concordance is a
  distinct product per the v2 spec (deterministic completeness check, Evaluate-gated,
  no LLM). Rather than build a confusing hybrid, removed the old `src/components/*` and
  `src/data/*` clinical modules and am building Concordance fresh with all clinical
  logic under `src/engine/` (brief T1: "Move any existing clinical logic out of
  components and into src/engine/"). The original prototypes remain untouched under
  `files/`, and the git checkpoint commit preserves the prior `src/` state.

---

## VERIFY

- Confirm the human intends `files/BUILD_BRIEF.md` (T1–T10) as the brief, and that
  mapping "T11" to the SUMMARY deliverable is acceptable.
- Confirm removing the old Assay Navigator `src/` (recoverable from the checkpoint
  commit) is acceptable.
- **D1 clinical logic matches the spec as written; clinical validity needs human review.**
  In particular confirm: (a) the ASCO/NICE fit tables read from `recurrence_assays_kb.json`
  are current; (b) the eligibility gates E1-1..E1-7 are correctly scoped per assay; (c) the
  turnaround numerics (Oncotype 14d, MammaPrint 6 business days) faithfully represent the KB.
- **D2 over-flags by design** (see DECISIONS): every confirmed diagnosis with no germline
  test on record shows D2 pending. Confirm this broad posture is acceptable until the NCCN
  risk criteria are sourced, or narrow it with sourced criteria.
- **G-8 NGS panel-staleness is disabled**, not implemented: detecting that a prior
  somatic NGS predates a "materially expanded panel" needs a panel-version reference
  date that is not in any source file (§8 item 3). The advisory notes a prior NGS exists
  but renders no staleness verdict. Sourcing that reference date would promote it.

---

## Tier scoping reminder (from spec §1.1)

- **D1 (adjuvant chemo)** — TIER 1, built fully: trigger, R-0, eligibility, ASCO+NICE
  fit, timing, claim provenance.
- **D2–D7** — TIER 2, `trigger()` (+ explicitly-sourced flags noted per decision) only.
  Eligibility/fit/per-test logic stubbed and disabled. This is correct per the tier
  scoping, **not** a shortfall.

---

## SUMMARY

**Concordance** — a molecular test completeness checker for oncologists — is built end to
end against `files/BUILD_BRIEF.md` and `files/concordance_decision_logic_v2.md` (v2.1).
Deterministic clinical rules under a fixed evaluation date, with no LLM in the decision
path. D1 test output carries numbered rules and KB source ids; Tier-2 output is labeled
trigger-only and does not provide assay recommendations.

### Tasks completed
All ten brief tasks (T1–T10), each committed and logged separately:
- **T1** foundation & KB loaders · **T2** patient data model (57 fields, derived subtype)
- **T3** global rules G-1..G-9 · **T4** decision registry (D1 full, D2–D7 trigger-only)
- **T5** cross-decision resolution · **T6** session output contract
- **T7** intake UI · **T8** results UI · **T9** clinical visual design · **T10** tests
- At T10 completion: `npm run build` clean, `npm test` → **116 passing**, engine coverage
  **97.7% lines / 100% functions**, working tree clean at that historical point.
- Current dated verification (2026-08-05): `npm test -- --reporter=dot` → **209 passing across 11 files**;
  `npm run build` clean.

### Tasks blocked
None. No task required clinical content beyond the three source files, so nothing was
stopped or guessed. Where the spec's §8 flagged content as unresolved, it was stubbed and
disabled (below), not fabricated.

### Stubbed / disabled (deliberate, per prime directive & spec §8)
- **Resolved by CON-012:** the unsourced grade-3/size-5cm exclusion was removed entirely;
  a grade-3 6 cm tumour does **not** suppress the recurrence-assay decision solely on those
  values.
- **Resolved by CON-012:** the undefined `chemo_not_feasible` concept was replaced by
  explicit clinician-asserted `chemotherapy_feasibility`; comorbidity alone never sets it.
- **D2 simplified NCCN risk criteria** — the risk-narrowing OR-clause (§8.1) is disabled;
  D2 fires on the sourced core (`diagnosis_confirmed AND germline_testing_done == none`).
- **D3 IHC-score→low/ultralow category mapping** — ultralow definition unsourced (§8.6);
  D3 flags "not reassessed" but never assigns a category.
- **D6 PD-L1 assay/agent mapping** — agent-specific, unsourced (§8.4); D6 warns that assays
  are not interchangeable but never says which one applies.
- **G-8 NGS panel-staleness verdict** — needs an unsourced panel-expansion reference date
  (§8.3); advisory notes prior NGS exists, renders no staleness verdict.
- **D2–D7 eligibility/fit/timing** — return NOT_IMPLEMENTED by design (Tier 2, §1.1). No
  Tier-2 decision emits an assay recommendation.

### Judgment calls made (full rationale in DECISIONS above)
1. Treated `files/BUILD_BRIEF.md` (T1–T10) as the brief the goal's "BUILD_BRIEF_v2.md /
   T1–T11" refers to; mapped "T11" to this SUMMARY. The goal's D2–D7-trigger-only scoping
   matches spec §1.1 exactly.
2. Built Concordance fresh, superseding the old Assay Navigator `src/` (removed; recoverable
   from the checkpoint commit). `files/` prototypes untouched.
3. D2 built as sourced-core-only — the safe direction (can only over-flag a pending germline
   decision, never miss one).
4. Tier-2 matching remains trigger-only (§1.1), but CON-012 classifies it as
   `POTENTIALLY_PENDING`, never a confirmed omission or order recommendation.
5. Added vitest + a `renderToStaticMarkup` smoke test for the UI (no test runner pre-existed).

### What the human must verify before trusting it
**This build matches the spec as written. It does not establish clinical validity — that
requires human review.** Specifically:
- The ASCO 2022 / NICE DG58 fit tables and eligibility gates (E1-1..E1-7) read from
  `recurrence_assays_kb.json` reflect current guidance and are correctly scoped per assay.
- Turnaround numerics (Oncotype ≈14 d, MammaPrint ≈6 business days) faithfully represent
  the KB's stated values.
- D2's broad "pending unless germline tested" posture is acceptable until NCCN criteria are
  sourced (or should be narrowed with sourced criteria).
- Promoting any D2–D7 decision from Tier 2 to Tier 1 is a knowledge-base sourcing task, not
  an engineering one (§1.1).

## 2026-12-31 — CON-021: test table, tree and four checks

Replaced the D1–D7 modules. Everything medical is now a row in `src/engine/testTable.js`; the
checker runs the same four checks on each row and names no test.

- `npm test`: **178 passing across 9 files** (run in the Los Angeles and Kolkata time zones).
- `npm run build`: clean.
- Before this change `master` had 2 failing tests: the November source pass used status and type
  names (`VERIFIED`, `REGULATORY_CLEARANCE`, `CLINICAL_TRIAL`) that the validator did not know.
- Judgment calls: one clinician-stated `chemotherapy_decision` field replaces five older fields;
  ESR1 repeats after 3 months (placeholder); "limited" family history over 65 counts as enough
  to check inherited BRCA1/2; the old ECOG 3 or above cut-off was dropped because it had no source.
- Not clinically reviewed. See `files/evidence/review_log.md` for what was read and what is open.

## 2026-12-31 — CON-025: each cancer in its own folder

Everything that is only true of breast cancer moved to `src/cancers/breast/`. The engine in
`src/engine/` is shared and names no cancer, gene or test; a test checks that.

- `npm test`: **194 passing across 11 files**. `npm run build`: clean.
- 20,000 random breast records gave the same tests, reasons and headline before and after.
- The form asks which cancer first. Until that is answered nothing else medical is asked.
- Patients saved earlier are treated as breast cancer patients, which is all the app covered then.
- Judgment call: age and diagnosis are now asked before the cancer's own questions, so "Has the
  cancer spread?" appears only once the diagnosis is confirmed.

## 2027-01-01 — CON-026: lung cancer

Non-small cell lung cancer is in the app as `src/cancers/lung/`: its own questions, tree, eleven-row
test table, five invented patients and sources. The breast folder did not change.

- `npm test`: **274 passing across 14 files**. `npm run build`: clean.
- 20,000 random breast records gave the same answers as before CON-025.
- New in the form: a tick-list for the genes a report covers. Nothing ticked means unknown.
- Engine additions, none of them medical: a passing check can say what the result showed, and a fact
  at the top of the results can depend on where the patient is.
- The results-screen test that looks for internal codes never matched a full row id. Fixed.
- Not clinically reviewed. See `files/evidence/review_log.md` for what was read and what is open.

## 2027-01-01 — CON-028: the GitHub page opens with a map

`README.md` now starts with one map of the whole logic, then says where each part lives. The older text was
shortened and the tables moved to the end as a text version of the map.

- `scripts/make-map.mjs` draws the map from the trees, the test tables and the evidence files, so it cannot say
  something the code does not. Run `npm run map` after changing any of them.
- `npm test`: **279 passing across 15 files**, including one that fails when the saved map is out of date.
- Two files: `docs/map.svg`, and `docs/map-phone.svg` for narrow screens. Both follow light and dark mode.
- No clinical rule, engine file or app screen changed.

### Same day, second version

The full map was too much for a first look. The page now opens with one idea and one patient: what they should have
by now, minus what they have, is what is missing. Below it, the one question is split into its four checks. The full
map, the tables, the limits and the evidence notes moved to `docs/full-map.md`.

- `scripts/front-page.mjs` draws both pictures. The patient comes from the app's own example, and a test checks that
  the app gives the same answer.
- `npm test`: **284 passing across 15 files**. `npm run build`: clean.

### Same day, third version

The front page is now for people outside biology. The example uses Gene A to F, no cancer type is named, and the page
says only what Concordance is and how the logic works. The study numbers, the run steps, the cancers covered and the
limits are in `docs/full-map.md`.

- A test checks that the front page names no real gene and no cancer type. Another checks that the app still catches
  the real example behind the picture.
- `npm test`: **285 passing across 15 files**. `npm run build`: clean.
- No clinical rule, engine file or app screen changed.
