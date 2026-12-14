#!/usr/bin/env bash
# Sourced by build/start only. Never echo credentials or enable real auth implicitly.
review_mode() {
  if [[ "${SKILLOR_REVIEW_AUTH:-}" == 1 ]]; then
    [[ "${SKILLOR_REVIEW_PUBLIC_ONLY:-}" != 1 ]] || { echo 'Review modes are mutually exclusive' >&2; return 1; }
    [[ "${CODESPACES:-}" == true ]] || { echo 'Authenticated review requires a trusted Codespace' >&2; return 1; }
    NUXT_AUTH0_APP_BASE_URL=$(node --input-type=module -e "import {assertReviewEnvironment} from './shared/site/auth-review.ts'; process.stdout.write(assertReviewEnvironment(process.env))") || return 1
    export NUXT_AUTH0_APP_BASE_URL SKILLOR_REVIEW_AUTH=1
    unset SKILLOR_REVIEW_PUBLIC_ONLY
    REVIEW_MODE=auth
  else
    if [[ -n "${DATABASE_URL:-}${DIRECT_URL:-}${NUXT_AUTH0_CLIENT_ID:-}${NUXT_AUTH0_CLIENT_SECRET:-}${NUXT_AUTH0_SESSION_SECRET:-}${AWS_SECRET_ACCESS_KEY:-}" ]]; then
      echo 'Inherited application credentials forbidden in credential-free review. Use the explicit authenticated review launch after verification.' >&2
      return 1
    fi
    unset SKILLOR_REVIEW_AUTH NUXT_AUTH0_APP_BASE_URL NUXT_AUTH0_DOMAIN
    export SKILLOR_REVIEW_PUBLIC_ONLY=1
    REVIEW_MODE=public-only
  fi
  export REVIEW_MODE
}
