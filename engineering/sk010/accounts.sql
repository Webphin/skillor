BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '90s';
SELECT pg_advisory_xact_lock(705010);
DO $migration$
BEGIN
  IF EXISTS (SELECT 1 FROM public.skillor_schema_revision WHERE revision = 'sk010-accounts-v1') THEN RETURN; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.skillor_schema_revision WHERE revision='sk010-integrity-v1') THEN
    RAISE EXCEPTION 'Integrity migration must precede account reconstruction';
  END IF;
  IF to_regclass('public."User"') IS NULL THEN RAISE EXCEPTION 'Original account table missing'; END IF;
  CREATE TABLE public.skillor_account (
    id text PRIMARY KEY CHECK (length(btrim(id))>0),
    auth_subject text NOT NULL UNIQUE CHECK (length(btrim(auth_subject))>0),
    email text,
    display_name text,
    picture_url text,
    created_at timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp(3) NOT NULL
  );
  LOCK TABLE public."User" IN SHARE MODE;
  INSERT INTO public.skillor_account (id,auth_subject,email,display_name,picture_url,created_at,updated_at)
  SELECT id,"auth0Id",email,name,picture,"createdAt","updatedAt" FROM public."User";
  IF EXISTS (
    (SELECT id,"auth0Id",email,name,picture,"createdAt","updatedAt" FROM public."User")
    EXCEPT
    (SELECT id,auth_subject,email,display_name,picture_url,created_at,updated_at FROM public.skillor_account)
  ) THEN RAISE EXCEPTION 'Account reconstruction did not preserve original records'; END IF;
  INSERT INTO public.skillor_schema_revision (revision) VALUES ('sk010-accounts-v1');
END
$migration$;
COMMIT;
