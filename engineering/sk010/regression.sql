BEGIN;
DO $tests$
BEGIN
  IF (SELECT count(*) FROM public.skillor_schema_revision WHERE revision='sk010-v1') <> 1 THEN
    RAISE EXCEPTION 'Revision missing or duplicated';
  END IF;
  IF EXISTS (
    (SELECT id,public_id,slug,title,summary,classification,publication,access,created_at,updated_at,published_at,markdown,asset_id FROM skillor_d005_review.article)
    EXCEPT
    (SELECT id,public_id,slug,title,summary,classification,publication,access,created_at,updated_at,published_at,markdown,asset_id FROM public.skillor_content c
      JOIN public.skillor_body b ON b.content_id=c.id WHERE c.kind='article')
  ) THEN RAISE EXCEPTION 'article content was not preserved'; END IF;
  IF EXISTS (
    (SELECT id,public_id,slug,title,summary,classification,publication,access,created_at,updated_at,published_at,markdown,asset_id FROM skillor_d005_review.course)
    EXCEPT
    (SELECT id,public_id,slug,title,summary,classification,publication,access,created_at,updated_at,published_at,markdown,asset_id FROM public.skillor_content c
      JOIN public.skillor_body b ON b.content_id=c.id WHERE c.kind='course')
  ) THEN RAISE EXCEPTION 'course content was not preserved'; END IF;
  IF EXISTS (
    (SELECT id,public_id,slug,title,summary,classification,publication,access,created_at,updated_at,published_at,markdown,asset_id FROM skillor_d005_review.career)
    EXCEPT
    (SELECT id,public_id,slug,title,summary,classification,publication,access,created_at,updated_at,published_at,markdown,asset_id FROM public.skillor_content c
      JOIN public.skillor_body b ON b.content_id=c.id WHERE c.kind='career')
  ) THEN RAISE EXCEPTION 'career content was not preserved'; END IF;
  IF EXISTS (
    (SELECT id,public_id,slug,title,summary,classification,publication,access,created_at,updated_at,published_at,markdown,asset_id FROM skillor_d005_review.project)
    EXCEPT
    (SELECT id,public_id,slug,title,summary,classification,publication,access,created_at,updated_at,published_at,markdown,asset_id FROM public.skillor_content c
      JOIN public.skillor_body b ON b.content_id=c.id WHERE c.kind='project')
  ) THEN RAISE EXCEPTION 'project content was not preserved'; END IF;
  IF EXISTS (
    (SELECT id,public_id,slug,title,summary,classification,publication,access,created_at,updated_at,published_at,markdown,asset_id FROM skillor_d005_review.webinar)
    EXCEPT
    (SELECT id,public_id,slug,title,summary,classification,publication,access,created_at,updated_at,published_at,markdown,asset_id FROM public.skillor_content c
      JOIN public.skillor_body b ON b.content_id=c.id WHERE c.kind='webinar')
  ) THEN RAISE EXCEPTION 'webinar content was not preserved'; END IF;
  IF EXISTS (
    (SELECT id,public_id,slug,title,summary,classification,publication,access,created_at,updated_at,published_at,markdown,asset_id FROM skillor_d005_review.resource)
    EXCEPT
    (SELECT id,public_id,slug,title,summary,classification,publication,access,created_at,updated_at,published_at,markdown,asset_id FROM public.skillor_content c
      JOIN public.skillor_body b ON b.content_id=c.id WHERE c.kind='resource')
  ) THEN RAISE EXCEPTION 'resource content was not preserved'; END IF;
  IF EXISTS (
    (SELECT id,public_id,slug,title,summary,classification,publication,access,created_at,updated_at,published_at,markdown,asset_id FROM skillor_d005_review.lesson)
    EXCEPT
    (SELECT id,public_id,slug,title,summary,classification,publication,access,created_at,updated_at,published_at,markdown,asset_id FROM public.skillor_content c
      JOIN public.skillor_body b ON b.content_id=c.id WHERE c.kind='lesson')
  ) THEN RAISE EXCEPTION 'lesson content was not preserved'; END IF;
  IF EXISTS (SELECT 1 FROM public.skillor_discovery WHERE type='webinar') THEN
    RAISE EXCEPTION 'Unverified webinar exposed publicly';
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public'
    AND table_name='skillor_discovery' AND column_name IN ('markdown','practice','notes_markdown','solution_markdown','asset_id','auth_subject')) THEN
    RAISE EXCEPTION 'Discovery leaks protected body or account data';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.skillor_discovery d JOIN public.skillor_content c ON c.public_id=d.public_id
    WHERE c.publication <> 'published'
  ) THEN RAISE EXCEPTION 'Unpublished record exposed'; END IF;
  IF EXISTS (
    SELECT 1 FROM public.skillor_discovery d
    JOIN public.skillor_content c ON c.public_id=d.public_id
    JOIN public.skillor_lesson l ON l.content_id=c.id
    JOIN public.skillor_module m ON m.id=l.module_id
    JOIN public.skillor_content p ON p.id=m.course_id
    WHERE m.publication<>'published' OR p.publication<>'published'
  ) THEN RAISE EXCEPTION 'Unpublished parent exposes lesson'; END IF;
  -- Exercise constraint failures without changing any migrated record.
  BEGIN
    UPDATE public.skillor_body SET practice='{}'::jsonb WHERE content_id=(SELECT id FROM public.skillor_content WHERE kind='lesson' LIMIT 1);
    IF FOUND THEN RAISE EXCEPTION 'Non-array practice was accepted'; END IF;
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE public.skillor_content SET access='authenticated' WHERE id=(SELECT id FROM public.skillor_content WHERE kind='course' LIMIT 1);
    IF FOUND THEN RAISE EXCEPTION 'Invalid course access accepted'; END IF;
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END
$tests$;
ROLLBACK;
