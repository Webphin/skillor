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
  return preflight + migrations.map(name => migrationBody(
    readFileSync(new URL('./' + name, import.meta.url), 'utf8')
  )).join('\n') + '\n'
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
