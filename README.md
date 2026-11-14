# Concordance

**Molecular test completeness at the point of order.** A clinical decision-support
concept for breast-cancer molecular test ordering.

> **The question it answers:** for this patient, at this moment — is there a
> pending treatment decision with an unordered test behind it?

> ⚠️ **Educational concept — not a clinical tool, not for use in patient care.**
> Guideline- and label-level summary, point-in-time snapshot. Verify against
> current NCCN / ASCO / ESMO / NICE guidance. Defer to a qualified clinician.

---

## The problem

When a breast cancer patient walks into clinic, the oncologist isn't facing one
test decision — they're facing up to seven: recurrence assays, germline testing,
HER2 reassessment, resistance mechanisms, immunotherapy markers, tumor-agnostic
options. Each has its own eligibility rules, its own guidelines, its own timing.
And the guidelines don't always agree: ASCO and NICE reach different conclusions
from similar evidence, especially in node-positive disease. The test makers'
claims and the neutral evidence don't always match either.

A missed test isn't a paperwork problem. It's a treatment option nobody gets to
consider.

## How it thinks

Concordance is a completeness check, not a recommender. It doesn't tell the
oncologist what to do — it makes sure nothing gets forgotten, and it shows its
work. Five ideas shape every design decision:

1. **Usefulness before eligibility.** The first question is always "would this
   test change management?" — before checking whether the patient qualifies.
   Concordance never recommends a test that can't change the plan.
2. **Never guesses.** Every field can be `Unknown`, and unknown is a first-class
   value. If a rule needs a field that isn't known, it says so and names the
   field. No defaults, no inference from age or comorbidity, no silent
   assumptions.
3. **Shows disagreement instead of resolving it.** ASCO and NICE positions are
   displayed side by side; company claims are visually distinct from guideline
   positions. When the evidence is genuinely contested, the honest answer is to
   surface the disagreement.
4. **Every statement traces to a source.** Source → claim → rule → test: each
   displayed statement resolves through a claim ID to a registered source with
   an exact locator in the repository. Nothing in the app is unsourced.
5. **Additive only.** It surfaces pending decisions and unordered tests. It
   never argues against a test already ordered and never issues a treatment
   directive.

The engine is **deterministic, with no LLM in the decision path**: the same
patient and the same evaluation date always produce the same result. It performs
no I/O, no network request, no model call — pure rules, fully testable.

---

## What it does

Given a patient and tumor profile, Concordance evaluates seven molecular
test-ordering decisions and reports whether each is pending and whether the
test behind it is unordered. Concurrently pending decisions are consolidated
into a **single order set grouped by specimen**, so nothing gets ordered
serially across visits.

| ID | Decision | Status |
|----|----------|--------|
| **D1** | Adjuvant chemotherapy in early HR+/HER2− (recurrence assay) | **Fully built** — eligibility, ASCO/NICE fit, timing |
| D2 | Hereditary predisposition (germline) | Trigger only |
| D3 | HER2-low / ultralow reassessment | Trigger only |
| D4 | Targetable alteration in metastatic HR+/HER2− (PIK3CA/AKT) | Trigger only |
| D5 | Endocrine resistance mechanism (ESR1) | Trigger only |
| D6 | Immunotherapy in metastatic TNBC (PD-L1) | Trigger only |
| D7 | Tumor-agnostic options (MSI/TMB/NTRK) | Trigger only |

**The tiering is deliberate.** The knowledge base supports D1 in depth; D2–D7
implement a trigger ("this decision may be pending and no test is on record")
plus explicitly supported helper information. A matched Tier-2 trigger is
`POTENTIALLY_PENDING`, not a confirmed omission — and no Tier-2 decision emits
an assay recommendation from unsourced content. Promoting a decision to Tier 1
is a knowledge-base sourcing task, not only an engineering task.

The patient model (58 fields) tracks clinical events, specimens, and molecular
tests as three separate structured histories — because an order is not a result,
a resulted test doesn't prove every analyte was covered, and an adequate
specimen doesn't prove the test produced a usable result. The app also ships a
case library with example patients, session persistence, and print.

---

## Evidence you can check

The evidence registry (`files/evidence/`) holds **13 sources, all verified
November 2026**: the NCCN, ASCO, ESMO, and NICE guidelines, the FDA clearance
for MammaPrint, and the landmark trials (TAILORx, RxPONDER, MINDACT). Each
source carries its URL or DOI, verification date, and next review date.

New evidence is handled the same way the rest of the app thinks — out in the
open, not silently. When the OPTIMA trial (ASCO 2026, N=4,429) produced the
first prospective phase III evidence that Prosigna can guide chemotherapy
decisions, it challenged two existing positions in the knowledge base. Rather
than quietly rewriting them, the trial was recorded as a new source and both
claims were flagged for review with a due date. The reasoning is recorded in
[`files/evidence/review_log.md`](./files/evidence/review_log.md), along with
the open items found during verification.

Source verification is not clinical validation: the snapshot review status
remains `PROTOTYPE_NOT_CLINICALLY_VALIDATED`.

---

## Running

Requires Node 20.19+ / 22.12+ (Vite 8; developed on Node 24).

```bash
npm install       # first time only
npm run dev       # Vite dev server with HMR → http://localhost:5173/
```

The app opens on the intake form. Every field starts as **Unknown** (no
pre-selected clinical defaults). Set *Diagnosis confirmed* and a *Disease
setting* to reveal the relevant decision fields, then press **Evaluate** to see
the completeness verdict, the consolidated order set, and per-decision cards
with gate checklists. Nothing is evaluated until Evaluate is pressed.

```bash
npm run build     # production build
npm run preview   # preview the production build
npm test          # run the unit tests once (vitest)
npm run coverage  # tests with coverage report
```

---

## Tests

15 test files (Vitest). Every rule in the spec has a test, including each
`unknown`-field path, and the React tree has a full-render smoke test. Run
`npm test` for the current count.

---

## Project layout

```text
src/
  engine/                 pure rule engine (no React, no I/O)
    decisions/            one module per decision (D1 full; D2–D7 trigger-only)
    globalRules.js        G-1..G-9 (missing-data, diagnosis, tissue, batching,
                          guideline-disagreement, provenance, timing, re-test, additive)
    evaluateDecision.js   runs the fixed pipeline for one decision:
                          G-2 → trigger → R-0 utility → eligibility → fit → timing
    crossDecision.js      order-set consolidation, tissue conflict, timing, verdict
    evaluate.js           evaluateSession() — the session-level entry point
  data/
    patientModel.js       58-field patient model, derived subtype, `unknown` first-class
    clinicalHistory.js    event/specimen/test records, normalization, pure lookups
    kb.js                 knowledge-base and evidence loader facade
    evidence.js           evidence records and rule-provenance lookup
  components/             intake + results UI (no clinical logic)
  styles/index.css        clinical, dense styling; semantic colour only

files/                    source of truth (read-only reference)
  concordance_decision_logic_v2.md   authoritative spec (data model, 7 decisions, rules)
  recurrence_assays_kb.json          D1 assay facts, eligibility, ASCO/NICE rules
  breast_cancer_kb.json              biomarker records
  evidence/                          structured provenance foundation
    sources.json                     publication/document records (S1–S13, verified)
    claims.json                      atomic, independently reviewable statements
    rules.json                       executable rule-to-claim metadata
    tests.json                       assays kept distinct from claims and sources
    kb_snapshot.json                 version/cutoff/review-status metadata
    review_log.md                    verification passes, decisions, open items
  BUILD_BRIEF.md                     the build instructions this repo was built against
```

---

## What's deliberately not done

This build matches the spec as written. It does not establish clinical
validity — that requires human review. Items the spec (§8) flagged as
unresolved are **disabled, not fabricated**:

- The unsourced grade-3 / >5 cm automatic hard stop was removed; grade and size
  remain only in existing sourced assay-eligibility rules.
- Chemotherapy feasibility is an explicit clinician-provided field — never
  inferred from age, comorbidity, or performance status.
- D2's simplified NCCN risk criteria are disabled; D2 fires on the sourced core
  only. D3 never assigns an IHC category; D6 warns PD-L1 assays are not
  interchangeable without saying which applies.
- The explicitly unsupported locally advanced / neoadjuvant D1 pathway renders
  as `OUTSIDE_SCOPE` — distinct from `NOT_APPLICABLE`, and the two are never
  conflated.

See [`BUILD_LOG.md`](./BUILD_LOG.md) for the full task-by-task log, every
judgment call, and the complete list of what to verify.

---

Built with [Claude Code](https://claude.com/claude-code). Vite + React 19, no UI
framework, Vitest for tests. Knowledge bases are dated, point-in-time
snapshots, not living data.
