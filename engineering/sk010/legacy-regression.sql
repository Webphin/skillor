DO $tests$
BEGIN
  IF (SELECT count(*) FROM public.skillor_schema_revision WHERE revision='sk010-d004-history-v1') <> 1 THEN
    RAISE EXCEPTION 'Legacy migration revision missing or duplicated';
  END IF;
  IF EXISTS (
    (SELECT id,public_id,kind,parent_id,payload,markdown FROM skillor_d004_review.content)
    EXCEPT
    (SELECT id,public_id,kind,parent_id,payload,markdown FROM public.skillor_legacy_record)
  ) OR EXISTS (
    (SELECT webinar_id,auth_subject,registered_at FROM skillor_d004_review.webinar_registration)
    EXCEPT
    (SELECT webinar_id,auth_subject,registered_at FROM public.skillor_legacy_registration)
  ) THEN RAISE EXCEPTION 'Legacy data was not preserved'; END IF;
  IF EXISTS (
    SELECT 1 FROM public.skillor_legacy_record x
    JOIN public.skillor_content c ON c.public_id=x.public_id AND c.kind=x.kind
    WHERE x.current_content_id IS DISTINCT FROM c.id
  ) THEN RAISE EXCEPTION 'Public identity mapping mismatch'; END IF;
END
$tests$;
