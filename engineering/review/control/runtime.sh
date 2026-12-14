#!/usr/bin/env bash
# Controller-owned runtime. Only verified candidates in managed workspaces.
set -Eeuo pipefail
umask 077
root=/workspaces/skillor
state=/workspaces/.skillor-review
cd "$root"
mkdir -p "$state"
chmod 700 "$state"
stage=bootstrap
stamp(){ printf '%s %s\n' "$(date -u +%FT%TZ)" "$*" >> "$state/lifecycle.log"; }
trap 'stamp "failed stage=$stage line=$LINENO"' ERR
expected="$1"; mode="$2"
[[ "$expected" =~ ^[0-9a-f]{40}$ && "$mode" =~ ^(auth|public-only)$ ]]
test "$(git rev-parse HEAD)" = "$expected"
test -z "$(git status --porcelain)"
stamp "activation revision=$expected mode=$mode"
exec 9>"$state/activation.lock"; flock -w 360 9
# Resolve toolchain on every launch, including noninteractive SSH.
for d in /usr/local/share/nvm/current/bin /usr/local/bin /usr/bin /opt/node/bin "$HOME/.nvm/current/bin" /usr/local/share/nvm/versions/node/v24*/bin "$HOME"/.nvm/versions/node/v24*/bin; do
 if [[ -x "$d/node" && -x "$d/npm" ]] && [[ $("$d/node" -p 'process.versions.node.split(".")[0]') == 24 ]]; then export PATH="$d:$PATH"; hash -r;break;fi
done
node -e 'if(process.versions.node.split(".")[0]!=="24")process.exit(1)'
stage=configuration
if [[ "$mode" == auth ]]; then
 export SKILLOR_REVIEW_AUTH=1
 unset SKILLOR_REVIEW_PUBLIC_ONLY
 test -f engineering/review/mode.sh
 test -f "$HOME/.config/skillor-review/approved-target.json"
 source engineering/review/mode.sh
 review_mode
 test "$REVIEW_MODE" = auth
 test -n "$SKILLOR_REVIEW_CONFIRMED_TARGET"
else
 unset DATABASE_URL DIRECT_URL NUXT_AUTH0_DOMAIN NUXT_AUTH0_CLIENT_ID NUXT_AUTH0_CLIENT_SECRET NUXT_AUTH0_SESSION_SECRET NUXT_AUTH0_APP_BASE_URL AWS_SECRET_ACCESS_KEY AWS_ACCESS_KEY_ID AWS_SESSION_TOKEN SKILLOR_REVIEW_AUTH SKILLOR_REVIEW_CONFIRMED_TARGET
 export SKILLOR_REVIEW_PUBLIC_ONLY=1
fi
stage=build
# Own build receipt rather than trusting a candidate's stale marker.
if [[ ! -s .output/server/index.mjs || "$(cat "$state/build" 2>/dev/null || true)" != "$expected:$mode" ]]; then
 bash engineering/review/build.sh
 test -s .output/server/index.mjs
 printf '%s\n' "$expected:$mode" > "$state/build"
fi
stage=database
if [[ "$mode" == auth && -f engineering/review/import-content.mjs ]]; then node engineering/review/import-content.mjs --seed;fi
stage=process
# Idempotent activation: never restart an already healthy exact revision.
if [[ "$(cat "$state/ready" 2>/dev/null || true)" == "$expected:$mode" && -s "$state/pid" ]]; then
 pid=$(cat "$state/pid")
 if [[ "$pid" =~ ^[1-9][0-9]*$ && -r "/proc/$pid/cmdline" && "$(readlink "/proc/$pid/cwd" 2>/dev/null || true)" == "$root" ]] && tr '\0' ' ' < "/proc/$pid/cmdline" | grep -Fxq 'node .output/server/index.mjs ' && curl -fsS --max-time 3 http://127.0.0.1:3000/api/v1/health >/dev/null 2>&1 && curl -fsS --max-time 15 http://127.0.0.1:3000/ >/dev/null 2>&1; then
  stamp "reused healthy revision=$expected mode=$mode"
  printf 'REVIEW_RUNTIME_VERIFIED=%s\nREVIEW_RUNTIME_MODE=%s\n' "$expected" "$mode"
  exit 0
 fi
fi
# Stop only our exact workspace's Node process, including legacy PID marker.
# Never kill arbitrary listeners or use killall/pkill.
for file in "$state/pid" /tmp/skillor-review/pid; do
 if [[ -s "$file" ]]; then
  pid=$(cat "$file")
  if [[ "$pid" =~ ^[1-9][0-9]*$ && -r "/proc/$pid/cmdline" && "$(readlink "/proc/$pid/cwd" 2>/dev/null || true)" == "$root" ]] && tr '\0' ' ' < "/proc/$pid/cmdline" | grep -Fxq 'node .output/server/index.mjs '; then
   kill "$pid" || true
   for i in $(seq 1 30); do kill -0 "$pid" 2>/dev/null || break; sleep .2; done
  fi
 fi
done
# Check any TCP listener, not only a successful health response.
if node -e 'const s=require("net").connect(3000,"127.0.0.1");s.on("connect",()=>{s.end();process.exit(0)});s.on("error",()=>process.exit(1));s.setTimeout(1000,()=>process.exit(1))'; then echo 'Unmanaged listener on 3000';exit 1;fi
rm -f "$state/ready" "$state/pid"
mkdir -p /tmp/skillor-review
# Keep no SSH descriptors. No timer or keepalive is installed.
nohup setsid bash -c 'printf "%s\n" "$$" > "$1/pid"; exec env HOST=0.0.0.0 PORT=3000 NITRO_HOST=0.0.0.0 NITRO_PORT=3000 NODE_ENV=production node .output/server/index.mjs' skillor-runtime "$state" >"$state/server.log" 2>&1 </dev/null 9>&- &
stage=health
for i in $(seq 1 45); do
 if curl -fsS --max-time 3 http://127.0.0.1:3000/api/v1/health >/dev/null 2>&1 && curl -fsS --max-time 15 http://127.0.0.1:3000/ >/dev/null 2>&1; then
  test -s "$state/pid"
  printf '%s\n' "$expected:$mode" > "$state/ready"
  # Backwards compatibility with existing native resume scripts.
  cp "$state/pid" /tmp/skillor-review/pid
  printf '%s\n' "$expected" > /tmp/skillor-review/commit
  printf '%s\n' "$mode" > /tmp/skillor-review/mode
  stamp "healthy revision=$expected mode=$mode"
  printf 'REVIEW_RUNTIME_VERIFIED=%s\nREVIEW_RUNTIME_MODE=%s\n' "$expected" "$mode"
  exit 0
 fi
 sleep 1
done
stamp 'failed stage=health'
exit 1
