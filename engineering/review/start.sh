#!/usr/bin/env bash
set -euo pipefail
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
test -f .output/server/index.mjs
test "$(cat .output/.skillor-review-mode 2>/dev/null || true)" = "$REVIEW_MODE" || { echo 'Review build mode mismatch; rebuild before starting' >&2; exit 1; }
test "$(cat .output/.skillor-review-commit 2>/dev/null || true)" = "$(git rev-parse HEAD)" || { echo 'Review build revision mismatch; rebuild before starting' >&2; exit 1; }
if [[ "$REVIEW_MODE" == auth ]]; then
  # Confirmation is intentionally independent of parsing: a valid pair of URLs
  # could still be production. Never auto-approve based on its format.
  unset SKILLOR_REVIEW_CONFIRMED_TARGET
  target=$(node --input-type=module -e "import {reviewTarget} from './shared/site/auth-review.ts'; process.stdout.write(JSON.stringify(reviewTarget(process.env)))")
  [[ -t 0 && -t 1 ]] || { echo 'Authenticated review requires interactive owner confirmation in a private terminal' >&2; exit 1; }
  printf '%s\n' 'Verify these derived targets against the Development application and Neon development branch:' "$target"
  printf '%s' 'Both are development (not production)? Type DEVELOPMENT to start: '
  read -r confirmation
  [[ "$confirmation" == DEVELOPMENT ]] || { echo 'Not confirmed; no authenticated server started' >&2; exit 1; }
  export SKILLOR_REVIEW_CONFIRMED_TARGET="$target"
else
  unset SKILLOR_REVIEW_CONFIRMED_TARGET
fi
dir=/tmp/skillor-review
mkdir -p "$dir"
exec 9>"$dir/lock";flock 9
sha=$(git rev-parse HEAD)
if [[ "$REVIEW_MODE" == public-only && $(cat "$dir/commit" 2>/dev/null || true) == "$sha" && $(cat "$dir/mode" 2>/dev/null || true) == "$REVIEW_MODE" ]] && curl -fsS --max-time 2 http://127.0.0.1:3000/api/v1/health >/dev/null 2>&1; then exit 0; fi
if [[ -s "$dir/pid" ]]; then
 pid=$(cat "$dir/pid")
 if [[ $pid =~ ^[1-9][0-9]*$ && -r /proc/$pid/cmdline ]] && tr '\0' ' ' < "/proc/$pid/cmdline" | grep -Fxq 'node .output/server/index.mjs '; then
  kill "$pid";for i in $(seq 1 20);do kill -0 "$pid" 2>/dev/null || break;sleep .25;done
 fi
fi
if curl -fsS --max-time 2 http://127.0.0.1:3000/api/v1/health >/dev/null 2>&1;then echo 'Unmanaged or stale process occupies review port';exit 1;fi
rm -f "$dir/commit" "$dir/mode"
nohup env HOST=0.0.0.0 PORT=3000 NITRO_HOST=0.0.0.0 NITRO_PORT=3000 NODE_ENV=production node .output/server/index.mjs >"$dir/server.log" 2>&1 </dev/null 9>&- &
echo "$!" > "$dir/pid"
for i in $(seq 1 40); do if curl -fsS --max-time 2 http://127.0.0.1:3000/api/v1/health >/dev/null 2>&1; then printf '%s\n' "$sha" > "$dir/commit";printf '%s\n' "$REVIEW_MODE" > "$dir/mode";exit 0;fi;sleep 1;done
echo 'Preview failed'; exit 1
