# BOARD — Concordance

This file is the single source of truth for Concordance tasks and development history.
Mugdha, Claude, and Codex share this board. Human edits by Mugdha are authoritative.

_Last updated: 2026-09-14_

## Project Snapshot

- **Product:** Concordance — patient-specific molecular-testing decision support, with record
  readiness as the supporting validation layer
- **Runtime:** React 19, Vite 8, deterministic JavaScript decision engines
- **Clinical scope:** D1–D7 are the core molecular-testing pathways; D1 is Tier 1, D2–D7 remain
  Tier-2 trigger-only, and diagnostic readiness v0.1 evaluates five supporting record checks
- **Latest validation:** 248 tests across 19 files passed on 2026-09-14; the production
  build, HTTP smoke test, desktop/mobile browser flow, and diff check passed on 2026-09-14
- **Repository:** Personal `origin` is confirmed and `master` is synchronized through
  PR #1 merge commit `3a5f0e1`
- **Working convention:** Every meaningful change requires a permanent `CON-###` task,
  validation record, Change Log entry, and commit hash when committed

## Current Sprint

_No tasks are currently scheduled._

## In Progress

_No tasks are currently in progress._

## Ready

#### CON-017 — Integrate D5 with structured progression and test history

* **Status:** READY
* **Priority:** High
* **Owner:** Unassigned
* **Created:** 2026-08-05
* **Updated:** 2026-08-05
* **Category:** Clinical
* **Objective:** Migrate D5 from legacy booleans to authoritative structured progression
  and molecular-test history, including decision-level conflict handling, without
  inventing unsupported clinical behavior.
* **Dependencies:** CON-010, CON-015, CON-016
* **Expected files:** D5 decision and shared engine integration, structured-history
  helpers/validation, D5 and session regression tests, architecture documentation, and
  `BOARD.md`
* **Files changed:** None
* **Validation required:** Approved source IDs for any clinical-rule change; current versus
  prior progression tests; order/result/coverage distinctions; legacy fallback;
  conflict-to-`INDETERMINATE` handling; unchanged D1 and completeness regressions; full
  test suite and production build
* **Validation completed:** Not started
* **Source IDs:** Required before changing or deepening D5 clinical behavior
* **Git commit:** Not committed
* **Notes:** Prepared branch: `feature/con-017-d5-structured-history`. Branch creation does
  not start implementation. D5 remains Tier-2 trigger-only until this task is explicitly
  started and its source requirements are satisfied.

## Backlog

#### CON-009 — Promote a Tier-2 decision to Tier 1

* **Status:** BACKLOG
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

* **Status:** BACKLOG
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

#### CON-015 — Add read-only PubMed evidence connector

* **Status:** IN PROGRESS
* **Priority:** Low
* **Owner:** Hermes Agent
* **Created:** 2026-08-18
* **Updated:** 2026-09-12
* **Category:** Infrastructure
* **Objective:** Add a read-only PubMed evidence connector under `evidence-tools/pubmed/` that
  queries NCBI E-utilities and returns structured candidate evidence records for human review.
* **Constraints:** Results must be marked `researchCandidate` and must not be automatically
  added to approved evidence, claims, or clinical rules. D1–D7 behavior must not change.
* **Expected files:** `evidence-tools/pubmed/index.js`, `evidence-tools/pubmed/pubmedClient.js`,
  test file, and README entry. Add an npm script `evidence:pubmed` and update documentation.
* **Files changed:** `evidence-tools/pubmed/index.js`, `evidence-tools/pubmed/pubmedClient.js`,
  `evidence-tools/pubmed/pubmed.test.js`, `evidence-tools/pubmed/README.md`, `package.json`,
  and `package-lock.json`
* **Validation required:** Unit tests for parsing, no changes to clinical behavior, no secrets
  committed. Manual review before approving any evidence for claims.
* **Validation completed:** Parser regression was reproduced with numeric PubMed article IDs
  and attribute-bearing PMIDs, then fixed; the full suite passed 210 tests across 12 files;
  the production build passed with 48 modules transformed; `git diff --check` passed; a live
  ESR1 query returned one structured `researchCandidate` record. No evidence registries or
  clinical rules were modified.
* **Git commit:** Base connector `73cb725`; parser hardening not committed
* **Notes:** The base implementation is on local `feature/pubmed-connector`, which is not
  present on `origin`; the working tree also contains an uncommitted `package-lock.json`
  change that predates the parser fix. The API key is read from `.env.local` if present and
  must never be printed or committed.

## Blocked

_No tasks are currently blocked._

## Completed Tasks

#### CON-020 — Reorient product around patient-specific molecular workup

* **Status:** DONE
* **Priority:** High
* **Owner:** Hermes Agent
* **Created:** 2026-09-14
* **Updated:** 2026-09-14
* **Category:** Product / Frontend architecture
* **Objective:** Restore molecular-testing decision support as Concordance's primary product,
  retain record readiness as Layer 1, and present all D1–D7 outcomes as a patient-specific
  physician-reviewed workup without deepening unsourced Tier-2 clinical rules.
* **Dependencies:** CON-018, CON-019
* **Expected files:** application shell, molecular intake/results components, frontend tests,
  responsive styles, README, repository guidance, build log, and board
* **Files changed:** `src/App.jsx`, `src/components/PatientIntake.jsx`,
  `src/components/ResultsView.jsx`, `src/components/MolecularWorkup.smoke.test.jsx`,
  `src/components/PatientIntake.demo.test.jsx`,
  `src/components/DiagnosticReadiness.smoke.test.jsx`, `src/styles/index.css`, `README.md`,
  `src/engine/classifyWorkup.js`, `src/engine/classifyWorkup.test.js`, `CLAUDE.md`,
  `BUILD_LOG.md`, and `BOARD.md`
* **Validation required:** Molecular-first default; explicit three-layer path; every D1–D7
  decision classified exactly once; explanation fields; preserved trigger-only boundaries;
  local D5 load/evaluate flow; record-readiness navigation; desktop/mobile overflow review;
  full suite, production build, HTTP smoke, and diff check
* **Validation completed:** 17 focused frontend tests pass; full validation passes **248 tests
  across 19 files**; production build passes with **58 modules transformed**; HTTP returns 200;
  `git diff --check` passes. Local Edge/CDP verified molecular-first intake, D5 evaluation,
  seven classified decisions, the expanded six-part Why trace, readiness navigation, and no
  horizontal overflow at a 375 px content viewport. Desktop and 390×844 captures were reviewed.
* **Source IDs:** No clinical-rule sources added or changed; existing evidence and
  `NOT_CLINICALLY_REVIEWED` statuses remain authoritative
* **Git commit:** Not committed
* **Notes:** D5 remains `POTENTIALLY_PENDING` and displays **Potential gap — verify**. An active
  structured molecular order is shown as **Pending**, and an available result as **Already complete**,
  only when the record explicitly links it to the D1–D7 decision. D2–D7 remain trigger-only; this
  product/frontend reorientation does not clinically mature them.

#### CON-019 — Diagnostic readiness vertical slice

* **Status:** DONE
* **Priority:** High
* **Owner:** Hermes Agent
* **Created:** 2026-09-13
* **Updated:** 2026-09-13
* **Category:** Product / Clinical architecture
* **Objective:** Re-center Concordance on a deterministic, auditable breast-cancer diagnostic-readiness workflow for newly diagnosed cases, without presenting it as a diagnosis, stage calculator, or treatment recommender.
* **Dependencies:** None
* **Expected files:** diagnostic case model, readiness evaluator, local FHIR adapter and fixture, intake/results components, tests, styles, README, BUILD_LOG, and `BOARD.md`
* **Files changed:** `src/diagnostics/diagnosticCase.js`, `src/diagnostics/diagnosticEvidence.js`, `src/diagnostics/evaluateDiagnosticReadiness.js`, `src/diagnostics/evaluateReadiness.test.js`, `src/adapters/fhirToDiagnosticCase.js`, `src/adapters/fhirToDiagnosticCase.test.js`, `src/data/demoFixtures/newly-diagnosed-breast-readiness.json`, `src/components/DiagnosticIntake.jsx`, `src/components/DiagnosticResultsView.jsx`, `src/components/DiagnosticReadiness.smoke.test.jsx`, `src/App.jsx`, `src/styles/index.css`, `files/diagnostic_readiness_spec.md`, and documentation
* **Validation required:** Complete/incomplete/conflicting/unknown/boundary cases; HER2 2+ resolution; ER low-positive review flag; no stage inference; local FHIR fixture-to-engine path; preserved D1–D7 path; full suite, production build, HTTP smoke check, and whitespace review
* **Validation completed:** 19 focused diagnostic tests pass; the local fixture evaluates to `DOCUMENTATION_COMPLETE` with five satisfied checks; browser smoke loaded and evaluated the synthetic case; full validation passes **238 tests across 17 files**; production build passes with **57 modules transformed**; HTTP smoke returns 200; `git diff --check` passes.
* **Source IDs:** `DX-SRC-NCI-DIAGNOSIS`, `DX-SRC-NCI-BIOMARKERS`, `DX-SRC-CAP-PROTOCOLS`, `DX-SRC-ASCO-CAP-ERPR`, `DX-SRC-ASCO-CAP-HER2`; all remain `UNVERIFIED` and rules remain `NOT_CLINICALLY_REVIEWED`
* **Git commit:** Not committed
* **Notes:** At this task's completion, diagnostic readiness was the default workspace. CON-020
  superseded that product hierarchy: readiness is now the supporting validation layer and D1–D7
  molecular workup is primary. This task still establishes software architecture and a review
  queue, not clinical validation.

#### CON-018 — Local synthetic FHIR D5/ESR1 demo path

* **Status:** DONE
* **Priority:** High
* **Owner:** Hermes Agent
* **Created:** 2026-09-12
* **Updated:** 2026-09-12
* **Category:** Infrastructure
* **Objective:** Add a local, synthetic FHIR Bundle → Layer 0 patient adapter and an intake
  loader for the first D5/ESR1 vertical demo slice without adding network, EHR, SMART, or
  clinical-rule behavior.
* **Dependencies:** CON-014, CON-015
* **Expected files:** `src/adapters/fhirToPatient.js`, adapter tests, a local D5/ESR1
  fixture, `src/App.jsx`, `src/components/PatientIntake.jsx`, styles, `README.md`,
  `BUILD_LOG.md`, and `BOARD.md`
* **Files changed:** `src/adapters/fhirToPatient.js`,
  `src/adapters/fhirToPatient.test.js`, `src/data/demoFixtures/d5-esr1-progression.json`,
  `src/components/PatientIntake.demo.test.jsx`, `src/App.jsx`,
  `src/components/PatientIntake.jsx`, `src/styles/index.css`, `README.md`,
  `BUILD_LOG.md`, and `BOARD.md`
* **Validation required:** Adapter contract tests; explicit unknown/malformed-resource
  behavior; fixture-to-engine D5 trigger test; intake render test; full test suite;
  production build; whitespace and scope review
* **Validation completed:** Focused adapter suite passed 5 tests; intake entry-point suite
  passed 1 test; full `npm test -- --reporter=dot` passed 216 tests across 14 files;
  `npm run build` passed with Vite 8.1.5 and 50 modules transformed; `git diff --check`
  passed; no clinical or evidence-registry behavior changed
* **Source IDs:** Not applicable — the adapter and fixture contain no clinical rule changes;
  existing D5 source-gated semantics remain authoritative
* **Git commit:** Not committed
* **Notes:** The adapter recognizes only the local synthetic namespace
  `https://concordance.local/fhir/demo`. The fixture intentionally drives D5 to
  `POTENTIALLY_PENDING`; it does not produce an assay recommendation. Work remains local
  on `feature/pubmed-connector`.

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
- **2026-09-12 — CON-018 demo boundary:** The first product vertical slice uses a local
  synthetic FHIR Bundle and a pure adapter into the existing Layer 0 model. D5 remains
  trigger-only, no network/EHR/SMART connection is added, and unsupported values remain
  unknown rather than inferred.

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
2026-09-12 16:31 — Hermes Agent — CON-015 — Hardened PubMed XML parsing for numeric article IDs and attribute-bearing PMIDs, with regression coverage — 210 tests passed across 12 files; production build and live ESR1 query passed; no clinical or evidence-registry changes — parser fix not committed
2026-09-12 20:39 — Hermes Agent — CON-018 — Added a pure local synthetic FHIR adapter, D5/ESR1 fixture, and intake demo loader without changing the deterministic engine — 216 tests passed across 14 files; production build and diff check passed; no network, EHR, SMART, or clinical-rule changes — not committed
2026-09-14 10:07 — Hermes Agent — CON-020 — Made patient-specific molecular workup the default product, retained record readiness as Layer 1, grouped every D1–D7 result with six-part explanations, and added non-inferred structured pending/completion mapping — 248 tests across 19 files, production build, HTTP, Edge/CDP desktop/mobile, and diff checks passed — not committed
