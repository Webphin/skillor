// SK-010 stage-2 is deliberately NOT part of the automatic development push.
// Only an explicitly approved workflow_dispatch may invoke this runner.
// Never log database credentials, URLs, or raw provider errors.
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const developmentHost = 'ep-weathered-night-bifo1gns.c-5.ap-southeast-1.aws.neon.tech'

export function namingTarget(env) {
  if (env.GITHUB_REPOSITORY !== 'Webphin/skillor' ||
      env.GITHUB_REF !== 'refs/heads/development' ||
      env.GITHUB_EVENT_NAME !== 'workflow_dispatch' ||
      env.SKILLOR_NAMING_APPROVAL !== 'APPLY-SK010-NAMING-DEVELOPMENT') {
    throw new Error('SK-010 naming requires explicit approval on development')
  }
  let url
  try { url = new URL(env.SKILLOR_DEVELOPMENT_DIRECT_URL || '') }
  catch { throw new Error('Missing dedicated development database secret') }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) ||
      url.hostname !== developmentHost || url.pathname !== '/neondb' ||
      (url.port && url.port !== '5432') ||
      !url.username || !url.password ||
      url.searchParams.getAll('sslmode').length !== 1 ||
      !['require', 'verify-ca', 'verify-full'].includes(url.searchParams.get('sslmode')) ||
      [...url.searchParams.keys()].some(k => !['sslmode', 'channel_binding'].includes(k)) ||
      (url.searchParams.has('channel_binding') &&
       (url.searchParams.getAll('channel_binding').length !== 1 ||
        url.searchParams.get('channel_binding') !== 'require'))) {
    throw new Error('SK-010 naming target rejected')
  }
  return {
    PGHOST: url.hostname,
    PGPORT: '5432',
    PGDATABASE: 'neondb',
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGSSLMODE: 'verify-full',
    PGSSLROOTCERT: 'system',
    PGCONNECT_TIMEOUT: '10',
    ...(url.searchParams.has('channel_binding') ? { PGCHANNELBINDING: 'require' } : {}),
  }
}

// Each SQL script owns its transaction boundary: the naming script explicitly
// BEGINs and COMMITs, while preflight uses BEGIN READ ONLY. Do not wrap those
// scripts in a second psql --single-transaction transaction.
export function runNaming(pg, sql) {
  return spawnSync('psql', ['-X', '-v', 'ON_ERROR_STOP=1', '--file=-'], {
    env: { PATH: process.env.PATH, HOME: process.env.HOME, ...pg },
    input: sql, encoding: 'utf8', timeout: 120000,
  })
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const pg = namingTarget(process.env)
  const preflightSql = readFileSync(new URL('./preflight-naming.sql', import.meta.url), 'utf8')
  const preflight = runNaming(pg, preflightSql)
  if (preflight.error || preflight.status !== 0) {
    throw new Error('SK-010 read-only preflight failed; naming transaction was not started')
  }
  const sql = readFileSync(new URL('./naming-development.sql', import.meta.url), 'utf8')
  const result = runNaming(pg, sql)
  if (result.error || result.status !== 0) {
    throw new Error('SK-010 naming failed; verify transaction outcome before retrying')
  }
  const verify = readFileSync(new URL('./verify-naming.sql', import.meta.url), 'utf8')
  const acceptance = runNaming(pg, verify)
  if (acceptance.error || acceptance.status !== 0) {
    throw new Error('SK-010 naming committed but postflight verification failed; do not resume writes')
  }
  console.log('SK-010 development naming migration and postflight verification passed')
}
