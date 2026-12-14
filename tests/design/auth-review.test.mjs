import test from 'node:test'
import assert from 'node:assert/strict'
import {acceptedDevelopmentIdentity,connectionClaim,codespaceBaseUrl,isolatedDatabase} from '../../shared/site/auth-review.ts'
test('Auth0 review accepts only SDK-verified identity with exact development connection claim',()=>{
  assert.equal(acceptedDevelopmentIdentity({sub:'auth0|test',[connectionClaim]:'Skillor-Development-Users'}),true)
  for(const user of [null,{}, {sub:'auth0|test'}, {sub:'google-oauth2|test',[connectionClaim]:'Skillor-Development-Users'}, {sub:'auth0|test',[connectionClaim]:'Username-Password-Authentication'}])assert.equal(acceptedDevelopmentIdentity(user),false)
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
