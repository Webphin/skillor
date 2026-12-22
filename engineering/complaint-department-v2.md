# Complaint and Review Department V2 — implementation scope

Recovered from the owner's December 22, 2026 review messages and prior issue register. This is a working scope record, not a claim that every historical statement has been retrieved verbatim or every issue has passed.

## Order

Full rewrites first: SK-010 → SK-009 → SK-005 → SK-006 → SK-002 → SK-003 → SK-004 → SK-007 → SK-008. SK-001 was previously passed, and requires final re-verification. Implement one issue at a time; all cross-cutting requirements apply from the first change. No implementation during review, except separately authorized immediate actions. Implementation has now been authorized.

| Issue | Scope |
| --- | --- |
| SK-001 | Review environment startup. Codespace reload ≤40 seconds (observed 30s), fresh provisioning/build/setup ≤3m50s (observed 3m30s). Separate from app performance. |
| SK-002 | Global sans-serif typography. Absolutely no serif anywhere, including CTAs, controls and smallest elements. Premium, smooth and fast. |
| SK-003 | Global page/data loading performance. Reconstruct the loading and navigation implementation from scratch. Immediate feedback, no stale navigation or data, bounded requests and measurable latency. |
| SK-004 | Global loading experience. Responsive, truthful, premium feedback; retain useful context while waiting. Header progress bar optional, no forced delay. |
| SK-005 | Complete UI rewrite from scratch. Every component, style, page, layout, positioning and line of code must justify its existence. Balanced, premium, professional, fast and smooth. |
| SK-006 | Complete content rewrite from scratch. All user-facing text, real and detailed but not excessive. Remove development reference content everywhere. Never invent services, dates, assets or legal facts. |
| SK-007 | Global authentication dialog. Protected pages/actions trigger a premium, fast, smooth dialog, not a dedicated sign-in prompt page; preserve secure Auth0 flow and originating context. |
| SK-008 | Global sidebar/content layout. The entire introductory region above the sidebar spans sidebar plus main content. Split into columns only where the sidebar begins. |
| SK-009 | Complete reconstruction of all six Skillor systems. Courses, Resources, Articles, Careers, Projects, Webinars — all layers, not merely UI. |
| SK-010 | Reconstruct the development database and all schemas from scratch. Apply directly to the primary development schema when corresponding code merges to development; leave production and main untouched. |

## Global requirements

1. GLOBAL-REQ-001 — Perfection and integrity.
2. GLOBAL-REQ-002 — Absolute completeness.
3. GLOBAL-REQ-003 — Zero regressions.
4. GLOBAL-REQ-004 — Single source of truth.
5. GLOBAL-REQ-005 — Maintainability.
6. GLOBAL-REQ-006 — Scalability.
7. GLOBAL-REQ-007 — Failure resilience.
8. GLOBAL-REQ-008 — Data preservation.
9. GLOBAL-REQ-009 — Security and privacy by default.
10. GLOBAL-REQ-010 — Recoverability.
11. GLOBAL-REQ-011 — Universal accessibility.
12. GLOBAL-REQ-012 — User effort minimisation.
13. GLOBAL-REQ-013 — Measurable performance.
14. GLOBAL-REQ-014 — Evidence-based completion.
15. GLOBAL-REQ-015 — DO NOT BREAK THE APP. Maintain functionality before, during and after changes; preserve auth, integrations and data, verify compatibility and recover safely.

Premium, Smooth, Fast, Universal. These requirements apply across the complete Skillor ecosystem, including outside GitHub and the Complaint Department, previously accepted areas, all implementation, review and verification. The owner-approved execution principles prohibit silent failures, false success, unnecessary dependencies, forgotten edge cases, stale content, unnecessary user effort, temporary production shortcuts, unnecessary reinvention, destructive changes without safeguards and declaring completion solely on automated tests.

## Acceptance context

Previously accepted header, homepage, footer, global search and dedicated search page functionality remains protected; their style and content are subject to the later global rewrite. Preserve the premium CTA intent, actions and existing CTA lock except explicitly authorized sans-serif and global redesign amendments; ambiguity requires owner review before materially altering CTA behavior. Use the approved course reference's video-led presentation, tabs and content formatting where authentic media and data exist. All six landing pages explain the purpose, benefits, use and workings of their independent systems alongside discovery. No mock webinars, placeholder legal policies or fake support channels. About, Guidance, Contact, Privacy, Terms and every other page fall within global scope.

No changes to main, production data, credentials or billing. No claim of perfect or complete work without evidence.
