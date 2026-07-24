# BUILD LOG — Concordance

Autonomous build against `files/BUILD_BRIEF.md` and `files/concordance_decision_logic_v2.md`.
This log is the first thing the human reads. Written after every task.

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

---

## BLOCKED

_(none yet)_

---

## DECISIONS

- **Brief version / task count.** The session goal references `BUILD_BRIEF_v2.md` and
  "T1 through T11". The repo contains `files/BUILD_BRIEF.md` (no `_v2`) defining T1–T10.
  Treated `files/BUILD_BRIEF.md` as the authoritative brief. The goal's "D2–D7 are
  trigger-only per the tier scoping" matches `concordance_decision_logic_v2.md` §1.1
  (Tier 2) exactly, so that scoping is followed. Mapped "T11" to the final `## SUMMARY`
  deliverable (the brief's "WHEN FINISHED" section), since no eleventh task is defined.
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

---

## Tier scoping reminder (from spec §1.1)

- **D1 (adjuvant chemo)** — TIER 1, built fully: trigger, R-0, eligibility, ASCO+NICE
  fit, timing, claim provenance.
- **D2–D7** — TIER 2, `trigger()` (+ explicitly-sourced flags noted per decision) only.
  Eligibility/fit/per-test logic stubbed and disabled. This is correct per the tier
  scoping, **not** a shortfall.
