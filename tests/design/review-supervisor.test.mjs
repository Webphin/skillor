import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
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
 const env={PATH:process.env.PATH,HOME:home,USER:'node',CODESPACES:'true',GITHUB_REPOSITORY:'Webphin/skillor',CODESPACE_NAME:'test-space',GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:'app.github.dev',NUXT_AUTH0_CLIENT_ID:'stale-or-other-client'};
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
  assert.equal(result.client,createHash('sha256').update('stale-or-other-client').digest('hex').slice(0,16));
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

test('the launcher accepts only the gateway repository before checking credentials', {skip:process.platform!=='linux'},()=>{
 const home=mkdtempSync(join(tmpdir(),'skillor-repository-'));
 const env={PATH:process.env.PATH,HOME:home,CODESPACES:'true',CODESPACE_NAME:'test-space',GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:'app.github.dev'};
 try{
  const stage=repository=>{
   const result=spawnSync('bash',['engineering/review-v2/launch.sh','run'],{
    env:repository===undefined?env:{...env,GITHUB_REPOSITORY:repository},encoding:'utf8',timeout:5000
   });
   assert.equal(result.status,1,result.stderr);
   return readFileSync(join(home,'.skillor-review-v2','stage'),'utf8').trim();
  };
  for(const name of ['Webphin/skillor','webphin/SKILLOR'])
   assert.equal(stage(name),'error:configuration-missing-DATABASE_URL',name);
  for(const name of [undefined,'','codewptech/skillor','another/skillor','Webphin/other'])
   assert.equal(stage(name),'error:configuration-repository',String(name));
 }finally{rmSync(home,{recursive:true,force:true});}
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

test('authentication probe checks the actual target and cookie without blocking website readiness',()=>{
 const source=readFileSync('engineering/review-v2/launch.sh','utf8');
 const block=source.match(/<<'AUTH_PROBE'\n([\s\S]*?)\nAUTH_PROBE/)?.[1];
 assert.ok(block);
 const client='synthetic-development-client';
 const origin='https://review.skillor.in';
 const url='https://skillor-us-prod.us.auth0.com/authorize?'+new URLSearchParams({client_id:client,redirect_uri:origin+'/auth/callback',connection:'Skillor-Development-Users',code_challenge:'A'.repeat(43),code_challenge_method:'S256'});
 const run=(status,location,cookie)=>{
  const program='globalThis.fetch=async (_url, options)=>{if(options.headers["x-forwarded-proto"]!=="https"||options.headers["x-forwarded-host"]!=="review.skillor.in")throw Error("missing proxy headers");return new Response(null,'+JSON.stringify({status,headers:{...(location?{location}:{}),...(cookie?{'set-cookie':cookie}:{})}})+');};\n'+block;
  return execFileSync(process.execPath,['--input-type=module','-e',program],{encoding:'utf8',env:{...process.env,NUXT_AUTH0_CLIENT_ID:client,NUXT_AUTH0_APP_BASE_URL:origin}});
 };
 assert.equal(run(503,null,null),'unavailable-http-503');
 assert.equal(run(302,url,null),'unavailable-cookie');
 assert.equal(run(302,url.replace(client,'other-client'),'txn=opaque'),'unavailable-target');
 assert.equal(run(302,url,'txn=opaque'),'ok');
 assert.ok(source.indexOf('    report ready')<source.indexOf('    monitor_authentication &'));
});

