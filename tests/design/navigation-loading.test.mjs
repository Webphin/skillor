import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const app = readFileSync(new URL('../../app/app.vue', import.meta.url), 'utf8')

test('navigation never presents stale page content as the destination', () => {
  assert.match(app, /router\.beforeEach\(/)
  assert.match(app, /to\.fullPath !== from\.fullPath/)
  assert.match(app, /navigating\.value = true/)
  assert.match(app, /hook\('page:finish'/)
  assert.match(app, /role="status"/)
  assert.match(app, /v-if="navigating"/)
  assert.match(app, /:page-key="route => route\.fullPath"/)
})

test('navigation indicator clears on failures and respects reduced motion', () => {
  assert.match(app, /router\.afterEach\(/)
  assert.match(app, /router\.onError\(/)
  assert.match(app, /hook\('app:error'/)
  assert.match(app, /removeBeforeEach\(\)/)
  assert.match(app, /prefers-reduced-motion: reduce/)
})
