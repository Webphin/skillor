#!/usr/bin/env bash
set -Eeuo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
review_node_path() {
  local d
  for d in /usr/local/share/nvm/current/bin /usr/local/bin /usr/bin /opt/node/bin "$HOME/.nvm/current/bin" /usr/local/share/nvm/versions/node/v24*/bin "$HOME"/.nvm/versions/node/v24*/bin; do
    if [[ -x "$d/node" && -x "$d/npm" && -x "$d/npx" ]] && [[ $("$d/node" -p 'process.versions.node.split(".")[0]') == 24 ]]; then
      export PATH="$d:$PATH"; hash -r; return 0
    fi
  done
  if command -v node >/dev/null && command -v npm >/dev/null && command -v npx >/dev/null && [[ $(node -p 'process.versions.node.split(".")[0]') == 24 ]]; then return 0; fi
  echo 'REVIEW_STAGE_FAILED=node-toolchain; Node 24 and npm not found; inspect Codespace creation logs for recovery mode' >&2
  return 127
}
review_node_path
printf 'REVIEW_NODE=%s NPM=%s\n' "$(node --version)" "$(npm --version)"
source engineering/review/mode.sh
review_mode
# No real credentials passed to dependency lifecycle scripts. The explicit
# application build receives validated environment variables only in auth mode.
env -u DATABASE_URL -u DIRECT_URL -u NUXT_AUTH0_DOMAIN -u NUXT_AUTH0_CLIENT_ID -u NUXT_AUTH0_CLIENT_SECRET -u NUXT_AUTH0_SESSION_SECRET -u NUXT_AUTH0_APP_BASE_URL -u SKILLOR_REVIEW_AUTH -u SKILLOR_REVIEW_PUBLIC_ONLY npm ci --no-audit --no-fund
npx --no-install prisma generate
# Keep secrets out of generated configuration defaults: Nuxt runtime reads
# NUXT_AUTH0_* from environment. Authenticated startup guard requires actual
# validated runtime configuration and build mode.
npm run build
printf '%s\n' "$REVIEW_MODE" > .output/.skillor-review-mode
git rev-parse HEAD > .output/.skillor-review-commit
