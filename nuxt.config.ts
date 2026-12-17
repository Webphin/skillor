import process from 'node:process';
import type { ReviewAuthModuleEntry } from './types/server/auth.ts';
// https://nuxt.com/docs/api/configuration/nuxt-config
import { assertReviewEnvironment } from './shared/site/auth-review';
const reviewPublicOnly = process.env.SKILLOR_REVIEW_PUBLIC_ONLY === "1";
const reviewAuth = process.env.SKILLOR_REVIEW_AUTH === "1";
if (reviewPublicOnly && reviewAuth) throw new Error('Review modes are mutually exclusive');
if (reviewAuth) process.env.NUXT_AUTH0_APP_BASE_URL = assertReviewEnvironment(process.env);

export default defineNuxtConfig({
  app: {
    head: {
      title: 'Skillor | Practical Learning and Career Exploration',
      meta: [{ name: 'description', content: 'Explore practical learning, business insights, career paths, projects, webinars and resources with Skillor.' }],
    },
  },
  css: ["~/assets/scss/main.scss"],
  // A deliberately separate preview build: no synthetic Auth0 tenant, credentials or session.
  modules: ["@nuxt/image", "@comark/vue/nuxt", ...(reviewPublicOnly ? [] : [reviewAuth ? ["@auth0/auth0-nuxt", { ssrUser: false, hydrateUser: false }] as ReviewAuthModuleEntry : "@auth0/auth0-nuxt"])],
  ...(reviewPublicOnly ? {
    ignore: ["**/server/middleware/user-sync.ts", "**/server/plugins/user-sync-worker.ts"],
    // The production-only handlers are separately checked in the standard build.
    // Match the review runtime boundary, where the Auth0 module is intentionally absent.
    typescript: { serverTsConfig: { exclude: ["../server/middleware/user-sync.ts", "../server/plugins/user-sync-worker.ts"] } },
  } : {}),
  compatibilityDate: "2025-07-15",
  // Development tooling must never be enabled in a production build, including public-only previews.
  devtools: { enabled: process.env.NODE_ENV === "development" && !reviewAuth },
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
      // Runtime environment overrides are resolved by Nuxt. Do not bake
      // preview secrets into generated .output files.
      domain: reviewAuth || reviewPublicOnly ? '' : process.env.NUXT_AUTH0_DOMAIN,
      clientId: reviewAuth || reviewPublicOnly ? '' : process.env.NUXT_AUTH0_CLIENT_ID,
      clientSecret: reviewAuth || reviewPublicOnly ? '' : process.env.NUXT_AUTH0_CLIENT_SECRET,
      sessionSecret: reviewAuth || reviewPublicOnly ? '' : process.env.NUXT_AUTH0_SESSION_SECRET,
      appBaseUrl: reviewAuth || reviewPublicOnly ? '' : process.env.NUXT_AUTH0_APP_BASE_URL,
    },
  },
});
