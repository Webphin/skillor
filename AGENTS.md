# AGENTS.md

## Context & Architecture

- **Stack & layout:** Nuxt 4/Vue 3 with TypeScript; `app/` owns UI, `server/` owns server handlers and persistence, `shared/site/` owns shared runtime policies, and root `types/` owns hand-authored contracts.
- **Source of truth:** Read `README.md`, `engineering/type-contracts.md`, and `engineering/d005/README.md` for the D005 review package. `prisma/schema.prisma` and its migrations are the existing application database schema; `engineering/d005/schema.sql` is the isolated development-only review schema, not the production model.

## Commands & Verification

- **Install / setup:** Node 24; run `npm ci` and `npx --no-install prisma generate` from the repository root.
- **Build & typecheck:** `npm run typecheck`, `npm run build`, and the equivalent checks with `SKILLOR_REVIEW_PUBLIC_ONLY=1`.
- **Test:** `npm test`; for one test, `node --test tests/design/<name>.test.mjs`. After a public-only build, run `node engineering/verify-d002-browser.mjs` with a Chromium-compatible browser.
- **Formatting:** Keep touched files readable and consistent with nearby code. Use the locked Prettier version for focused refactors; avoid bulk formatting unrelated files.

## Boundaries

- **Always:** Run relevant tests/checks before finishing; keep changes scoped to the task [0.6.2, 0.6.4].
- **Ask first:** Schema migrations, new dependencies, auth/billing changes, or CI/CD edits [0.6.2, 0.6.6].
- **Never:** Commit secrets/credentials, edit generated outputs directly, or touch disallowed directories [0.6.2, 0.6.4].

## TypeScript contract hygiene

- Maintain hand-authored interfaces, aliases, component props/events, repository shapes, and explicit structural contracts in root `types/`, grouped by domain. See `engineering/type-contracts.md`.
- Use explicit type-only imports; do not create runtime barrels, global aliases, or duplicate generated/library types. Keep private contracts under `types/server/` and out of client components.
- Keep ordinary inference and primitive/library annotations local. Existing `npm test` enforces contract ownership via a TypeScript AST audit; run it alongside `npm run typecheck` before review.
