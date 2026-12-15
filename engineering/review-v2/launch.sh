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
permanent_origin="https://review.skillor.in"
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
# Real development authentication; never silently fall back to fixture mode.
# Only the six existing development credentials are passed to the application.
# Never pass a GitHub PAT, Auth0 Management API credential, or other repo secrets.
for key in DATABASE_URL DIRECT_URL NUXT_AUTH0_DOMAIN NUXT_AUTH0_CLIENT_ID NUXT_AUTH0_CLIENT_SECRET NUXT_AUTH0_SESSION_SECRET; do
  [[ -n "${!key:-}" ]] || { echo "Missing development credential: $key"; exit 1; }
done
# Verify the actual Neon development endpoint, not merely matching URLs.
receipt="$(node --input-type=module <<'NODE'
const e=process.env;
const direct=new URL(e.DIRECT_URL),pooled=new URL(e.DATABASE_URL);
const host='ep-weathered-night-bifo1gns.c-5.ap-southeast-1.aws.neon.tech';
if(direct.hostname!==host||pooled.hostname.replace(/-pooler\./,'.')!==host||
   direct.pathname!=='/neondb'||pooled.pathname!==direct.pathname||
   direct.username!==pooled.username||!direct.username||!direct.password||!pooled.password||
   ![direct,pooled].every(u=>['postgres:','postgresql:'].includes(u.protocol)&&
     (!u.port||u.port==='5432')&&['require','verify-ca','verify-full'].includes(u.searchParams.get('sslmode'))))
  throw Error('Development database identity mismatch');
if(e.NUXT_AUTH0_DOMAIN!=='skillor-us-prod.us.auth0.com'||e.NUXT_AUTH0_CLIENT_ID!=='3rTQc0013PNqp6nHuVR1M0DbtwhTLm8J'||
   !(/^[a-f0-9]{64,}$/i).test(e.NUXT_AUTH0_SESSION_SECRET))throw Error('Development Auth0 configuration mismatch');
process.stdout.write(JSON.stringify({origin:'https://review.skillor.in',domain:e.NUXT_AUTH0_DOMAIN,clientId:e.NUXT_AUTH0_CLIENT_ID,databaseHost:host,database:'neondb',role:direct.username}));
NODE
)"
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
  "${build_env[@]}" npm ci
  "${build_env[@]}" npx --no-install prisma generate
  "${build_env[@]}" npm run build
  printf '%s\n' "$build_key" >"$state/built-sha"
fi
"${clean[@]}" node engineering/review-v2/serve.mjs "$sha" &
child=$!
for ((i=0;i<90;i++)); do
  kill -0 "$child" 2>/dev/null || exit 1
  if curl --silent --fail http://127.0.0.1:3000/__skillor_review_ready | grep -Fq "\"revision\":\"$sha\""; then
    if ! curl --silent --fail --max-time 15 'http://127.0.0.1:3000/api/v1/discovery?q=&type=&scope=&page=1' >/dev/null; then
      echo "Development database/application health check failed"; exit 1
    fi
    # Exercise the real SDK login route without submitting credentials.
    "${clean[@]}" node --input-type=module <<'NODE'
const response=await fetch('http://127.0.0.1:3000/auth/login?returnTo=%2F',{redirect:'manual',signal:AbortSignal.timeout(10000)});
const location=response.headers.get('location');
if(![302,303,307].includes(response.status)||!location)throw Error('Auth0 login redirect unavailable');
const u=new URL(location),q=u.searchParams;
if(u.origin!=='https://skillor-us-prod.us.auth0.com'||u.pathname!=='/authorize'||
   q.get('client_id')!==process.env.NUXT_AUTH0_CLIENT_ID||
   q.get('redirect_uri')!==process.env.NUXT_AUTH0_APP_BASE_URL+'/auth/callback'||
   q.get('connection')!=='Skillor-Development-Users'||!q.get('state'))
  throw Error('Auth0 login target did not match development configuration');
NODE
    status success "Auth ready; client=$client_hash"
    wait "$child"
    exit $?
  fi
  sleep 2
done
exit 1
