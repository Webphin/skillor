#!/usr/bin/env bash
set -Eeuo pipefail
cd "$(git rev-parse --show-toplevel)"
state="$HOME/.skillor-review-v2"
mkdir -p "$state"
# This is a public identifier, not a credential. Use the existing trusted
# development application pin rather than a stale or mis-scoped secret.
# The real client secret is still mandatory; arbitrary client IDs never run.
export NUXT_AUTH0_CLIENT_ID=3rTQc0013PNqp6nHuVR1M0DbtwhTLm8J
# Both creation and restart hooks call the same locked supervisor.
case "${1:-}" in
  supervise)
    exec 9>"$state/runtime.lock"
    flock -n 9 || exit 0
    sha="$(git rev-parse HEAD)"
    # Never pass the Codespaces repository token or unrelated secrets to the runtime.
    exec env -i "PATH=$PATH" "HOME=$HOME" "USER=${USER:-node}" \
      "CODESPACES=${CODESPACES:-}" "GITHUB_REPOSITORY=${GITHUB_REPOSITORY:-}" \
      "CODESPACE_NAME=${CODESPACE_NAME:-}" "GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN=${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-}" \
      "DATABASE_URL=${DATABASE_URL:-}" "DIRECT_URL=${DIRECT_URL:-}" "NUXT_AUTH0_DOMAIN=${NUXT_AUTH0_DOMAIN:-}" \
      "NUXT_AUTH0_CLIENT_ID=${NUXT_AUTH0_CLIENT_ID:-}" "NUXT_AUTH0_CLIENT_SECRET=${NUXT_AUTH0_CLIENT_SECRET:-}" \
      "NUXT_AUTH0_SESSION_SECRET=${NUXT_AUTH0_SESSION_SECRET:-}" node engineering/review-v2/serve.mjs "$sha" "$state"
    ;;
  run) ;;
  *)
    expected="$(git rev-parse HEAD)"
    umask 077
    # A successful lifecycle hook means the supervisor is actually listening.
    # Detach from the devcontainer lifecycle command's process group and keep
    # its output private. The lock makes duplicate create/start hooks harmless.
    ready() {
      local response
      response="$(curl -fsS --max-time 2 http://127.0.0.1:3000/__skillor_review_ready 2>/dev/null)" || return 1
      [[ "$response" == *'"revision":"'${expected}'"'* ]]
    }
    if ready; then exit 0; fi
    command -v setsid >/dev/null || { echo "Review supervisor requires setsid"; exit 1; }
    setsid --fork bash "$0" supervise </dev/null >>"$state/runtime.log" 2>&1
    for ((i=0;i<30;i++)); do
      if ready; then
        echo "Review supervisor listening at http://localhost:3000"
        exit 0
      fi
      sleep 1
    done
    echo "Review supervisor did not open port 3000; inspect private runtime.log" >&2
    exit 1
    ;;
esac
sha="$(git rev-parse HEAD)"
permanent_origin="https://review.skillor.in"
phase=configuration
report() {
  phase="$1"
  printf '%s\n' "$phase" >"$state/stage.tmp"
  mv -f "$state/stage.tmp" "$state/stage"
  printf 'Review phase: %s\n' "$phase"
}
child=""
monitor=""
auth_monitor=""
cleanup() {
  local rc=$?
  [[ -z "$monitor" ]] || kill "$monitor" 2>/dev/null || true
  [[ -z "$auth_monitor" ]] || kill "$auth_monitor" 2>/dev/null || true
  [[ -z "$child" ]] || kill "$child" 2>/dev/null || true
  printf 'error:%s\n' "$phase" >"$state/stage.tmp"
  mv -f "$state/stage.tmp" "$state/stage"
  return "$rc"
}
trap cleanup EXIT
trap 'exit 143' TERM INT
report configuration
# Fail closed with a fixed, non-secret diagnostic code; never print values,
# raw URL parsing exceptions, environment dumps or connection strings.
fail_config() {
  report "configuration-$1"
  exit 1
}
[[ "${CODESPACES:-}" == true ]] || fail_config codespaces
[[ "${GITHUB_REPOSITORY,,}" == codewptech/skillor ]] || fail_config repository
[[ "${CODESPACE_NAME:-}" =~ ^[a-z0-9-]+$ && "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-}" == app.github.dev ]] || fail_config forwarding
for key in DATABASE_URL DIRECT_URL NUXT_AUTH0_DOMAIN NUXT_AUTH0_CLIENT_ID NUXT_AUTH0_CLIENT_SECRET NUXT_AUTH0_SESSION_SECRET; do
  [[ -n "${!key:-}" ]] || fail_config "missing-$key"
done
# Strip accidental outer whitespace from non-secret identifiers only.
NUXT_AUTH0_DOMAIN="$(printf '%s' "$NUXT_AUTH0_DOMAIN" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
NUXT_AUTH0_DOMAIN="${NUXT_AUTH0_DOMAIN#https://}"
NUXT_AUTH0_DOMAIN="${NUXT_AUTH0_DOMAIN%/}"
NUXT_AUTH0_CLIENT_ID="$(printf '%s' "$NUXT_AUTH0_CLIENT_ID" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
export NUXT_AUTH0_DOMAIN NUXT_AUTH0_CLIENT_ID
[[ "$NUXT_AUTH0_DOMAIN" == skillor-us-prod.us.auth0.com ]] || fail_config auth0-domain
[[ "$NUXT_AUTH0_CLIENT_ID" == 3rTQc0013PNqp6nHuVR1M0DbtwhTLm8J ]] || fail_config auth0-client
[[ "$NUXT_AUTH0_SESSION_SECRET" =~ ^[a-fA-F0-9]{64,}$ ]] || fail_config session-secret
receipt="$(node --input-type=module <<'NODE'
const e=process.env;
const reject=code=>{process.stdout.write('REJECT:'+code);process.exit(0)};
let direct,pooled;
try{direct=new URL(e.DIRECT_URL);pooled=new URL(e.DATABASE_URL)}catch{reject('database-url')}
const host='ep-weathered-night-bifo1gns.c-5.ap-southeast-1.aws.neon.tech';
if(direct.hostname!==host||pooled.hostname.replace(/-pooler\./,'.')!==host)reject('database-host');
if(direct.pathname!=='/neondb'||pooled.pathname!==direct.pathname)reject('database-name');
if(direct.username!==pooled.username||!direct.username||!direct.password||!pooled.password)reject('database-role');
if(![direct,pooled].every(u=>['postgres:','postgresql:'].includes(u.protocol)&&(!u.port||u.port==='5432')&&['require','verify-ca','verify-full'].includes(u.searchParams.get('sslmode'))))reject('database-tls');
if(e.NUXT_AUTH0_DOMAIN!=='skillor-us-prod.us.auth0.com'||e.NUXT_AUTH0_CLIENT_ID!=='3rTQc0013PNqp6nHuVR1M0DbtwhTLm8J'||!(/^[a-f0-9]{64,}$/i).test(e.NUXT_AUTH0_SESSION_SECRET))reject('auth0-client');
process.stdout.write(JSON.stringify({origin:'https://review.skillor.in',domain:e.NUXT_AUTH0_DOMAIN,clientId:e.NUXT_AUTH0_CLIENT_ID,databaseHost:host,database:'neondb',role:direct.username}));
NODE
)"
if [[ "$receipt" == REJECT:* ]]; then fail_config "${receipt#REJECT:}"; fi

client_hash="$(printf '%s' "$NUXT_AUTH0_CLIENT_ID" | sha256sum | cut -c1-16)"
# Build/runtime input values are inherited only through this explicit allowlist.
clean=(env -i "PATH=$PATH" "HOME=$HOME" "USER=${USER:-node}" "CI=1" "SKILLOR_REVIEW_AUTH=1"
  "CODESPACE_NAME=$CODESPACE_NAME" "GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN=$GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN"
  "DATABASE_URL=$DATABASE_URL" "DIRECT_URL=$DIRECT_URL" "NUXT_AUTH0_DOMAIN=$NUXT_AUTH0_DOMAIN"
  "NUXT_AUTH0_CLIENT_ID=$NUXT_AUTH0_CLIENT_ID" "NUXT_AUTH0_CLIENT_SECRET=$NUXT_AUTH0_CLIENT_SECRET"
  "NUXT_AUTH0_SESSION_SECRET=$NUXT_AUTH0_SESSION_SECRET" "NUXT_AUTH0_APP_BASE_URL=$permanent_origin"
  "SKILLOR_REVIEW_ORIGIN=$permanent_origin"
  "SKILLOR_REVIEW_CONFIRMED_TARGET=$receipt")
# Nuxt validates review-mode inputs at build time. Use non-credential placeholders
# for the build; the real values are supplied only at runtime.
build_env=(env -i "PATH=$PATH" "HOME=$HOME" "USER=${USER:-node}" "CI=1" "SKILLOR_REVIEW_AUTH=1"
  "CODESPACE_NAME=$CODESPACE_NAME" "GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN=$GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN"
  "DATABASE_URL=postgresql://build:dummy@ep-d004-build-placeholder-pooler.us-east-2.aws.neon.tech/build?sslmode=require"
  "DIRECT_URL=postgresql://build:dummy@ep-d004-build-placeholder.us-east-2.aws.neon.tech/build?sslmode=require"
  "NUXT_AUTH0_DOMAIN=skillor-us-prod.us.auth0.com" "NUXT_AUTH0_CLIENT_ID=synthetic-build-client"
  "SKILLOR_REVIEW_ORIGIN=$permanent_origin"
  "NUXT_AUTH0_CLIENT_SECRET=synthetic-build-not-a-secret"
  "NUXT_AUTH0_SESSION_SECRET=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa")
build_key="$sha-permanent-auth-$client_hash"
if [[ ! -f .output/server/index.mjs || ! -f "$state/built-sha" || "$(cat "$state/built-sha")" != "$build_key" ]]; then
  rm -f "$state/built-sha"
  report dependencies
  "${build_env[@]}" npm ci
  "${build_env[@]}" npx --no-install prisma generate
  report build
  "${build_env[@]}" npm run build
  printf '%s\n' "$build_key" >"$state/built-sha"
fi
# Dependency readiness is independent of serving the verified application.
# Never substitute fixtures or relax the development target guard.
# BEGIN DATABASE MONITOR
database_status() {
  printf '%s\n' "$1" >"$state/database.tmp"
  mv -f "$state/database.tmp" "$state/database"
}
probe_database() {
  local response
  if response="$(curl --silent --fail --max-time 12 'http://127.0.0.1:3100/api/v1/discovery?q=&type=&scope=&page=1')" &&
     grep -Eq '"status"[[:space:]]*:[[:space:]]*"ready"' <<<"$response"; then
    database_status ok
  else
    database_status unavailable
  fi
}
# END DATABASE MONITOR
monitor_database() {
  local previous="" current
  while kill -0 "$child" 2>/dev/null; do
    probe_database
    current="$(cat "$state/database")"
    if [[ "$current" != "$previous" ]]; then
      printf 'Review database dependency: %s\n' "$current"
      previous="$current"
    fi
    sleep 15
  done
}
# Authentication is a separately observed dependency, not an application
# liveness requirement. Do not expose OAuth state, cookies, or raw errors.
authentication_status() {
  printf '%s\n' "$1" >"$state/authentication.tmp"
  mv -f "$state/authentication.tmp" "$state/authentication"
}
probe_authentication() {
  local result
  result="$("${clean[@]}" node --input-type=module <<'AUTH_PROBE'
try {
  const response=await fetch('http://127.0.0.1:3100/auth/login?returnTo=%2F',{
    headers:{'x-forwarded-host':'review.skillor.in','x-forwarded-proto':'https'},
    redirect:'manual',signal:AbortSignal.timeout(10000)
  });
  const location=response.headers.get('location');
  if(![302,303,307].includes(response.status)||!location) {
    process.stdout.write('unavailable-http-'+response.status);
  } else {
    const u=new URL(location),q=u.searchParams;
    const target=u.origin==='https://skillor-us-prod.us.auth0.com'&&u.pathname==='/authorize'&&
      q.get('client_id')===process.env.NUXT_AUTH0_CLIENT_ID&&
      q.get('redirect_uri')===process.env.NUXT_AUTH0_APP_BASE_URL+'/auth/callback'&&
      q.get('connection')==='Skillor-Development-Users'&&q.get('code_challenge_method')==='S256'&&/^[A-Za-z0-9_-]{43}$/.test(q.get('code_challenge')||'');
    process.stdout.write(!target?'unavailable-target':!response.headers.get('set-cookie')?'unavailable-cookie':'ok');
  }
} catch { process.stdout.write('unavailable-network'); }
AUTH_PROBE
)" || result=unavailable-probe
  if [[ ! "$result" =~ ^(ok|unavailable-(http-[1-5][0-9][0-9]|target|cookie|network|probe))$ ]]; then result=unavailable-probe; fi
  authentication_status "$result"
}
monitor_authentication() {
  local previous="" current
  while kill -0 "$child" 2>/dev/null; do
    probe_authentication
    current="$(cat "$state/authentication")"
    if [[ "$current" != "$previous" ]]; then
      printf 'Review authentication dependency: %s\n' "$current"
      previous="$current"
    fi
    sleep 30
  done
}
database_status checking
authentication_status checking
report application
"${clean[@]}" HOST=127.0.0.1 PORT=3100 NITRO_HOST=127.0.0.1 NITRO_PORT=3100 node .output/server/index.mjs &
child=$!
for ((i=0;i<90;i++)); do
  kill -0 "$child" 2>/dev/null || exit 1
  if curl --silent --fail --max-time 3 http://127.0.0.1:3100/api/v1/health | grep -Eq '"status"[[:space:]]*:[[:space:]]*"ok"'; then
    report ready
    # The verified website is available now; database-backed requests retain
    # their normal real errors and recover on subsequent requests.
    monitor_database &
    monitor=$!
    monitor_authentication &
    auth_monitor=$!
    wait "$child"
    exit $?
  fi
  sleep 2
done
exit 1

