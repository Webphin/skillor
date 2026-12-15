import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

// Exercise the real lifecycle hook, detached process, listener, readiness
// contract and failed-closed behavior, without any live secrets or database.
test('real creation hook exposes an exact-revision health response even if credentials are absent', {skip:process.platform!=='linux',timeout:60000},async()=>{
 const home=mkdtempSync(join(tmpdir(),'skillor-supervisor-'));
 const dir=join(home,'.skillor-review-v2');
 const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const env={PATH:process.env.PATH,HOME:home,USER:'node',CODESPACES:'true',GITHUB_REPOSITORY:'codewptech/skillor',CODESPACE_NAME:'test-space',GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:'app.github.dev',NUXT_AUTH0_CLIENT_ID:'stale-or-other-client'};
 let pid;
 try{
  execFileSync('bash',['engineering/review-v2/launch.sh'],{env,encoding:'utf8',timeout:45000});
  pid=Number(readFileSync(join(dir,'supervisor.pid'),'utf8'));
  assert.ok(Number.isSafeInteger(pid)&&pid>1);
  let result;
  for(let i=0;i<30;i++){
   const r=await fetch('http://127.0.0.1:3000/__skillor_review_ready',{signal:AbortSignal.timeout(1500)});
   assert.equal(r.status,200);result=await r.json();
   if(result.status==='error')break;
   await sleep(100);
  }
  assert.equal(result.revision,revision);
  assert.equal(result.client,createHash('sha256').update('3rTQc0013PNqp6nHuVR1M0DbtwhTLm8J').digest('hex').slice(0,16));
  assert.equal(result.status,'error');
  assert.equal(result.stage,'error:configuration-missing-DATABASE_URL');
  const denied=await fetch('http://127.0.0.1:3000/');
  assert.equal(denied.status,503);
  execFileSync('bash',['engineering/review-v2/launch.sh'],{env,encoding:'utf8',timeout:10000});
  assert.equal(Number(readFileSync(join(dir,'supervisor.pid'),'utf8')),pid);
 }finally{
  if(!pid)try{pid=Number(readFileSync(join(dir,'supervisor.pid'),'utf8'));}catch{}
  if(Number.isSafeInteger(pid)&&pid>1)try{process.kill(pid,'SIGTERM');}catch{}
  await sleep(1800);rmSync(home,{recursive:true,force:true});
 }
});
