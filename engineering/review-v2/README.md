# Skillor review runtime v2

Cloudflare is the access and lifecycle gateway only. The actual Skillor application runs on a standard two-core GitHub Codespace using the unchanged Node.js/Nuxt build. No VPS, personal computer, extra controller repository or Cloudflare SSR adaptation is used.

## Permanent entry points

- Combined: https://review.skillor.in/
- Specific: https://review.skillor.in/pr/<pull-request-number>

The gateway authenticates the owner via Cloudflare Access and checks the signed Access JWT. It computes the live development commit or GitHub's proposed merge commit with exact verified first and second parents. Same-repository pull requests targeting development only; no external forks. It creates a review Codespace for the immutable SHA, or wakes the matching stopped instance. The launcher builds and starts automatically, reports a GitHub commit status after local health verification and the gateway redirects only after checking the revision again. The forwarded app port remains private to GitHub. Browser login to GitHub may be required on the first forwarded-port visit.

A SQLite-backed Cloudflare Durable Object serializes lifecycle operations. A five-minute cleanup trigger removes closed specific review Codespaces and obsolete stopped review environments. Only the dedicated review display-name format, repository and devcontainer path are considered owned. GitHub Codespaces is configured with a five-minute idle timeout; runtime activity and actual shutdown behavior require live verification.

## Owner authorization (one-time)

Create a fine-grained personal access token limited to codewptech/skillor with repository permissions: Codespaces read/write, Contents read, Pull requests read, Commit statuses read, Metadata read (automatic). Store it only as encrypted Worker secret GITHUB_REVIEW_TOKEN on skillor-review-gateway-v2. Never enter the token into source, logs, chat or an application Codespace. The launcher uses the native Codespaces GITHUB_TOKEN only to report its own status to GitHub; the gateway token is not sent to a forwarded application origin.

Cloudflare configuration: domain review.skillor.in; owner-only Access app; workers.dev and preview URLs disabled; ReviewCoordinator SQLite Durable Object binding COORDINATOR; ACCESS_AUD, ACCESS_ISSUER, OWNER_EMAIL plain bindings; five-minute cleanup cron. Worker source is engineering/review-v2/gateway.mjs. Updates must preserve the durable binding and encrypted secret. Observability is enabled with query-string redaction.

## Current review mode and acceptance

Initial launcher is credential-free fixture review; standard application architecture is unchanged. Build/server subprocesses get a minimal environment, not the configured repository secrets. Review only trusted same-repository code; inspect repository-scoped Codespaces secret access before allowing code to run. Genuine isolated Neon/Auth0 use requires verification of development-only credentials and approved callback URLs; do not use production secrets. No real Auth0 or database acceptance is implied by fixture review.

Automated tests exercise route grammar, merge ancestry, failed-closed authorization, creation, readiness gating, restart, and ownership-filtered cleanup. Live acceptance must independently verify: exact SHA checkout support; native Codespaces token can write the readiness receipt; postStartCommand runs on restart without opening an IDE; private port opens; five-minute inactivity stops while active browsing remains usable; a specific PR uses latest development plus PR; closed PR cleanup; current revision redirects without stale fallback. Do not consider the system accepted merely because the Worker was uploaded.

If startup fails, the gateway displays a bounded error, rather than silently redirecting to an old or unhealthy site. Application validation remains governed by the existing development branch protection.
