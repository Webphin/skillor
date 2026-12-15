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

test('database dependency can recover without changing application readiness',()=>{
 const source=readFileSync('engineering/review-v2/launch.sh','utf8');
 const block=source.match(/# BEGIN DATABASE MONITOR\n([\s\S]*?)\n# END DATABASE MONITOR/)?.[1];
 assert.ok(block);
 const home=mkdtempSync(join(tmpdir(),'skillor-db-probe-'));
 try{
  const program=block+'\n'+[
   'curl() { return 22; }',
   'probe_database',
   'test "$(cat "$state/database")" = unavailable',
   'curl() { printf \'%s\' \'{"status":"unavailable"}\'; }',
   'probe_database',
   'test "$(cat "$state/database")" = unavailable',
   'curl() { printf \'%s\' \'{"status":"ready","items":[]}\'; }',
   'probe_database',
   'test "$(cat "$state/database")" = ok'
  ].join('\n');
  execFileSync('bash',['-e','-c',program],{env:{PATH:process.env.PATH,state:home}});
  assert.ok(source.indexOf('    report ready')<source.indexOf('    monitor_database &'));
  assert.ok(!source.includes('Development database/application health check failed"; exit 1'));
 }finally{rmSync(home,{recursive:true,force:true});}
});

test('authentication probe failure is nonfatal and auth routes fail closed',()=>{
 const launch=readFileSync('engineering/review-v2/launch.sh','utf8');
 const supervisor=readFileSync('engineering/review-v2/serve.mjs','utf8');
 assert.ok(launch.indexOf('    report ready')<launch.indexOf('    monitor_authentication &'));
 assert.match(launch,/authentication_status unavailable/);
 assert.match(launch,/x-forwarded-proto':'https'/);
 assert.match(supervisor,/authenticationStatus\(\)!=='ok'/);
 assert.match(supervisor,/Sign-in is temporarily unavailable/);
 const source=launch.match(/# BEGIN AUTHENTICATION MONITOR\n([\s\S]*?)\n# END AUTHENTICATION MONITOR/)?.[1];
 assert.ok(source);
 const home=mkdtempSync(join(tmpdir(),'skillor-auth-probe-'));
 try{
  const program=source+'\n'+[
   'clean=(false)',
   'probe_authentication',
   'test "$(cat "$state/authentication")" = unavailable',
   'clean=(true)',
   'probe_authentication',
   'test "$(cat "$state/authentication")" = ok'
  ].join('\n');
  execFileSync('bash',['-e','-c',program],{env:{PATH:process.env.PATH,state:home}});
 }finally{rmSync(home,{recursive:true,force:true});}
});
