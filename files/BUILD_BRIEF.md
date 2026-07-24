# BUILD BRIEF — Concordance
### Autonomous build instructions

You are building **Concordance**, a molecular test completeness checker for oncologists.
This file is your source of truth. Re-read it whenever you lose context.

---

## PRIME DIRECTIVE

**Never invent clinical content.** Every clinical statement must trace to a fact in
`concordance_decision_logic_v2.md`, `recurrence_assays_kb.json`, or `breast_cancer_kb.json`.

If a rule requires information not in those files:
1. **STOP that sub-task.**
2. Append the gap to `BUILD_LOG.md` under `## BLOCKED`.
3. Move to the next task.
4. **Do not guess, approximate, or fill from your own knowledge.**

`concordance_decision_logic_v2.md` §8 lists seven items already known to be unresolved.
**Do not implement them.** Stub them, mark them disabled, and note them in the log.
Specifically: do NOT implement the `chemo_certain` grade-3/size-5cm threshold as an
automatic exclusion — it is unsourced and would suppress a needed test.

---

## COMMIT DISCIPLINE

Commit after **every** completed task:
```
git add -A && git commit -m "task N: <what changed>"
```
Never amend, never force, never rebase, never `git reset --hard`. Small commits only.
If something breaks, commit the broken state with `WIP:` and note it in the log — do not
try to unwind history.

---

## LOGGING

Maintain `BUILD_LOG.md` at the project root with these sections:

```markdown
## COMPLETED
- task N — what was built — commit sha

## BLOCKED
- task N — what stopped it — what input is needed

## DECISIONS
- any judgment call you made and why

## VERIFY
- anything a human must check before trusting it
```

Write to it after every task. This log is the first thing the human reads.

---

## SOURCE FILES

| File | Role |
|---|---|
| `concordance_decision_logic_v2.md` | **Authoritative.** Data model, 7 decisions, all rules, output contract |
| `recurrence_assays_kb.json` | Assay facts, eligibility gates, guideline rules |
| `breast_cancer_kb.json` | Biomarker records, context rules |
| `layer0_patient_profile_schema.json` | Intake field definitions (reference; v2 spec §2 supersedes on conflict) |
| `concordance_case_study.md` | Product intent and positioning |

On conflict, `concordance_decision_logic_v2.md` wins.

---

## ARCHITECTURE — NON-NEGOTIABLE

- **No LLM in the decision path.** No API calls, no model inference. Pure deterministic rules.
- **All clinical logic in one module.** No reasoning scattered across components.
- **Rule engine is pure:** patient object in → result out. No I/O, no network, no side effects.
- **Zero runtime text generation.** All display text is a template filled from the KB.
- **Every displayed statement carries a `kb_source_id`.** No source → not displayed.
- **Fixed evaluation order:** `G-2 → trigger → R-0 utility → eligibility → fit → timing`.
  R-0 never runs after eligibility.

---

## TASKS

Complete in order. Commit after each. Log after each.

### T1 — Foundation
Verify the Vite/React app runs. Create the folder structure:
```
src/
  engine/        rule engine (pure, no React)
  data/          KB loaders
  components/    UI
  styles/
```
Move any existing clinical logic out of components and into `src/engine/`.
**Verify:** `npm run dev` serves without error.

### T2 — Types & data model
Implement the patient data model from spec §2 (2.1–2.8) as a typed structure.
Implement the derived `subtype` computation from §2.8 — subtype is **never** an input field.
Implement `unknown` as a first-class value for every field that permits it.
**Verify:** a patient object can be constructed with all fields `unknown` without throwing.

### T3 — Global rules
Implement G-1 through G-9 from spec §3 in `src/engine/globalRules.js`.
G-1 (no inference on missing data) is the most important: any rule needing an `unknown`
field returns `INDETERMINATE` with the field named. **Never default. Never infer.**
**Verify:** unit tests for each of G-1..G-9.

### T4 — Decision registry
Implement all seven decisions (D1–D7) from spec §4 in `src/engine/decisions/`.
One file per decision. Each exports: `trigger()`, `utilityGate()`, `eligibility()`, `fit()`, `timing()`.
Follow the spec exactly — the boolean expressions are written out; transcribe, don't reinterpret.
**Verify:** unit test per decision covering PENDING, NOT_APPLICABLE, CLOSED_BY_UTILITY, INDETERMINATE.

### T5 — Cross-decision resolution
Implement spec §5: order-set consolidation by specimen type, tissue conflict detection,
timing summary, completeness verdict.
**Verify:** a patient with multiple pending decisions produces ONE consolidated order set,
not independent recommendations.

### T6 — Output contract
Implement the exact output structure from spec §6, per-decision and session-level.
The `gate_checklist` must include, for every gate: `requirement`, **the patient's actual value**,
and `met: true|false`. This is mandatory — it is the anti-vagueness mechanism.
**Verify:** the worked example in spec §4/D1 produces the documented output.

### T7 — Intake UI (Layer 0)
Single continuous intake form, grouped per spec §2:
Identity → Demographics & history → Pathology → Disease setting → Treatment history → Existing results.

Rules:
- **No pre-selected defaults on any field.** Every value explicitly chosen or explicitly `unknown`.
- Progressive disclosure: only show a field when it is relevant to a decision that could be pending.
- `subtype` is **never** asked — it is derived.
- Ends with one prominent **"Evaluate"** button. Nothing below updates live as fields change.

**Verify:** on load, no field has a value; nothing is recommended until Evaluate is pressed.

### T8 — Results UI
On Evaluate: brief transition, then a distinct results view (not a side panel).

Layout:
1. Patient summary header (name, key profile facts)
2. **Completeness verdict** — the headline: `n pending · m unordered · k timing risks · j tissue conflicts`
3. **Consolidated order set**, grouped by specimen type
4. Per-decision cards, sorted: omissions first, then HIGH urgency, then routine

Each decision card shows: the decision question, status, utility verdict with reason,
and per test the `gate_checklist` with patient values visible.
Ineligible tests show the failed gate inline — never hidden behind an expander.
ASCO and NICE positions displayed **separately**; where they disagree, say so explicitly.
Company claims visually distinct from guideline positions.

### T9 — Visual design
Audience: oncologists. Clinical, dense, precise. Not consumer, not playful.
- No emoji, no rounded-friendly styling, no marketing tone
- Data-dense layout; monospace for values and IDs
- Semantic colour only: eligible / not eligible / indeterminate / disagreement
- Every clinical statement shows its source ID
- Persistent header: educational concept, not for patient care

### T10 — Tests
Unit tests for every rule in the spec, including each `unknown`-field path.
The engine must be testable with zero UI: patient object in → result out.
**Verify:** `npm test` passes; report coverage in `BUILD_LOG.md`.

---

## STOP CONDITIONS

Stop, log, and wait for the human if:
- A task requires clinical content not in the source files
- You would need to modify a KB file to make code work (**the KB is authoritative — change the code**)
- Two source files conflict and the spec doesn't resolve it
- The same test fails three times

**A clean stop with a clear log is a success. A guess is a failure.**

---

## WHEN FINISHED

Write a `## SUMMARY` section in `BUILD_LOG.md`:
- Tasks completed / blocked
- Anything you stubbed or disabled
- Every judgment call you made
- What the human must verify before trusting it

Do not claim the clinical logic is correct. State that it matches the spec as written,
and that clinical validity requires human review.
