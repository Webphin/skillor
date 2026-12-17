import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer, request } from 'node:http'
import { createApp, defineEventHandler, toNodeListener } from 'h3'
import { readD005Action } from '../../server/utils/d005-action-body.ts'
import { d005Limits } from '../../shared/site/d005-limits.ts'

test('D005 action JSON rejects malformed, non-object, unsupported and oversized inputs', async () => {
  const app = createApp()
  app.use(defineEventHandler(readD005Action))
  const server = createServer(toNodeListener(app))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  const send = (chunks, headers) => new Promise((resolve, reject) => {
    const req = request({hostname:'127.0.0.1',port,method:'POST',headers}, res => {
      const data=[]
      res.on('data', chunk=>data.push(chunk))
      res.on('end',()=>resolve({status:res.statusCode,body:JSON.parse(Buffer.concat(data).toString())}))
    })
    req.on('error',reject);for(const chunk of chunks)req.write(chunk);req.end()
  })
  try {
    const json={'content-type':'application/json'}
    const ok=await send(['{"questionId":"q","response":["1"]}'],json)
    assert.deepEqual(ok,{status:200,body:{questionId:'q',response:['1']}})
    assert.equal((await send(['[]'],json)).status,400)
    assert.equal((await send(['{'],json)).status,400)
    assert.equal((await send(['{}'],{'content-type':'text/plain'})).status,415)
    const big='x'.repeat(d005Limits.actionBytes+1)
    assert.equal((await send([big],{...json,'content-length':Buffer.byteLength(big)})).status,413)
    assert.equal((await send([big.slice(0,4096),big.slice(4096)],json)).status,413)
  } finally {await new Promise(resolve=>server.close(resolve))}
})
