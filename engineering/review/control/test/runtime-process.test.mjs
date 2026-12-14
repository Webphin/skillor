import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:net';
const pause=ms=>new Promise(r=>setTimeout(r,ms));
test('real detached public-only runtime survives launch, reuses healthy revision and recovers after process exit',{timeout:120000},async()=>{
 const tmp=mkdtempSync(join(tmpdir(),'skillor-runtime-test-')),root=join(tmp,'workspace'),state=join(tmp,'state'),legacy=join(tmp,'legacy');
 mkdirSync(join(root,'engineering/review'),{recursive:true});mkdirSync(state);mkdirSync(legacy);
 const sock=createServer();await new Promise(r=>sock.listen(0,'127.0.0.1',r));const port=sock.address().port;await new Promise(r=>sock.close(r));
 const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 const env={...process.env,DATABASE_URL:'synthetic-not-a-real-secret',DIRECT_URL:'synthetic-not-a-real-secret',NUXT_AUTH0_CLIENT_SECRET:'synthetic-not-a-real-secret',SKILLOR_REVIEW_AUTH:'1'};
 const server='import http from "node:http";http.createServer((q,r)=>{r.end(JSON.stringify({ok:true,secret:Boolean(process.env.DATABASE_URL||process.env.NUXT_AUTH0_CLIENT_SECRET)}))}).listen(Number(process.env.PORT),"0.0.0.0");';
 writeFileSync(join(root,'.gitignore'),'.output/\n');
 writeFileSync(join(root,'fixture-server.mjs'),server);
 writeFileSync(join(root,'engineering/review/build.sh'),'#!/bin/bash\nset -eu\ntest -z "${DATABASE_URL:-}${DIRECT_URL:-}${NUXT_AUTH0_CLIENT_SECRET:-}"\nmkdir -p .output/server\ncp fixture-server.mjs .output/server/index.mjs\nprintf x >> .output/build-count\n'.replaceAll('\\$','$'));
 git('init','-q');git('add','.');git('-c','user.name=Test','-c','user.email=test@example.invalid','commit','-qm','fixture');
 const sha=git('rev-parse','HEAD');
 const source=readFileSync(new URL('../runtime.sh',import.meta.url),'utf8').replaceAll('/workspaces/skillor',root).replaceAll('/workspaces/.skillor-review',state).replaceAll('/tmp/skillor-review',legacy).replaceAll('3000',String(port));
 const launcher=join(tmp,'runtime.sh');writeFileSync(launcher,source);
 const launch=()=>execFileSync('bash',[launcher,sha,'public-only'],{env,encoding:'utf8',timeout:90000,stdio:['ignore','pipe','pipe']});
 const health=()=>fetch('http://127.0.0.1:'+port+'/api/v1/health').then(r=>r.json());
 let pid;
 try{
  assert.match(launch(),/REVIEW_RUNTIME_VERIFIED=/);pid=Number(readFileSync(join(state,'pid'),'utf8'));
  assert.deepEqual(await health(),{ok:true,secret:false});
  assert.match(launch(),/REVIEW_RUNTIME_VERIFIED=/);assert.equal(Number(readFileSync(join(state,'pid'),'utf8')),pid);
  assert.equal(readFileSync(join(root,'.output/build-count'),'utf8'),'x');
  process.kill(pid,'SIGTERM');for(let i=0;i<30;i++){try{await health();await pause(100)}catch{break}}
  assert.match(launch(),/REVIEW_RUNTIME_VERIFIED=/);pid=Number(readFileSync(join(state,'pid'),'utf8'));
  assert.deepEqual(await health(),{ok:true,secret:false});
  assert.equal(readFileSync(join(root,'.output/build-count'),'utf8'),'x');
 }finally{try{const current=Number(readFileSync(join(state,'pid'),'utf8'));if(current>1)process.kill(current,'SIGTERM')}catch{}rmSync(tmp,{recursive:true,force:true});}
});
