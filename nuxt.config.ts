import process from 'node:process';
// https://nuxt.com/docs/api/configuration/nuxt-config
import { codespaceBaseUrl, isolatedDatabase } from './shared/site/auth-review';
const reviewPublicOnly = process.env.SKILLOR_REVIEW_PUBLIC_ONLY === "1";
const reviewAuth = process.env.SKILLOR_REVIEW_AUTH === "1";
if (reviewPublicOnly && reviewAuth) throw new Error('Review modes are mutually exclusive');
if (reviewAuth) {
  if (!isolatedDatabase(process.env)) throw new Error('Verified isolated Neon development endpoint required');
  for (const key of ['NUXT_AUTH0_DOMAIN','NUXT_AUTH0_CLIENT_ID','NUXT_AUTH0_CLIENT_SECRET','NUXT_AUTH0_SESSION_SECRET']) {
    if (!process.env[key]) throw new Error('Missing required development credential: ' + key);
  }
  if (process.env.NUXT_AUTH0_DOMAIN !== 'skillor-us-prod.us.auth0.com') throw new Error('Unexpected development Auth0 domain');
  if (!/^[a-f0-9]{64,}$/i.test(process.env.NUXT_AUTH0_SESSION_SECRET || '')) throw new Error('Use a secure hexadecimal session secret');
  process.env.NUXT_AUTH0_APP_BASE_URL = codespaceBaseUrl(process.env);
}

export default defineNuxtConfig({
  css: ["~/assets/scss/main.scss"],
  // A deliberately separate preview build: no synthetic Auth0 tenant, credentials or session.
  modules: ["@nuxt/image", "@comark/vue/nuxt", ...(reviewPublicOnly ? [] : [reviewAuth ? ["@auth0/auth0-nuxt", { ssrUser: false, hydrateUser: false }] as [string, { ssrUser: boolean; hydrateUser: boolean }] : "@auth0/auth0-nuxt"])],
  ...(reviewPublicOnly ? {
    ignore: ["**/server/middleware/user-sync.ts", "**/server/plugins/user-sync-worker.ts"],
    // The production-only handlers are separately checked in the standard build.
    // Match the review runtime boundary, where the Auth0 module is intentionally absent.
    typescript: { serverTsConfig: { exclude: ["../server/middleware/user-sync.ts", "../server/plugins/user-sync-worker.ts"] } },
  } : {}),
  compatibilityDate: "2025-07-15",
  devtools: { enabled: true },
  routeRules: {
    "/_nuxt/**": {
      headers: { "cache-control": "public, max-age=31536000, immutable" },
    },
    "/_nuxt/builds/latest.json": {
      headers: { "cache-control": "no-cache, must-revalidate" },
    },
  },
  runtimeConfig: {
    reviewPublicOnly,
    reviewAuth,
    public: { reviewPublicOnly, reviewAuth },
    auth0: {
      domain: process.env.NUXT_AUTH0_DOMAIN,
      clientId: process.env.NUXT_AUTH0_CLIENT_ID,
      clientSecret: process.env.NUXT_AUTH0_CLIENT_SECRET,
      sessionSecret: process.env.NUXT_AUTH0_SESSION_SECRET,
      appBaseUrl: process.env.NUXT_AUTH0_APP_BASE_URL,
    },
  },
});
