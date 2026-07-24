# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A self-directed product case study for **Assay Navigator**, a concept for molecular test-ordering clinical decision support in precision oncology, plus a **React app now being built to replace the static breast-cancer prototype** with a real, componentized version. The repo has two parts:

- `files/` — the original case study: static, standalone artifacts (HTML with inline CSS/JS, Markdown, JSON), plus the JSON knowledge bases that back the React app. No build system, no dependencies. This is the source material and reference design, kept as-is.
- Everything else at the project root (`src/`, `index.html`, `package.json`, `vite.config.js`) — a Vite + React app being built in layers: **Layer 0** (patient/tumor profile intake), **Layer 1** (which test type to order), **Layer 2** (which product, per test type). See "React app structure" below.

## Running / viewing

**The React app:**
```
npm install   # first time only
npm run dev
```
Open **http://localhost:5173/**. Vite serves with HMR — edits under `src/` live-reload in the browser. No separate lint/build/test commands are configured beyond Vite's defaults (`npm run build`, `npm run preview`).

**The static prototypes in `files/`:** no install or build step — open the `.html` file directly in a browser (e.g. `start files/assay_navigator_tool.html` on Windows). Each is fully self-contained; the only external dependency is a Google Fonts `@import` (Inter / IBM Plex Mono / IBM Plex Sans).

## React app structure (`src/`)

- `main.jsx` — entry point, mounts `App`.
- `App.jsx` — root component. Holds the single Layer 0 `profile` object in state (`useState(() => getDefaultProfile(layer0Schema))`) and switches between the Layer 1 list view and the Layer 2 detail view.
- `styles/index.css` — global styles using plain CSS custom properties (`--color-*`, `--font-*`, `--space-*`) under `:root`. No UI framework (no Tailwind/MUI/etc.) — this is the single global stylesheet; component-specific styles should extend the same variable set rather than introducing a new system.

**`data/` — Layer 0/1/2 engines, each reading its KB directly, nothing hardcoded:**
- `layer0Schema.js` / `patientProfile.js` — **Layer 0**. `layer0Schema.js` imports `files/layer0_patient_profile_schema.json` verbatim. `patientProfile.js` builds the default profile object and implements progressive disclosure: `isFieldVisible(field, profile)` evaluates a field's `shown_when` expression (a small `field == 'value'` / `!=` / `AND` grammar) against the current profile, and `visibleGroups(schema, profile)` returns the schema's groups, in `order`, containing only currently-visible fields (empty groups drop out). Fields marked `shown_when: "false"` are permanent placeholders and are never visible, regardless of profile state. **This is the single patient/tumor profile — Layer 1 and Layer 2 both read fields off of it (`profile.subtype`, `profile.stage`, `profile.treatment_status`, `profile.tissue_availability`, `profile.node_status`, `profile.menopausal_status`, …) rather than each collecting their own inputs.** When the schema gains a field whose `shown_when` needs new grammar, extend the evaluator in `patientProfile.js`, not a component.
- `breastCancerKb.js` / `recommendationEngine.js` — **Layer 1**. `recommendationEngine.js` implements the KB's `context_rules` (A–F) as handlers keyed by rule id, each reading `profile.*` to decide whether its rule fires and at what tier; every fact on a card comes from the matching biomarker record, not authored in the engine.
- `recurrenceAssaysKb.js` / `recurrenceAssayFit.js` — **Layer 2**, currently built out only for the genomic recurrence-risk assay test type. `recurrenceAssayFit.js` resolves ASCO/NICE "fit for this patient" verdicts from `guideline_rules`, keyed by `profile.node_status` and `profile.menopausal_status`; where the source data doesn't state a verdict for a combination, it returns `not_addressed` rather than inferring one. 4+ nodes always resolves to a hard stop, sourced from `cross_cutting_concepts.hard_stops_both_guidelines`.

**`components/`:**
- `PatientProfilePanel.jsx` — renders Layer 0 entirely from the schema: iterates `visibleGroups(layer0Schema, profile)` and renders each group/field generically by `type` (`boolean` → Yes/No segmented control, `enum` → segmented control if ≤3 options else a `<select>`, `number` → numeric input). Field **labels** come straight from the schema; per-option **display text** (e.g. `tbd` → "Newly diagnosed — subtype TBD") lives in this file's `OPTION_LABELS`, since the schema doesn't carry that presentation detail. Adding a field to the schema requires no component change unless it needs a new `type`.
- `RecommendationList.jsx` / `TestCard.jsx` / `ScenarioLine.jsx` — Layer 1 UI. Clicking a `TestCard` navigates to the Layer 2 detail view (no inline expand); `ScenarioLine` renders the current profile's subtype/stage/treatment/tissue as a summary line, reused in both layers.
- `TestDetailView.jsx` — the Layer 2 shell: back button, header naming the selected test, `ScenarioLine`, and either `RecurrenceAssayComparison` (if the test is the genomic recurrence assay) or a plain placeholder (every other test type — Layer 2 isn't built out for them yet).
- `RecurrenceAssayComparison.jsx` — the one built-out Layer 2 comparison: Oncotype DX / Prosigna / MammaPrint side by side (method, score, regulatory status, population, prognostic/predictive, live ASCO/NICE fit). Company-sourced claims (vendor's own site, per `meta.sources`) are visually distinct from neutral/guideline-sourced content — a small "company source" tag on any field backed only by the vendor, and a dedicated amber "Company claim" vs. purple "Neutral/guideline view" block pair wherever the KB records both for the same field (e.g. Oncotype's predictive claim).

## Repository structure and how the pieces relate (`files/`)

**The case study (start here):** `assay_navigator_case_study.md` is the narrative document — problem, core product insight, key decisions, success metrics, regulatory posture, and what "real" would require. It is the source of truth for *why* the other artifacts are shaped the way they are, and references the other files as its appendix artifacts (it describes, but does not separately include, a system-architecture diagram: input → knowledge base → reasoning engine → recommendations → integration, with a governance rail).

**The reference design for the React rebuild:** `assay_navigator_tool.html` is the prototype the new React app is rebuilding — treat it as the spec. It's the current, deep version of the tool, scoped to **breast cancer only**: it takes a patient profile (subtype, stage/setting, treatment status, tissue availability) via UI controls and renders a ranked, tiered (indicated/consider) list of recommended molecular tests, each expandable to show what the result informs and why it matters. Its recommendation logic (`buildTests()` in the inline `<script>`) is hand-coded JS that mirrors the rules described in `breast_cancer_knowledge_base.md` — it does **not** load `breast_cancer_kb.json` at runtime. When porting to React: the visual layout, copy, tiering, and interaction (expandable cards) should carry over; the JSON KB is the more natural data source for the new `src/data/` layer than re-deriving from the hardcoded JS.

**The earlier, broader prototype:** `molecular_test_ordering.html` is an earlier iteration covering multiple tumor types shallowly (NSCLC non-squamous/squamous, colorectal, breast, melanoma, GIST) via a single tumor-type dropdown. It predates the "go deep on one tumor type" decision documented in the case study and is kept as a reference point, not the primary artifact — it is **not** what the React app is rebuilding.

**Knowledge bases:** Each tumor type has a matched pair — a canonical, human-readable Markdown doc and a machine-readable JSON mirror with the same content (biomarker records, testing-strategy principles, context-dependent if-then recommendation rules):
- `breast_cancer_knowledge_base.md` + `breast_cancer_kb.json` — the flagship KB (receptor tests including HER2-low/ultralow, multigene recurrence-risk assays, NGS mutation panels for PIK3CA/ESR1/AKT-pathway, germline BRCA). Backs `assay_navigator_tool.html`, and is the data source for the React rebuild.
- `nsclc_knowledge_base.md` + `nsclc_kb.json` — the earlier NSCLC KB (EGFR/ALK/ROS1/KRAS G12C/etc., PD-L1). Predates the breast-cancer flagship pivot; kept as the model for extending the KB framework to additional tumor types.

Both KBs share the same field schema per biomarker (`detects → decision → why → timing → modality → caveat`) and the same structure (testing-strategy principles → biomarker table/records → context rules → governance notes → sources), so the two are meant to be read/edited in parallel when the schema itself changes.

**Product-level KB for Layer 2:** `recurrence_assays_kb.json` — one level deeper than the biomarker KBs above: it's the product comparison data for the genomic recurrence-risk assay category specifically (Oncotype DX, Prosigna, MammaPrint as primary entries; EndoPredict, BCI as lighter stubs). Distinct structure worth knowing: `guideline_rules` (ASCO 2022 / NICE DG58) is keyed irregularly by menopausal status × node status — see the comments in `recurrenceAssayFit.js` for how the irregular cases (e.g. NICE's `premenopausal_oncotype_endopredict_prosigna` combined key) are resolved. `cross_cutting_concepts` carries the prognostic-vs-predictive framing and the hard-stop rules. Every field that's company-sourced vs. neutral-sourced is traceable via `meta.sources` codes (S1–S6) attached per field — that attribution is what drives the UI's company-claim-vs-neutral-view distinction, so don't drop `source` fields when editing this file.

**The Layer 0 schema:** `layer0_patient_profile_schema.json` defines every patient/tumor field the app can ever ask for, grouped (`diagnosis_pathology` → `staging` → `patient_factors` → `treatment_history` → `specimen`, in `order`) and each carrying a `shown_when` progressive-disclosure condition plus a `feeds` array naming which rule/gate actually consumes it. Per its own `design_principle`: every field must trace to an active gate via `feeds`, except fields explicitly marked `shown_when: "false"` (forward-looking placeholders, e.g. `specimen_type` — not yet wired to any category). Several fields already in the schema (`grade`, `diagnosis_confirmed`, `tumor_size_cm`, `prior_neoadjuvant_chemo`, `completed_extended_endocrine_window`) are collected but not yet consumed by any engine — their `feeds` describe gates that don't exist in code yet (e.g. a MammaPrint tumor-size gate, a BCI extended-endocrine-window gate). Only add a new field here when a new gate/rule is actually being wired to consume it — the schema's own scope note says as much.

**A separate, unrelated tool:** `sample_ops_simulator.html` is a "Sample-to-Result Operations Simulator" — a cold-chain risk & cost model for specimen stability (freeze-thaw cycles, cumulative heat exposure, shipping method), with a preset button modeled on Afirma study parameters. This addresses the specimen-logistics side of diagnostics, not test-ordering decision support, and is not referenced by the case study's core narrative or by the React rebuild.

## Domain conventions that shape the content

These aren't obvious from skimming one file and matter when editing any knowledge base or tool — including the React rebuild:

- **Test-recommendation, never treatment-recommendation.** Every recommendation card leads with the *test* to order ("Order: PIK3CA testing"); drug/agent names appear only inside the rationale, answering *why order this*, never as a directive to prescribe. This scope line is deliberate (keeps the tool trustworthy and non-device under FDA CDS guidance) — don't blur it when adding recommendations.
- **Additive, never restrictive.** Records and UI copy describe what's indicated and why; they never tell a clinician not to do something, and always defer to clinical judgment.
- **Knowledge bases are dated snapshots, not living data.** Each KB header carries a snapshot date and review cadence — treat content as guideline-level and point-in-time, and preserve the "verify against current guidance" disclaimers when editing.
- **Recommendation tiers are `indicated` vs `consider`**, and cards carry a consistent set of fields (test/order, detects, tier, timing, modality, informs, why) across both the breast and NSCLC domains — keep new biomarkers or rules in this same shape.
