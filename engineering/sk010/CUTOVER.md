# SK-010 development naming cutover — release gate

Status: **not authorized or executed**. This is a development-only operation. Do not run against the production Neon branch or `main`.

## Why the two changes cannot be deployed independently

The application in PR #116 queries the six **new** relation names. The current development database still has the six **old** relation names. Deploying the new app before renaming the tables breaks its queries; renaming tables while the old app is serving requests breaks the old app. A passing disposable PostgreSQL test does **not** make this live transition safe.

## Mandatory approval and preparation

1. Obtain explicit owner approval for a development-only maintenance window, verified database backup and restoration procedure. Never assume approval from PR review or CI success.
2. Verify the dedicated `SKILLOR_DEVELOPMENT_DIRECT_URL` secret points to the approved development Neon branch. The runner independently rejects other hostnames, database names, non-TLS targets and unapproved events. Do not print credentials.
3. Verify the GitHub `skillor-development-naming` environment exists with required reviewers. A workflow file declaring an environment does not itself configure reviewers.
4. Confirm that the dispatch workflow is actually available on the repository's default branch. GitHub workflow-dispatch registration is not guaranteed when a workflow exists only on an unmerged feature branch. **Do not merge application code to work around this limitation.**
5. Prove backup restoration on a disposable clone, then run the preflight and naming transaction against that clone and validate all six application systems, Auth0 sessions, downloads and webinar registrations.
6. Arrange an atomic serving transition: quiesce all development application writers and review gateways, deploy compatible application code together with the approved naming transaction, then restore service only after postflight and browser smoke tests pass. Do not route live requests to a mixed old-code/new-schema state.

## Required automated gates

- `engineering/sk010/preflight-naming.sql`: read-only prerequisite, relation, integrity-function and article-identity checks. The approved runner executes it **before** naming.
- `engineering/sk010/naming-development.sql`: transaction-scoped table renames, function updates and revision marker.
- `engineering/sk010/verify-naming.sql`: postflight view, identity, relation and trigger verification.
- Disposable PostgreSQL CI: rollback injection, idempotency, publisher, repository, automatic migration replay and read-only preflight.

## Recovery and stop conditions

If preflight fails, **do not** start the naming transaction. If the transaction fails, inspect the outcome before retrying. If postflight fails after a commit, **do not** restart application writes; investigate using a disposable restored copy. Do not execute an unreviewed reverse migration or restore over live data. Capture only non-sensitive evidence and request a new owner decision.

**Release status:** PR #116 remains draft until the coordinated, explicitly approved development-only cutover is demonstrated. Production is outside this operation's scope.
