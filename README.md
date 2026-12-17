# Skillor

Skillor is an independent educational platform built with Nuxt 4, Vue, TypeScript, Auth0, Prisma and PostgreSQL.

## Repository environments

- `main`: production baseline. Do not deploy feature branches to production.
- `development`: integration baseline. Changes require review and validated checks.
- Feature and fix branches: isolated work; open pull requests against `development` and obtain owner approval before integration.
- `review.skillor.in`: combined review environment. A successful HTTP response alone does not prove the Nuxt application loaded.
- `pr-<number>-review.skillor.in`: isolated pull-request review environments. A Codespaces restart/forwarding screen is not an application acceptance result.

## Local development

Use the repository lockfile and the Node version required by CI (Node 24).

```bash
npm ci
npx --no-install prisma generate
npm run dev
```

Provide runtime secrets through your environment; do not commit credentials or copy production secrets into review fixtures.

## Verification

```bash
npm run typecheck
npm test
npm run build
```

These commands are necessary, **not sufficient**, for production readiness. Also verify authenticated flows, real persistence, publication permissions, mobile behavior, keyboard/screen-reader accessibility, security boundaries, dependency readiness, logging, backup restoration and actual HTTP responses through Cloudflare.

The application has distinct standard, public-only review and authenticated review configurations. The GitHub Actions application validation workflow builds and checks those configurations; synthetic authenticated builds do not establish successful real Auth0/Neon integration.

## Production release gates

1. The owner approves the product experience, including Skillor's original visual identity, educational navigation, search, categories and all six independent content systems.
2. Content is editorially reviewed, complete and publishable. No demonstration content, simulated events or placeholder legal/contact text is presented as production content.
3. Public and authenticated workflows pass end-to-end testing with the intended access restrictions.
4. Accessibility, responsiveness, SEO, performance, security, observability and recovery are tested against explicit acceptance criteria.
5. Schema migrations and rollback/recovery plans are validated without altering production data during review.
6. The exact deployment commit and its CI results are recorded; production promotion requires explicit owner approval.

## Operational caution

`/api/v1/health` is a process liveness endpoint; an HTTP 200 from it does **not** certify database readiness or the health of Auth0, Cloudflare, Codespaces or content discovery.

Do not merge or deploy merely because a review URL loads. A successful review requires the actual Skillor document, assets, APIs and relevant interactions to work.

## Documentation status

This README describes the current engineering workflow and release expectations. It does not certify that any outstanding feature or infrastructure check has passed.
