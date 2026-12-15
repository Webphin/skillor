# Skillor permanent review system (v3)

Cloudflare authenticates the owner, routes HTTP traffic and controls lifecycle. The actual Skillor application runs on standard two-core GitHub Codespaces using the normal Node.js/Nuxt build. There is no Cloudflare SSR application, separate controller repository, VPS dependency, Auth0 Management API integration, or additional Auth0 application.

## Permanent addresses

- Combined: https://review.skillor.in/
- Specific PR N: https://pr-N-review.skillor.in/
- Compatibility entry: https://review.skillor.in/pr/N redirects to its dedicated permanent PR hostname.

Distinct hosts permit independent Combined and Specific browser tabs without a shared selected-PR cookie. Cloudflare owner-only Access covers the exact Combined hostname and the review-specific hostname suffix. A narrow Worker route handles *-review.skillor.in; the gateway rejects any hostname other than the exact Combined or pr-<number>-review naming convention. A proxied wildcard DNS record supplies resolution for as-yet-unregistered subdomains; existing exact DNS records take precedence. The wildcard points at a discard/test address, not production or a live origin. No production DNS record is replaced. The Universal SSL first-level wildcard certificate must cover the specific hosts; verify HTTPS live.

## Lifecycle and private application transport

The gateway computes the live development SHA or GitHub's proposed merge SHA with exact verified first and second parents. Only trusted same-repository PRs targeting development can run; external-fork code and PRs changing the trusted runtime bootstrap are blocked. It creates a two-core review Codespace on access or wakes a matching stopped instance. Startup builds and starts the application without opening an IDE. A direct private forwarded-port supervisor health response verifies the exact revision, development Auth0 client fingerprint, build completion, database health and SDK login redirect before application requests are proxied. No GitHub commit-status write is required. The final revision is rechecked before publishing the route. Document navigation revalidates the live revision; non-document requests may reuse a short 15-second verified routing receipt.

The origin port must remain private. The gateway attempts the documented X-Github-Token authentication mechanism using the existing repository-scoped GitHub authorization. Whether this fine-grained token is accepted by the actual private forwarding service must be tested live; no public-port fallback is allowed. The trusted launcher/proxy strips forwarding credentials from application requests. The gateway strips Cloudflare Access cookies and assertion headers, never follows upstream redirects with the GitHub credential, and only sends it to a validated exact app.github.dev origin. The app's responses are streamed, not rendered on Cloudflare. Cookie domains are removed so auth cookies remain host-only. A one-minute cleanup trigger deletes retired review Codespaces and expired auth transactions, and stops idle review environments after five minutes without review requests (subject to scheduling delay). GitHub's native 30-minute inactivity timer is a fallback; a bounded 20-minute startup grace protects builds from the gateway idle policy. Actual idle/active browsing behavior requires live acceptance.

## One-time Auth0 settings — existing Skillor - Development application

Retain the existing Regular Web Application in tenant skillor-us-prod.us.auth0.com, public client ID 3rTQc0013PNqp6nHuVR1M0DbtwhTLm8J, with only the dedicated Skillor-Development-Users database connection enabled and Disable Sign Ups active. Do not change Skillor - Production. Retain applicable localhost entries; configure the following exact permanent values:

- Allowed Callback URLs: https://review.skillor.in/auth/callback
- Allowed Logout URLs: https://review.skillor.in
- Allowed Web Origins: https://review.skillor.in

No wildcard callback entries or dynamic Auth0 client updates. The SDK uses the fixed origin for its actual authorize request and code exchange. The gateway records a hash of the SDK-generated OAuth state, bound to the originating review and exact commit, and relays the fixed callback to the appropriate host. Host-only transaction cookies remain with their originating host; the SDK still validates OAuth state/PKCE and exchanges the code. State is single-use and expires. Logout uses the SDK's default /auth/logout route and unchanged Auth0 logout URL, returning to the configured application base URL (Combined). No custom logout endpoint or logout transaction exists. Code and state are not written to gateway logs; query-string redaction is required. No custom user authentication implementation is introduced.

## Required credentials

GitHub Codespaces repository secrets: DATABASE_URL, DIRECT_URL, NUXT_AUTH0_DOMAIN, NUXT_AUTH0_CLIENT_SECRET, NUXT_AUTH0_SESSION_SECRET. The public development client ID is pinned by the trusted launcher and gateway; any existing NUXT_AUTH0_CLIENT_ID secret is ignored by the permanent review launcher. The development application's real matching client secret remains required. The database URLs must point to the verified Neon development branch endpoint ep-weathered-night-bifo1gns.c-5.ap-southeast-1.aws.neon.tech and neondb; the launcher rejects the production endpoint and any other Auth0 client ID. The session secret must be at least 64 hex characters. The build uses non-secret synthetic configuration; the actual credentials are passed only to the running application via an explicit allowlist. NUXT_AUTH0_APP_BASE_URL is derived automatically. No Auth0 Management API token or callback manager exists.

Cloudflare Worker secret: GITHUB_REVIEW_TOKEN. Bindings: COORDINATOR SQLite Durable Object; ACCESS_AUD, ACCESS_SPECIFIC_AUD, ACCESS_ISSUER, OWNER_EMAIL. The repository-scoped fine-grained GitHub token requires Codespaces (read/write), Codespaces lifecycle admin (read/write, specifically required by the start/stop endpoints), Codespaces metadata (read), Contents (read), Pull requests (read), and Metadata (read). Never place this gateway token in Codespaces or source. Creation success does not establish restart authorization. No management token is sent to the app. Same-repository PR code must be trusted before giving it isolated development credentials; process environment filtering is not a sandbox against malicious code.

## Acceptance

Unit tests cover exact revision and hostname selection, JWT authorization, private transport denial, callback relay/replay protection, logout, cookie isolation, database and Auth0 client identity, creation/restart and ownership-filtered cleanup. Real acceptance still requires: actual Codespaces API authorization and exact SHA checkout; working private forwarding; live Auth0 authorization-code exchange/login/session/logout; real Neon reads; independent Combined/Specific navigation; new base/PR revision refresh; idle stop and restart without an IDE; deletion on PR close/merge. Do not mark the system accepted merely because CI and Worker upload succeed.
