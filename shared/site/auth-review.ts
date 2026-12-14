// Pure configuration and authorization contracts. No credentials in this module.
export const developmentConnection = 'Skillor-Development-Users'
// The SDK validates the OIDC transaction and issues an application-bound session.
// A subject prefix filters providers; it does NOT prove which database was used.
// Auth0's application/connection allowlist is the native connection boundary.
export function isDatabaseSubject(user: unknown): boolean {
  if (!user || typeof user !== 'object') return false
  const sub = (user as Record<string, unknown>).sub
  return typeof sub === 'string' && /^auth0\|[^\s|]+$/.test(sub)
}
export function reviewLoginOptions(returnTo: string, signup: unknown) {
  return {
    appState: { returnTo },
    authorizationParams: {
      connection: developmentConnection,
      prompt: 'login',
      scope: 'openid profile email',
      ...(signup === 'signup' ? { screen_hint: 'signup' } : {}),
    },
  }
}
export function assertReviewEnvironment(env: Record<string, string | undefined>) {
  if (!isolatedDatabase(env)) throw new Error('Verified isolated Neon development endpoint required')
  for (const key of ['NUXT_AUTH0_DOMAIN','NUXT_AUTH0_CLIENT_ID','NUXT_AUTH0_CLIENT_SECRET','NUXT_AUTH0_SESSION_SECRET']) {
    if (!env[key]) throw new Error('Missing required development credential: ' + key)
  }
  if (env.NUXT_AUTH0_DOMAIN !== 'skillor-us-prod.us.auth0.com') throw new Error('Unexpected development Auth0 domain')
  // Non-secret reference copied independently from Development application settings.
  // Do not derive it from the injected client ID: that would defeat the check.
  if (!env.SKILLOR_REVIEW_CLIENT_ID || env.NUXT_AUTH0_CLIENT_ID !== env.SKILLOR_REVIEW_CLIENT_ID) throw new Error('Verified development client ID required')
  if (!/^[a-f0-9]{64,}$/i.test(env.NUXT_AUTH0_SESSION_SECRET || '')) throw new Error('Use a secure hexadecimal session secret')
  return codespaceBaseUrl(env)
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
