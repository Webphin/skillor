#!/usr/bin/env bash
# A controller-installed, non-secret approval outside the checkout permits
# unattended restart. No application credentials are copied or printed.
review_mode() {
  local approval="$HOME/.config/skillor-review/approved-target.json"
  if [[ "${SKILLOR_REVIEW_AUTH:-}" == 1 || ( "${SKILLOR_REVIEW_PUBLIC_ONLY:-}" != 1 && -f "$approval" ) ]]; then
    [[ "${SKILLOR_REVIEW_PUBLIC_ONLY:-}" != 1 ]] || { echo 'Review modes are mutually exclusive' >&2; return 1; }
    [[ "${CODESPACES:-}" == true ]] || { echo 'Authenticated review requires a trusted Codespace' >&2; return 1; }
    NUXT_AUTH0_APP_BASE_URL=$(node --input-type=module -e "import {assertReviewEnvironment} from './shared/site/auth-review.ts'; process.stdout.write(assertReviewEnvironment(process.env))") || return 1
    export NUXT_AUTH0_APP_BASE_URL SKILLOR_REVIEW_AUTH=1
    unset SKILLOR_REVIEW_PUBLIC_ONLY SKILLOR_REVIEW_CONFIRMED_TARGET
    if [[ -f "$approval" ]]; then
      SKILLOR_REVIEW_CONFIRMED_TARGET=$(node --input-type=module -e "import {readFileSync} from 'node:fs'; import {reviewTarget} from './shared/site/auth-review.ts'; const expected=JSON.parse(readFileSync(process.argv[1],'utf8'));const actual=reviewTarget(process.env);if(Object.keys(actual).length!==Object.keys(expected).length||Object.entries(actual).some(([k,v])=>expected[k]!==v))throw Error('Approved development target mismatch');process.stdout.write(JSON.stringify(actual))" "$approval") || return 1
      export SKILLOR_REVIEW_CONFIRMED_TARGET
    fi
    REVIEW_MODE=auth
  else
    # Repo Codespaces secrets may be inherited even by credential-free builds.
    # Remove them before any dependency/build/server command, not merely check.
    unset DATABASE_URL DIRECT_URL NUXT_AUTH0_DOMAIN NUXT_AUTH0_CLIENT_ID NUXT_AUTH0_CLIENT_SECRET NUXT_AUTH0_SESSION_SECRET NUXT_AUTH0_APP_BASE_URL AWS_SECRET_ACCESS_KEY AWS_ACCESS_KEY_ID AWS_SESSION_TOKEN SKILLOR_REVIEW_AUTH SKILLOR_REVIEW_CONFIRMED_TARGET
    export SKILLOR_REVIEW_PUBLIC_ONLY=1
    REVIEW_MODE=public-only
  fi
  export REVIEW_MODE
}
