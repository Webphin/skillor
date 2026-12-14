import test from 'node:test'
import assert from 'node:assert/strict'
import {isDatabaseSubject,reviewLoginOptions,assertReviewEnvironment,codespaceBaseUrl,isolatedDatabase} from '../../shared/site/auth-review.ts'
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
test('isolated Neon URLs fail closed on absent or differing endpoints, users, database or SSL',()=>{
  const base={SKILLOR_REVIEW_DB_HOST:'ep-test.us-east-2.aws.neon.tech',DIRECT_URL:'postgresql://test:pw@ep-test.us-east-2.aws.neon.tech/db?sslmode=require',DATABASE_URL:'postgresql://test:pw@ep-test-pooler.us-east-2.aws.neon.tech/db?sslmode=require'}
  assert.equal(isolatedDatabase(base),true)
  for(const override of [{SKILLOR_REVIEW_DB_HOST:''},{DIRECT_URL:base.DIRECT_URL.replace('ep-test','ep-prod')},{DATABASE_URL:base.DATABASE_URL.replace('/db?','/other?')},{DATABASE_URL:base.DATABASE_URL.replace('test:pw','other:pw')},{DATABASE_URL:base.DATABASE_URL.replace('require','disable')}])assert.equal(isolatedDatabase({...base,...override}),false)
})

test('independently verified client ID and database required for authenticated review startup',()=>{
  const env={SKILLOR_REVIEW_DB_HOST:'ep-test.us-east-2.aws.neon.tech',DIRECT_URL:'postgresql://test:pw@ep-test.us-east-2.aws.neon.tech/db?sslmode=require',DATABASE_URL:'postgresql://test:pw@ep-test-pooler.us-east-2.aws.neon.tech/db?sslmode=require',NUXT_AUTH0_DOMAIN:'skillor-us-prod.us.auth0.com',NUXT_AUTH0_CLIENT_ID:'development-client',SKILLOR_REVIEW_CLIENT_ID:'development-client',NUXT_AUTH0_CLIENT_SECRET:'not-a-real-secret',NUXT_AUTH0_SESSION_SECRET:'a'.repeat(64),CODESPACE_NAME:'sample',GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:'app.github.dev'}
  assert.equal(assertReviewEnvironment(env),'https://sample-3000.app.github.dev')
  for(const override of [{SKILLOR_REVIEW_CLIENT_ID:''},{NUXT_AUTH0_CLIENT_ID:'production-client'},{NUXT_AUTH0_DOMAIN:'other.auth0.com'},{NUXT_AUTH0_CLIENT_SECRET:''},{NUXT_AUTH0_SESSION_SECRET:'short'},{SKILLOR_REVIEW_DB_HOST:'ep-prod.us-east-2.aws.neon.tech'},{CODESPACE_NAME:''}])assert.throws(()=>assertReviewEnvironment({...env,...override}))
})
