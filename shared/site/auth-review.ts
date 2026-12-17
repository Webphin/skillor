// Pure configuration and authorization contracts. No credentials in this module.
export const developmentConnection = 'Skillor-Development-Users'
// The SDK validates the OIDC transaction and issues an application-bound session.
// A subject prefix filters providers; it does NOT prove which database was used.
// Auth0's application/connection allowlist is the native connection boundary.
export function isDatabaseSubject(user: unknown): boolean {
  if (!user || typeof user !== 'object' || !('sub' in user)) return false
  const sub = user.sub
  return typeof sub === 'string' && /^auth0\|[^\s|]+$/.test(sub)
}
export function reviewLoginOptions(returnTo: string, origin: string) {
  return {
    appState: { returnTo },
    authorizationParams: {
      connection: developmentConnection,
      prompt: 'login',
      scope: 'openid profile email',
      redirect_uri: origin + '/auth/callback',
    },
  }
}
export function assertReviewEnvironment(env: Record<string, string | undefined>) {
  if (!consistentDatabasePair(env)) throw new Error('Matching Neon database URLs with TLS required')
  for (const key of ['NUXT_AUTH0_DOMAIN','NUXT_AUTH0_CLIENT_ID','NUXT_AUTH0_CLIENT_SECRET','NUXT_AUTH0_SESSION_SECRET']) {
    if (!env[key]) throw new Error('Missing required development credential: ' + key)
  }
  if (env.NUXT_AUTH0_DOMAIN !== 'skillor-us-prod.us.auth0.com') throw new Error('Unexpected development Auth0 domain')
  if (!/^[A-Za-z0-9_-]+$/.test(env.NUXT_AUTH0_CLIENT_ID || '')) throw new Error('Invalid Auth0 client ID')
  if (!/^[a-f0-9]{64,}$/i.test(env.NUXT_AUTH0_SESSION_SECRET || '')) throw new Error('Use a secure hexadecimal session secret')
  return codespaceBaseUrl(env)
}
export function codespaceBaseUrl(env: Record<string, string | undefined>): string {
  const name = env.CODESPACE_NAME, domain = env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN
  if (!name || !domain || !/^[a-z0-9-]+$/.test(name) || domain !== 'app.github.dev') throw new Error('Expected a GitHub Codespaces HTTPS forwarding origin')
  // CI and legacy local checks may use the native forwarding origin.
  // The permanent review launcher explicitly selects the fixed Auth0 origin.
  const origin = env.SKILLOR_REVIEW_ORIGIN
  if (origin !== undefined) {
    if (origin !== 'https://review.skillor.in') throw new Error('Unexpected permanent review origin')
    return origin
  }
  return 'https://' + name + '-3000.' + domain
}
// Consistency is not proof of environment ownership. The owner verifies
// the actual target against Neon and Auth0 before the launcher enables writes.
export function consistentDatabasePair(env: Record<string, string | undefined>): boolean {
  try {
    const direct = new URL(env.DIRECT_URL || ''), pooled = new URL(env.DATABASE_URL || '')
    const host = direct.hostname
    const normalized = pooled.hostname.replace(/-pooler\./, '.')
    return /^[a-z0-9.-]+\.neon\.tech$/.test(host) && !host.includes('-pooler.') &&
      ['postgres:', 'postgresql:'].includes(direct.protocol) &&
      ['postgres:', 'postgresql:'].includes(pooled.protocol) &&
      direct.searchParams.getAll('sslmode').length === 1 && pooled.searchParams.getAll('sslmode').length === 1 &&
      normalized === host && direct.pathname === pooled.pathname &&
      direct.username.length > 0 && direct.username === pooled.username && direct.pathname.length > 1 &&
      direct.password.length > 0 && pooled.password.length > 0 &&
      (!direct.port || direct.port === '5432') && (!pooled.port || pooled.port === '5432') &&
      ['require','verify-ca','verify-full'].includes(direct.searchParams.get('sslmode') || '') &&
      ['require','verify-ca','verify-full'].includes(pooled.searchParams.get('sslmode') || '')
  } catch { return false }
}
// Derived entirely from the existing six secrets and Codespace metadata.
// No passwords, full connection strings or session secrets are returned.
export function reviewTarget(env: Record<string, string | undefined>) {
  const origin = assertReviewEnvironment(env)
  const { DIRECT_URL, NUXT_AUTH0_DOMAIN, NUXT_AUTH0_CLIENT_ID } = env
  if (!DIRECT_URL || !NUXT_AUTH0_DOMAIN || !NUXT_AUTH0_CLIENT_ID) throw new Error('Incomplete review target')
  const direct = new URL(DIRECT_URL)
  return { origin, domain: NUXT_AUTH0_DOMAIN, clientId: NUXT_AUTH0_CLIENT_ID,
    databaseHost: direct.hostname, database: direct.pathname.slice(1), role: direct.username }
}
export function reviewTargetConfirmed(env: Record<string, string | undefined>): boolean {
  try {
    // Internal launch receipt, never a repository secret or user-entered value.
    return env.SKILLOR_REVIEW_CONFIRMED_TARGET === JSON.stringify(reviewTarget(env))
  } catch { return false }
}

