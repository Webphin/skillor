#!/usr/bin/env bash
set -Eeuo pipefail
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
npm ci --no-audit --no-fund
npx --no-install prisma generate
SKILLOR_REVIEW_PUBLIC_ONLY=1 npm run build
