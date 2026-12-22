BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '90s';
SELECT pg_advisory_xact_lock(705010);
CREATE TABLE IF NOT EXISTS public.skillor_schema_revision (
  revision text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);
DO $migration$
BEGIN
  IF EXISTS (SELECT 1 FROM public.skillor_schema_revision WHERE revision = 'sk010-v1') THEN
    RETURN;
  END IF;
  IF to_regnamespace('skillor_d005_review') IS NULL THEN
    RAISE EXCEPTION 'Expected development reference schema is missing';
  END IF;

  CREATE TABLE public.skillor_asset (
    id uuid PRIMARY KEY,
    filename text NOT NULL CHECK (filename ~ '^[a-z0-9-]+\.csv$'),
    mime text NOT NULL CHECK (mime = 'text/csv'),
    reference_text text NOT NULL CHECK (octet_length(reference_text) <= 65536)
  );

  CREATE TABLE public.skillor_content (
    id uuid PRIMARY KEY CHECK (substring(id::text, 15, 1) = '7'),
    public_id uuid NOT NULL UNIQUE CHECK (substring(public_id::text, 15, 1) = '4'),
    kind text NOT NULL CHECK (kind IN ('article','course','career','project','webinar','resource','lesson')),
    slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 160),
    title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 240),
    summary text NOT NULL CHECK (length(summary) <= 320),
    classification text[] NOT NULL DEFAULT '{}',
    publication text NOT NULL CHECK (publication IN ('draft','published','archived')),
    access text NOT NULL CHECK (access IN ('open','authenticated')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    published_at timestamptz,
    language text,
    level text,
    format text,
    UNIQUE (id, kind),
    CHECK (kind = 'course' OR (language IS NULL AND level IS NULL)),
    CHECK (kind = 'resource' OR format IS NULL),
    CHECK (kind <> 'course' OR access = 'open')
  );

  CREATE TABLE public.skillor_body (
    content_id uuid PRIMARY KEY,
    kind text NOT NULL,
    markdown text NOT NULL CHECK (length(markdown) <= 200000),
    asset_id uuid REFERENCES public.skillor_asset(id),
    practice jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(practice) = 'array'),
    notes_markdown text CHECK (length(notes_markdown) <= 200000),
    solution_markdown text CHECK (length(solution_markdown) <= 200000),
    UNIQUE (content_id, kind),
    FOREIGN KEY (content_id, kind) REFERENCES public.skillor_content(id, kind),
    CHECK (kind IN ('lesson','project') OR practice = '[]'::jsonb),
    CHECK (kind = 'lesson' OR notes_markdown IS NULL),
    CHECK (kind = 'project' OR solution_markdown IS NULL)
  );

  CREATE TABLE public.skillor_module (
    id uuid PRIMARY KEY,
    course_id uuid NOT NULL,
    course_kind text NOT NULL DEFAULT 'course' CHECK (course_kind = 'course'),
    title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 240),
    position integer NOT NULL CHECK (position > 0),
    publication text NOT NULL CHECK (publication IN ('draft','published','archived')),
    FOREIGN KEY (course_id, course_kind) REFERENCES public.skillor_content(id, kind),
    UNIQUE (course_id, position)
  );

  CREATE TABLE public.skillor_lesson (
    content_id uuid PRIMARY KEY,
    kind text NOT NULL DEFAULT 'lesson' CHECK (kind = 'lesson'),
    module_id uuid NOT NULL REFERENCES public.skillor_module(id),
    position integer NOT NULL CHECK (position > 0),
    FOREIGN KEY (content_id, kind) REFERENCES public.skillor_content(id, kind),
    UNIQUE (module_id, position)
  );

  CREATE TABLE public.skillor_webinar (
    content_id uuid PRIMARY KEY,
    kind text NOT NULL DEFAULT 'webinar' CHECK (kind = 'webinar'),
    starts_at timestamptz NOT NULL,
    ends_at timestamptz NOT NULL CHECK (ends_at > starts_at),
    time_zone text NOT NULL CHECK (length(btrim(time_zone)) > 0),
    cancelled boolean NOT NULL DEFAULT false,
    verified_at timestamptz,
    UNIQUE (content_id, kind),
    FOREIGN KEY (content_id, kind) REFERENCES public.skillor_content(id, kind)
  );

  CREATE TABLE public.skillor_registration (
    webinar_id uuid NOT NULL REFERENCES public.skillor_webinar(content_id),
    auth_subject text NOT NULL CHECK (length(btrim(auth_subject)) > 0),
    registered_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (webinar_id, auth_subject)
  );

  CREATE INDEX skillor_content_catalogue_idx ON public.skillor_content (kind, publication, published_at DESC, public_id);
  CREATE INDEX skillor_content_classification_idx ON public.skillor_content USING gin (classification);
  CREATE INDEX skillor_body_asset_idx ON public.skillor_body (asset_id);
  CREATE INDEX skillor_registration_subject_idx ON public.skillor_registration (auth_subject);

  -- Lock source rows against concurrent legacy publishing/registration during the copy.
  LOCK TABLE skillor_d005_review.media_asset, skillor_d005_review.article, skillor_d005_review.course, skillor_d005_review.career, skillor_d005_review.project, skillor_d005_review.webinar, skillor_d005_review.resource, skillor_d005_review.lesson, skillor_d005_review.module, skillor_d005_review.webinar_registration IN SHARE MODE;

  INSERT INTO public.skillor_asset (id, filename, mime, reference_text)
  SELECT id, filename, mime, reference_text FROM skillor_d005_review.media_asset;

  INSERT INTO public.skillor_content (id, public_id, kind, slug, title, summary, classification, publication, access, created_at, updated_at, published_at, language, level, format)
  SELECT id, public_id, 'article', slug, title, summary, classification, publication, access, created_at, updated_at, published_at, NULL, NULL, NULL FROM skillor_d005_review.article;
  INSERT INTO public.skillor_body (content_id, kind, markdown, asset_id, practice, notes_markdown, solution_markdown)
  SELECT id, 'article', markdown, asset_id, '[]'::jsonb, NULL, NULL FROM skillor_d005_review.article;

  INSERT INTO public.skillor_content (id, public_id, kind, slug, title, summary, classification, publication, access, created_at, updated_at, published_at, language, level, format)
  SELECT id, public_id, 'course', slug, title, summary, classification, publication, access, created_at, updated_at, published_at, language, level, NULL FROM skillor_d005_review.course;
  INSERT INTO public.skillor_body (content_id, kind, markdown, asset_id, practice, notes_markdown, solution_markdown)
  SELECT id, 'course', markdown, asset_id, '[]'::jsonb, NULL, NULL FROM skillor_d005_review.course;

  INSERT INTO public.skillor_content (id, public_id, kind, slug, title, summary, classification, publication, access, created_at, updated_at, published_at, language, level, format)
  SELECT id, public_id, 'career', slug, title, summary, classification, publication, access, created_at, updated_at, published_at, NULL, NULL, NULL FROM skillor_d005_review.career;
  INSERT INTO public.skillor_body (content_id, kind, markdown, asset_id, practice, notes_markdown, solution_markdown)
  SELECT id, 'career', markdown, asset_id, '[]'::jsonb, NULL, NULL FROM skillor_d005_review.career;

  INSERT INTO public.skillor_content (id, public_id, kind, slug, title, summary, classification, publication, access, created_at, updated_at, published_at, language, level, format)
  SELECT id, public_id, 'project', slug, title, summary, classification, publication, access, created_at, updated_at, published_at, NULL, NULL, NULL FROM skillor_d005_review.project;
  INSERT INTO public.skillor_body (content_id, kind, markdown, asset_id, practice, notes_markdown, solution_markdown)
  SELECT id, 'project', markdown, asset_id, practice, NULL, solution_markdown FROM skillor_d005_review.project;

  INSERT INTO public.skillor_content (id, public_id, kind, slug, title, summary, classification, publication, access, created_at, updated_at, published_at, language, level, format)
  SELECT id, public_id, 'webinar', slug, title, summary, classification, publication, access, created_at, updated_at, published_at, NULL, NULL, NULL FROM skillor_d005_review.webinar;
  INSERT INTO public.skillor_body (content_id, kind, markdown, asset_id, practice, notes_markdown, solution_markdown)
  SELECT id, 'webinar', markdown, asset_id, '[]'::jsonb, NULL, NULL FROM skillor_d005_review.webinar;

  INSERT INTO public.skillor_content (id, public_id, kind, slug, title, summary, classification, publication, access, created_at, updated_at, published_at, language, level, format)
  SELECT id, public_id, 'resource', slug, title, summary, classification, publication, access, created_at, updated_at, published_at, NULL, NULL, format FROM skillor_d005_review.resource;
  INSERT INTO public.skillor_body (content_id, kind, markdown, asset_id, practice, notes_markdown, solution_markdown)
  SELECT id, 'resource', markdown, asset_id, '[]'::jsonb, NULL, NULL FROM skillor_d005_review.resource;

  INSERT INTO public.skillor_content (id, public_id, kind, slug, title, summary, classification, publication, access, created_at, updated_at, published_at, language, level, format)
  SELECT id, public_id, 'lesson', slug, title, summary, classification, publication, access, created_at, updated_at, published_at, NULL, NULL, NULL FROM skillor_d005_review.lesson;
  INSERT INTO public.skillor_body (content_id, kind, markdown, asset_id, practice, notes_markdown, solution_markdown)
  SELECT id, 'lesson', markdown, asset_id, practice, notes_markdown, NULL FROM skillor_d005_review.lesson;

  INSERT INTO public.skillor_module (id, course_id, title, position, publication)
  SELECT id, course_id, title, position, publication FROM skillor_d005_review.module;
  INSERT INTO public.skillor_lesson (content_id, module_id, position)
  SELECT id, module_id, position FROM skillor_d005_review.lesson;
  -- Existing scheduled webinars are simulated, not verified live events.
  INSERT INTO public.skillor_webinar (content_id, starts_at, ends_at, time_zone, cancelled)
  SELECT id, starts_at, ends_at, time_zone, cancelled FROM skillor_d005_review.webinar;
  INSERT INTO public.skillor_registration (webinar_id, auth_subject, registered_at)
  SELECT webinar_id, auth_subject, registered_at FROM skillor_d005_review.webinar_registration;

  CREATE VIEW public.skillor_discovery AS
  SELECT c.kind AS type, c.public_id, c.slug, c.title, c.summary, c.classification,
    c.publication, 'development'::text AS visibility, c.access,
    parent.public_id AS course_public_id, m.position AS module_position,
    l.position AS lesson_position, m.title AS module_title,
    CASE WHEN w.content_id IS NULL THEN NULL WHEN w.ends_at > now() AND NOT w.cancelled THEN 'upcoming' ELSE 'previous' END AS event_status,
    c.published_at, c.language, c.level, c.format,
    w.starts_at::text AS starts_at, w.ends_at::text AS ends_at, w.time_zone,
    COALESCE(w.cancelled, false) AS cancelled,
    CASE WHEN c.kind = 'article' AND c.access = 'open' THEN
      greatest(1,ceil(cardinality(regexp_split_to_array(trim(b.markdown),'[[:space:]]+'))/220.0))::int
    END AS minutes
  FROM public.skillor_content c
  JOIN public.skillor_body b ON b.content_id = c.id
  LEFT JOIN public.skillor_lesson l ON l.content_id = c.id
  LEFT JOIN public.skillor_module m ON m.id = l.module_id
  LEFT JOIN public.skillor_content parent ON parent.id = m.course_id
  LEFT JOIN public.skillor_webinar w ON w.content_id = c.id
  WHERE c.publication = 'published'
    AND (c.kind <> 'lesson' OR (m.publication = 'published' AND parent.publication = 'published'))
    AND (c.kind <> 'webinar' OR w.verified_at IS NOT NULL);

  IF (SELECT count(*) FROM public.skillor_content WHERE kind = 'article') <> (SELECT count(*) FROM skillor_d005_review.article)
    OR (SELECT count(*) FROM public.skillor_body WHERE kind = 'article') <> (SELECT count(*) FROM skillor_d005_review.article) THEN
    RAISE EXCEPTION 'Migration count mismatch: article';
  END IF;
  IF (SELECT count(*) FROM public.skillor_content WHERE kind = 'course') <> (SELECT count(*) FROM skillor_d005_review.course)
    OR (SELECT count(*) FROM public.skillor_body WHERE kind = 'course') <> (SELECT count(*) FROM skillor_d005_review.course) THEN
    RAISE EXCEPTION 'Migration count mismatch: course';
  END IF;
  IF (SELECT count(*) FROM public.skillor_content WHERE kind = 'career') <> (SELECT count(*) FROM skillor_d005_review.career)
    OR (SELECT count(*) FROM public.skillor_body WHERE kind = 'career') <> (SELECT count(*) FROM skillor_d005_review.career) THEN
    RAISE EXCEPTION 'Migration count mismatch: career';
  END IF;
  IF (SELECT count(*) FROM public.skillor_content WHERE kind = 'project') <> (SELECT count(*) FROM skillor_d005_review.project)
    OR (SELECT count(*) FROM public.skillor_body WHERE kind = 'project') <> (SELECT count(*) FROM skillor_d005_review.project) THEN
    RAISE EXCEPTION 'Migration count mismatch: project';
  END IF;
  IF (SELECT count(*) FROM public.skillor_content WHERE kind = 'webinar') <> (SELECT count(*) FROM skillor_d005_review.webinar)
    OR (SELECT count(*) FROM public.skillor_body WHERE kind = 'webinar') <> (SELECT count(*) FROM skillor_d005_review.webinar) THEN
    RAISE EXCEPTION 'Migration count mismatch: webinar';
  END IF;
  IF (SELECT count(*) FROM public.skillor_content WHERE kind = 'resource') <> (SELECT count(*) FROM skillor_d005_review.resource)
    OR (SELECT count(*) FROM public.skillor_body WHERE kind = 'resource') <> (SELECT count(*) FROM skillor_d005_review.resource) THEN
    RAISE EXCEPTION 'Migration count mismatch: resource';
  END IF;
  IF (SELECT count(*) FROM public.skillor_content WHERE kind = 'lesson') <> (SELECT count(*) FROM skillor_d005_review.lesson)
    OR (SELECT count(*) FROM public.skillor_body WHERE kind = 'lesson') <> (SELECT count(*) FROM skillor_d005_review.lesson) THEN
    RAISE EXCEPTION 'Migration count mismatch: lesson';
  END IF;
  IF (SELECT count(*) FROM public.skillor_registration) <> (SELECT count(*) FROM skillor_d005_review.webinar_registration)
    OR (SELECT count(*) FROM public.skillor_asset) <> (SELECT count(*) FROM skillor_d005_review.media_asset)
    OR (SELECT count(*) FROM public.skillor_module) <> (SELECT count(*) FROM skillor_d005_review.module)
    OR (SELECT count(*) FROM public.skillor_lesson) <> (SELECT count(*) FROM skillor_d005_review.lesson)
    OR (SELECT count(*) FROM public.skillor_webinar) <> (SELECT count(*) FROM skillor_d005_review.webinar) THEN
    RAISE EXCEPTION 'Migration dependent record count mismatch';
  END IF;

  INSERT INTO public.skillor_schema_revision (revision) VALUES ('sk010-v1');
END
$migration$;
COMMIT;
