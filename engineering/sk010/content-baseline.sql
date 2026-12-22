-- SK-010 isolated candidate; not wired to production or deployed automatically.
BEGIN;
CREATE SCHEMA skillor_content;

CREATE TABLE skillor_content.media_asset (id uuid PRIMARY KEY, filename text NOT NULL CHECK(filename ~ '^[a-z0-9-]+\.csv$'), mime text NOT NULL CHECK(mime='text/csv'), reference_text text NOT NULL CHECK(octet_length(reference_text)<=65536));

CREATE TABLE skillor_content.article (id uuid PRIMARY KEY CHECK (substring(id::text,15,1)='7'), public_id uuid NOT NULL UNIQUE CHECK (substring(public_id::text,15,1)='4'), slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), title text NOT NULL CHECK(length(title) BETWEEN 1 AND 240), summary text NOT NULL CHECK(length(summary)<=320), markdown text NOT NULL CHECK(length(markdown)<=200000), classification text[] NOT NULL DEFAULT '{}', publication text NOT NULL CHECK(publication IN ('draft','published','archived')), visibility text NOT NULL CHECK(visibility='development'), access text NOT NULL CHECK(access IN ('open','authenticated')), asset_id uuid REFERENCES skillor_content.media_asset(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE skillor_content.course (id uuid PRIMARY KEY CHECK (substring(id::text,15,1)='7'), public_id uuid NOT NULL UNIQUE CHECK (substring(public_id::text,15,1)='4'), slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), title text NOT NULL CHECK(length(title) BETWEEN 1 AND 240), summary text NOT NULL CHECK(length(summary)<=320), markdown text NOT NULL CHECK(length(markdown)<=200000), classification text[] NOT NULL DEFAULT '{}', publication text NOT NULL CHECK(publication IN ('draft','published','archived')), visibility text NOT NULL CHECK(visibility='development'), access text NOT NULL CHECK(access IN ('open','authenticated')), asset_id uuid REFERENCES skillor_content.media_asset(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), language text, level text, CHECK(access='open'));

CREATE TABLE skillor_content.career (id uuid PRIMARY KEY CHECK (substring(id::text,15,1)='7'), public_id uuid NOT NULL UNIQUE CHECK (substring(public_id::text,15,1)='4'), slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), title text NOT NULL CHECK(length(title) BETWEEN 1 AND 240), summary text NOT NULL CHECK(length(summary)<=320), markdown text NOT NULL CHECK(length(markdown)<=200000), classification text[] NOT NULL DEFAULT '{}', publication text NOT NULL CHECK(publication IN ('draft','published','archived')), visibility text NOT NULL CHECK(visibility='development'), access text NOT NULL CHECK(access IN ('open','authenticated')), asset_id uuid REFERENCES skillor_content.media_asset(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE skillor_content.project (id uuid PRIMARY KEY CHECK (substring(id::text,15,1)='7'), public_id uuid NOT NULL UNIQUE CHECK (substring(public_id::text,15,1)='4'), slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), title text NOT NULL CHECK(length(title) BETWEEN 1 AND 240), summary text NOT NULL CHECK(length(summary)<=320), markdown text NOT NULL CHECK(length(markdown)<=200000), classification text[] NOT NULL DEFAULT '{}', publication text NOT NULL CHECK(publication IN ('draft','published','archived')), visibility text NOT NULL CHECK(visibility='development'), access text NOT NULL CHECK(access IN ('open','authenticated')), asset_id uuid REFERENCES skillor_content.media_asset(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), practice jsonb NOT NULL DEFAULT '[]');

CREATE TABLE skillor_content.webinar (id uuid PRIMARY KEY CHECK (substring(id::text,15,1)='7'), public_id uuid NOT NULL UNIQUE CHECK (substring(public_id::text,15,1)='4'), slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), title text NOT NULL CHECK(length(title) BETWEEN 1 AND 240), summary text NOT NULL CHECK(length(summary)<=320), markdown text NOT NULL CHECK(length(markdown)<=200000), classification text[] NOT NULL DEFAULT '{}', publication text NOT NULL CHECK(publication IN ('draft','published','archived')), visibility text NOT NULL CHECK(visibility='development'), access text NOT NULL CHECK(access IN ('open','authenticated')), asset_id uuid REFERENCES skillor_content.media_asset(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL CHECK(ends_at>starts_at), time_zone text NOT NULL);

CREATE TABLE skillor_content.resource (id uuid PRIMARY KEY CHECK (substring(id::text,15,1)='7'), public_id uuid NOT NULL UNIQUE CHECK (substring(public_id::text,15,1)='4'), slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), title text NOT NULL CHECK(length(title) BETWEEN 1 AND 240), summary text NOT NULL CHECK(length(summary)<=320), markdown text NOT NULL CHECK(length(markdown)<=200000), classification text[] NOT NULL DEFAULT '{}', publication text NOT NULL CHECK(publication IN ('draft','published','archived')), visibility text NOT NULL CHECK(visibility='development'), access text NOT NULL CHECK(access IN ('open','authenticated')), asset_id uuid REFERENCES skillor_content.media_asset(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), format text);

CREATE TABLE skillor_content.module (id uuid PRIMARY KEY, course_id uuid NOT NULL REFERENCES skillor_content.course(id), title text NOT NULL, position integer NOT NULL CHECK(position>0), publication text NOT NULL CHECK(publication IN ('draft','published','archived')), UNIQUE(course_id,position));

CREATE TABLE skillor_content.lesson (id uuid PRIMARY KEY CHECK (substring(id::text,15,1)='7'), public_id uuid NOT NULL UNIQUE CHECK (substring(public_id::text,15,1)='4'), slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), title text NOT NULL CHECK(length(title) BETWEEN 1 AND 240), summary text NOT NULL CHECK(length(summary)<=320), markdown text NOT NULL CHECK(length(markdown)<=200000), classification text[] NOT NULL DEFAULT '{}', publication text NOT NULL CHECK(publication IN ('draft','published','archived')), visibility text NOT NULL CHECK(visibility='development'), access text NOT NULL CHECK(access IN ('open','authenticated')), asset_id uuid REFERENCES skillor_content.media_asset(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), module_id uuid NOT NULL REFERENCES skillor_content.module(id), position integer NOT NULL CHECK(position>0), practice jsonb NOT NULL DEFAULT '[]', UNIQUE(module_id,position));

CREATE TABLE skillor_content.webinar_registration (webinar_id uuid NOT NULL REFERENCES skillor_content.webinar(id), auth_subject text NOT NULL, registered_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(webinar_id,auth_subject));

ALTER TABLE skillor_content.article ADD COLUMN published_at timestamptz;

UPDATE skillor_content.article SET published_at=created_at WHERE publication='published' AND published_at IS NULL;

ALTER TABLE skillor_content.course ADD COLUMN published_at timestamptz;

UPDATE skillor_content.course SET published_at=created_at WHERE publication='published' AND published_at IS NULL;

ALTER TABLE skillor_content.career ADD COLUMN published_at timestamptz;

UPDATE skillor_content.career SET published_at=created_at WHERE publication='published' AND published_at IS NULL;

ALTER TABLE skillor_content.project ADD COLUMN published_at timestamptz;

UPDATE skillor_content.project SET published_at=created_at WHERE publication='published' AND published_at IS NULL;

ALTER TABLE skillor_content.webinar ADD COLUMN published_at timestamptz;

UPDATE skillor_content.webinar SET published_at=created_at WHERE publication='published' AND published_at IS NULL;

ALTER TABLE skillor_content.resource ADD COLUMN published_at timestamptz;

UPDATE skillor_content.resource SET published_at=created_at WHERE publication='published' AND published_at IS NULL;

ALTER TABLE skillor_content.lesson ADD COLUMN published_at timestamptz;

UPDATE skillor_content.lesson SET published_at=created_at WHERE publication='published' AND published_at IS NULL;

ALTER TABLE skillor_content.webinar ADD COLUMN cancelled boolean NOT NULL DEFAULT false;

ALTER TABLE skillor_content.project ADD COLUMN solution_markdown text;

ALTER TABLE skillor_content.lesson ADD COLUMN notes_markdown text;

CREATE VIEW skillor_content.discovery AS SELECT 'article'::text AS type,r.public_id,r.slug,r.title,r.summary,r.classification,r.publication,r.visibility,r.access,NULL::uuid AS course_public_id,NULL::integer AS module_position,NULL::integer AS lesson_position,NULL::text AS module_title,NULL::text AS event_status,r.published_at AS published_at,NULL::text AS language,NULL::text AS level,NULL::text AS format,NULL::text AS starts_at,NULL::text AS ends_at,NULL::text AS time_zone,false AS cancelled FROM skillor_content.article r WHERE r.publication='published' UNION ALL SELECT 'course'::text AS type,r.public_id,r.slug,r.title,r.summary,r.classification,r.publication,r.visibility,r.access,NULL::uuid AS course_public_id,NULL::integer AS module_position,NULL::integer AS lesson_position,NULL::text AS module_title,NULL::text AS event_status,r.published_at AS published_at,r.language AS language,r.level AS level,NULL::text AS format,NULL::text AS starts_at,NULL::text AS ends_at,NULL::text AS time_zone,false AS cancelled FROM skillor_content.course r WHERE r.publication='published' UNION ALL SELECT 'career'::text AS type,r.public_id,r.slug,r.title,r.summary,r.classification,r.publication,r.visibility,r.access,NULL::uuid AS course_public_id,NULL::integer AS module_position,NULL::integer AS lesson_position,NULL::text AS module_title,NULL::text AS event_status,r.published_at AS published_at,NULL::text AS language,NULL::text AS level,NULL::text AS format,NULL::text AS starts_at,NULL::text AS ends_at,NULL::text AS time_zone,false AS cancelled FROM skillor_content.career r WHERE r.publication='published' UNION ALL SELECT 'project'::text AS type,r.public_id,r.slug,r.title,r.summary,r.classification,r.publication,r.visibility,r.access,NULL::uuid AS course_public_id,NULL::integer AS module_position,NULL::integer AS lesson_position,NULL::text AS module_title,NULL::text AS event_status,r.published_at AS published_at,NULL::text AS language,NULL::text AS level,NULL::text AS format,NULL::text AS starts_at,NULL::text AS ends_at,NULL::text AS time_zone,false AS cancelled FROM skillor_content.project r WHERE r.publication='published' UNION ALL SELECT 'webinar'::text AS type,r.public_id,r.slug,r.title,r.summary,r.classification,r.publication,r.visibility,r.access,NULL::uuid AS course_public_id,NULL::integer AS module_position,NULL::integer AS lesson_position,NULL::text AS module_title,CASE WHEN r.ends_at>now() AND NOT r.cancelled THEN 'upcoming' ELSE 'previous' END AS event_status,r.published_at AS published_at,NULL::text AS language,NULL::text AS level,NULL::text AS format,r.starts_at::text AS starts_at,r.ends_at::text AS ends_at,r.time_zone AS time_zone,r.cancelled AS cancelled FROM skillor_content.webinar r WHERE r.publication='published' UNION ALL SELECT 'resource'::text AS type,r.public_id,r.slug,r.title,r.summary,r.classification,r.publication,r.visibility,r.access,NULL::uuid AS course_public_id,NULL::integer AS module_position,NULL::integer AS lesson_position,NULL::text AS module_title,NULL::text AS event_status,r.published_at AS published_at,NULL::text AS language,NULL::text AS level,r.format AS format,NULL::text AS starts_at,NULL::text AS ends_at,NULL::text AS time_zone,false AS cancelled FROM skillor_content.resource r WHERE r.publication='published' UNION ALL SELECT 'lesson'::text AS type,r.public_id,r.slug,r.title,r.summary,r.classification,r.publication,r.visibility,r.access,c.public_id AS course_public_id,m.position AS module_position,r.position AS lesson_position,m.title AS module_title,NULL::text AS event_status,r.published_at AS published_at,NULL::text AS language,NULL::text AS level,NULL::text AS format,NULL::text AS starts_at,NULL::text AS ends_at,NULL::text AS time_zone,false AS cancelled FROM skillor_content.lesson r JOIN skillor_content.module m ON r.module_id=m.id JOIN skillor_content.course c ON m.course_id=c.id WHERE r.publication='published' AND m.publication='published' AND c.publication='published';

CREATE INDEX article_published_idx ON skillor_content.article (published_at DESC, public_id) WHERE publication='published';
CREATE INDEX article_asset_idx ON skillor_content.article (asset_id);
CREATE INDEX article_classification_idx ON skillor_content.article USING gin (classification);
CREATE INDEX course_published_idx ON skillor_content.course (published_at DESC, public_id) WHERE publication='published';
CREATE INDEX course_asset_idx ON skillor_content.course (asset_id);
CREATE INDEX course_classification_idx ON skillor_content.course USING gin (classification);
CREATE INDEX career_published_idx ON skillor_content.career (published_at DESC, public_id) WHERE publication='published';
CREATE INDEX career_asset_idx ON skillor_content.career (asset_id);
CREATE INDEX career_classification_idx ON skillor_content.career USING gin (classification);
CREATE INDEX project_published_idx ON skillor_content.project (published_at DESC, public_id) WHERE publication='published';
CREATE INDEX project_asset_idx ON skillor_content.project (asset_id);
CREATE INDEX project_classification_idx ON skillor_content.project USING gin (classification);
CREATE INDEX webinar_published_idx ON skillor_content.webinar (published_at DESC, public_id) WHERE publication='published';
CREATE INDEX webinar_asset_idx ON skillor_content.webinar (asset_id);
CREATE INDEX webinar_classification_idx ON skillor_content.webinar USING gin (classification);
CREATE INDEX resource_published_idx ON skillor_content.resource (published_at DESC, public_id) WHERE publication='published';
CREATE INDEX resource_asset_idx ON skillor_content.resource (asset_id);
CREATE INDEX resource_classification_idx ON skillor_content.resource USING gin (classification);
CREATE INDEX lesson_published_idx ON skillor_content.lesson (published_at DESC, public_id) WHERE publication='published';
CREATE INDEX lesson_asset_idx ON skillor_content.lesson (asset_id);
CREATE INDEX lesson_classification_idx ON skillor_content.lesson USING gin (classification);
ALTER TABLE skillor_content.lesson ADD CHECK (jsonb_typeof(practice)='array');
ALTER TABLE skillor_content.project ADD CHECK (jsonb_typeof(practice)='array');
COMMIT;
