# BOARD — Concordance

This file is the single source of truth for Concordance tasks and development history.
Mugdha, Claude, and Codex share this board. Human edits by Mugdha are authoritative.

_Last updated: 2027-01-01_

## Project Snapshot

- **Product:** Concordance — molecular-test completeness at the point of order
- **Runtime:** React 19, Vite 8, deterministic JavaScript decision engine
- **Clinical scope:** Breast cancer (twelve rows) and non-small cell lung cancer (eleven rows), each
  with its own tree. A shared four-step checker that names no cancer. D1–D7 were retired in CON-021. No oncologist has reviewed either table.
- **Latest validation:** 284 tests across 15 files passed on 2027-01-01; the production build
  passed on 2027-01-01. Earlier recorded results: 222 tests (2026-09-09), 209 tests
  (2026-08-05).
- **Repository:** Personal `origin` is confirmed and `master` is synchronized through
  PR #1 merge commit `3a5f0e1`
- **Working convention:** Every meaningful change requires a permanent `CON-###` task,
  validation record, Change Log entry, and commit hash when committed

## Current Sprint

_No tasks are currently scheduled._

## In Progress

_No tasks are currently in progress._

## Ready

_No tasks are currently ready._

## Backlog

#### CON-027 — Check the lung table against full guideline text, then with a lung oncologist

* **Status:** BACKLOG
* **Priority:** High
* **Owner:** Unassigned
* **Created:** 2027-01-01
* **Updated:** 2027-01-01
* **Category:** Clinical
* **Objective:** Read the full NCCN and ASCO lung guidelines behind all eleven rows, correct the rows, then have
  a lung oncologist review them.
* **Dependencies:** CON-026
* **Git commit:** Not committed
* **Notes:** Open questions are in `files/evidence/review_log.md` under 2027-01-01. ASCO updates its lung
  guideline about every eight weeks.

#### CON-022 — Check the test table against full guideline text, then with a breast oncologist

* **Status:** BACKLOG
* **Priority:** High
* **Owner:** Unassigned
* **Created:** 2026-12-31
* **Updated:** 2026-12-31
* **Category:** Clinical
* **Objective:** Read the full ASCO, ESMO and NCCN guidelines behind all twelve rows, correct the rows, then
  have a breast oncologist review them.
* **Dependencies:** CON-021
* **Git commit:** Not committed
* **Notes:** Open questions are listed in `files/evidence/review_log.md` under 2026-12-31.

#### CON-023 — Write about 30 test patients with answers decided by a person first

* **Status:** BACKLOG
* **Priority:** High
* **Owner:** Unassigned
* **Created:** 2026-12-31
* **Updated:** 2026-12-31
* **Category:** Testing
* **Objective:** Score each of the four checks separately from the final answer, so a right answer reached for
  the wrong reason shows up.
* **Dependencies:** CON-022
* **Git commit:** Not committed
* **Notes:** The answers must be written before the checker is run on the patients.

#### CON-024 — Update PR #10 (modern UI) for the test table

* **Status:** BACKLOG
* **Priority:** Medium
* **Owner:** Unassigned
* **Created:** 2026-12-31
* **Updated:** 2026-12-31
* **Category:** UI
* **Objective:** PR #10 still merges without conflicts, but its "See an example case" button calls
  `createD1ExamplePatient`, which no longer exists, and its landing text describes seven
  decisions. Use `createExamplePatient('after-surgery')` and new text. Remove the unused
  D1–D7 styles from `index.css` at the same time.
* **Dependencies:** CON-021
* **Git commit:** Not committed
* **Notes:** `results.css` was kept apart from `index.css` so the two changes do not collide.

#### CON-009 — Promote a Tier-2 decision to Tier 1

* **Status:** CANCELLED (2026-12-31: the tiers were removed in CON-021)
* **Priority:** Medium
* **Owner:** Unassigned
* **Created:** 2026-08-04
* **Updated:** 2026-08-04
* **Category:** Clinical
* **Objective:** Fully implement one of D2–D7 after the necessary eligibility, fit,
  per-test, and timing content has been sourced and clinically reviewed.
* **Dependencies:** CON-010
* **Expected files:** Relevant `files/*_kb.*`, `src/engine/decisions/d*.js`, engine tests,
  and documentation
* **Files changed:** None
* **Validation required:** Source review, clinical-rule tests including unknown paths,
  session/output tests, and full test suite
* **Validation completed:** Not started
* **Source IDs:** Required before implementation; not yet available
* **Git commit:** Not committed
* **Notes:** This is a knowledge-base sourcing task as well as an engineering task. Never
  infer unsupported clinical behavior.

#### CON-010 — Source unresolved specification items

* **Status:** CANCELLED (2026-12-31: replaced by CON-022)
* **Priority:** High
* **Owner:** Unassigned
* **Created:** 2026-08-04
* **Updated:** 2026-08-04
* **Category:** Clinical
* **Objective:** Obtain reviewed sources for the disabled D2 risk criteria, D3 ultralow
  definition, D6 assay/agent mapping, R-0 grade/size threshold, and other §8 gaps.
* **Dependencies:** None
* **Expected files:** Knowledge-base and specification files under `files/`; implementation
  files only after source approval
* **Files changed:** None
* **Validation required:** Human clinical review, dated source IDs, provenance checks, and
  targeted tests for any subsequently enabled rule
* **Validation completed:** Not started
* **Source IDs:** Required; not yet available
* **Git commit:** Not committed
* **Notes:** Sourcing does not itself authorize clinical-rule implementation. Any rule
  change must be separately scoped and reviewed.

#### CON-011 — Expand interactive UI test coverage

* **Status:** BACKLOG
* **Priority:** Low
* **Owner:** Unassigned
* **Created:** 2026-08-04
* **Updated:** 2026-08-04
* **Category:** Testing
* **Objective:** Add interaction coverage for intake controls, progressive disclosure,
  Evaluate/Edit navigation, and keyboard/accessibility behavior.
* **Dependencies:** None
* **Expected files:** UI test files and potentially project-local test configuration
* **Files changed:** None
* **Validation required:** New interaction tests and full existing test suite
* **Validation completed:** Not started
* **Source IDs:** Not applicable — no clinical-rule changes expected
* **Git commit:** Not committed
* **Notes:** Current UI coverage is primarily a server-render smoke test; engine coverage is
  substantially deeper.

## Blocked

_No tasks are currently blocked._

## Completed Tasks

#### CON-001 — Adopt shared BOARD.md task-tracking structure

* **Status:** DONE
* **Priority:** High
* **Owner:** Codex
* **Created:** 2026-08-04
* **Updated:** 2026-08-04
* **Category:** Documentation
* **Objective:** Convert `BOARD.md` to the shared required structure with permanent task
  IDs while preserving all existing task history.
* **Dependencies:** None
* **Expected files:** `BOARD.md`
* **Files changed:** `BOARD.md`
* **Validation required:** Confirm every required section and task field is present;
  preserve all historical board items; run whitespace validation.
* **Validation completed:** Confirmed all nine required sections; confirmed 11 unique task
  IDs and all required fields on every task; found no trailing whitespace; tracked
  documentation passed `git diff --check`; manually confirmed all prior board items were
  retained as numbered tasks.
* **Source IDs:** Not applicable — no clinical-rule changes
* **Git commit:** `66d34ce`
* **Notes:** Historical items without IDs were assigned permanent IDs CON-002 through
  CON-011. No application or clinical logic changed.

#### CON-002 — Build Concordance T1–T10

* **Status:** DONE
* **Priority:** High
* **Owner:** Claude
* **Created:** 2026-07-24
* **Updated:** 2026-07-30
* **Category:** Engine
* **Objective:** Build the Concordance intake, deterministic decision engine, results UI,
  clinical styling, and tests described in `files/BUILD_BRIEF.md`.
* **Dependencies:** None
* **Expected files:** `src/**`, project configuration, tests, and build documentation
* **Files changed:** `src/**`, `package.json`, `package-lock.json`, `vite.config.js`,
  `index.html`, `.gitignore`, `BUILD_LOG.md`
* **Validation required:** Development server, production build, unit tests, UI smoke test,
  and coverage
* **Validation completed:** At T10 completion, 116 tests passed; production build was clean;
  engine coverage was 97.7% lines and 100% functions
* **Source IDs:** D1 used KB sources S1–S6 as applicable; D2–D7 remained trigger-only
* **Git commit:** Commits `0a21102` through `3588c4b`
* **Notes:** D1 was fully implemented to the current specification. D2–D7 eligibility,
  fit, per-test logic, and timing remained `NOT_IMPLEMENTED` by design.

#### CON-003 — Correct post-build evaluation edge cases

* **Status:** DONE
* **Priority:** High
* **Owner:** Claude
* **Created:** 2026-07-30
* **Updated:** 2026-07-30
* **Category:** Engine
* **Objective:** Correct trigger precedence, represent unsupported settings explicitly,
  and distinguish a clean zero verdict from incomplete evaluation.
* **Dependencies:** CON-002
* **Expected files:** Engine status, trigger, evaluator, results UI, and regression tests
* **Files changed:** `src/engine/status.js`, `src/engine/triLogic.js`, decision modules,
  `src/engine/evaluateDecision.js`, `src/engine/crossDecision.js`,
  `src/components/ResultsView.jsx`, and regression tests
* **Validation required:** Regression tests and full suite
* **Validation completed:** 128 tests passed after the fixes
* **Source IDs:** No new clinical behavior; fixes enforced existing G-1 and §8 scope
* **Git commit:** `735092f`
* **Notes:** Added `SETTING_NOT_COVERED` and withheld clean-zero counts when evaluation is
  incomplete.

#### CON-004 — Add current project README

* **Status:** DONE
* **Priority:** Medium
* **Owner:** Claude
* **Created:** 2026-07-30
* **Updated:** 2026-07-30
* **Category:** Documentation
* **Objective:** Document Concordance purpose, architecture, running instructions, scope,
  and clinical limitations.
* **Dependencies:** CON-002, CON-003
* **Expected files:** `README.md`
* **Files changed:** `README.md`
* **Validation required:** Manual documentation review
* **Validation completed:** README committed after project build and fixes
* **Source IDs:** Not applicable — documentation only
* **Git commit:** `b8676a2`
* **Notes:** Later wording and test-count cleanup is tracked separately in CON-007.

#### CON-005 — Verify current test suite

* **Status:** DONE
* **Priority:** Medium
* **Owner:** Codex
* **Created:** 2026-08-04
* **Updated:** 2026-08-04
* **Category:** Testing
* **Objective:** Establish the current test count during a read-only project analysis.
* **Dependencies:** CON-003
* **Expected files:** None
* **Files changed:** None
* **Validation required:** Run the existing Vitest suite
* **Validation completed:** 130 tests across 8 test files passed on 2026-08-04
* **Source IDs:** Not applicable — no clinical-rule changes
* **Git commit:** Not committed
* **Notes:** The first sandboxed attempt failed before test execution because child-process
  creation returned `spawn EPERM`. The successful run used the approved execution path.

#### CON-006 — Configure repository remote

* **Status:** DONE
* **Priority:** Medium
* **Owner:** Unassigned
* **Created:** 2026-08-04
* **Updated:** 2026-08-04
* **Category:** Infrastructure
* **Objective:** Configure an `origin` Git remote for the project repository.
* **Dependencies:** None
* **Expected files:** Git repository configuration
* **Files changed:** Exact historical change not recorded
* **Validation required:** Confirm `origin` is configured
* **Validation completed:** Local configuration showed an `origin` fetch/push URL;
  personal ownership was confirmed from the `mugdhabirari` namespace and the owner-provided
  GitHub identity; authentication, reachability, and synchronization were confirmed by the
  successful push of `master` through `66d34ce` on 2026-08-04
* **Source IDs:** Not applicable — no clinical-rule changes
* **Git commit:** Not applicable
* **Notes:** The original board did not record who configured the remote or when. No remote
  settings were changed during verification or delivery.

#### CON-007 — Clean up project documentation

* **Status:** DONE
* **Priority:** High
* **Owner:** Codex
* **Created:** 2026-08-04
* **Updated:** 2026-08-04
* **Category:** Documentation
* **Objective:** Replace stale Assay Navigator guidance, reconcile historical/current test
  counts, qualify date-dependent determinism, and clarify Tier-2 scope and remote status.
* **Dependencies:** CON-005, CON-006
* **Expected files:** `CLAUDE.md`, `README.md`, `BUILD_LOG.md`, `BOARD.md`
* **Files changed:** `CLAUDE.md`, `README.md`, `BUILD_LOG.md`, `BOARD.md`
* **Validation required:** Documentation diff review, stale-assertion search, scope check,
  and `git diff --check`
* **Validation completed:** Diff reviewed; stale assertions remaining in `BUILD_LOG.md` are
  explicitly historical; only documentation files changed; `git diff --check` passed
* **Source IDs:** Not applicable — no clinical-rule changes
* **Git commit:** `66d34ce`
* **Notes:** Tests were not rerun during the documentation-only cleanup because runtime
  files did not change. The documentation was subsequently included with CON-012, whose
  complete runtime validation passed before commit and push.

#### CON-008 — Review, commit, and push documentation cleanup

* **Status:** CANCELLED
* **Priority:** Medium
* **Owner:** Codex
* **Created:** 2026-08-04
* **Updated:** 2026-08-04
* **Category:** Infrastructure
* **Objective:** Review and commit the documentation cleanup, then push it to the configured
  personal Git remote after completing all required pre-push checks.
* **Dependencies:** CON-001, CON-007
* **Expected files:** `BOARD.md`, `BUILD_LOG.md`, `CLAUDE.md`, `README.md`
* **Files changed:** None under this duplicate task; the expected files were delivered by
  CON-001, CON-007, and CON-012
* **Validation required:** Confirm remote ownership; show branch name and files before
  committing; review for secrets/company information; use a clear commit message; verify
  commit; push without force or remote changes.
* **Validation completed:** All listed checks were completed under CON-012; commit `66d34ce`
  was pushed normally to the confirmed personal `origin/master` remote
* **Source IDs:** Not applicable — no clinical-rule changes
* **Git commit:** `66d34ce`
* **Notes:** Cancelled as a duplicate after its complete outcome was delivered under
  CON-012. No planned work was discarded.

#### CON-012 — Safety and status semantics refactor

* **Status:** DONE
* **Priority:** High
* **Owner:** Codex
* **Created:** 2026-08-04
* **Updated:** 2026-08-04
* **Category:** Engine
* **Objective:** Implement Priority 1 safety semantics: explicit clinician-provided
  chemotherapy feasibility, separate decision and implementation statuses, potential
  rather than confirmed Tier-2 findings, safe completeness counts, and outside-scope
  distinctions without adding clinical rules.
* **Dependencies:** CON-002, CON-003, CON-007
* **Expected files:** Patient model/intake, engine status/evaluation/cross-decision modules,
  D1, results UI, regression tests, specifications, and project documentation
* **Files changed:** `src/data/patientModel.js`, `src/data/intakeVisibility.js`,
  `src/components/Field.jsx`, `src/components/labels.js`, `src/components/ResultsView.jsx`,
  `src/styles/index.css`, `src/engine/status.js`, `src/engine/triLogic.js`,
  `src/engine/globalRules.js`, `src/engine/evaluateDecision.js`, `src/engine/evaluate.js`,
  `src/engine/crossDecision.js`, `src/engine/decisions/_shared.js`,
  `src/engine/decisions/d1.js`, `src/engine/safetySemantics.test.js`,
  `src/engine/globalRules.test.js`, `src/engine/decisions/decisions.test.js`,
  `src/engine/unknownPaths.test.js`, `src/engine/fixes.test.js`,
  `src/engine/crossDecision.test.js`, `src/engine/evaluate.test.js`,
  `src/components/ResultsView.smoke.test.jsx`, `files/concordance_decision_logic_v2.md`,
  `README.md`, `CLAUDE.md`, `BUILD_LOG.md`, `BOARD.md`
* **Validation required:** Required safety regressions; full `npm test -- --reporter=dot`;
  production build; complete Git diff and scope review; secret/company/patient-data review;
  confirm no unsupported clinical claims or project writes outside the authorized folder
* **Validation completed:** Final `npm test -- --reporter=dot` passed 146 tests across 9
  files; `npm run build` passed with Vite 8.1.5 and 40 modules transformed; `git diff
  --check` passed; legacy runtime-token scan found no `chemo_not_feasible`,
  `SETTING_NOT_COVERED`, legacy completeness counters, or eligibility-level
  `NOT_IMPLEMENTED`; sensitive-pattern review found no credentials, secrets, company
  information, or patient data. All write operations targeted the project folder.
* **Source IDs:** No new clinical rules or external medical knowledge. Existing D1 source
  IDs S1–S6 and existing supported utility gates were preserved. Chemotherapy feasibility
  is an explicit clinician assertion supplied by this task, not an inferred medical rule.
* **Git commit:** `66d34ce`
* **Notes:** `CON-006` was already used, so CON-012 was assigned. The unsourced grade/size
  hard stop and warning were removed. D1 is `IMPLEMENTED`; D2–D7 are
  `PARTIALLY_IMPLEMENTED` and produce `POTENTIALLY_PENDING` review findings, never confirmed
  omissions or orders. Missing information now uses `NEEDS_INFORMATION`; malformed input
  uses `INDETERMINATE`; only the explicitly unsupported D1 neoadjuvant pathway uses
  `OUTSIDE_SCOPE`. Existing ECOG behavior remains unchanged. The first refactor test run
  exposed and led to correction of a feasibility control-flow bug; final validation is
  green. Author and committer identity were verified against the owner-provided GitHub
  email before a normal push to personal `origin/master`. Priority 2 was not started.

#### CON-013 — Evidence foundation and claim-level provenance

* **Status:** DONE
* **Priority:** High
* **Owner:** Codex
* **Created:** 2026-08-04
* **Updated:** 2026-08-05
* **Category:** Infrastructure
* **Objective:** Create a structured, independently validated evidence layer connecting
  sources, atomic claims, executable rules, and tests/assays, and add claim-level
  provenance to structured outputs without changing clinical behavior.
* **Dependencies:** CON-012
* **Expected files:** `files/evidence/sources.json`, `files/evidence/claims.json`,
  `files/evidence/rules.json`, `files/evidence/tests.json`,
  `files/evidence/kb_snapshot.json`, project-local evidence loader/validator modules and
  tests under `src/data/`, provenance-compatible evaluator metadata, `README.md`,
  `BUILD_LOG.md`, relevant technical documentation, and `BOARD.md`
* **Files changed:** `files/evidence/sources.json`, `files/evidence/claims.json`,
  `files/evidence/rules.json`, `files/evidence/tests.json`,
  `files/evidence/kb_snapshot.json`, `src/data/evidence.js`,
  `src/data/evidenceValidation.js`, `src/data/evidenceValidation.test.js`,
  `src/data/kb.js`, `src/engine/evaluateDecision.js`, `src/engine/decisions/d1.js` through
  `src/engine/decisions/d7.js`, `README.md`, `CLAUDE.md`, `BUILD_LOG.md`,
  `files/concordance_decision_logic_v2.md`, `BOARD.md`
* **Validation required:** Evidence-schema and referential-integrity tests; duplicate,
  status, supersession, reviewer, claim-type, and Tier-2 implementation checks; unchanged
  D1 behavior and Priority-1 completeness-count regressions; full
  `npm test -- --reporter=dot`; production build; complete diff and sensitive-content
  review; repository-local Git identity and personal-remote verification
* **Validation completed:** `npm test -- --reporter=dot` passed 166 tests across 10 files;
  `npm run build` passed with Vite 8.1.5 and 47 modules transformed; all five new JSON
  files parsed successfully; `git diff --check` passed; scope and sensitive-pattern review
  found no new clinical behavior, credentials, work email, secrets, or patient data;
  repository-local identity and the personal `origin` remote were verified.
* **Source IDs:** Migrated only existing repository source IDs S1–S6. No external research,
  downloads, invented citations, or new clinical claims were introduced.
* **Git commit:** `ac02d7f`
* **Notes:** Architectural migration only. The registry contains 6 sources, 21 atomic
  claims, 41 rule records, 5 test/assay records, and one knowledge snapshot. It is valid
  with 27 intentional warnings: 6 `UNVERIFIED` sources and 21 rules without supporting
  claims. D2–D7 remain `PARTIALLY_IMPLEMENTED`; Priority-1 outcomes and completeness counts
  are unchanged. Author and committer identity were verified before a normal push to the
  personal `origin/master` remote. Progression-event, specimen, and test-history refactors
  were not started.

#### CON-014 — Clinical event, specimen, and molecular-test history

* **Status:** DONE
* **Priority:** High
* **Owner:** Codex
* **Created:** 2026-08-05
* **Updated:** 2026-08-05
* **Category:** Infrastructure
* **Objective:** Add structured progression events, specimen inventory, molecular-test
  history, lifecycle, and panel/analyte coverage with legacy-safe normalization and pure
  helpers, while preserving all existing decision outcomes.
* **Dependencies:** CON-012, CON-013
* **Expected files:** `src/data/patientModel.js`, new clinical-history model/validation
  modules and tests under `src/data/`, `README.md`, `CLAUDE.md`, `BUILD_LOG.md`,
  `files/concordance_decision_logic_v2.md`, and `BOARD.md`
* **Files changed:** `src/data/clinicalHistory.js`,
  `src/data/clinicalHistoryValidation.js`, `src/data/clinicalHistory.test.js`,
  `src/data/patientModel.js`, `README.md`, `CLAUDE.md`, `BUILD_LOG.md`,
  `files/concordance_decision_logic_v2.md`, `BOARD.md`
* **Validation required:** Structured-history normalization and helper tests; duplicate,
  reference, lifecycle, chronology, specimen, adequacy, and coverage validation tests;
  unchanged D1 and Priority-1 completeness regressions; evidence-validation regression;
  full `npm test -- --reporter=dot`; production build; complete diff and sensitive-content
  review; repository-local identity and personal-remote verification
* **Validation completed:** Focused history suite passed 31 tests; full
  `npm test -- --reporter=dot` passed 197 tests across 11 files; `npm run build` passed
  with Vite 8.1.5 and 48 modules transformed; `git diff --check`, complete indexed-diff,
  scope, and sensitive-pattern reviews passed; repository-local author identity and the
  personal `origin` remote were verified
* **Source IDs:** Not applicable — architectural data-model migration only; no clinical
  rules, evidence claims, guideline interpretations, or assay additions were introduced
* **Git commit:** `6a41b51`
* **Notes:** Work is isolated on `feature/con-014-clinical-history-model`. Structured
  histories are additive and are not yet consumed by D1–D7 or exposed in the intake UI.
  Legacy fields remain authoritative for current decisions. Legacy-derived records can
  lack IDs and therefore produce explicit validation warnings. D5 remains trigger-only;
  omission semantics, recommendations, evidence data, and clinical outcomes are unchanged.

#### CON-015 — Structured-history authority and legacy-conflict policy

* **Status:** DONE
* **Priority:** High
* **Owner:** Codex
* **Created:** 2026-08-05
* **Updated:** 2026-08-05
* **Category:** Infrastructure
* **Objective:** Define, document, and test that valid structured histories are
  authoritative, legacy fields are fallback-only, and legacy/structured conflicts are
  surfaced without fabricated links or guessed clinical answers before D5 integration.
* **Dependencies:** CON-014
* **Expected files:** `src/data/clinicalHistory.js`,
  `src/data/clinicalHistoryValidation.js`, `src/data/clinicalHistory.test.js`,
  `README.md`, `CLAUDE.md`, `BUILD_LOG.md`,
  `files/concordance_decision_logic_v2.md`, `BOARD.md`
* **Files changed:** `src/data/clinicalHistory.js`,
  `src/data/clinicalHistoryValidation.js`, `src/data/clinicalHistory.test.js`,
  `README.md`, `CLAUDE.md`, `BUILD_LOG.md`,
  `files/concordance_decision_logic_v2.md`, `BOARD.md`
* **Validation required:** Authority/fallback, explicit-empty, invalid-structured,
  contradiction-warning, and no-fabrication tests; unchanged D1/Priority-1 regressions;
  full `npm test -- --reporter=dot`; production build; diff and scope review
* **Validation completed:** Focused clinical-history suite passed 43 tests; full
  `npm test -- --reporter=dot` passed 209 tests across 11 files; `npm run build` passed
  with Vite 8.1.5 and 48 modules transformed; `git diff --check`, complete diff, scope,
  and sensitive-pattern reviews passed; no decision-engine file changed
* **Source IDs:** Not applicable — data precedence and validation policy only; no clinical
  rule, guideline interpretation, assay, or evidence change was introduced
* **Git commit:** `52eeab6`
* **Notes:** Work remains on `feature/con-014-clinical-history-model` so it can be reviewed
  with the history foundation. Validation now emits conflicts and ambiguities, but current
  D1–D7 behavior is unchanged. Before structured D5 integration, the decision layer must
  convert relevant conflict/ambiguity warnings to `INDETERMINATE`; this task does not
  implement or deepen D5.

#### CON-016 — Merge clinical-history architecture and prepare D5 branch

* **Status:** DONE
* **Priority:** High
* **Owner:** Codex
* **Created:** 2026-08-05
* **Updated:** 2026-08-05
* **Category:** Infrastructure
* **Objective:** Review and merge PR #1 into `master`, delete the merged clinical-history
  feature branch locally and remotely, and create a clean branch for future D5 work.
* **Dependencies:** CON-014, CON-015
* **Expected files:** `BOARD.md`; Git branch and remote references
* **Files changed:** `BOARD.md`; local and remote Git branch references
* **Validation required:** Verify PR #1 base, head, commit set, and merge ref; review the
  complete diff; confirm the existing 209-test and production-build results apply; verify
  merged `master`; delete only the merged feature branch; create D5 branch from merged
  `master`; verify identity, remote, and clean synchronization
* **Validation completed:** PR #1 base `39ddb38`, reviewed head `468cfd9`, and four required
  architecture commits were verified; the complete merge diff passed `git diff --check`;
  merged `master` passed 209 tests across 11 files; the production build had passed on the
  identical runtime tree before the BOARD-only handoff commit; merge `3a5f0e1` was pushed
  normally to personal `origin/master`; the fully merged CON-014 branch was deleted locally
  and remotely; the D5 branch was prepared from updated `master`
* **Source IDs:** Not applicable — delivery and branch-management task only; no clinical
  rules, evidence, or application behavior changed
* **Git commit:** `3a5f0e1`
* **Notes:** The branch name `feature/con-014-clinical-history-model` remained appropriate
  for PR #1 because CON-015 extended the same clinical-history architecture and precedence
  work. That rationale was included in the PR through the CON-016 board record and merge
  message. The post-merge build rerun was blocked by the execution-approval quota, not a
  build failure; the previously successful build covered the identical runtime files.

#### CON-017 — Integrate D5 with structured progression and test history

* **Status:** DONE
* **Priority:** High
* **Owner:** Kushagra
* **Created:** 2026-08-05
* **Updated:** 2026-09-09
* **Category:** Clinical
* **Objective:** Migrate D5 from legacy booleans to authoritative structured progression
  and molecular-test history, including decision-level conflict handling, without
  inventing unsupported clinical behavior.
* **Dependencies:** CON-010, CON-015, CON-016
* **Expected files:** D5 decision and shared engine integration, structured-history
  helpers/validation, D5 and session regression tests, architecture documentation, and
  `BOARD.md`
* **Files changed:** `src/engine/d5History.js`, `src/engine/d5StructuredHistory.test.js`,
  `src/engine/decisions/d5.js`, `src/engine/evaluateDecision.js`,
  `src/engine/globalRules.js`, `src/data/clinicalHistory.test.js`, `CLAUDE.md`,
  `README.md`, `BUILD_LOG.md`, `files/concordance_decision_logic_v2.md`, `BOARD.md`
* **Validation required:** Approved source IDs for any clinical-rule change; current versus
  prior progression tests; order/result/coverage distinctions; legacy fallback;
  conflict-to-`INDETERMINATE` handling; unchanged D1 and completeness regressions; full
  test suite and production build
* **Validation completed:** Focused CON-017 suite passed 13 tests; full
  `npm test -- --reporter=dot` passed 222 tests across 12 files; `npm run build` passed
  with Vite 8.1.5 and 50 modules transformed; `git diff --check` passed. D5 remains
  Tier-2 trigger-only. D1 worked-example PENDING omission and non-D5 session outputs
  remained unchanged.
* **Source IDs:** Not applicable for this data-authority migration — no assays, eligibility,
  fit, timing, or new clinical-rule behavior were added; D5 remains Tier-2 trigger-only
* **Git commit:** `134679a`
* **Notes:** Implemented on `feature/con-017-d5-structured-history`. Structured
  `progression_events` / `molecular_tests` are authoritative when present, including
  explicit `[]`. Legacy booleans remain fallback-only when those collections are absent.
  Relevant `LEGACY_STRUCTURED_CONFLICT` / `LEGACY_STRUCTURED_AMBIGUITY` warnings and
  invalid D5 collections become D5 `INDETERMINATE` at `evaluateDecision`. ORDERED is not
  tested; prior-progression ESR1 does not count for this progression.

#### CON-021 — Replace D1–D7 with one test table, one tree and four checks

* **Status:** DONE
* **Priority:** High
* **Owner:** Claude
* **Created:** 2026-12-31
* **Updated:** 2026-12-31
* **Category:** Clinical
* **Objective:** Replace the D1–D7 decision modules, which were not drawn from a source, with
  logic derived from the FDA companion diagnostic list and published guidelines, as approved
  by Mugdha on 2026-12-31.
* **Dependencies:** CON-015, CON-017
* **Files changed:** New `src/engine/testTable.js`, `situation.js`, `checker.js`, `history.js`,
  `recurrenceAssays.js`, `dates.js`; rewritten `evaluate.js`, `triLogic.js`, intake form and
  results screen; new example patients and saved-patient upgrade; corrected knowledge base;
  sources S14–S24, their claims and rules; `CLAUDE.md`, `README.md`, `BUILD_LOG.md`, `BOARD.md`
* **Validation completed:** 178 tests across 9 files passed in two time zones; production build
  passed; the built app was opened in a browser on desktop and phone widths, an answer was
  changed by hand, and the result updated as expected. Two tests that were failing on `master`
  (evidence registry status and type names) now pass.
* **Source IDs:** S4–S6, S14–S24
* **Git commit:** See the change log
* **Notes:** Left out of this version: the combined order list by sample, tissue shortage
  warnings and turnaround warnings. The 41 old rules stay in `rules.json` with a `retired` note.

#### CON-025 — Keep each cancer in its own folder

* **Status:** DONE
* **Priority:** High
* **Owner:** Claude
* **Created:** 2026-12-31
* **Updated:** 2026-12-31
* **Category:** Engineering
* **Objective:** Separate everything that is only true of breast cancer from the shared engine, so
  lung and later cancers can be added without mixing.
* **Dependencies:** CON-021
* **Files changed:** New `src/cancers/` (breast files moved there), `src/data/unknown.js`,
  `src/engine/conditions.js`, `rowFields.js`; updated `evaluate.js`, `checker.js`, `history.js`, patient
  model, form, results screen, saved-patient list and upgrade, `rules.json` (each rule in use names its cancer)
* **Validation completed:** 194 tests across 11 files passed; production build passed; 20,000 random
  breast records gave the same answers as before the change; the built app was clicked through in a browser.
* **Source IDs:** None. No clinical rule changed.
* **Git commit:** See the change log
* **Notes:** One engine fix: a report that falls short is no longer flagged for repeat when the
  decision it serves is already closed. No breast row is affected.

#### CON-026 — Add lung cancer

* **Status:** DONE
* **Priority:** High
* **Owner:** Claude
* **Created:** 2026-12-31
* **Updated:** 2027-01-01
* **Category:** Clinical
* **Objective:** Add non-small cell lung cancer as its own folder, with its own questions, tree, test table and
  sources, after rechecking every rule. Approved by Mugdha on 2027-01-01.
* **Dependencies:** CON-025
* **Files changed:** New `src/cancers/lung/`; a tick-list in `Field.jsx`; small additions to `conditions.js`,
  `checker.js`, `evaluate.js` and `ResultsView.jsx`; sources S25–S39 with their claims and rules
* **Validation completed:** 274 tests across 14 files passed; production build passed; 20,000 random breast records
  unchanged; a lung patient was filled in by hand in a browser, all lung examples were opened, and phone width was checked.
* **Source IDs:** S14, S18, S25–S39
* **Git commit:** See the change log
* **Notes:** Corrections from the recheck are listed in `files/evidence/review_log.md` under 2027-01-01.

#### CON-028 — Open the GitHub page with the idea and the logic

* **Status:** DONE
* **Priority:** High
* **Owner:** Claude
* **Created:** 2027-01-01
* **Updated:** 2027-01-01
* **Category:** Documentation
* **Objective:** Anyone who opens the repository understands the idea in a few seconds. First picture: what a patient
  should have, minus what they have, is what is missing. Second picture: the one question, split into four checks.
* **Dependencies:** CON-026
* **Front page rule:** readable by someone outside biology, so no real gene names, no cancer types and no status
  section. Those are in `docs/full-map.md`.
* **Files changed:** `README.md`, new `docs/full-map.md`, `scripts/make-map.mjs`, `scripts/front-page.mjs` and their
  test, six pictures in `docs/`, `package.json` (`npm run map`)
* **Validation completed:** 285 tests across 15 files passed; production build passed; pictures checked wide and on a
  phone width, in light and dark.
* **Source IDs:** None. No clinical rule changed.
* **Git commit:** See the change log
* **Notes:** The first version opened with the full map. Mugdha found it messy, so the full map moved to its own page.
  All pictures are drawn from the code, and a test fails when one is out of date.

## Decision Log

- **2026-08-04 — Shared board governance:** `BOARD.md` is the single source of truth for
  project tasks and development history. All meaningful work uses permanent `CON-###` IDs.
- **2026-08-04 — Historical preservation:** Dated historical validation results remain in
  place. Current verification is added separately rather than rewriting prior milestones.
- **2026-08-04 — Tier scope:** D1 is the only fully implemented decision. D2–D7 remain
  trigger-only and produce provisional `POTENTIALLY_PENDING` findings until reviewed source
  material supports promotion.
- **2026-08-04 — Clinical safety:** Unsupported clinical behavior remains explicit as
  `NEEDS_INFORMATION`, `INDETERMINATE`, `NOT_IMPLEMENTED`, or `OUTSIDE_SCOPE`; rules are
  never invented.
- **2026-08-04 — CON-012 status separation:** Patient decision status and product
  implementation status are independent. Tier-2 triggers are potential findings and never
  inflate confirmed omission or proposed-order totals.
- **2026-08-04 — CON-012 clinician assertion:** Chemotherapy feasibility is explicitly
  supplied by the treating clinician and never derived from patient characteristics.
- **2026-08-04 — Pre-push controls:** Before pushing, confirm personal-remote ownership and
  show the branch and files being committed. Never force-push, rewrite history, delete
  branches, or change remote settings without explicit approval.
- **2026-08-05 — CON-013 evidence governance:** Sources, atomic claims, executable rules,
  and tests/assays are separate records. A rule is not supported by a source ID alone; it
  must link to a claim that links to a valid source and exact repository locator. Registry
  warnings never alter patient outcomes or promote Tier-2 decisions.
- **2026-08-05 — CON-014 history separation:** Clinical events, specimens, molecular-test
  orders, test results, adequacy, analyte coverage, and decision resolution are separate
  records or states. Legacy scalar fields remain available until a separately reviewed
  clinical-rule migration adopts the structured histories.
- **2026-08-05 — CON-015 structured authority:** Explicit structured collections are
  authoritative, including `[]`; legacy derivation occurs only when a collection is absent;
  malformed structured input cannot fall back; and legacy conflicts or unsafe mappings are
  surfaced for reconciliation rather than guessed.
- **2026-08-05 — CON-016 branch scope:** PR #1 intentionally used the CON-014 branch for
  both CON-014 and CON-015 because the precedence contract extended the same architecture.
  Future D5 work starts from a separate CON-017 branch and remains source-gated.
- **2026-09-09 — CON-017 D5 data-authority:** D5 trigger and G-8 signals resolve from
  structured progression and molecular-test history when those collections are present.
  D5 stays Tier-2 trigger-only. Relevant structured/legacy conflicts are `INDETERMINATE`.
  D1–D4/D6/D7 are unchanged.

- **2026-12-31 — CON-021 one table, no decision codes:** Everything medical is a row in the
  test table. A test gets in only through the FDA list or a guideline recommendation. The
  checker names no test. Supersedes the 2026-08-04 tier-scope decision.
- **2026-12-31 — CON-021 plain results:** The results screen shows no internal codes. Sources
  are one click away.
- **2026-12-31 — CON-025 cancers kept apart:** Each cancer has its own questions, tree, test table
  and row ids. The form asks which cancer first and never guesses it. Every patient and result shows
  its cancer.
- **2027-01-01 — CON-026 gene by gene:** In lung cancer a gene report counts only for the genes it covers.
  Where NCCN and ASCO differ on squamous cancer, the test is shown with both positions.

## Change Log

2026-08-04 14:13 — Codex — CON-001 — Migrated `BOARD.md` to the shared task structure, assigned permanent IDs to historical and future work, and preserved prior task history — All required sections and fields present; IDs unique; no trailing whitespace; tracked diff check passed — not committed
2026-08-04 14:58 — Codex — CON-012 — Implemented Priority 1 safety/status semantics, explicit chemotherapy feasibility, provisional Tier-2 findings, and confirmed-versus-potential completeness/order handling — 146 tests passed; production build passed; diff/scope/sensitive-content checks passed — not committed
2026-08-04 15:09 — Codex — CON-012 — Verified the owner-provided repository-local Git identity and pushed the Priority 1 safety refactor normally to the confirmed personal `origin/master` remote — Author and committer matched the approved GitHub identity; push advanced `master` from `b8676a2` to `66d34ce` — `66d34ce`
2026-08-04 15:09 — Codex — CON-008 — Cancelled the duplicate documentation-delivery task after its outcome was completed under CON-012 — Required review, identity, remote, branch, file, secret, commit, and push checks completed — `66d34ce`
2026-08-05 10:34 — Codex — CON-013 — Added the repository-only evidence and claim-level provenance foundation without changing clinical behavior — 166 tests passed; production build passed; JSON, diff, scope, identity, remote, and sensitive-content checks passed — not committed
2026-08-05 10:39 — Codex — CON-013 — Committed and pushed the evidence provenance foundation to the confirmed personal `origin/master` remote — Author and committer matched the approved GitHub identity; normal push advanced `master` from `c3ea439` to `ac02d7f` — `ac02d7f`
2026-08-05 11:03 — Codex — CON-014 — Added structured progression, specimen, and molecular-test histories with conservative legacy normalization, pure helpers, and validation without changing clinical behavior — 197 tests passed; production build, diff, scope, identity, remote, and sensitive-content checks passed — `6a41b51`
2026-08-05 11:27 — Codex — CON-015 — Defined, documented, and tested structured-history authority, legacy fallback, no-fabrication, and conflict-warning behavior without implementing D5 — 209 tests passed; production build, diff, scope, and sensitive-content checks passed — `52eeab6`
2026-08-05 20:34 — Codex — CON-016 — Reviewed and merged PR #1, documented the shared CON-014/CON-015 branch scope, deleted the fully merged feature branch, and prepared a separate D5 branch — 209 tests passed on merged master; identical runtime build previously passed; remote/local merge and branch checks passed — `3a5f0e1`
2026-09-09 00:20 — Kushagra — CON-017 — Bound D5 trigger and G-8 to structured progression/test history with conflict-to-INDETERMINATE handling, without promoting D5 or changing D1 — 222 tests passed across 12 files; production build passed; `git diff --check` passed — `134679a`
2026-12-31 22:40 — Claude — CON-021 — Replaced D1–D7 with the test table, tree and four checks; corrected the NICE, Breast Cancer Index, ESR1 and BRCA entries; rebuilt the form and results screen in plain words — 178 tests passed; production build and browser check passed — branch `feature/con-021-test-table`
2026-12-31 23:20 — Claude — CON-025 — Moved everything breast-only into `src/cancers/breast/`, added the first question “Which cancer?” and a cancer label on every patient and result — 194 tests passed; 20,000 random breast records unchanged; production build and browser check passed — branch `feature/con-025-separate-cancers`
2027-01-01 00:50 — Claude — CON-026 — Rechecked the lung rules against their sources, corrected them and added non-small cell lung cancer to the app — 274 tests passed; 20,000 random breast records unchanged; production build and browser check passed — branch `feature/con-026-lung`
2027-01-01 19:55 — Claude — CON-028 — Rebuilt the GitHub page around a map of the logic, drawn from the code — 279 tests passed; production build passed — branch `feature/con-028-github-map`
2027-01-01 20:25 — Claude — CON-028 — Replaced the full map on the GitHub page with two simple pictures and a short text; the full map now has its own page — 284 tests passed; production build passed — branch `feature/con-028-github-map`
2027-01-01 20:35 — Claude — CON-028 — Rewrote the GitHub page for people outside biology: Gene A to F, no cancer types, only what it is and the logic — 285 tests passed; production build passed — branch `feature/con-028-github-map`
