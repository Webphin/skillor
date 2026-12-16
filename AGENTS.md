# AGENTS.md

## Context & Architecture

- **Stack & layout:** Brief summary of key services/packages and entry points [0.6.3, 0.6.4].
- **Source of truth:** Note schema/generated files and docs to read before changing core logic (e.g., `docs/architecture.md`) [0.6.4, 0.6.6].

## Commands & Verification

- **Install / setup:** Exact package manager and flags (e.g., `pnpm install` from root; avoid unmentioned defaults) [0.6.3, 0.6.4].
- **Build & typecheck:** Exact commands to compile and typecheck [0.6.5].
- **Test:** How to run the full suite and a single test file quickly [0.6.4, 0.6.5].
- **Lint:** Exact lint/format check command [0.6.4, 0.6.5].

## Boundaries

- **Always:** Run relevant tests/checks before finishing; keep changes scoped to the task [0.6.2, 0.6.4].
- **Ask first:** Schema migrations, new dependencies, auth/billing changes, or CI/CD edits [0.6.2, 0.6.6].
- **Never:** Commit secrets/credentials, edit generated outputs directly, or touch disallowed directories [0.6.2, 0.6.4].

## TypeScript contract hygiene

- Maintain hand-authored interfaces, aliases, component props/events, repository shapes, and explicit structural contracts in root `types/`, grouped by domain. See `engineering/type-contracts.md`.
- Use explicit type-only imports; do not create runtime barrels, global aliases, or duplicate generated/library types. Keep private contracts under `types/server/` and out of client components.
- Keep ordinary inference and primitive/library annotations local. Existing `npm test` enforces contract ownership via a TypeScript AST audit; run it alongside `npm run typecheck` before review.
