# D005 development content review

This candidate replaces the D004 generic reference-content adapter **only in private review modes**. The existing development database now has the separately approved `skillor_d005_review` schema. D004 and production data remain unchanged. There are six independently modeled systems, four ordered modules, five ordered lessons and five reusable test assets. The public discovery view contains metadata only. Bodies are acquired after canonical identity and authorization checks in a repeatable-read transaction. There is no activity/answer tracking.

## Local publishing
Use Node 24 in the project's existing development environment. The canonical editable content package is `content/development/d005-content.json`; the SQL seed is a retained initial bootstrap snapshot, not a second editable content source. Edit a copy of the JSON package; internal UUIDv7 and public UUIDv4 must remain stable. Module IDs are internal. Classifications are stored independently per content system and edited as data. Rename categories by updating the relevant system's classification lists; no code change is required. Existing records and modules must remain in the package (archive instead of removing). Reordering the full hierarchy is transactional. Mark removed material archived (do not delete from a package to unpublish).

```sh
node engineering/d005/publish.mjs validate content/development/d005-content.json
node engineering/d005/publish.mjs preview content/development/d005-content.json
node engineering/d005/publish.mjs create content/development/d005-content.json articles "New article" new-article
node engineering/d005/publish.mjs publish content/development/d005-content.json PUBLIC_UUID
node engineering/d005/publish.mjs unpublish content/development/d005-content.json PUBLIC_UUID
node engineering/d005/publish.mjs archive content/development/d005-content.json PUBLIC_UUID
```

Update records by editing the package and validating it. Apply the validated package without redeploying the app using `node engineering/d005/publish.mjs apply path/to/package.json`. Set `DATABASE_URL`, `DIRECT_URL`, `SKILLOR_D005_DEVELOPMENT_HOST` and `SKILLOR_D005_PUBLISH_CONFIRM=development` through the operator's environment; NEVER commit credentials. The target must already contain the isolated schema. Schema and initial seed are auditable in schema.sql and seed.sql; do not independently edit or replay the seed over a published package. Apply only to the owner-approved development branch. Publishing validates all fields, canonical identities, bounded practice options and explicit webinar time zones before writing, and uses a serialized transaction so concurrent packages cannot silently overwrite each other. A failed apply must be revalidated against the current package before retrying. No CMS, database provisioning or production deployment is implied.

## Review
- Visit Learn and open both courses. Explore ordered modules, public and protected lessons, responsive classroom and the three question types. Guests see neither protected lesson bodies nor answer keys. Sign in to check answers; no attempts or scores are persisted.
- Visit all five other catalogues. Project guidance is separately authorized; course notes appear only when supplied. Search/filter independently and globally, open details, follow stable URLs, verify CSV access with and without sign-in.
- Webinar dates are simulated reference dates, not live events; registration is idempotent and only on the real authenticated development environment. No Zoom integration or real event link.
- Markdown is rendered as inert Vue text/structured elements. The reference media adapter supports small CSVs; full production storage, signed media, final data model, operational CMS, rich math/video, and later content creation workflows are not delivered by this development-only candidate (D012–D015 and other later decisions).

## D007 offline article editorial preview (development only)
From the repository root on Node 24:
```sh
node engineering/d005/article-preview.mjs content/development/d005-content.json ARTICLE_PUBLIC_ID /tmp/skillor-article-preview.html
```
Use the article's existing public UUID. The output is a standalone HTML document to open locally, not a published route or live server. The command validates the entire development package and shows editorial warnings for the selected article; it does **not** write to Neon, change publication status, authenticate a reader, or bypass the separate development publisher's confirmation checks. The HTML uses escaped text and a restrictive CSP; external HTTPS images may load, so only preview trusted author-supplied content. For the live Skillor layout, use the isolated branch review after the gateway has authenticated and started the Codespace.
