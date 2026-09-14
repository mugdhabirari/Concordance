# Frontend competitor-pattern review

Reviewed from public product pages and public product visuals on 2026-09-13. This is a design-input note, not a feature-parity claim. Concordance does not copy proprietary screens and does not claim the competitors' EHR, ordering, treatment, analytics, or AI capabilities.

## What is publicly visible

| Product | Publicly supported frontend/workflow pattern | Concordance interpretation |
|---|---|---|
| Tempus Next | Tempus describes a portal used by a centralized precision-medicine team to identify patients with care gaps, briefly review charts, and notify oncologists. Its Next overview emphasizes tracking care gaps and follow-ups through dashboards. Public material supports a worklist/attention-queue model, but not enough screen detail to reproduce its interface. | Add a case-level **Review queue** that always shows the five deterministic checks, an attention count, compact statuses, and links to supporting detail. Do not imply population monitoring, live alerts, AI, or EHR integration. |
| Trapelo Health | Trapelo's official public screenshot shows persistent disease context in a left rail, top-level Results/Therapies/Trials navigation, an "Actionable results summary," compact result panels, and direct actions such as "Begin regimen selection" and "View lab report." | Keep the patient/case context visible, present statuses in a scan-friendly list, and place the auditable next action next to each item. Do not add therapy selection, ordering, or prior authorization to the diagnostic-readiness pathway. |
| Flatiron Assist | Flatiron's official product composite shows disease context, segmented treatment-setting choices, a compact list of applied clinical factors, Standard of Care / Clinical Trials tabs, and preferred-status badges. Its product page says patient context automatically narrows the workflow and avoids re-entry in the EHR. | Surface the currently entered diagnosis, stage, and ER/PR/HER2 facts in a compact context strip so users do not have to scroll through the form to remember the case. Preserve explicit user-entered values; do not auto-narrow or recommend treatment. |
| Elsevier ClinicalPath | Elsevier describes patient-chart launch, guided documentation and ordering within existing workflows, pathways that prioritize evidence, and analytics dashboards. The accessible official page imagery reviewed was marketing imagery rather than a legible product UI. A public designer portfolio describes two workflows—guided navigation and direct treatment search—but it is secondary evidence, not an official product specification. | Retain Concordance's five-step guided navigation and evidence-on-demand disclosures. Do not invent or imitate an unseen ClinicalPath screen, and do not add treatment search to a documentation-readiness tool. |

## Changes made

1. **Current case context strip** on diagnostic intake:
   - synthetic display name and local identifier;
   - documented primary site and stage group;
   - documented ER, PR, and HER2 states;
   - explicit **Awaiting evaluation** state;
   - explicit local/unsaved state.

2. **Point-of-review worklist** on diagnostic results:
   - all five checks remain in fixed evaluator order;
   - explicit number of checks needing attention;
   - satisfied and attention states use compact status chips;
   - each row links to its detailed inputs and provenance;
   - 44 px mobile detail-link target;
   - no new clinical rule, inference, recommendation, or result ordering.

3. **Evidence remains progressive-disclosure content**:
   - high-level status and action first;
   - raw fields and source links remain available under each rule;
   - the `UNVERIFIED` / `NOT CLINICALLY REVIEWED` boundary remains visible.

## Sources

- Tempus Next overview: https://www.tempus.com/solutions/next/
- Tempus Next oncology care-gap workflow: https://www.tempus.com/life-sciences/oncology-care-gap-solutions/
- Tempus/Mercy breast-cancer workflow Q&A: https://www.tempus.com/content/article/qa-navigating-new-frontiers-in-breast-cancer-care-with-ai/
- Trapelo oncologist product page and official results screenshot: https://www.trapelohealth.com/for-oncologists
- Flatiron Assist product page and official product composite: https://flatiron.com/oncology/clinical-decision-support
- Elsevier ClinicalPath product page: https://www.elsevier.com/products/clinicalpath
- Secondary ClinicalPath design case study (used only to understand the reported navigation problem): https://www.rebeccasokoldesigns.com/projects-all-3
