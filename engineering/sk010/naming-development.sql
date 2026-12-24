-- SK-010 development-only naming migration. Review and apply only to the
-- explicitly identified Neon development branch, never production.
-- PostgreSQL RENAME preserves table OIDs, foreign keys, rows and indexes.
-- This file intentionally does not drop schemas, tables, or records.
-- PostgreSQL views track table OIDs; renaming tables preserves the discovery view.
-- All application raw SQL consumers must deploy with this migration atomically.
BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '90s';
SELECT pg_advisory_xact_lock(705010);
DO $guard$
DECLARE completed integer;
BEGIN
  IF current_database() NOT IN ('neondb','skillor_test') THEN
    RAISE EXCEPTION 'SK-010 naming: unexpected database';
  END IF;
  SELECT count(*) INTO completed FROM public.skillor_schema_revision
   WHERE revision IN ('sk010-v1','sk010-d004-history-v1',
                      'sk010-integrity-v1','sk010-accounts-v1');
  IF completed <> 4 THEN
    RAISE EXCEPTION 'SK-010 naming requires all four cutover revisions';
  END IF;
  IF EXISTS (SELECT 1 FROM public.skillor_schema_revision
             WHERE revision = 'sk010-naming-v1') THEN
    RAISE EXCEPTION 'SK-010 naming already applied; refusing replay';
  END IF;
  IF to_regclass('public.skillor_discovery') IS NULL THEN
    RAISE EXCEPTION 'SK-010 naming: discovery view missing';
  END IF;
  IF EXISTS (SELECT 1 FROM (VALUES
    ('skillor_account','accounts'),
    ('skillor_content','content'),
    ('skillor_asset','assets'),
    ('skillor_module','course_modules'),
    ('skillor_lesson','course_lessons'),
    ('skillor_registration','webinar_registrations')
  ) AS mappings(old_name,new_name)
  WHERE to_regclass('public.' || old_name) IS NULL
     OR to_regclass('public.' || new_name) IS NOT NULL) THEN
    RAISE EXCEPTION 'SK-010 naming: source missing or target occupied';
  END IF;
  -- Repeat the preflight identity check inside the migration transaction.
  -- A separate preflight connection cannot protect against intervening writes.
  IF (SELECT count(*) FROM skillor_d005_review.article) <>
     (SELECT count(*) FROM public.skillor_content WHERE kind='article')
     OR EXISTS (
       SELECT id,public_id FROM skillor_d005_review.article
       EXCEPT SELECT id,public_id FROM public.skillor_content WHERE kind='article'
     ) THEN
    RAISE EXCEPTION 'SK-010 naming: article identity parity changed since preflight';
  END IF;
END
$guard$;
ALTER TABLE public.skillor_account RENAME TO accounts;
ALTER TABLE public.skillor_content RENAME TO content;
ALTER TABLE public.skillor_asset RENAME TO assets;
ALTER TABLE public.skillor_module RENAME TO course_modules;
ALTER TABLE public.skillor_lesson RENAME TO course_lessons;
ALTER TABLE public.skillor_registration RENAME TO webinar_registrations;
-- PL/pgSQL function bodies contain literal relation names, which PostgreSQL
-- does NOT rewrite on ALTER TABLE RENAME. Replace both functions atomically.
CREATE OR REPLACE FUNCTION public.skillor_assert_complete(content_uuid uuid) RETURNS void
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $function$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.content c WHERE c.id=content_uuid AND c.publication='published' AND (
      c.published_at IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.skillor_body b WHERE b.content_id=c.id AND btrim(b.markdown)<>''
      ) OR (c.kind='lesson' AND NOT EXISTS (
        SELECT 1 FROM public.course_lessons l WHERE l.content_id=c.id
      )) OR (c.kind='webinar' AND NOT EXISTS (
        SELECT 1 FROM public.skillor_webinar w WHERE w.content_id=c.id
      ))
    )
  ) THEN RAISE EXCEPTION 'Published content must have its complete record' USING ERRCODE='23514'; END IF;
END
$function$;
CREATE OR REPLACE FUNCTION public.skillor_check_content_change() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $function$
BEGIN
  IF TG_TABLE_NAME='content' THEN
    IF TG_OP <> 'DELETE' THEN PERFORM public.skillor_assert_complete(NEW.id); END IF;
  ELSE
    IF TG_OP <> 'DELETE' THEN PERFORM public.skillor_assert_complete(NEW.content_id); END IF;
    IF TG_OP <> 'INSERT' THEN PERFORM public.skillor_assert_complete(OLD.content_id); END IF;
  END IF;
  RETURN NULL;
END
$function$;
INSERT INTO public.skillor_schema_revision (revision) VALUES ('sk010-naming-v1');
COMMIT;
