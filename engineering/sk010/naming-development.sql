-- SK-010 development-only naming migration. Review and apply only to the
-- explicitly identified Neon development branch, never production.
-- PostgreSQL RENAME preserves table OIDs, foreign keys, rows and indexes.
-- This file intentionally does not drop schemas, tables, or records.
-- Compatibility gate: fail closed until all raw SQL and views are migrated.
-- This prevents renaming active tables while current application code still
-- queries the legacy names.
BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '90s';
SELECT pg_advisory_xact_lock(705010);
DO $guard$
DECLARE completed integer;
BEGIN
  IF current_database() <> 'neondb' THEN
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
  IF to_regclass('public.skillor_discovery') IS NOT NULL THEN
    RAISE EXCEPTION 'SK-010 naming blocked: discovery view and raw SQL still reference old names';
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
END
$guard$;
ALTER TABLE public.skillor_account RENAME TO accounts;
ALTER TABLE public.skillor_content RENAME TO content;
ALTER TABLE public.skillor_asset RENAME TO assets;
ALTER TABLE public.skillor_module RENAME TO course_modules;
ALTER TABLE public.skillor_lesson RENAME TO course_lessons;
ALTER TABLE public.skillor_registration RENAME TO webinar_registrations;
INSERT INTO public.skillor_schema_revision (revision) VALUES ('sk010-naming-v1');
COMMIT;
