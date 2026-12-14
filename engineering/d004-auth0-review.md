# D004 native Auth0 review — revised architecture, not runtime acceptance

## Decision
No custom Auth0 Action is required for D004. Auth0's enabled connection matrix and SDK-validated, client-bound OIDC sessions are the native identity boundary. Separate tenant-level resources remain preferable but owner prohibits a paid second tenant. No production settings or login flow changes. Do not link identities across environments. A database subject prefix is only a provider filter; it cannot distinguish the two Auth0 database connections. The explicit connection and prompt=login select the intended experience, not an authorization guarantee. A custom blocking tenant-wide Action is not justified before native isolation fails a real test; refresh exchanges may omit connection_id and an Action can disrupt production. Remove the obsolete Action draft and mandatory custom claim. Revisit only with documented test evidence, separate owner approval, full token/refresh policy, rollback and production regression.

## Configuration and launch
Keep existing verified connection matrix: Development only Skillor-Development-Users; Production only Username-Password-Authentication and Google; no shared Google in development. Registration enabled. Verify existing tenant Rules/Actions do not link identities or override connection policy; check actual application SSO configuration and Free-plan availability; never change shared settings merely to pass a test.
Keep port private, restart trusted Codespaces for injected secrets. Independently verify the direct Neon development endpoint and exact Auth0 Development Client ID from their dashboards. Set non-secret SKILLOR_REVIEW_DB_HOST and SKILLOR_REVIEW_CLIENT_ID separately from injected credentials. Both pooled and direct URLs must match the approved endpoint, database and role, and require TLS. Never point either to production. Base URL derived from actual Codespace origin. Set SKILLOR_REVIEW_AUTH=1, unset SKILLOR_REVIEW_PUBLIC_ONLY; standard and credential-free CI modes remain separate. No offline_access requested. Preview user sync executes only after verified session and endpoint checks; no preview background sync worker. Preview's reference content is not publicly published.

## Mandatory live acceptance before approval
- Confirm both exact Codespace callback/logout/origin entries and port visibility.
- Fresh development signup, login, reset, logout, session persistence, protected lesson/project, CSV download and guest denial; verify no production database writes.
- In one browser: active production session → development authorization (normal and direct authorize with prompt removed) must not mint development session for production identity; reverse direction likewise. Try disallowed connection explicitly; verify actual token subject and application identity in secure local diagnostics without printing tokens. Repeat with separate accounts using same email; no account linking. Production Google remains functional; logout may affect tenant SSO even though application cookies are separate.
- Verify user sync in the intended development Neon database and verify no unintended access. Check expired/corrupt session, safe return, failure states, application client mismatch, wrong DB host, and post-trial Free plan behaviour.
- If native cross-environment isolation fails, stop live review, do not deploy production changes; investigate cause and design/test a narrowly scoped Action only if necessary. CI and source checks cannot prove tenant settings or real SSO. Independent review and owner approval required before merge.

## Sources (reviewed 2026-12-14)
https://support.auth0.com/center/s/article/Achieve-SSO-Between-Applications
https://support.auth0.com/center/s/article/Using-Auth0-Tenant-for-Production-and-Development
https://support.auth0.com/center/s/article/Disable-Seamless-SSO-between-applications-without-changing-the-tenant-application-SSO-flag
https://support.auth0.com/center/s/article/missing-connection-id-in-Auth0-logs
https://github.com/auth0/auth0-nuxt/tree/main/packages/auth0-nuxt

D005/D012/D013 authoritative publishing and deeper identity architecture remain separate decisions. Do not claim complete D004 runtime acceptance until all gates are verified.
