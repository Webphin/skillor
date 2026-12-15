#!/usr/bin/env bash
set -Eeuo pipefail
cd "$(git rev-parse --show-toplevel)"
state="$HOME/.skillor-review-v2"
mkdir -p "$state"
if [[ "${1:-}" != run ]]; then
  nohup bash "$0" run </dev/null >>"$state/runtime.log" 2>&1 &
  exit 0
fi
exec 9>"$state/runtime.lock"
flock -n 9 || exit 0
[[ "${CODESPACES:-}" == true && "${GITHUB_REPOSITORY:-}" == codewptech/skillor ]]
[[ "${CODESPACE_NAME:-}" =~ ^[a-z0-9-]+$ && "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-}" == app.github.dev ]]
sha="$(git rev-parse HEAD)"
context="skillor-review-v2/$CODESPACE_NAME"
target="https://$CODESPACE_NAME-3000.app.github.dev"
status() {
  GH_TOKEN="${GITHUB_TOKEN:?Codespaces repository token required}" gh api --method POST "repos/codewptech/skillor/statuses/$sha" -f state="$1" -f context="$context" -f target_url="$target" -f description="$2" >/dev/null
}
child=""
cleanup() {
  [[ -z "$child" ]] || kill "$child" 2>/dev/null || true
  status failure "Review process stopped" || true
}
trap cleanup EXIT
trap 'exit 143' TERM INT
status pending "Starting isolated review runtime"
# Deliberately exclude all Codespaces and repository secrets from build/application subprocesses.
clean=(env -i "PATH=$PATH" "HOME=$HOME" "USER=${USER:-node}" "CI=1" "SKILLOR_REVIEW_PUBLIC_ONLY=1")
if [[ ! -f .output/server/index.mjs || ! -f "$state/built-sha" || "$(cat "$state/built-sha")" != "$sha" ]]; then
  rm -f "$state/built-sha"
  "${clean[@]}" npm ci
  "${clean[@]}" npx --no-install prisma generate
  "${clean[@]}" npm run build
  printf '%s\n' "$sha" >"$state/built-sha"
fi
"${clean[@]}" node engineering/review-v2/serve.mjs "$sha" &
child=$!
for ((i=0;i<90;i++)); do
  kill -0 "$child" 2>/dev/null || exit 1
  if curl --silent --fail http://127.0.0.1:3000/__skillor_review_ready | grep -Fq "\"revision\":\"$sha\""; then
    status success "Health checked; exact revision serving"
    wait "$child"
    exit $?
  fi
  sleep 2
done
exit 1
