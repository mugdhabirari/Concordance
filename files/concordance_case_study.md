# Concordance
### A product case study

**Molecular test completeness at the point of order**
Tumor type: Breast · Self-directed product concept · Author: _[your name]_ · July 2026

> A concept and working prototype. Not clinically validated, not in use, not a medical device. Built to demonstrate product thinking in precision-oncology diagnostics.

---

## TL;DR

Precision oncology has produced more molecular tests than any clinician can consistently order in the right combination, at the right moment, from a single specimen. The failure mode is rarely ignorance — it is **omission, staleness, and timing**: the germline test that never accompanied the recurrence assay, the HER2 result filed as "negative" before HER2-low mattered, the ESR1 draw taken at diagnosis instead of at progression.

**Concordance answers one question: for this patient, right now, is there a pending treatment decision with an unordered test behind it?**

It is organized around clinical *decisions*, not test categories. It runs a deterministic rule engine over a sourced, versioned knowledge base — no language model in the decision path. And its first rule is not "is the patient eligible" but **"is the decision even open?"** — because a test that cannot change management should not be ordered, however eligible the patient.

---

## 1. The problem — stated honestly

The naive framing is that oncologists don't know which tests exist. That framing is wrong, and pitching it to a breast oncologist would be insulting. They know Oncotype cold.

The real problem is **completeness under load**, and it has four distinct shapes:

**Omission.** A patient needs a recurrence assay *and* germline BRCA. One gets ordered. The other doesn't — not from ignorance, but because a clinic day has thirty patients in it.

**Serialization.** Three tests ordered across three visits means three sequential turnarounds stacked in front of a treatment decision. The same three ordered together cost one.

**Staleness.** A HER2 result filed as "negative" in 2021 is still sitting in the chart. HER2-low and ultralow now carry therapeutic weight — but nobody re-reads a report that already answered the question.

**Timing.** ESR1 mutations emerge *under* endocrine-therapy pressure. Tested at diagnosis, the result is a false negative. The test isn't wrong; the moment was.

Add a fifth that compounds all of them: **tissue is finite.** Sequential single-gene testing consumes the block, and the comprehensive panel that would have answered three questions at once becomes impossible.

None of these are knowledge failures. All of them are checklist failures — and checklists are what specialists use *because* they are experts, not instead of it.

---

## 2. The core insight

Two decisions define the product.

### 2.1 Organize by decision, not by test

A test only exists as an answer to a pending question. Organizing the product by test category ("here are the recurrence assays") produces a catalog. Organizing by decision produces a checklist:

| Pending decision | Test that informs it |
|---|---|
| Chemotherapy or endocrine therapy alone? (early HR+/HER2−) | genomic recurrence assay |
| Is this hereditary? | germline BRCA1/2, PALB2 |
| Is this HER2-low or ultralow? | HER2 IHC reassessment |
| Is there a PI3K/AKT target? (metastatic HR+) | tumor NGS panel |
| Why did endocrine therapy fail? | ESR1, ctDNA, at progression |
| Immunotherapy candidate? (metastatic TNBC) | PD-L1 IHC |
| Anything subtype-independent? | MSI / TMB / NTRK |

This reframing is what makes completeness checkable. "Did everything get ordered?" is unanswerable if you only look in one drawer.

### 2.2 Utility before eligibility

The rule that runs *first* is not "can this patient have this test?" but **"is this decision genuinely open?"**

A premenopausal patient with 1–3 positive nodes is eligible for a recurrence assay by every structural criterion — but RxPONDER showed chemotherapy benefits this group regardless of genomic score, and ASCO accordingly says not to test. A patient who has declined chemotherapy, or cannot tolerate it, is in the same position from the opposite direction.

Ordering a test whose result cannot change management is cost, delay, and consumed tissue for nothing. **Getting this rule wrong is the fastest way to lose a specialist's trust** — and getting it right is what separates a completeness checker from a test-recommendation engine.

---

## 3. Architecture

**A deterministic rule engine over a sourced knowledge base. No LLM in the decision path.**

This was a deliberate rejection of the more impressive-sounding option. The product's entire premise is that clinical content must be current, sourced, and traceable. A language model reasoning from training data reintroduces exactly the problem the product exists to solve — staleness — and adds a new one: confident fabrication.

The engine is pure: patient object in, deterministic result out. Same input, same output, every time. Every displayed statement carries a knowledge-base source ID; **anything without a source is not displayed.**

```
Patient state
  → which decisions are PENDING?
     → is the decision OPEN?        (R-0 utility)
        → can the patient have the test?   (eligibility gates)
           → which assay fits?             (guideline rules)
              → will the result arrive in time?  (timing)
                 → consolidate into ONE order set
```

Three layers, cleanly separated:

- **Knowledge base** — sourced, dated, versioned facts. Company claims and neutral guideline positions stored as *separate fields*, never merged.
- **Rule engine** — one module, fixed evaluation order, fully unit-testable. No clinical reasoning anywhere else in the codebase.
- **Presentation** — zero runtime text generation. All output is a template populated from the knowledge base.

---

## 4. Key product decisions

**Completeness check, not decision support.** The product does not teach. It confirms. This is a narrower claim and a defensible one — and it is the only framing that survives contact with an MD/PhD.

**Utility gate before eligibility.** Detailed above. The rule that most improves clinical credibility is the one that tells you *not* to order something.

**Deterministic over generative.** Reproducibility and provenance are non-negotiable in clinical content. The engineering choice follows from the clinical requirement, not from what demos well.

**Batch, never serialize.** Pending tests are consolidated into a single order set grouped by specimen type, with a combined turnaround estimate. Serial ordering is treated as a named failure mode, not an acceptable output.

**Tissue stewardship as a first-class constraint.** When tissue is limited and multiple decisions compete for it, the engine names the conflict explicitly, proposes the ctDNA-eligible subset, and identifies which decisions genuinely require tissue (IHC-only ones cannot be moved to blood).

**Guideline disagreement is displayed, never resolved.** ASCO and NICE reach different conclusions from similar evidence, particularly in node-positive disease. Averaging them would manufacture a false consensus. Both are shown, attributed.

**Show the rule executing against the patient.** Every recommendation carries a gate checklist: the requirement, **the patient's actual value**, and whether it was met. Not "Prosigna requires postmenopausal patients," but `Requirement: postmenopausal · Patient: premenopausal · ✗ not met`. This is simultaneously the anti-vagueness mechanism, the trust mechanism, and the regulatory transparency mechanism.

**Additive posture.** Concordance surfaces pending decisions and unordered tests. It never argues against a test the clinician ordered, and never issues a treatment directive.

---

## 5. What "thinking like an oncologist" looks like in the logic

Three details that only exist because the domain was modeled rather than approximated:

**Germline testing is time-critical when surgery is planned.** A germline result can change surgical extent. Ordered after surgery, that option is foreclosed. The engine escalates urgency on `surgery_planned == TRUE` — the sharpest timing dependency in the system.

**ESR1 is per-progression, not once-ever.** The mutation is acquired under endocrine pressure. A "tested" flag carried forward from a prior line causes the *current* progression to go untested. The decision reopens on every progression event.

**HER2 reassessment often needs no new specimen.** It is frequently a re-read of archived IHC. The answer may already be in the chart — the failure is that nobody re-opens a report that already said "negative."

Each of these is invisible from a summary of the field and obvious from inside it.

---

## 6. How success would be measured

North star: **the proportion of patients whose molecular workup was complete before the treatment decision was made.**

| Layer | Metric | Question it answers |
|---|---|---|
| North star | % of patients with complete workup before the decision point | Is the problem shrinking? |
| Leading | % of sessions surfacing an unordered test that was then ordered | Is it catching real omissions? |
| Leading | Tests ordered per specimen event (batching rate) | Is serialization decreasing? |
| Leading | Time from diagnosis to complete molecular results | Is the treatment clock improving? |
| Guardrail | Tests ordered that were not indicated (over-ordering) | Is it inflating cost and consuming tissue? |
| Guardrail | Dismissal / override rate | Is it trusted, or generating alert fatigue? |
| Guardrail | Tissue-exhaustion events | Is stewardship working? |

The guardrails matter as much as the north star. A completeness checker that simply drives *more* testing has traded one failure for another. The target is **appropriate** completeness — which is precisely what the utility gate exists to enforce, and why over-ordering is measured deliberately.

---

## 7. Regulatory posture

Designed to fall within the non-device clinical decision support exclusion:

- **Clinician-facing.** The exclusion does not extend to patient- or caregiver-facing tools.
- **Informs rather than directs.** It surfaces pending decisions with rationale; it issues no patient-management directive.
- **Independently reviewable basis.** The gate checklist exposes the requirement, the patient value, and the source for every statement — the clinician can verify rather than trust.
- **Structured inputs only.** No raw signals, images, or sequencer output.
- **Recommends tests, never treatment.** Drug names appear only to explain why a test matters.

Two caveats stated up front: the FDA revised its CDS guidance in January 2026, so any framing must track the current version; and this analysis is US-specific — the EU would likely classify a tool like this as a medical device regardless.

---

## 8. What I could not resolve

Stated explicitly rather than assumed — the discipline that makes the rest credible:

1. **Germline trigger criteria are simplified.** Real criteria are NCCN's, detailed, and change. Must be sourced to a current version before implementation.
2. **The `chemo_certain` threshold is my inference, not a guideline rule.** Shipping an unsourced automatic exclusion is the most dangerous possible failure — it would suppress a test in a patient who needed one. It becomes sourced or it becomes a clinician override.
3. **Numeric assay cutoffs** live in package inserts not yet retrieved. Absent by design rather than approximated.
4. **PD-L1 assay-to-agent mapping** is agent-specific and requires per-agent sourcing.
5. **The neoadjuvant pathway is explicitly out of scope.** Post-neoadjuvant residual-disease decisions form a genuinely different tree; half-modeling it would be worse than omitting it.

---

## 9. What "real" requires

**Validation with practicing oncologists** — sit them down and watch what they trust, ignore, and override. Everything else follows.

**A governed knowledge base** — every fact linked to a dated guideline version, with a named maintenance owner and a defined update cadence. The same landscape churn that creates the problem erodes any static answer; governance is a product feature, not overhead.

**EHR integration at the order moment** — adoption is a workflow problem before it is a features problem. A tool that requires leaving the ordering workflow will not be used.

**A regulatory determination** — the non-device posture confirmed by counsel against current guidance, per geography.

**Resolution of every item in §8.**

---

## Appendix — artifacts

- **Decision logic specification** — patient data model, seven decisions, R-0 utility gates, eligibility rules, global rules, output contract
- **Breast cancer knowledge base** — biomarkers and context rules, sourced and dated
- **Recurrence assay knowledge base** — five assays with eligibility gates, guideline fit, and claim provenance
- **Layer 0 patient profile schema** — intake fields traced to the rules that consume them
- **Working prototype**

_Clinical content is a guideline-level snapshot sourced to NCCN, ASCO, CAP, NICE, and the assay manufacturers' published materials, with company claims labeled as such. Not a substitute for current guidance._
