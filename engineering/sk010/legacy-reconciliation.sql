BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '90s';
SELECT pg_advisory_xact_lock(705010);
DO $migration$
BEGIN
  IF EXISTS (SELECT 1 FROM public.skillor_schema_revision WHERE revision = 'sk010-d004-history-v1') THEN
    RETURN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.skillor_schema_revision WHERE revision = 'sk010-v1') THEN
    RAISE EXCEPTION 'Content reconstruction must precede historical reconciliation';
  END IF;

  CREATE TABLE public.skillor_legacy_record (
    id uuid PRIMARY KEY,
    public_id uuid NOT NULL UNIQUE,
    kind text NOT NULL,
    parent_id uuid REFERENCES public.skillor_legacy_record(id) DEFERRABLE INITIALLY DEFERRED,
    current_content_id uuid REFERENCES public.skillor_content(id),
    payload jsonb NOT NULL,
    markdown text NOT NULL
  );
  CREATE INDEX skillor_legacy_current_idx ON public.skillor_legacy_record (current_content_id);
  CREATE TABLE public.skillor_legacy_registration (
    webinar_id uuid NOT NULL REFERENCES public.skillor_legacy_record(id),
    auth_subject text NOT NULL,
    registered_at timestamptz NOT NULL,
    PRIMARY KEY (webinar_id, auth_subject)
  );

  IF to_regnamespace('skillor_d004_review') IS NOT NULL THEN
    LOCK TABLE skillor_d004_review.content, skillor_d004_review.webinar_registration IN SHARE MODE;
    INSERT INTO public.skillor_legacy_record (id, public_id, kind, parent_id, current_content_id, payload, markdown)
    SELECT x.id, x.public_id, x.kind, x.parent_id, c.id, x.payload, x.markdown
    FROM skillor_d004_review.content x
    LEFT JOIN public.skillor_content c ON c.public_id=x.public_id AND c.kind=x.kind;

    INSERT INTO public.skillor_legacy_registration (webinar_id, auth_subject, registered_at)
    SELECT webinar_id, auth_subject, registered_at FROM skillor_d004_review.webinar_registration;

    IF EXISTS (
      (SELECT id,public_id,kind,parent_id,payload,markdown FROM skillor_d004_review.content)
      EXCEPT
      (SELECT id,public_id,kind,parent_id,payload,markdown FROM public.skillor_legacy_record)
    ) OR EXISTS (
      (SELECT webinar_id,auth_subject,registered_at FROM skillor_d004_review.webinar_registration)
      EXCEPT
      (SELECT webinar_id,auth_subject,registered_at FROM public.skillor_legacy_registration)
    ) THEN
      RAISE EXCEPTION 'Historical D004 data reconciliation failed';
    END IF;
  END IF;
  INSERT INTO public.skillor_schema_revision (revision) VALUES ('sk010-d004-history-v1');
END
$migration$;
COMMIT;
