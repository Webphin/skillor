import test from 'node:test'
import assert from 'node:assert/strict'
import { syncReviewAccount, syncLegacyAccount } from '../../server/services/development-account.ts'

for (const ready of [false, true]) {
  test('review writes choose storage under revision lock: ' + (ready ? 'reconstructed' : 'legacy'), async () => {
    const calls = []
    const tx = {
      async $queryRaw(parts) {
        const sql = parts.join('')
        calls.push(sql.includes('pg_advisory_xact_lock_shared(705010)') ? 'lock' : 'detect')
        return [{ready}]
      },
      user: { async upsert() { calls.push('legacy'); return {id: 'old'} } },
      skillorAccount: { async upsert() { calls.push('new'); return {id: 'new'} } },
    }
    const db = { async $transaction(operation, options) {
      assert.equal(options.isolationLevel, 'ReadCommitted')
      return operation(tx)
    }}
    const row = await syncReviewAccount(db, {sub:'auth0|fixture'})
    assert.deepEqual(calls, ['lock', 'detect', ready ? 'new' : 'legacy'])
    assert.equal(row.id, ready ? 'new' : 'old')
  })
}

test('standard synchronization uses the unchanged legacy storage contract', async () => {
  let payload
  const db = {user: { async upsert(value) { payload = value; return {id:'old'} } }}
  assert.equal((await syncLegacyAccount(db, {sub:'auth0|fixture',name:'Fixture'})).id, 'old')
  assert.deepEqual(payload.where, {auth0Id:'auth0|fixture'})
  assert.deepEqual(payload.update, {email:null,name:'Fixture',picture:null})
})
