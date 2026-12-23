BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '90s';
SELECT pg_advisory_xact_lock(705010);
DO $migration$
BEGIN
  IF EXISTS (SELECT 1 FROM public.skillor_schema_revision WHERE revision = 'sk010-integrity-v1') THEN
    RETURN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.skillor_schema_revision WHERE revision='sk010-d004-history-v1') THEN
    RAISE EXCEPTION 'Historical reconciliation must precede integrity enforcement';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.skillor_content c WHERE c.publication='published' AND (
      c.published_at IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.skillor_body b WHERE b.content_id=c.id AND btrim(b.markdown)<>''
      ) OR (c.kind='lesson' AND NOT EXISTS (
        SELECT 1 FROM public.skillor_lesson l WHERE l.content_id=c.id
      )) OR (c.kind='webinar' AND NOT EXISTS (
        SELECT 1 FROM public.skillor_webinar w WHERE w.content_id=c.id
      ))
    )
  ) THEN RAISE EXCEPTION 'Existing published content is incomplete'; END IF;

  CREATE FUNCTION public.skillor_assert_complete(content_uuid uuid) RETURNS void
  LANGUAGE plpgsql SET search_path = pg_catalog, public AS $function$
  BEGIN
    IF EXISTS (
      SELECT 1 FROM public.skillor_content c WHERE c.id=content_uuid AND c.publication='published' AND (
        c.published_at IS NULL OR NOT EXISTS (
          SELECT 1 FROM public.skillor_body b WHERE b.content_id=c.id AND btrim(b.markdown)<>''
        ) OR (c.kind='lesson' AND NOT EXISTS (
          SELECT 1 FROM public.skillor_lesson l WHERE l.content_id=c.id
        )) OR (c.kind='webinar' AND NOT EXISTS (
          SELECT 1 FROM public.skillor_webinar w WHERE w.content_id=c.id
        ))
      )
    ) THEN RAISE EXCEPTION 'Published content must have its complete record' USING ERRCODE='23514'; END IF;
  END
  $function$;

  CREATE FUNCTION public.skillor_check_content_change() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog, public AS $function$
  BEGIN
    IF TG_TABLE_NAME='skillor_content' THEN
      IF TG_OP <> 'DELETE' THEN PERFORM public.skillor_assert_complete(NEW.id); END IF;
    ELSE
      IF TG_OP <> 'DELETE' THEN PERFORM public.skillor_assert_complete(NEW.content_id); END IF;
      IF TG_OP <> 'INSERT' THEN PERFORM public.skillor_assert_complete(OLD.content_id); END IF;
    END IF;
    RETURN NULL;
  END
  $function$;
  CREATE CONSTRAINT TRIGGER skillor_complete_content
    AFTER INSERT OR UPDATE ON public.skillor_content DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION public.skillor_check_content_change();
  CREATE CONSTRAINT TRIGGER skillor_complete_body
    AFTER INSERT OR UPDATE OR DELETE ON public.skillor_body DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION public.skillor_check_content_change();
  CREATE CONSTRAINT TRIGGER skillor_complete_lesson
    AFTER INSERT OR UPDATE OR DELETE ON public.skillor_lesson DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION public.skillor_check_content_change();
  CREATE CONSTRAINT TRIGGER skillor_complete_webinar
    AFTER INSERT OR UPDATE OR DELETE ON public.skillor_webinar DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION public.skillor_check_content_change();

  INSERT INTO public.skillor_schema_revision (revision) VALUES ('sk010-integrity-v1');
END
$migration$;
COMMIT;
