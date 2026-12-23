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
- Visit Courses (`/courses`) and open both courses. Explore ordered modules, public and protected lessons, responsive classroom and the three question types. Guests see neither protected lesson bodies nor answer keys. Sign in to check answers; no attempts or scores are persisted.
- Visit all five other catalogues. Project guidance is separately authorized; course notes appear only when supplied. Search/filter independently and globally, open details, follow stable URLs, verify CSV access with and without sign-in.
- Webinar dates are simulated reference dates, not live events; registration is idempotent and only on the real authenticated development environment. No Zoom integration or real event link.
- Markdown is rendered as inert Vue text/structured elements. The reference media adapter supports small CSVs; full production storage, signed media, final data model, operational CMS, rich math/video, and later content creation workflows are not delivered by this development-only candidate (D012–D015 and other later decisions).

## Article editions

Give every published article at least one category and a nonempty Markdown body.
Use level two headings for sections and level three for their children. To cite
a source, write `[^report]` and define it on its own line as
`[^report]: Publisher, report title, year | https://example.org/report`.
Omit the separator and URL for a printed reference. Uncited definitions appear
under Further reading. Numbers follow the order of first citation.

Use `![Description](https://example.org/diagram.png) *Credit and caption*`
on its own line for rights-cleared public artwork. The current publisher refuses
external images in restricted articles. Structured visuals live inside the
article body and use its access policy. Do not place restricted material under
the public static directory.

### Visual library

Run from the repository root with Node 24.

```sh
node engineering/d005/library.mjs templates
node engineering/d005/library.mjs find content/development/visuals retailer
node engineering/d005/library.mjs insert content/development/visuals retailer-v1
node engineering/d005/library.mjs promote content/development/visuals quarterly-v1 ./quarterly.json
```

Copy the insert output into the Markdown body. Each instance contains a snapshot.
To revise it, retain the original and promote a new version with a distinct name.
Promotion rejects overwrites. Keep editable artwork and license records with
the original source. Bar rows take a label and a nonnegative number. Matrix
rows take a label and text. Both require a unit, description and credit.
Additional executable renderers require code review. The ordinary preview
command prints the parsed edition, including sources and visual data.

In the article classification array, plain names are subjects. Optional additional
entries use `child:Finance/Receivables`, `tag:Liquidity` and `format:Case study`.
A child requires its parent as a plain entry. These descriptors are searchable
and do not create extra subjects in the dropdown.
