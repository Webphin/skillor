import test from 'node:test'
import assert from 'node:assert/strict'
import {isDatabaseSubject,reviewLoginOptions,assertReviewEnvironment,codespaceBaseUrl,consistentDatabasePair,reviewTarget,reviewTargetConfirmed} from '../../shared/site/auth-review.ts'
import {safeReturnTo} from '../../shared/site/navigation.ts'
import {readFileSync} from 'node:fs'
test('database subject filter rejects other providers, never pretends to identify database connection',()=>{
  assert.equal(isDatabaseSubject({sub:'auth0|test'}),true)
  for(const user of [null,{}, {sub:'auth0|'}, {sub:'google-oauth2|test'}, {sub:'auth0|a b'}, {sub:'auth0|a|b'}])assert.equal(isDatabaseSubject(user),false)
})
test('native login pins connection and requests ordinary OIDC scopes, signup is explicit',()=>{
  const login=reviewLoginOptions('/learn',undefined)
  assert.deepEqual(login,{appState:{returnTo:'/learn'},authorizationParams:{connection:'Skillor-Development-Users',prompt:'login',scope:'openid profile email'}})
  assert.equal(reviewLoginOptions('/learn','signup').authorizationParams.screen_hint,'signup')
  assert.equal(reviewLoginOptions('/learn',['signup']).authorizationParams.screen_hint,undefined)
  for(const v of ['/sign-in','/sign-in?returnTo=/learn','/api','/auth/login','//other.example'])assert.equal(safeReturnTo(v),'/')
})
test('live review has no custom Action or connection claim dependency',()=>{
  const src=readFileSync(new URL('../../server/middleware/user-sync.ts',import.meta.url),'utf8')
  assert.doesNotMatch(src,/acceptedDevelopmentIdentity|connectionClaim|claims\/connection/)
  assert.match(src,/assertReviewEnvironment/)
  assert.match(src,/reviewLoginOptions/)
})
test('Codespace origin derives from trusted environment, never shared secret',()=>{
  assert.equal(codespaceBaseUrl({CODESPACE_NAME:'example',GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:'app.github.dev'}),'https://example-3000.app.github.dev')
  assert.throws(()=>codespaceBaseUrl({CODESPACE_NAME:'example',GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:'evil.example'}))
  assert.throws(()=>codespaceBaseUrl({}))
})
const databaseEnv={DIRECT_URL:'postgresql://test:pw@ep-test.us-east-2.aws.neon.tech/db?sslmode=require',DATABASE_URL:'postgresql://test:pw@ep-test-pooler.us-east-2.aws.neon.tech/db?sslmode=require'}
const reviewEnv={...databaseEnv,NUXT_AUTH0_DOMAIN:'skillor-us-prod.us.auth0.com',NUXT_AUTH0_CLIENT_ID:'development-client',NUXT_AUTH0_CLIENT_SECRET:'not-a-real-secret',NUXT_AUTH0_SESSION_SECRET:'a'.repeat(64),CODESPACE_NAME:'sample',GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:'app.github.dev'}
test('Neon URL pair rejects absent or differing endpoints, users, database or TLS',()=>{
  assert.equal(consistentDatabasePair(databaseEnv),true)
  for(const override of [{DIRECT_URL:''},{DIRECT_URL:databaseEnv.DIRECT_URL.replace('ep-test','ep-prod')},{DATABASE_URL:databaseEnv.DATABASE_URL.replace('/db?','/other?')},{DATABASE_URL:databaseEnv.DATABASE_URL.replace('test:pw','other:pw')},{DATABASE_URL:databaseEnv.DATABASE_URL.replace('require','disable')},{DIRECT_URL:databaseEnv.DIRECT_URL.replace('aws.neon.tech','evil.example')}])assert.equal(consistentDatabasePair({...databaseEnv,...override}),false)
})
test('authenticated build accepts only six existing secrets plus native Codespace metadata',()=>{
  assert.equal(assertReviewEnvironment(reviewEnv),'https://sample-3000.app.github.dev')
  for(const key of ['DATABASE_URL','DIRECT_URL','NUXT_AUTH0_DOMAIN','NUXT_AUTH0_CLIENT_ID','NUXT_AUTH0_CLIENT_SECRET','NUXT_AUTH0_SESSION_SECRET'])assert.throws(()=>assertReviewEnvironment({...reviewEnv,[key]:''}))
  for(const override of [{NUXT_AUTH0_DOMAIN:'other.auth0.com'},{NUXT_AUTH0_SESSION_SECRET:'short'},{CODESPACE_NAME:''}])assert.throws(()=>assertReviewEnvironment({...reviewEnv,...override}))
})
test('confirmation receipt contains only non-secret targets and cannot survive target changes',()=>{
  const target=reviewTarget(reviewEnv)
  assert.equal(target.databaseHost,'ep-test.us-east-2.aws.neon.tech')
  assert.equal(target.clientId,'development-client')
  assert.doesNotMatch(JSON.stringify(target),/not-a-real-secret|postgresql:|:pw@/)
  assert.equal(reviewTargetConfirmed(reviewEnv),false)
  const confirmed={...reviewEnv,SKILLOR_REVIEW_CONFIRMED_TARGET:JSON.stringify(target)}
  assert.equal(reviewTargetConfirmed(confirmed),true)
  assert.equal(reviewTargetConfirmed({...confirmed,NUXT_AUTH0_CLIENT_ID:'other-client'}),false)
  assert.equal(reviewTargetConfirmed({...confirmed,CODESPACE_NAME:'other'}),false)
  assert.equal(reviewTargetConfirmed({...confirmed,DIRECT_URL:databaseEnv.DIRECT_URL.replace('/db?','/other?'),DATABASE_URL:databaseEnv.DATABASE_URL.replace('/db?','/other?')}),false)
})
test('authenticated startup checks the confirmation before session access and never requests duplicate configuration',()=>{
  const middleware=readFileSync(new URL('../../server/middleware/user-sync.ts',import.meta.url),'utf8')
  const start=readFileSync(new URL('../../engineering/review/start.sh',import.meta.url),'utf8')
  assert.match(middleware,/reviewTargetConfirmed\(process.env\)/)
  assert.ok(middleware.indexOf('reviewTargetConfirmed(process.env)') < middleware.indexOf('auth0.getSession()'))
  assert.match(start,/approved-target\.json/)
  assert.doesNotMatch(start,/read -r confirmation/)
  const runtime=readFileSync(new URL('../../engineering/review/control/runtime.sh',import.meta.url),'utf8')
  assert.match(runtime,/test -n "\$SKILLOR_REVIEW_CONFIRMED_TARGET"/)
  for(const file of ['shared/site/auth-review.ts','.env.example','engineering/review/authenticated.sh','server/middleware/user-sync.ts','.github/workflows/engineering-review-v1.yml']){
    assert.doesNotMatch(readFileSync(new URL('../../'+file,import.meta.url),'utf8'),/SKILLOR_REVIEW_CLIENT_ID|SKILLOR_REVIEW_DB_HOST/)
  }
})

test('navbar uses direct full-page Auth0 login in real authentication modes',()=>{
  const header=readFileSync(new URL('../../app/components/AppHeader.vue',import.meta.url),'utf8')
  assert.match(header,/const loginLink=computed\(\(\)=>'\/auth\/login\?'\+new URLSearchParams\(\{returnTo:safeReturnTo\(route\.fullPath\)\}\)\)/)
  assert.match(header,/<a v-else-if="!config\.public\.reviewPublicOnly" class="account-link" :href="loginLink">Sign in<\/a>/)
  assert.match(header,/<div v-if="account" class="profile-entry"/)
  assert.match(header,/<a v-if="!config\.public\.reviewPublicOnly" class="account-action" href="\/auth\/logout">Sign out<\/a>/)
  assert.match(header,/<NuxtLink v-else class="account-link" :to="\{path:'\/sign-in',query:\{returnTo:route\.fullPath\}\}">Sign in<\/NuxtLink>/)
})

test('managed launch validates a pinned target without an interactive prompt; public-only strips inherited credentials',()=>{
  const mode=readFileSync(new URL('../../engineering/review/mode.sh',import.meta.url),'utf8')
  const start=readFileSync(new URL('../../engineering/review/start.sh',import.meta.url),'utf8')
  assert.match(mode,/approved-target\.json/)
  assert.match(mode,/Approved development target mismatch/)
  assert.match(mode,/unset DATABASE_URL DIRECT_URL NUXT_AUTH0_DOMAIN/)
  assert.match(start,/refusing unapproved or dirty revision/)
  assert.match(start,/activation delegated/)
})

test('workspace resume delegates asynchronously to the exact approved shared runtime',()=>{
 const start=readFileSync(new URL('../../engineering/review/start.sh',import.meta.url),'utf8')
 const runtime=readFileSync(new URL('../../engineering/review/control/runtime.sh',import.meta.url),'utf8')
 assert.match(start,/\$state\/desired/)
 assert.match(start,/nohup setsid bash/)
 assert.doesNotMatch(start,/npm ci|npm run build|read -r confirmation/)
 assert.match(runtime,/flock -w 360/)
 assert.ok(runtime.indexOf('flock -w 360')<runtime.indexOf('bash engineering/review/build.sh'))
 assert.match(runtime,/nohup setsid bash/)
 assert.match(runtime,/lifecycle\.log/)
 assert.match(runtime,/127\.0\.0\.1:3000\/api\/v1\/health/)
})
