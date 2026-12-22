DO $tests$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.skillor_schema_revision WHERE revision='sk010-integrity-v1') THEN
    RAISE EXCEPTION 'Integrity migration missing';
  END IF;
  BEGIN
    UPDATE public.skillor_body SET markdown=''
    WHERE content_id=(SELECT id FROM public.skillor_content WHERE publication='published' LIMIT 1);
    IF NOT FOUND THEN RAISE EXCEPTION 'No published fixture to exercise'; END IF;
    SET CONSTRAINTS ALL IMMEDIATE;
    RAISE EXCEPTION 'Incomplete published content was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE public.skillor_content SET published_at=NULL WHERE id=(SELECT id FROM public.skillor_content WHERE publication='published' LIMIT 1);
    SET CONSTRAINTS ALL IMMEDIATE;
    RAISE EXCEPTION 'Missing publication timestamp was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END
$tests$;
