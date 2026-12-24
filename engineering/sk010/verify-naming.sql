-- SK-010 stage-2 acceptance: run on a disposable development clone AFTER
-- naming-development.sql. Read-only assertions; never run on production.
BEGIN READ ONLY;
SET LOCAL statement_timeout = '15s';
DO $assert$
DECLARE mapping record;
DECLARE count_before bigint;
DECLARE count_after bigint;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.skillor_schema_revision
                 WHERE revision='sk010-naming-v1') THEN
    RAISE EXCEPTION 'Naming migration marker missing';
  END IF;
  FOR mapping IN SELECT * FROM (VALUES
    ('accounts','skillor_account'),
    ('content','skillor_content'),
    ('assets','skillor_asset'),
    ('course_modules','skillor_module'),
    ('course_lessons','skillor_lesson'),
    ('webinar_registrations','skillor_registration')
  ) AS t(new_name,old_name)
  LOOP
    IF to_regclass('public.' || mapping.new_name) IS NULL
       OR to_regclass('public.' || mapping.old_name) IS NOT NULL THEN
      RAISE EXCEPTION 'Naming invariant failed: %',mapping.new_name;
    END IF;
  END LOOP;
  IF to_regclass('public.skillor_discovery') IS NULL THEN
    RAISE EXCEPTION 'Discovery view lost';
  END IF;
  -- Query the view, not merely its catalog entry: broken dependencies fail here.
  PERFORM 1 FROM public.skillor_discovery LIMIT 1;
  -- Compare reconstructed catalogue identities to preserved source identities.
  SELECT count(*) INTO count_before FROM skillor_d005_review.article;
  SELECT count(*) INTO count_after FROM public.content WHERE kind='article';
  IF count_before <> count_after THEN
    RAISE EXCEPTION 'Article identity parity failed: % versus %',count_before,count_after;
  END IF;
  IF EXISTS (
    SELECT id,public_id FROM skillor_d005_review.article
    EXCEPT SELECT id,public_id FROM public.content WHERE kind='article'
  ) THEN
    RAISE EXCEPTION 'Article identity mapping changed';
  END IF;
  IF position('public.content' IN pg_get_functiondef('public.skillor_assert_complete(uuid)'::regprocedure)) = 0
     OR position('public.course_lessons' IN pg_get_functiondef('public.skillor_assert_complete(uuid)'::regprocedure)) = 0
     OR position('TG_TABLE_NAME=''content''' IN pg_get_functiondef('public.skillor_check_content_change()'::regprocedure)) = 0 THEN
    RAISE EXCEPTION 'Integrity functions still reference old table names';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_trigger t
    JOIN pg_catalog.pg_class c ON c.oid=t.tgrelid
    WHERE c.relname='content' AND t.tgname='skillor_complete_content'
      AND t.tgenabled IN ('O','A')
  ) THEN
    RAISE EXCEPTION 'Integrity trigger not preserved';
  END IF;
END
$assert$;
COMMIT;
