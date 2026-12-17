# Skillor UI reset — benchmark evidence gate (2026-12-17)

## Owner mandate
RESET EVERYTHING IN THE UI. No existing visual implementation is exempt. Preserve D005 functionality, routes, APIs, Auth0, Neon, deployment and business contracts. Benchmark websites: https://www.coursera.org/ and https://www.udemy.com/.

## Evidence status
Live read-only browser inspections completed on 2026-12-17. **Actual screenshot files were NOT captured or saved**: the connected browser automation reports visual descriptions but does not export image files. Desktop screenshots, full-page captures, mobile viewport captures and interaction-state screenshots remain a **hard prerequisite before destructive UI reset**. Do not present inferred responsive behavior as observed.

## Coursera — directly inspected
Pages: homepage, data-science browse, Explore menu, search autocomplete, footer. Observed: persistent catalog navigation with prominent search; four-column mega-menu; discoverable categories and role links; card grids/carousels with thumbnails, provider, title, metadata; filter chips; breadcrumb; multi-column footer; consistent restrained surfaces and spacing. Browser report: https://agent.tinyfish.ai/runs/59267fb6-8b03-4101-b701-43297068a175.

## Udemy — directly inspected
Pages: homepage, Explore menu, search suggestions/results, sample course detail, footer. Observed: large central search, categorized Explore flyout, bento hero, horizontal course cards, autocomplete with suggestions and courses, filter/sort toolbar, course-detail breadcrumb, curriculum accordion and sticky action panel. Commercial pricing, fake urgency, fabricated ratings or learner counts are **not** authorized for Skillor. Browser report: https://agent.tinyfish.ai/runs/b733f2fb-9464-4c0a-90dc-3b40d856f0d5.

## Screenshot capture acceptance gate (unmet)
For BOTH benchmarks capture and retain real image files (not descriptions):
- Desktop viewport and full-page home, navigation open, search focused, catalog, detail page.
- Mobile viewport home, navigation open, search, catalog, detail page.
- Key states: card hover/focus, filters, curriculum expanded, sticky behavior; annotate viewport width, capture date, source URL.
- Respect site access and intellectual property: use as comparative reference, not copied branding, assets or source.

## Reset procedure after screenshot gate
1. Inventory all Skillor app pages, layouts, UI components, SCSS, design tokens, icons and visual tests; map each to functional dependencies.
2. Record current UI state for rollback, then remove/replace ALL old visual implementation in a dedicated feature branch; preserve route/API/auth/database behavior.
3. Establish original Skillor design tokens, responsive shell, navigation, catalog cards, detail and classroom patterns based on benchmark analysis, not pixel copying.
4. Test accessibility, SSR titles, search, D005 course/module/lesson, protected practice, Auth0 and review environments at desktop/mobile sizes.
5. Require real before/after screenshots and passing CI before merge to development; never deploy to production without owner authorization.

## Current decision
**No destructive UI reset yet** because the owner explicitly required real benchmark screenshots FIRST and no screenshot files are available. This document is an additive evidence checkpoint, not a claim of completed reset.
