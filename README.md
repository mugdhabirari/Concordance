# Concordance

**Molecular test completeness at the point of order.** A deterministic clinical
decision-support concept for breast-cancer molecular test ordering, aimed at oncologists.

Concordance answers one question:

> **For this patient, at this moment — is there a pending treatment decision with an
> unordered test behind it?**

It is a **completeness and timing check**, not a teaching tool and not a treatment
recommender. It is superhuman at recall and consistency (never forgetting a decision,
checking every case as carefully as the first, noticing a stale result), and deliberately
subordinate on judgment (it never infers chemotherapy tolerance, performance status, or
patient preference — it asks).

> ⚠️ **Educational concept — not a clinical tool and not for use in patient care.**
> Guideline- and label-level summary, point-in-time snapshot. Verify against current
> NCCN / ASCO / CAP / NICE guidance. Defer to a qualified clinician.

---

## What it does

Given a patient/tumor profile (Layer 0 intake), Concordance evaluates seven molecular
test-ordering **decisions** and reports, for each: whether it is *pending*, whether the
underlying test is *unordered* (an omission), which tests are *eligible*, how ASCO and
NICE position them, and whether results will arrive *in time*. Concurrently pending tests
are consolidated into a **single order set** grouped by specimen, so nothing gets ordered
serially across visits.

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

**Tier scoping is intentional, not a shortfall.** The knowledge base currently supports D1
in depth. D2–D7 implement `trigger()` (which is all the completeness verdict needs — "this
decision is pending and no test is on record") plus their explicitly-sourced flags. Their
eligibility/fit/per-test logic is explicitly disabled — no Tier-2 decision ever emits an
assay recommendation from unsourced content. Promoting a decision to Tier 1 is a
knowledge-base sourcing task, not an engineering one.

---

## Architecture

**Deterministic rule engine. No LLM in the decision path.** Identical input returns
identical output. Every displayed statement traces to a numbered rule and a knowledge-base
source id (`S1`–`S6`) — no source, no display. Nothing is generated at runtime.

The rule engine is **pure**: `patient object in → result out`. No I/O, no network, no model
call. It is fully unit-testable with zero UI.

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
    patientModel.js       57-field patient model, derived subtype, `unknown` first-class
    kb.js                 the only place raw KB JSON enters the app
    intakeVisibility.js   progressive-disclosure logic for the intake form
  components/             intake + results UI (no clinical logic)
  styles/index.css        clinical, dense styling; semantic colour only

files/                    source of truth (read-only reference)
    concordance_decision_logic_v2.md   authoritative spec (data model, 7 decisions, rules)
    recurrence_assays_kb.json          D1 assay facts, eligibility, ASCO/NICE rules (S1–S6)
    breast_cancer_kb.json              biomarker records
    BUILD_BRIEF.md                     the build instructions this repo was built against
```

### Design invariants

- **No inference on missing data (G-1).** Every field can be `unknown`, a first-class
  value. A rule needing an unknown field returns `INDETERMINATE` and names the field —
  never a default, never a guess.
- **Additive, never restrictive (G-9).** Surfaces pending decisions and unordered tests;
  never instructs against a test already ordered, never issues a treatment directive.
- **Test-recommendation, never treatment-recommendation.** Drug names appear only inside a
  rationale ("why order this"), never as a directive.
- **Guideline disagreement is displayed, never resolved (G-5).** ASCO and NICE positions
  are separate fields; company claims are visually distinct from guideline positions (G-6).
- **`subtype` is derived, never asked** — computed from receptor fields (§2.8).

---

## Running

Requires Node 20.19+ / 22.12+ (Vite 8; developed on Node 24).

```bash
npm install       # first time only
npm run dev       # Vite dev server with HMR → http://localhost:5173/
```

The app opens on the Layer 0 intake form. Every field starts as **Unknown** (no
pre-selected clinical defaults). Set *Diagnosis confirmed* and a *Disease setting* to reveal
the relevant decision fields via progressive disclosure, then press **Evaluate** to see the
completeness verdict, the consolidated order set, and per-decision cards with gate
checklists. Nothing is evaluated until Evaluate is pressed.

```bash
npm run build     # production build
npm run preview   # preview the production build
npm test          # run the unit tests once (vitest)
npm run coverage  # tests with coverage report
```

---

## Tests

`npm test` → **128 passing** across 8 files. The engine carries the deep coverage
(**~97% lines, 100% functions**); the React tree has a full-render smoke test. Every rule
in the spec has a test, including each `unknown`-field path.

---

## Scope, stubs, and what a human must verify

This build **matches the spec as written. It does not establish clinical validity — that
requires human review.**

Items the spec (§8) flagged as unresolved are **disabled, not fabricated**:

- R-0 grade-3 / >5 cm chemo-certain threshold (unsourced) — disabled; never suppresses a test.
- R-0 comorbidity / `chemo_not_feasible` exclusion (undefined) — disabled.
- D2 simplified NCCN risk criteria — disabled; D2 fires on the sourced core
  (`diagnosis_confirmed AND germline_testing_done == none`).
- D3 IHC-score → low/ultralow category mapping — flags "not reassessed", never assigns a category.
- D6 PD-L1 assay/agent mapping — warns assays are not interchangeable; never says which applies.
- G-8 NGS panel-staleness verdict — no sourced reference date; advisory only.

Settings out of scope (`locally_advanced` / neoadjuvant, §8 item 7) render as an explicit
**`SETTING_NOT_COVERED`** status, never a misleading "not applicable".

See [`BUILD_LOG.md`](./BUILD_LOG.md) for the full task-by-task log, every judgment call, and
the complete list of what to verify.

---

## Provenance

Built with [Claude Code](https://claude.com/claude-code). Vite + React 19, no UI framework,
Vitest for tests. Knowledge bases are dated, point-in-time snapshots — treat as
guideline-level reference, not living data.
