import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import gateway,{ReviewCoordinator,slotFromPath,slotTag,validMerge,desiredAuthUrls,authClientFingerprint} from '../../engineering/review-v2/gateway.mjs';
const base='a'.repeat(40),head='b'.repeat(40),merge='c'.repeat(40);
const repo='codewptech/skillor',config='.devcontainer/review/devcontainer.json';
test('route grammar and exact merge ancestry',()=>{
 assert.equal(slotFromPath('/'),'combined');assert.equal(slotFromPath('/pr/123'),'pr-123');assert.equal(slotFromPath('/cleanup'),null);
 assert.equal(slotFromPath('/pr/0'),null);assert.equal(slotFromPath('/pr/123/evil'),null);
 assert.equal(slotTag('combined',base),'skrev2-combined-aaaaaaaaaaaa');
 const p={state:'open',base:{ref:'development',repo:{full_name:repo}},head:{sha:head,repo:{full_name:repo}},mergeable:true,merge_commit_sha:merge};
 assert.equal(validMerge(p,base,{sha:merge,parents:[{sha:base},{sha:head}]}),true);
 assert.equal(validMerge(p,base,{sha:merge,parents:[{sha:head},{sha:base}]}),false);
 assert.equal(validMerge({...p,head:{sha:head,repo:{full_name:'foreign/fork'}}},base,{sha:merge,parents:[{sha:base},{sha:head}]}),false);
});
test('unauthenticated gateway fails closed and never calls GitHub',async()=>{
 const r=await gateway.fetch(new Request('https://review.skillor.in/'),{});assert.equal(r.status,403);
});
test('launch and proxy syntax',()=>{
 execFileSync('bash',['-n','engineering/review-v2/launch.sh']);execFileSync(process.execPath,['--check','engineering/review-v2/serve.mjs']);
});
test('launcher rejects production database and accepts matching development endpoints',()=>{
 const source=readFileSync('engineering/review-v2/launch.sh','utf8');
 const block=source.match(/receipt="\$\(node --input-type=module <<'NODE'\n([\s\S]*?)\nNODE\n\)"/)?.[1];
 assert.ok(block);
 const host='ep-weathered-night-bifo1gns.c-5.ap-southeast-1.aws.neon.tech';
 const pooled=host.replace('.', '-pooler.');
 const env={...process.env,CODESPACE_NAME:'review-space',NUXT_AUTH0_DOMAIN:'skillor-us-prod.us.auth0.com',NUXT_AUTH0_CLIENT_ID:'mock-dev-app',NUXT_AUTH0_SESSION_SECRET:'a'.repeat(64),DIRECT_URL:'postgresql://test:dummy@'+host+'/neondb?sslmode=require',DATABASE_URL:'postgresql://test:dummy@'+pooled+'/neondb?sslmode=require'};
 const out=JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',block],{env,encoding:'utf8'}));
 assert.equal(out.databaseHost,host);
 assert.equal(out.origin,'https://review-space-3000.app.github.dev');
 assert.throws(()=>execFileSync(process.execPath,['--input-type=module','-e',block],{env:{...env,DIRECT_URL:'postgresql://test:dummy@ep-delicate-morning-bi3ejo2a.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=require'},stdio:'pipe'}));
});
test('Auth0 URL reconciliation preserves localhost, blocks wildcard, and removes only exact owned origins',()=>{
 const a='https://review-space-3000.app.github.dev',b='https://old-space-3000.app.github.dev';
 const old={callbacks:['http://localhost:3000/auth/callback',b+'/auth/callback'],allowed_logout_urls:[b,b+'/'],web_origins:[b]};
 assert.deepEqual(desiredAuthUrls(old,[a],[b]),{callbacks:['http://localhost:3000/auth/callback',a+'/auth/callback'],allowed_logout_urls:[a,a+'/'],web_origins:[a]});
 assert.throws(()=>desiredAuthUrls({callbacks:['https://*.app.github.dev/auth/callback']},[a],[]),/wildcard/);
 assert.throws(()=>desiredAuthUrls({},['https://unrelated.example'],[]),/Invalid review origin/);
});
test('create once, wait for health, verify exact revision, restart, remove closed specific',async()=>{
 const original=globalThis.fetch,storage=new Map(),calls=[];
 let spaces=[],statuses=[],baseSha=base,prOpen=true;
 const appId='mock-dev-app',clientHash=await authClientFingerprint(appId);
 let authClient={client_id:appId,app_type:'regular_web',name:'Skillor - Development',callbacks:[],allowed_logout_urls:[],web_origins:[]};
 const cs=(slot,sha,name,state='Available')=>({name,display_name:slotTag(slot,sha),state,repository:{full_name:repo},devcontainer_path:config,created_at:new Date().toISOString(),git_status:{has_uncommitted_changes:false,has_unpushed_changes:false}});
 const json=x=>Response.json(x);
 globalThis.fetch=async(url,opt)=>{
  const u=new URL(url),p=u.pathname,m=opt.method;calls.push([m,p]);
  if(u.hostname==='skillor-us-prod.us.auth0.com'){
   if(p==='/oauth/token')return json({access_token:'mock-management-token',expires_in:3600});
   if(p==='/api/v2/clients/'+appId){if(m==='PATCH')authClient={...authClient,...JSON.parse(opt.body)};return json(authClient);}
   throw Error('Unexpected Auth0 path');
  }
  if(p.endsWith('/git/ref/heads/development'))return json({object:{sha:baseSha}});
  if(p.includes('/contents/'))return json({sha:'same'});
  if(p.endsWith('/codespaces/machines'))return json({machines:[{name:'basicLinux32gb',cpus:2},{name:'standardLinux',cpus:4}]});
  if(p.endsWith('/pulls/12'))return json({state:prOpen?'open':'closed',base:{ref:'development',repo:{full_name:repo}},head:{sha:head,repo:{full_name:repo}},mergeable:true,merge_commit_sha:merge});
  if(p.endsWith('/commits/'+merge))return json({sha:merge,parents:[{sha:baseSha},{sha:head}]});
  if(p.endsWith('/status'))return json({statuses});
  if(p==='/repos/'+repo+'/codespaces'&&m==='GET')return json({codespaces:spaces});
  if(p==='/repos/'+repo+'/codespaces'&&m==='POST'){const b=JSON.parse(opt.body);assert.equal(b.ref,base);assert.equal(b.idle_timeout_minutes,5);assert.equal(b.machine,'basicLinux32gb');const c=cs('combined',base,'review-space','Queued');spaces.push(c);return json(c);}
  if(p.endsWith('/review-space/start')&&m==='POST'){spaces[0].state='Starting';return json(spaces[0]);}
  if(p==='/user/codespaces/specific-space'&&m==='DELETE'){spaces=spaces.filter(x=>x.name!=='specific-space');return new Response(null,{status:204});}
  throw Error('Unexpected '+m+' '+p);
 };
 try{
  const d=new ReviewCoordinator({storage:{get:async k=>storage.get(k),put:async(k,v)=>storage.set(k,v),delete:async k=>storage.delete(k)}},{GITHUB_REVIEW_TOKEN:'mock-only',AUTH0_REVIEW_CLIENT_ID:appId,AUTH0_MANAGEMENT_CLIENT_ID:'mock-management-app',AUTH0_MANAGEMENT_CLIENT_SECRET:'mock-not-a-secret'});
  const open=()=>d.fetch(new Request('https://review.internal/'));
  assert.equal((await open()).status,202);assert.equal((await open()).status,202);
  assert.equal(calls.filter(([m,p])=>m==='POST'&&p.endsWith('/codespaces')).length,1);
  spaces[0].state='Available';assert.equal((await open()).status,202);
  statuses=[{context:'skillor-review-v2/review-space',state:'success',description:'Auth ready; client='+clientHash,target_url:'https://review-space-3000.app.github.dev',updated_at:new Date().toISOString()}];
  const ready=await open();assert.equal(ready.status,302);assert.equal(ready.headers.get('location'),'https://review-space-3000.app.github.dev');assert.ok(authClient.callbacks.includes('https://review-space-3000.app.github.dev/auth/callback'));
  spaces[0].state='Shutdown';assert.equal((await open()).status,202);assert.equal(spaces[0].state,'Starting');
  spaces.push(cs('pr-12',merge,'specific-space','Shutdown'),{...cs('pr-12',merge,'unrelated-space','Shutdown'),display_name:'my-personal-workspace'});
  prOpen=false;assert.equal((await d.fetch(new Request('https://review.internal/cleanup'))).status,200);
  assert.equal(spaces.some(c=>c.name==='specific-space'),false);assert.equal(spaces.some(c=>c.name==='unrelated-space'),true);
 }finally{globalThis.fetch=original;}
});
