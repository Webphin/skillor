import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import gateway,{ReviewCoordinator,slotFromPath,slotTag,validMerge} from '../../engineering/review-v2/gateway.mjs';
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
test('create once, wait for health, verify exact revision, restart, remove closed specific',async()=>{
 const original=globalThis.fetch,storage=new Map(),calls=[];
 let spaces=[],statuses=[],baseSha=base,prOpen=true;
 const cs=(slot,sha,name,state='Available')=>({name,display_name:slotTag(slot,sha),state,repository:{full_name:repo},devcontainer_path:config,created_at:new Date().toISOString(),git_status:{has_uncommitted_changes:false,has_unpushed_changes:false}});
 const json=x=>Response.json(x);
 globalThis.fetch=async(url,opt)=>{
  const p=new URL(url).pathname,m=opt.method;calls.push([m,p]);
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
  const d=new ReviewCoordinator({storage:{get:async k=>storage.get(k),put:async(k,v)=>storage.set(k,v),delete:async k=>storage.delete(k)}},{GITHUB_REVIEW_TOKEN:'mock-only'});
  const open=()=>d.fetch(new Request('https://review.internal/'));
  assert.equal((await open()).status,202);assert.equal((await open()).status,202);
  assert.equal(calls.filter(([m,p])=>m==='POST'&&p.endsWith('/codespaces')).length,1);
  spaces[0].state='Available';assert.equal((await open()).status,202);
  statuses=[{context:'skillor-review-v2/review-space',state:'success',target_url:'https://review-space-3000.app.github.dev',updated_at:new Date().toISOString()}];
  const ready=await open();assert.equal(ready.status,302);assert.equal(ready.headers.get('location'),'https://review-space-3000.app.github.dev');
  spaces[0].state='Shutdown';assert.equal((await open()).status,202);assert.equal(spaces[0].state,'Starting');
  spaces.push(cs('pr-12',merge,'specific-space','Shutdown'),{...cs('pr-12',merge,'unrelated-space','Shutdown'),display_name:'my-personal-workspace'});
  prOpen=false;assert.equal((await d.fetch(new Request('https://review.internal/cleanup'))).status,200);
  assert.equal(spaces.some(c=>c.name==='specific-space'),false);assert.equal(spaces.some(c=>c.name==='unrelated-space'),true);
 }finally{globalThis.fetch=original;}
});
