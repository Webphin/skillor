# SK-010 development database reconstruction

The primary development schema is `public`. The new content registry has globally unique public identities, a separate private body, typed course hierarchy, a separately verified webinar schedule, assets and registrations. The previous D005 source schema is retained for recovery and for reviews of revisions prior to cutover. The original User table and Prisma migration history are retained; a separately reconstructed development account store preserves existing identity and profile fields. Only validated development review synchronization selects it. Standard account synchronization remains unchanged. The second migration preserves D004's original IDs, payloads, parent relationships, Markdown and registration history in public archival tables. Exact public ID and kind matches point to the active content registry without duplicating catalogue entries. D004-only identities remain archived for explicit editorial reconciliation.

## Cutover
The ordered migrations acquire a revision lock, copies all D005 records without reseeding, verifies counts, and records the revision only after the copy and discovery view succeed. Replaying the transaction is a no-op. The third migration adds deferred integrity checks for published bodies, publication timestamps, lesson hierarchy rows and webinar schedules. A fourth migration reconstructs development account storage. The app selects the new repository when the view exists; errors after cutover propagate. Public discovery does not expose private bodies or unverified webinar schedules. The complete existing package publisher writes through Prisma after cutover and rejects missing or changed identities.

The development push workflow requires an owner-managed Actions secret `SKILLOR_DEVELOPMENT_DIRECT_URL` containing a direct TLS URL for the explicitly allowlisted development endpoint. Do not reuse a production secret. The workflow never runs on main or pull requests. No credentials are stored in the repository. Configure this secret before approving the merge if it does not already exist.

The SQL regression workflow uses a disposable PostgreSQL 18 service, inserts historical fixtures, runs the migration twice, verifies record preservation, privacy and constraints, and tests the deployment guard. On the isolated Neon branch, use the same migration transaction and regression assertions.

## Recovery
Do not delete source data or remove the prior schema automatically. Before any reversal, stop publishing and reconcile writes made after the cutover between the retained source and the reconstructed registry. Never switch the application to a stale source after new writes without reconciliation.

## Remaining acceptance
Full UI and six-system redesign belong to subsequent complaint issues. Runtime compatibility across old reviews, publication verification and end-to-end owner tests are explicit outstanding acceptance items. A passing database test is not departmental completion.
