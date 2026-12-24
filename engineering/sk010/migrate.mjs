import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const developmentHost = 'ep-weathered-night-bifo1gns.c-5.ap-southeast-1.aws.neon.tech'
export function migrationTarget(env) {
  if (env.GITHUB_REPOSITORY?.toLowerCase() !== 'webphin/skillor' ||
      env.GITHUB_REF !== 'refs/heads/development' || env.GITHUB_EVENT_NAME !== 'push') {
    throw new Error('SK-010 migration requires a development push in Webphin/skillor')
  }
  let url
  try { url = new URL(env.SKILLOR_DEVELOPMENT_DIRECT_URL || '') }
  catch { throw new Error('Missing dedicated development database secret') }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || url.hostname !== developmentHost ||
      url.pathname !== '/neondb' || (url.port && url.port !== '5432') ||
      !url.username || !url.password || url.searchParams.getAll('sslmode').length !== 1 ||
      !['require','verify-ca','verify-full'].includes(url.searchParams.get('sslmode')) ||
      url.searchParams.getAll('channel_binding').length > 1 ||
      (url.searchParams.has('channel_binding') && url.searchParams.get('channel_binding') !== 'require') ||
      [...url.searchParams.keys()].some(key => !['sslmode','channel_binding'].includes(key))) {
    throw new Error('Refusing unexpected development database target')
  }
  return {
    PGHOST: url.hostname, PGPORT: '5432', PGDATABASE: 'neondb',
    PGUSER: decodeURIComponent(url.username), PGPASSWORD: decodeURIComponent(url.password),
    PGSSLMODE: 'verify-full', PGSSLROOTCERT: 'system', PGCONNECT_TIMEOUT: '10',
    ...(url.searchParams.has('channel_binding') ? { PGCHANNELBINDING: 'require' } : {}),
  }
}

const migrations = ['content-baseline.sql', 'legacy-reconciliation.sql', 'integrity.sql', 'accounts.sql']

// Each migration remains usable for isolated recovery. Deployment removes only
// the audited outer transaction delimiters and uses one psql transaction.
export function migrationBody(sql) {
  const match = /^BEGIN;\r?\n([\s\S]*?)\r?\nCOMMIT;\s*$/.exec(sql)
  if (!match || /^(?:BEGIN|COMMIT|ROLLBACK);\s*$/m.test(match[1])) {
    throw new Error('Unexpected transaction boundary in SK-010 migration')
  }
  return match[1]
}

export function migrationSql() {
  const preflight = `
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '90s';
SELECT pg_advisory_xact_lock(705010);
DO $preflight$
DECLARE applied integer;
BEGIN
  IF to_regclass('public.skillor_schema_revision') IS NOT NULL THEN
    SELECT count(*) INTO applied FROM public.skillor_schema_revision
    WHERE revision IN ('sk010-v1','sk010-d004-history-v1','sk010-integrity-v1','sk010-accounts-v1');
    IF applied NOT IN (0,4) THEN
      RAISE EXCEPTION 'Partial SK-010 cutover: reconcile source and target before retrying';
    END IF;
  END IF;
END
$preflight$;
`
  const postflight = `
DO $postflight$
DECLARE relation text;
BEGIN
  IF (SELECT count(*) FROM public.skillor_schema_revision WHERE revision IN
      ('sk010-v1','sk010-d004-history-v1','sk010-integrity-v1','sk010-accounts-v1')) <> 4 THEN
    RAISE EXCEPTION 'SK-010 revision set incomplete';
  END IF;
  FOREACH relation IN ARRAY (
    CASE WHEN EXISTS (SELECT 1 FROM public.skillor_schema_revision WHERE revision='sk010-naming-v1')
    THEN ARRAY['assets','content','skillor_body','course_modules','course_lessons',
      'skillor_webinar','webinar_registrations','skillor_discovery','skillor_legacy_record',
      'skillor_legacy_registration','accounts']
    ELSE ARRAY['skillor_asset','skillor_content','skillor_body','skillor_module',
      'skillor_lesson','skillor_webinar','skillor_registration','skillor_discovery',
      'skillor_legacy_record','skillor_legacy_registration','skillor_account'] END
  ) LOOP
    IF to_regclass('public.' || relation) IS NULL THEN
      RAISE EXCEPTION 'SK-010 required relation missing: %', relation;
    END IF;
  END LOOP;
  IF (SELECT count(*) FROM pg_catalog.pg_trigger t
      JOIN pg_catalog.pg_class c ON c.oid=t.tgrelid
      JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='public' AND t.tgenabled IN ('O','A')
      AND (c.relname,t.tgname) IN (
        (CASE WHEN EXISTS (SELECT 1 FROM public.skillor_schema_revision WHERE revision='sk010-naming-v1')
          THEN 'content' ELSE 'skillor_content' END,'skillor_complete_content'),
        ('skillor_body','skillor_complete_body'),
        (CASE WHEN EXISTS (SELECT 1 FROM public.skillor_schema_revision WHERE revision='sk010-naming-v1')
          THEN 'course_lessons' ELSE 'skillor_lesson' END,'skillor_complete_lesson'),
        ('skillor_webinar','skillor_complete_webinar'))) <> 4 THEN
    RAISE EXCEPTION 'SK-010 integrity enforcement missing or disabled';
  END IF;
END
$postflight$;
`
  // Reject stale application writes after the atomic copy, including writers
  // that do not participate in the advisory-lock protocol.
  const legacyFence = `
CREATE OR REPLACE FUNCTION public.skillor_reject_legacy_write() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $fence$
BEGIN
  RAISE EXCEPTION 'Legacy development storage is retired; restart on the current revision' USING ERRCODE='55000';
END
$fence$;
DO $fence$
DECLARE item record;
BEGIN
  FOR item IN SELECT schemaname, tablename FROM pg_catalog.pg_tables
    WHERE schemaname IN ('skillor_d005_review','skillor_d004_review')
      OR (schemaname='public' AND tablename='User')
    ORDER BY schemaname, tablename
  LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_trigger t
      JOIN pg_catalog.pg_class c ON c.oid=t.tgrelid
      JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname=item.schemaname AND c.relname=item.tablename
        AND t.tgname='skillor_retired_storage') THEN
      EXECUTE format('CREATE TRIGGER skillor_retired_storage BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE ON %I.%I FOR EACH STATEMENT EXECUTE FUNCTION public.skillor_reject_legacy_write()',item.schemaname,item.tablename);
    END IF;
    EXECUTE format('ALTER TABLE %I.%I ENABLE ALWAYS TRIGGER skillor_retired_storage',item.schemaname,item.tablename);
  END LOOP;
END
$fence$;
`
  return preflight + migrations.map(name => migrationBody(
    readFileSync(new URL('./' + name, import.meta.url), 'utf8')
  )).join('\n') + '\n' + postflight + legacyFence
}

export function executeMigration(pg, sql = migrationSql()) {
  return spawnSync('psql', ['-X', '-v', 'ON_ERROR_STOP=1', '--single-transaction', '--file=-'], {
    env: { PATH: process.env.PATH, HOME: process.env.HOME, ...pg },
    input: sql, encoding: 'utf8', timeout: 240000,
  })
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const pg = migrationTarget(process.env)
  const result = executeMigration(pg)
  // Do not print arbitrary provider error text containing connection details.
  if (result.error || result.status !== 0) {
    throw new Error('Atomic development migration failed; transaction rolled back or connection outcome requires verification')
  }
  console.log('SK-010 atomic development migration committed')
}
