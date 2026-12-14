// Pure configuration and authorization contracts. No credentials in this module.
export const developmentConnection = 'Skillor-Development-Users'
export const connectionClaim = 'https://skillor.in/claims/connection'
export function acceptedDevelopmentIdentity(user: unknown): boolean {
  if (!user || typeof user !== 'object') return false
  const u = user as Record<string, unknown>
  return typeof u.sub === 'string' && u.sub.startsWith('auth0|') && u[connectionClaim] === developmentConnection
}
export function codespaceBaseUrl(env: Record<string, string | undefined>): string {
  const name = env.CODESPACE_NAME, domain = env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN
  if (!name || !domain || !/^[a-z0-9-]+$/.test(name) || domain !== 'app.github.dev') throw new Error('Expected a GitHub Codespaces HTTPS forwarding origin')
  return 'https://' + name + '-3000.' + domain
}
export function isolatedDatabase(env: Record<string, string | undefined>): boolean {
  // Explicit expected direct endpoint from the independently verified development branch.
  const host = env.SKILLOR_REVIEW_DB_HOST
  if (!host || !/^[a-z0-9.-]+\.neon\.tech$/.test(host) || host.includes('-pooler.')) return false
  try {
    const direct = new URL(env.DIRECT_URL || ''), pooled = new URL(env.DATABASE_URL || '')
    const normalized = pooled.hostname.replace(/-pooler\./, '.')
    return ['postgres:', 'postgresql:'].includes(direct.protocol) &&
      ['postgres:', 'postgresql:'].includes(pooled.protocol) && direct.hostname === host &&
      normalized === host && direct.pathname === pooled.pathname &&
      direct.username === pooled.username && direct.pathname.length > 1 &&
      direct.searchParams.get('sslmode') === 'require' && pooled.searchParams.get('sslmode') === 'require'
  } catch { return false }
}
