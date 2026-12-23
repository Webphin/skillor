-- SK-010 development-only preflight. Strictly read-only: no DDL or DML.
-- Run on the exact dedicated Neon development endpoint before any naming cutover.
BEGIN READ ONLY;
SET LOCAL statement_timeout = '15s';
DO $preflight$
DECLARE
  revision_count integer;
  item record;
  source_count bigint;
  mapped_count bigint;
BEGIN
  IF current_database() NOT IN ('neondb','skillor_test') THEN
    RAISE EXCEPTION 'SK-010 preflight: unexpected database';
  END IF;
  IF to_regclass('public.skillor_schema_revision') IS NULL THEN
    RAISE EXCEPTION 'SK-010 preflight: revision ledger missing';
  END IF;
  SELECT count(*) INTO revision_count
  FROM public.skillor_schema_revision
  WHERE revision IN ('sk010-v1','sk010-d004-history-v1',
                     'sk010-integrity-v1','sk010-accounts-v1');
  IF revision_count <> 4 THEN
    RAISE EXCEPTION 'SK-010 preflight: prerequisite revisions missing';
  END IF;
  IF EXISTS (SELECT 1 FROM public.skillor_schema_revision WHERE revision='sk010-naming-v1') THEN
    RAISE EXCEPTION 'SK-010 preflight: naming already applied';
  END IF;
  IF to_regclass('public.skillor_discovery') IS NULL THEN
    RAISE EXCEPTION 'SK-010 preflight: discovery view missing';
  END IF;
  PERFORM 1 FROM public.skillor_discovery LIMIT 1;
  FOR item IN SELECT * FROM (VALUES
    ('skillor_account','accounts'),
    ('skillor_content','content'),
    ('skillor_asset','assets'),
    ('skillor_module','course_modules'),
    ('skillor_lesson','course_lessons'),
    ('skillor_registration','webinar_registrations')
  ) AS mapping(old_name,new_name) LOOP
    IF to_regclass('public.' || item.old_name) IS NULL
       OR to_regclass('public.' || item.new_name) IS NOT NULL THEN
      RAISE EXCEPTION 'SK-010 preflight: incompatible source/target %',item.old_name;
    END IF;
  END LOOP;
  IF to_regprocedure('public.skillor_assert_complete(uuid)') IS NULL
     OR to_regprocedure('public.skillor_check_content_change()') IS NULL THEN
    RAISE EXCEPTION 'SK-010 preflight: integrity function missing';
  END IF;
  -- Cross-check legacy article identities without exporting user data.
  SELECT count(*) INTO source_count FROM skillor_d005_review.article;
  SELECT count(*) INTO mapped_count FROM public.skillor_content WHERE kind='article';
  IF source_count <> mapped_count OR EXISTS (
    SELECT id,public_id FROM skillor_d005_review.article
    EXCEPT SELECT id,public_id FROM public.skillor_content WHERE kind='article'
  ) THEN
    RAISE EXCEPTION 'SK-010 preflight: article identity parity failed';
  END IF;
END
$preflight$;
COMMIT;
