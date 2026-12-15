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

## Real development authentication and acceptance

Both Combined and Specific reviews require the actual Auth0 Nuxt SDK and the Neon development branch. No fixture fallback. The launcher validates the development endpoint ep-weathered-night-bifo1gns.c-5.ap-southeast-1.aws.neon.tech and neondb, rejects the production host, derives the Codespace base URL, builds using synthetic non-secret inputs, then passes only the six development credentials to the running application. Readiness requires health, discovery API and an exact SDK authorization redirect; actual user login/logout is a separate browser acceptance test.

### One-time Auth0 tenant setup (existing tenant only)

1. Retain or create the Regular Web Application named Skillor – Development (ASCII hyphen also accepted). Enable only Skillor-Development-Users, a database connection restricted to this development application with Disable Sign Ups enabled. Create a development reviewer user through the Auth0 dashboard if needed. Do not change production or other clients. No wildcard callback URLs. Localhost development URLs may remain.
2. Review the six GitHub Codespaces repository secrets: DATABASE_URL, DIRECT_URL, NUXT_AUTH0_DOMAIN, NUXT_AUTH0_CLIENT_ID, NUXT_AUTH0_CLIENT_SECRET, NUXT_AUTH0_SESSION_SECRET. The first two must be TLS connection strings for the verified Neon development endpoint. The domain is skillor-us-prod.us.auth0.com; the client ID and secret must belong to the isolated Regular Web Application, and the session secret must be at least 64 hexadecimal characters. NUXT_AUTH0_APP_BASE_URL is derived automatically. Legacy review wake tokens and static URL secrets are no longer consumed. Keep unrelated secrets intact; never copy production credentials.
3. Create a separate Machine-to-Machine application named Skillor Review Callback Manager, authorize only read:clients and update:clients against Auth0 Management API. These permissions are tenant-wide at the provider, so its credential belongs only in the gateway, not any Codespace. Set encrypted Worker secrets AUTH0_MANAGEMENT_CLIENT_ID and AUTH0_MANAGEMENT_CLIENT_SECRET plus AUTH0_REVIEW_CLIENT_ID (the Regular Web Application client ID). The implementation restricts API updates to that exact client ID, requires its expected name and Regular Web type, and only changes callback, logout and web-origin URL lists.
4. When a verified review environment is ready, the gateway registers its exact HTTPS callback, logout URL and web origin. On retirement it removes the exact URLs for that Codespace before deletion, preserving unrelated non-wildcard entries. No repeated per-PR manual Auth0 configuration. If credentials, callback registration, or readiness checks fail, the gateway blocks the redirect rather than providing a simulated login or stale application.

The repository is public. Treat same-repository PR code as trusted before enabling reviews with development credentials. Environment allowlisting is not a sandbox against intentionally malicious code. Never grant production credentials or management privileges to an application workspace.

Automated tests exercise route grammar, merge ancestry, failed-closed authorization, creation, readiness gating, restart, and ownership-filtered cleanup. Live acceptance must independently verify: exact SHA checkout support; native Codespaces token can write the readiness receipt; postStartCommand runs on restart without opening an IDE; private port opens; five-minute inactivity stops while active browsing remains usable; a specific PR uses latest development plus PR; closed PR cleanup; current revision redirects without stale fallback. Do not consider the system accepted merely because the Worker was uploaded.

If startup fails, the gateway displays a bounded error, rather than silently redirecting to an old or unhealthy site. Application validation remains governed by the existing development branch protection.
