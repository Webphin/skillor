-- Disposable CI fixture: simulate distinct internal D004 IDs for each stable public ID.
CREATE SCHEMA skillor_d004_review;
CREATE TABLE skillor_d004_review.content (
  id uuid PRIMARY KEY,
  public_id uuid NOT NULL UNIQUE,
  kind text NOT NULL,
  parent_id uuid REFERENCES skillor_d004_review.content(id),
  payload jsonb NOT NULL,
  markdown text NOT NULL
);
CREATE TABLE skillor_d004_review.webinar_registration (
  webinar_id uuid NOT NULL REFERENCES skillor_d004_review.content(id),
  auth_subject text NOT NULL,
  registered_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (webinar_id, auth_subject)
);
INSERT INTO skillor_d004_review.content (id,public_id,kind,payload,markdown)
SELECT gen_random_uuid(), public_id, 'article', jsonb_build_object('title',title), markdown
FROM skillor_d005_review.article;
INSERT INTO skillor_d004_review.content (id,public_id,kind,payload,markdown)
SELECT gen_random_uuid(), public_id, 'course', jsonb_build_object('title',title), markdown
FROM skillor_d005_review.course;
INSERT INTO skillor_d004_review.content (id,public_id,kind,payload,markdown)
SELECT gen_random_uuid(), public_id, 'career', jsonb_build_object('title',title), markdown
FROM skillor_d005_review.career;
INSERT INTO skillor_d004_review.content (id,public_id,kind,payload,markdown)
SELECT gen_random_uuid(), public_id, 'project', jsonb_build_object('title',title), markdown
FROM skillor_d005_review.project;
INSERT INTO skillor_d004_review.content (id,public_id,kind,payload,markdown)
SELECT gen_random_uuid(), public_id, 'webinar', jsonb_build_object('title',title), markdown
FROM skillor_d005_review.webinar;
INSERT INTO skillor_d004_review.content (id,public_id,kind,payload,markdown)
SELECT gen_random_uuid(), public_id, 'resource', jsonb_build_object('title',title), markdown
FROM skillor_d005_review.resource;
INSERT INTO skillor_d004_review.content (id,public_id,kind,payload,markdown)
SELECT gen_random_uuid(), public_id, 'lesson', jsonb_build_object('title',title), markdown
FROM skillor_d005_review.lesson;
INSERT INTO skillor_d004_review.webinar_registration (webinar_id,auth_subject)
SELECT id,'auth0|test-history' FROM skillor_d004_review.content WHERE kind='webinar' ORDER BY id LIMIT 1;
