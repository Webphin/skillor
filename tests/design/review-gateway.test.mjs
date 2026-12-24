import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import gateway,{ReviewCoordinator,slotFromPath,slotTag,validMerge,slotFromHost,originForSlot,sanitizeCookie,authClientFingerprint,authorizationTargetChecks,homeDocumentChecks} from '../../engineering/review-v2/gateway.mjs';

const base='a'.repeat(40),head='b'.repeat(40),merge='c'.repeat(40);
const repo='Webphin/skillor',config='.devcontainer/review/devcontainer.json';
test('gateway repository identity is current and legacy owner is absent',()=>{
 const source=readFileSync('engineering/review-v2/gateway.mjs','utf8');
 assert.match(source,/const REPO='Webphin\/skillor'/);
 assert.doesNotMatch(source,/codewptech\/skillor/i);
});
const client='synthetic-development-client';
const permanent='https://review.skillor.in';
const issuer='https://test.cloudflareaccess.com';
const sha256=x=>crypto.subtle.digest('SHA-256',new TextEncoder().encode(x));

test('independent permanent hosts and exact merge ancestry',()=>{
 assert.equal(slotFromPath('/'),'combined');assert.equal(slotFromPath('/pr/123'),'pr-123');
 assert.equal(slotFromPath('/cleanup'),null);assert.equal(slotFromPath('/pr/0'),null);assert.equal(slotFromPath('/pr/123/evil'),null);
 assert.equal(slotFromHost('review.skillor.in'),'combined');
 assert.equal(slotFromHost('pr-123-review.skillor.in'),'pr-123');
 assert.equal(originForSlot('pr-123'),'https://pr-123-review.skillor.in');
 for(const host of ['skillor.in','www.skillor.in','pr-0-review.skillor.in','pr-1-review.skillor.in.evil.test','other-review.skillor.in'])assert.equal(slotFromHost(host),null);
 assert.throws(()=>originForSlot('https://evil.test'));
 assert.equal(slotTag('combined',base),'skrev2-combined-aaaaaaaaaaaa');
 const p={state:'open',base:{ref:'development',repo:{full_name:repo}},head:{sha:head,repo:{full_name:repo}},mergeable:true,merge_commit_sha:merge};
 assert.equal(validMerge(p,base,{sha:merge,parents:[{sha:base},{sha:head}]}),true);
 assert.equal(validMerge(p,base,{sha:merge,parents:[{sha:head},{sha:base}]}),false);
 assert.equal(validMerge({...p,head:{sha:head,repo:{full_name:'foreign/fork'}}},base,{sha:merge,parents:[{sha:base},{sha:head}]}),false);
});
test('gateway denies unauthenticated and unrelated hosts',async()=>{
 assert.equal((await gateway.fetch(new Request(permanent+'/'),{})).status,403);
 assert.equal((await gateway.fetch(new Request('https://www.skillor.in/'),{})).status,403);
});
test('native verified Access identity never trusts a caller-provided identity header',async()=>{
 const env={OWNER_EMAIL:'owner@example.test'};
 const req=new Request(permanent+'/',{headers:{'cf-access-authenticated-user-email':'owner@example.test'}});
 assert.equal((await gateway.fetch(req,env)).status,403);
 assert.equal((await gateway.fetch(req,env,{access:{getIdentity:async()=>({email:'different@example.test'})}})).status,403);
 assert.equal((await gateway.fetch(req,env,{access:{getIdentity:async()=>null}})).status,403);
 const accepted=await gateway.fetch(new Request(permanent+'/pr/12'),env,{access:{getIdentity:async()=>({email:'owner@example.test'})}});
 assert.equal(accepted.status,303);
 assert.equal(accepted.headers.get('location'),'https://pr-12-review.skillor.in/');
});
test('launch and proxy syntax and host-only cookie isolation',()=>{
 execFileSync('bash',['-n','engineering/review-v2/launch.sh']);
 execFileSync(process.execPath,['--check','engineering/review-v2/serve.mjs']);
 assert.equal(sanitizeCookie('CF_Authorization=private; Path=/'),null);
 assert.equal(sanitizeCookie('session=abc; Path=/; Domain=.skillor.in; HttpOnly'),'session=abc; Path=/; HttpOnly; Secure');
 assert.equal(sanitizeCookie('session=abc; Path=/; Secure; HttpOnly'),'session=abc; Path=/; Secure; HttpOnly');
});
test('launcher accepts only the isolated development database and Auth0 application',()=>{
 const source=readFileSync('engineering/review-v2/launch.sh','utf8');
 const block=source.match(/receipt="\$\(node --input-type=module <<'NODE'\n([\s\S]*?)\nNODE\n\)"/)?.[1];
 assert.ok(block);
 const host='ep-weathered-night-bifo1gns.c-5.ap-southeast-1.aws.neon.tech',pooled=host.replace('.', '-pooler.');
 const env={...process.env,CODESPACE_NAME:'review-space',NUXT_AUTH0_DOMAIN:'skillor-us-prod.us.auth0.com',NUXT_AUTH0_CLIENT_ID:client,NUXT_AUTH0_SESSION_SECRET:'a'.repeat(64),DIRECT_URL:'postgresql://test:dummy@'+host+'/neondb?sslmode=require',DATABASE_URL:'postgresql://test:dummy@'+pooled+'/neondb?sslmode=require'};
 const out=JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',block],{env,encoding:'utf8'}));
 assert.equal(out.databaseHost,host);assert.equal(out.origin,permanent);assert.equal(out.clientId,client);
 const run=overrides=>execFileSync(process.execPath,['--input-type=module','-e',block],{env:{...env,...overrides},stdio:'pipe'});
 assert.equal(run({DIRECT_URL:'postgresql://test:dummy@ep-delicate-morning-bi3ejo2a.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=require'}).toString(),'REJECT:database-host');
 assert.equal(run({NUXT_AUTH0_CLIENT_ID:'invalid client id'}).toString(),'REJECT:auth0-client');
 assert.equal(JSON.parse(run({NUXT_AUTH0_CLIENT_ID:'rotated-development-client'})).clientId,'rotated-development-client');
 assert.equal(run({NUXT_AUTH0_CLIENT_ID:''}).toString(),'REJECT:auth0-client');
 assert.ok(source.includes('SKILLOR_REVIEW_ORIGIN=$permanent_origin'));
 assert.ok(source.includes('synthetic-build-not-a-secret'));
});

test('private lifecycle, revision-bound OAuth relay, cookie isolation, and cleanup',async()=>{
 const original=globalThis.fetch,storage=new Map(),calls=[];
 let spaces=[],baseSha=base,prOpen=true,portAuthorized=true,phase='dependencies',gatewayStateMode=false,envelopeMode=false,providerAccepted=true,databaseHealth='ok';
 let clientHash=await authClientFingerprint(client),loginClient=client;
 let inventoryFailure=null,prHidden=false;
 const cs=(slot,sha,name,state='Available')=>({name,display_name:slotTag(slot,sha),state,repository:{full_name:repo},devcontainer_path:config,created_at:new Date().toISOString(),git_status:{has_uncommitted_changes:false,has_unpushed_changes:false}});
 const json=x=>Response.json(x);
 const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const jwk=await crypto.subtle.exportKey('jwk',pair.publicKey);jwk.kid='test';
 const b64=x=>Buffer.from(x).toString('base64url');
 const makeToken=async aud=>{
  const h=b64(JSON.stringify({alg:'RS256',kid:'test'})),p=b64(JSON.stringify({iss:issuer,aud:[aud],email:'owner@example.test',exp:Math.floor(Date.now()/1000)+300}));
  const sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(h+'.'+p));
  return h+'.'+p+'.'+b64(sig);
 };
 const authCombined=await makeToken('combined-aud'),authSpecific=await makeToken('specific-aud');
 const state='test-state-with-unique-random-value';
 const authUrl=new URL('https://skillor-us-prod.us.auth0.com/authorize');
 for(const [k,v] of Object.entries({client_id:client,redirect_uri:permanent+'/auth/callback',connection:'Skillor-Development-Users',state,code_challenge:'A'.repeat(43),code_challenge_method:'S256'}))authUrl.searchParams.set(k,v);
 globalThis.fetch=async(url,opt={})=>{
  const u=new URL(url),p=u.pathname,m=opt.method||'GET';calls.push([m,u.hostname,p]);
  if(u.origin==='https://skillor-us-prod.us.auth0.com'&&p==='/authorize'){assert.equal(new Headers(opt.headers).has('X-Github-Token'),false);assert.equal(new Headers(opt.headers).has('cookie'),false);return providerAccepted?new Response(null,{status:302,headers:{location:'https://skillor-us-prod.us.auth0.com/u/login?state=provider-test'}}):new Response('provider error',{status:400});}
  if(u.origin===issuer&&p==='/cdn-cgi/access/certs')return json({keys:[jwk]});
  if(u.hostname.endsWith('.app.github.dev')){
   assert.equal(new Headers(opt.headers).get('X-Github-Token'),'mock-only');
   assert.equal(opt.redirect,'manual');
   if(!portAuthorized)return new Response('Private port forbidden',{status:403});
   const c=spaces.find(x=>u.hostname===x.name+'-3000.app.github.dev');assert.ok(c);
   if(p==='/__skillor_review_ready')return json({status:phase==='ready'?'ok':phase.startsWith('error:')?'error':'starting',stage:phase,client:clientHash,database:databaseHealth,authentication:'ok',revision:c.display_name.includes('combined')?baseSha:merge});
   assert.equal(new Headers(opt.headers).has('cf-access-jwt-assertion'),false);
   assert.ok(!new Headers(opt.headers).get('cookie')?.includes('CF_Authorization'));
   if(p==='/auth/login'){
    const dst=new URL(authUrl);dst.searchParams.set('client_id',loginClient);if(gatewayStateMode)dst.searchParams.delete('state');
    const cookie='tx=opaque; Path=/; HttpOnly; SameSite=Lax; Domain=.skillor.in';
    if(envelopeMode){assert.equal(new Headers(opt.headers).get('X-Skillor-Review-Auth-Envelope'),'1');return Response.json({status:302,location:dst.href,cookies:[cookie]},{headers:{'content-type':'application/vnd.skillor.review-auth+json'}});}
    return new Response(null,{status:302,headers:{location:dst.href,'set-cookie':cookie}});
   }
   if(p==='/auth/callback'){
    assert.equal(u.searchParams.has('state'),!gatewayStateMode);
    assert.ok(!new Headers(opt.headers).get('cookie')?.includes('__Host-skillor-review-oauth'));
    return new Response(null,{status:302,headers:{location:permanent+'/courses','set-cookie':'session=opaque; Path=/; Secure; HttpOnly'}});
   }
   if(p==='/auth/logout')return new Response(null,{status:302,headers:{location:'https://skillor-us-prod.us.auth0.com/oidc/logout?client_id='+client+'&post_logout_redirect_uri='+encodeURIComponent(permanent),'set-cookie':'session=; Path=/; Max-Age=0'}});
   const accept=new Headers(opt.headers).get('accept');
   if(p==='/api/echo'||p==='/_nuxt/asset.js'||m==='POST')return new Response(accept);
   if(p==='/'||p==='/learn'){
    // The forwarding service can report 200 for its own HTML page.
    const html=accept==='application/json'?'<div id="__nuxt">Skillor</div>':'<p>GitHub Codespaces</p>';
    return new Response('<!doctype html><html>'+html+'</html>',{status:200,headers:{'content-type':'text/html'}});
   }
   return new Response('application '+c.name,{status:200});
  }
  assert.equal(u.hostname,'api.github.com');
  if(p.endsWith('/git/ref/heads/development'))return json({object:{sha:baseSha}});
  if(p.includes('/contents/'))return json({sha:'same'});
  if(p.endsWith('/codespaces/machines'))return json({machines:[{name:'basicLinux32gb',cpus:2},{name:'standardLinux',cpus:4}]});
  if(p.endsWith('/pulls/12')&&prHidden)return new Response(null,{status:404});
  if(p.endsWith('/pulls/12'))return json({state:prOpen?'open':'closed',base:{ref:'development',repo:{full_name:repo}},head:{sha:head,repo:{full_name:repo}},mergeable:true,merge_commit_sha:merge});
  if(p.endsWith('/commits/'+merge))return json({sha:merge,parents:[{sha:baseSha},{sha:head}]});
  if(p==='/repos/'+repo+'/codespaces'&&m==='GET')return inventoryFailure??json({codespaces:spaces});
  if(p==='/repos/'+repo+'/codespaces'&&m==='POST'){
   const b=JSON.parse(opt.body);assert.equal(b.ref,base);assert.equal(b.idle_timeout_minutes,30);assert.equal(b.machine,'basicLinux32gb');
   const c=cs('combined',base,'review-space','Queued');spaces.push(c);return json(c);
  }
  if(p.endsWith('/review-space/start')&&m==='POST'){spaces[0].state='Starting';return json(spaces[0]);}
  if(p.endsWith('/review-space/stop')&&m==='POST'){spaces[0].state='ShuttingDown';return json(spaces[0]);}
  if(p==='/user/codespaces/specific-space'&&m==='DELETE'){spaces=spaces.filter(x=>x.name!=='specific-space');return new Response(null,{status:204});}
  throw Error('Unexpected '+m+' '+u.hostname+p);
 };
 try{
  const env={GITHUB_REVIEW_TOKEN:'mock-only',ACCESS_AUD:'combined-aud',ACCESS_SPECIFIC_AUD:'specific-aud',ACCESS_ISSUER:issuer,OWNER_EMAIL:'owner@example.test'};
  const d=new ReviewCoordinator({storage:{get:async k=>storage.get(k),put:async(k,v)=>storage.set(k,v),delete:async k=>storage.delete(k),list:async({prefix})=>new Map([...storage].filter(([k])=>k.startsWith(prefix)))}},env);
  env.COORDINATOR={idFromName:x=>x,get:()=>({fetch:(url,init)=>d.fetch(new Request(url,init))})};
  const open=()=>d.fetch(new Request('https://review.internal/open/combined?fresh=1'));
  const browse=(url,token=authCombined,more={})=>gateway.fetch(new Request(url,{headers:{'cf-access-jwt-assertion':token,accept:'text/html',cookie:'CF_Authorization=private; tx=opaque',...more}}),env);
  for(const [message,expected] of [
   ['Resource not accessible by personal access token',/personal access token.*Webphin\/skillor/],
   ['API rate limit exceeded',/rate limit reached/],
   ['SAML enforcement',/organization sign-in/],
   ['Forbidden',/denied Codespaces access/]
  ]){
   inventoryFailure=Response.json({message:message+' private-detail'},{status:403});
   const denied=await open(),html=await denied.text();
   assert.equal(denied.status,503);assert.match(html,expected);assert.doesNotMatch(html,/private-detail/);
   assert.ok(calls.every(([method])=>method==='GET'));
  }
  inventoryFailure=null;
  assert.equal((await open()).status,202);assert.equal((await open()).status,202);
  assert.equal(calls.filter(([m,h,p])=>m==='POST'&&p.endsWith('/codespaces')).length,1);
  spaces[0].state='Available';assert.equal((await open()).status,202);
  phase='error:configuration';assert.equal((await open()).status,503);
  phase='build';portAuthorized=false;assert.equal((await open()).status,202);
  portAuthorized=true;phase='ready';
  const savedFingerprint=clientHash;clientHash='';const missing=await open();assert.equal(missing.status,503);assert.match(await missing.text(),/private supervisor did not confirm/);assert.equal(storage.has('route:combined'),false);
  clientHash=savedFingerprint;const ready=await open();assert.equal(ready.status,200);assert.equal((await ready.json()).sha,base);
  env.REVIEW_SMOKE_REVISION=base;env.REVIEW_SMOKE_EXPIRES=String(Date.now()+600000);
  const smoke=()=>d.fetch(new Request('https://review.internal/smoke',{method:'POST'}));
  const beforeSmoke=calls.length;
  const sm=await (await smoke()).json();assert.equal(sm.status,200);assert.equal(sm.done,true);
  assert.equal(calls.slice(beforeSmoke).filter(([,host,path])=>host.endsWith('.app.github.dev')&&path==='/').length,1);
  const before=calls.length;assert.equal((await (await smoke()).json()).done,true);assert.equal(calls.length,before);
  env.REVIEW_SMOKE_EXPIRES=String(Date.now()+601000);
  assert.equal((await (await smoke()).json()).status,200);
  assert.ok(calls.length>before);
  providerAccepted=false;env.REVIEW_SMOKE_EXPIRES=String(Date.now()+602000);const authFailure=await (await smoke()).json();assert.equal(authFailure.status,503);assert.equal(authFailure.done,false);providerAccepted=true;
  databaseHealth='unavailable';env.REVIEW_SMOKE_EXPIRES=String(Date.now()+603000);const dbFailure=await (await smoke()).json();assert.equal(dbFailure.status,503);assert.equal(dbFailure.done,false);databaseHealth='ok';
  env.REVIEW_SMOKE_REVISION=head;assert.equal((await (await smoke()).json()).status,409);
  env.REVIEW_SMOKE_EXPIRES=String(Date.now()-1000);assert.equal((await (await smoke()).json()).enabled,false);
  const combined=await browse(permanent+'/');assert.equal(combined.status,200);assert.equal(await combined.text(),'<!doctype html><html><div id="__nuxt">Skillor</div></html>');assert.equal(combined.headers.get('x-skillor-review-revision'),base);
  const alias=await browse(permanent+'/pr/12');assert.equal(alias.status,303);assert.equal(alias.headers.get('location'),'https://pr-12-review.skillor.in/');
  spaces.push(cs('pr-12',merge,'specific-space'),{...cs('pr-12',merge,'unrelated-space','Shutdown'),display_name:'my-personal-workspace'});
  const specific='https://pr-12-review.skillor.in';
  assert.equal((await browse(specific+'/',authCombined)).status,403);
  const website=await browse(specific+'/',authSpecific);assert.equal(website.status,200);assert.equal(await website.text(),'<!doctype html><html><div id="__nuxt">Skillor</div></html>');
  const navigation={accept:'text/html,application/xhtml+xml,*/*;q=0.8','sec-fetch-dest':'document'};
  const deepLink=await browse(specific+'/learn',authSpecific,navigation);
  assert.match(await deepLink.text(),/id="__nuxt"/);
  assert.equal(deepLink.headers.get('content-type'),'text/html');
  assert.equal(await (await browse(specific+'/api/echo',authSpecific,navigation)).text(),navigation.accept);
  assert.equal(await (await browse(specific+'/_nuxt/asset.js',authSpecific,{accept:'*/*'})).text(),'*/*');
  const posted=await gateway.fetch(new Request(specific+'/learn',{method:'POST',headers:{'cf-access-jwt-assertion':authSpecific,accept:'text/html'}}),env);
  assert.equal(await posted.text(),'text/html');
  loginClient='unapproved-client';assert.equal((await browse(specific+'/auth/login',authSpecific)).status,503);loginClient=client;
  const login=await browse(specific+'/auth/login',authSpecific);assert.equal(login.status,302);assert.equal(login.headers.get('location'),authUrl.href);assert.ok(!login.headers.get('set-cookie').includes('Domain='));
  const query='?code=not-a-real-code&state='+state;
  const relay=await browse(permanent+'/auth/callback'+query);assert.equal(relay.status,303);assert.equal(relay.headers.get('location'),specific+'/auth/callback'+query);
  const binding=login.headers.getSetCookie().find(v=>v.startsWith('__Host-skillor-review-oauth=')).split(';')[0];
  assert.equal((await browse(specific+'/auth/callback'+query,authSpecific)).status,400);
  assert.equal((await browse(specific+'/auth/callback'+query,authSpecific,{cookie:'tx=opaque; __Host-skillor-review-oauth='+'0'.repeat(64)})).status,400);
  clientHash=await authClientFingerprint('rotated-development-client');assert.equal((await browse(specific+'/auth/callback'+query,authSpecific,{cookie:'tx=opaque; '+binding})).status,409);clientHash=await authClientFingerprint(client);
  const complete=await browse(specific+'/auth/callback'+query,authSpecific,{cookie:'tx=opaque; '+binding});assert.equal(complete.status,302);assert.equal(complete.headers.get('location'),specific+'/courses');
  assert.equal((await browse(specific+'/auth/callback'+query,authSpecific,{cookie:'tx=opaque; '+binding})).status,400);
  gatewayStateMode=true;envelopeMode=true;
  const pkceLogin=await browse(specific+'/auth/login',authSpecific);assert.equal(pkceLogin.status,302);
  const pkceLocation=new URL(pkceLogin.headers.get('location'));assert.match(pkceLocation.searchParams.get('state'),/^[a-f0-9]{64}$/);
  const pkceBinding=pkceLogin.headers.getSetCookie().find(v=>v.startsWith('__Host-skillor-review-oauth=')).split(';')[0];
  const pkceQuery='?code=not-a-real-code&state='+pkceLocation.searchParams.get('state');
  const pkceRelay=await browse(permanent+'/auth/callback'+pkceQuery);assert.equal(pkceRelay.status,303);
  const pkceComplete=await browse(specific+'/auth/callback'+pkceQuery,authSpecific,{cookie:'tx=opaque; '+pkceBinding});assert.equal(pkceComplete.status,302);assert.equal(pkceComplete.headers.get('location'),specific+'/courses');
  assert.ok(pkceComplete.headers.getSetCookie().some(v=>v.startsWith('__Host-skillor-review-oauth=;')&&v.includes('Max-Age=0')));
  gatewayStateMode=false;envelopeMode=false;
  const logout=await browse(specific+'/auth/logout',authSpecific);assert.equal(logout.status,302);
  assert.equal(logout.headers.get('location'),'https://skillor-us-prod.us.auth0.com/oidc/logout?client_id='+client+'&post_logout_redirect_uri='+encodeURIComponent(permanent));
  assert.equal(new URL(logout.headers.get('location')).searchParams.get('post_logout_redirect_uri'),permanent);
  assert.equal(new URL(logout.headers.get('location')).searchParams.has('state'),false);
  assert.equal([...storage.keys()].some(k=>k.startsWith('oauth:logout:')),false);
  storage.set('activity:combined',{name:'review-space',at:Date.now()-360000});
  assert.equal((await d.fetch(new Request('https://review.internal/cleanup'))).status,200);
  assert.equal(spaces[0].state,'ShuttingDown');
  const stopping=await open();assert.equal(stopping.status,202);assert.match(await stopping.text(),/restart automatically/);
  assert.equal(storage.get('resume:combined').sha,base);
  assert.equal(calls.filter(([m,h,p])=>m==='POST'&&p.endsWith('/start')).length,0);
  await d.fetch(new Request('https://review.internal/cleanup'));assert.equal(spaces[0].state,'ShuttingDown');
  spaces[0].state='Shutdown';
  await d.fetch(new Request('https://review.internal/cleanup'));assert.equal(spaces[0].state,'Starting');
  assert.equal(storage.has('resume:combined'),false);
  await d.fetch(new Request('https://review.internal/cleanup'));assert.equal(calls.filter(([m,h,p])=>m==='POST'&&p.endsWith('/start')).length,1);
  spaces[0].state='Shutdown';storage.set('resume:combined',{name:'review-space',sha:base,at:Date.now()-360000});
  await d.fetch(new Request('https://review.internal/cleanup'));assert.equal(spaces[0].state,'Shutdown');
  assert.equal(storage.has('resume:combined'),false);
  prHidden=true;
  assert.equal((await d.fetch(new Request('https://review.internal/cleanup'))).status,200);
  const specificSpace=spaces.find(c=>c.name==='specific-space');
  assert.ok(specificSpace);
  prHidden=false;prOpen=false;
  specificSpace.git_status.has_unpushed_changes=true;
  assert.equal((await d.fetch(new Request('https://review.internal/cleanup'))).status,200);
  assert.ok(spaces.includes(specificSpace));
  specificSpace.git_status.has_unpushed_changes=false;
  assert.equal((await d.fetch(new Request('https://review.internal/cleanup'))).status,200);
  assert.equal(spaces.some(c=>c.name==='specific-space'),false);assert.equal(spaces.some(c=>c.name==='unrelated-space'),true);
 }finally{globalThis.fetch=original;}
});

test('SDK diagnostic identifies mismatches without returning redirect values',async()=>{
 const fingerprint=await authClientFingerprint(client);
 const checked=new URL('https://skillor-us-prod.us.auth0.com/authorize');
 for(const [k,v] of Object.entries({client_id:client,redirect_uri:permanent+'/auth/callback',connection:'Skillor-Development-Users',state:'private-state',code_challenge:'A'.repeat(43),code_challenge_method:'S256'}))checked.searchParams.set(k,v)
 assert.equal(await authorizationTargetChecks(checked.href,302,true,fingerprint),'ok')
 checked.searchParams.append('client_id','other-client');assert.match(await authorizationTargetChecks(checked.href,302,true,fingerprint),/client-mismatch/);checked.searchParams.delete('client_id');checked.searchParams.set('client_id',client);
 checked.searchParams.delete('state');assert.equal(await authorizationTargetChecks(checked.href,302,true,fingerprint),'ok')
 checked.searchParams.delete('code_challenge');assert.equal(await authorizationTargetChecks(checked.href,302,true,fingerprint),'pkce-missing');checked.searchParams.set('code_challenge','A'.repeat(43))
 checked.searchParams.set('redirect_uri','https://elsewhere.example/private-path');checked.searchParams.delete('connection');
 assert.equal(await authorizationTargetChecks(checked.href,302,true,fingerprint),'callback-origin,callback-path,connection-missing')
 assert.doesNotMatch(await authorizationTargetChecks(checked.href,302,true,fingerprint),/private-state|elsewhere|private-path/)
 assert.equal(await authorizationTargetChecks(null,503,false,fingerprint),'http-503,location-missing')
})


test('home document verifies real app markers and rejects loading and forwarding pages',()=>{
 assert.equal(homeDocumentChecks(200,'text/html','<!doctype html><html><body><div id="__nuxt">Skillor</div></body></html>').verified,true)
 assert.equal(homeDocumentChecks(200,'text/html','<html><p>SKILLOR / PRIVATE REVIEW</p>Preparing review</html>').verified,false)
 assert.equal(homeDocumentChecks(200,'text/html','<html><p>GitHub Codespaces</p>Sign in to GitHub</html>').verified,false)
 assert.equal(homeDocumentChecks(200,'text/html','<!doctype html><html><div id="__nuxt">Skillor</div><p>Sign in to GitHub Codespaces to open this port</p></html>').verified,false)
 assert.equal(homeDocumentChecks(200,'application/json','<!doctype html><html><div id="__nuxt">Skillor</div></html>').verified,false)
 assert.equal(homeDocumentChecks(200,'application/json','<html><div id="__nuxt">Skillor</div></html>').verified,false)
 assert.equal(homeDocumentChecks(503,'text/html','<html><div id="__nuxt">Skillor</div></html>').verified,false)
})
