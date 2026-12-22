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

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const pg = migrationTarget(process.env)
  for (const migration of ['content-baseline.sql', 'legacy-reconciliation.sql', 'integrity.sql', 'accounts.sql']) {
    const result = spawnSync('psql', ['-X', '-v', 'ON_ERROR_STOP=1', '-f',
      fileURLToPath(new URL('./' + migration, import.meta.url))], {
      env: { PATH: process.env.PATH, HOME: process.env.HOME, ...pg },
      stdio: ['ignore', 'inherit', 'inherit'],
    })
    if (result.status !== 0) throw new Error('Development migration failed: ' + migration)
  }
}
