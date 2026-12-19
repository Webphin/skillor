const REPO='Webphin/skillor';
const ROOT='/repos/'+REPO;
const CONFIG='.devcontainer/review/devcontainer.json';
const PREFIX='skrev2-';
const BOOTSTRAP=[CONFIG,'engineering/review-v2/launch.sh','engineering/review-v2/serve.mjs','engineering/review-v2/permanent-contract.json'];
const SHA=/^[0-9a-f]{40}$/;
const NAME=/^[a-z0-9-]{1,128}$/;
const TAG=/^skrev2-(combined|pr-[1-9][0-9]{0,8})-([a-f0-9]{12})$/;
const headers={'cache-control':'no-store','x-robots-tag':'noindex, nofollow','referrer-policy':'no-referrer','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"};
function page(title,description,status=200,retry=false){
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 return new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+(retry?'<meta http-equiv="refresh" content="12">':'')+'<title>Skillor review</title><style>body{font:16px system-ui;color:#142c42;background:#f6f8fb;margin:0;display:grid;min-height:100vh;place-items:center}main{max-width:560px;padding:32px;margin:16px;background:white;border:1px solid #dce4ec;border-radius:12px}h1{font-size:24px}p{line-height:1.6}small{color:#526678}</style></head><body><main><small>SKILLOR / PRIVATE REVIEW</small><h1>'+esc(title)+'</h1><p>'+esc(description)+'</p>'+(retry?'<p><small>Checking automatically. No terminal commands are required.</small></p>':'')+'</main></body></html>',{status,headers:{...headers,'content-type':'text/html; charset=utf-8'}});
}
class ReviewError extends Error{constructor(message,status=503){super(message);this.status=status}}
export function slotFromPath(path){if(path==='/')return 'combined';const m=/^\/pr\/([1-9][0-9]{0,8})\/?$/.exec(path);return m?'pr-'+m[1]:null;}
export function slotTag(slot,sha){if(!SHA.test(sha))throw Error('Invalid revision');return PREFIX+slot+'-'+sha.slice(0,12);}
export function validMerge(p,base,commit){return p.state==='open'&&p.base?.ref==='development'&&p.base?.repo?.full_name===REPO&&p.head?.repo?.full_name===REPO&&p.mergeable===true&&SHA.test(p.head.sha)&&SHA.test(p.merge_commit_sha)&&commit.sha===p.merge_commit_sha&&commit.parents?.length===2&&commit.parents[0].sha===base&&commit.parents[1].sha===p.head.sha;}

// One exact Auth0 callback origin for all independently addressed review environments.
const AUTH0_ORIGIN='https://skillor-us-prod.us.auth0.com';
const FIXED_ORIGIN='https://review.skillor.in';
// Application credentials live only in Codespaces. The gateway accepts the public
// client fingerprint from the exact-revision trusted private supervisor, never
// from a request, application HTML, or an independently duplicated Worker value.
const CLIENT_ID=/^[A-Za-z0-9_-]{8,128}$/;
const CLIENT_FINGERPRINT=/^[a-f0-9]{16}$/;
const SLOT=/^(?:combined|pr-[1-9][0-9]{0,8})$/;
const OAUTH_TTL=15*60*1000;
const OAUTH_COOKIE='__Host-skillor-review-oauth';
const ENVELOPE_TYPE='application/vnd.skillor.review-auth+json';
const OAUTH_NONCE=/^[a-f0-9]{64}$/;
function randomNonce(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');}
async function nonceDigest(nonce){if(!OAUTH_NONCE.test(nonce||''))throw new ReviewError('Authentication browser binding is missing. Start sign-in again.',400);return (await oauthKey('login',nonce)).slice(12);}
function browserNonce(req){return (req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(OAUTH_COOKIE+'='))?.slice(OAUTH_COOKIE.length+1);}
function oauthCookie(value,maxAge=900){return OAUTH_COOKIE+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+maxAge;}
function pkceValid(q){return q.get('code_challenge_method')==='S256'&&/^[A-Za-z0-9_-]{43}$/.test(q.get('code_challenge')||'');}
const ROUTE_TTL=15000;
export function slotFromHost(host){
 if(host==='review.skillor.in')return 'combined';
 const match=/^pr-([1-9][0-9]{0,8})-review\.skillor\.in$/.exec(host);
 return match?'pr-'+match[1]:null;
}
export function originForSlot(slot){
 if(!SLOT.test(slot))throw new ReviewError('Invalid review environment.',404);
 return slot==='combined'?FIXED_ORIGIN:'https://'+slot+'-review.skillor.in';
}
export async function authClientFingerprint(id){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id));
 return Array.from(new Uint8Array(bytes)).map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,16);
}
async function matchesClient(q,fingerprint){
 const ids=q.getAll('client_id');
 return CLIENT_FINGERPRINT.test(fingerprint||'')&&ids.length===1&&CLIENT_ID.test(ids[0])&&await authClientFingerprint(ids[0])===fingerprint;
}
async function oauthKey(kind,state){
 if(kind!=='login'||typeof state!=='string'||state.length<16||state.length>2048||!/^[-A-Za-z0-9_.~+/=]+$/.test(state))throw new ReviewError('Invalid or missing authentication state.',400);
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(state));
 return 'oauth:'+kind+':'+Array.from(new Uint8Array(bytes)).map(x=>x.toString(16).padStart(2,'0')).join('');
}
function redirectTo(location,status=303){
 return new Response(null,{status,headers:{...headers,location}});
}
function json(value,status=200){return Response.json(value,{status,headers:{'cache-control':'no-store'}});}
function privateUrl(name,path='/'){
 if(!NAME.test(name))throw new ReviewError('Invalid Codespace name.');
 if(typeof path!=='string'||!path.startsWith('/'))throw new ReviewError('Invalid private origin path.',400);
 const host=name+'-3000.app.github.dev',url=new URL('https://'+host+path);
 if(url.hostname!==host||url.protocol!=='https:'||url.port||url.username||url.password)throw new ReviewError('Invalid private origin URL.',400);
 return url;
}
const IDLE_MS=5*60*1000;
const BOOT_LIMIT_MS=20*60*1000;
const RESUME_TTL_MS=5*60*1000;
const BUILD_STAGES=/^(?:configuration(?:-(?:codespaces|repository|forwarding|missing-(?:DATABASE_URL|DIRECT_URL|NUXT_AUTH0_DOMAIN|NUXT_AUTH0_CLIENT_ID|NUXT_AUTH0_CLIENT_SECRET|NUXT_AUTH0_SESSION_SECRET)|auth0-domain|auth0-client|session-secret|database-url|database-host|database-name|database-role|database-tls))?|dependencies|build|application|database|authentication|ready|error:(?:configuration(?:-(?:codespaces|repository|forwarding|missing-(?:DATABASE_URL|DIRECT_URL|NUXT_AUTH0_DOMAIN|NUXT_AUTH0_CLIENT_ID|NUXT_AUTH0_CLIENT_SECRET|NUXT_AUTH0_SESSION_SECRET)|auth0-domain|auth0-client|session-secret|database-url|database-host|database-name|database-role|database-tls))?|dependencies|build|application|database|authentication|ready))$/;
async function probePrivatePort(env,name,sha){
 const url=privateUrl(name,'/__skillor_review_ready');
 let r;
 try{
  r=await fetch(url,{headers:{'X-Github-Token':env.GITHUB_REVIEW_TOKEN,accept:'application/json'},redirect:'manual',signal:AbortSignal.timeout(8000),cache:'no-store'});
 }catch(e){const kind=networkKind(e);console.warn('Review port probe',name,'network',kind);return {status:'unreachable',detail:kind};}
 console.info('Review port probe',name,'HTTP',r.status);
 if([401,403].includes(r.status)||r.status>=300&&r.status<400)return {status:'denied',detail:'HTTP '+r.status};
 if(!r.ok)return {status:'unreachable',detail:'HTTP '+r.status};
 try{
  const v=await r.json();
  if(v.revision!==sha||!BUILD_STAGES.test(v.stage||'')){console.warn('Review port probe',name,'invalid readiness contract');return {status:'invalid',detail:'readiness contract mismatch'};}
  if(v.status==='error'&&v.stage.startsWith('error:'))return {status:'error',stage:v.stage.slice(6)};
  if(v.status==='ok'&&v.stage==='ready'){
    if(!CLIENT_FINGERPRINT.test(v.client||''))return {status:'configuration',detail:'missing trusted client fingerprint'};
    const database=['checking','ok','unavailable'].includes(v.database)?v.database:'unknown';
    const authentication=/^(checking|ok|unavailable-(http-[1-5][0-9][0-9]|target|cookie|network|probe))$/.test(v.authentication||'')?v.authentication:'unknown';
    console.info('Review dependency health',sha.slice(0,12),database,authentication);
    return {status:'ok',client:v.client,database,authentication};
   }
  if(v.status==='starting'&&!v.stage.startsWith('error:')&&v.stage!=='ready')return {status:'starting',stage:v.stage};
  return {status:'invalid'};
 }catch{console.warn('Review port probe',name,'invalid JSON');return {status:'unreachable',detail:'invalid JSON'};}
}
// The owner-only, bounded smoke operation can characterize the real SDK
// redirect without following it, exchanging credentials, or retaining tokens.
export async function authorizationTargetChecks(location,status,hasCookie,clientFingerprint){
 const checks=[];
 if(![302,303,307].includes(status))checks.push('http-'+status);
 if(!location)return [...checks,'location-missing'].join(',')||'ok';
 try{
  const u=new URL(location),q=u.searchParams;
  if(u.origin!==AUTH0_ORIGIN)checks.push('issuer');
  if(u.pathname!=='/authorize')checks.push('path');
  if(!await matchesClient(q,clientFingerprint))checks.push(q.has('client_id')?'client-mismatch':'client-missing');
  if(q.getAll('redirect_uri').length!==1||q.get('redirect_uri')!==FIXED_ORIGIN+'/auth/callback'){
   const callback=q.get('redirect_uri');
   if(!callback)checks.push('callback-missing');
   else try{const v=new URL(callback),expected=new URL(FIXED_ORIGIN+'/auth/callback'),n=checks.length;if(v.origin!==expected.origin)checks.push('callback-origin');if(v.pathname!==expected.pathname)checks.push('callback-path');if(v.search||v.hash||v.username||v.password)checks.push('callback-extra');if(checks.length===n)checks.push('callback-format');}catch{checks.push('callback-invalid');}
  }
  if(q.getAll('connection').length!==1||q.get('connection')!=='Skillor-Development-Users')checks.push(q.has('connection')?'connection-mismatch':'connection-missing');
  if(!pkceValid(q)||q.getAll('code_challenge').length!==1||q.getAll('code_challenge_method').length!==1)checks.push('pkce-missing');
  if(!hasCookie)checks.push('cookie-missing');
 }catch{checks.push('location-invalid');}
 return checks.join(',')||'ok';
}
// Inspect only fixed boolean markers, never log private HTML or query strings.
// A forwarding-service HTML page can also have HTTP status 200.
export function homeDocumentChecks(status,type,html){
 const checks={
  html:type.toLowerCase().includes('text/html'),
  document:/<!doctype html|<html(?:\s|>)/i.test(html),
  nuxt:/id=["']__nuxt["']|data-nuxt-data|__NUXT__|__NUXT_DATA__|\/_nuxt\//i.test(html),
  brand:/Skillor/i.test(html),
  gateway:/SKILLOR \/ PRIVATE REVIEW|Preparing review|Creating review/i.test(html),
  forwarding:/GitHub Codespaces|Sign in to GitHub|Open this port|port forwarding|app\.github\.dev/i.test(html)
 };
 return {verified:status===200&&checks.html&&checks.document&&checks.nuxt&&checks.brand&&!checks.gateway&&!checks.forwarding,markers:Object.entries(checks).map(([k,v])=>k+'='+Number(v)).join(',')};
}
async function inspectHomeDocument(env,route){
 const {slot,sha}=route;
 try{
  // Exercise the exact proxy used for a document navigation. A separate
  // fallback request could pass even if browsers get a forwarding page.
  const req=new Request(originForSlot(slot)+'/',{headers:{accept:'text/html,application/xhtml+xml,*/*;q=0.8','sec-fetch-dest':'document'}});
  const r=await proxy(req,env,route,slot,null,AbortSignal.timeout(15000));
  const result=homeDocumentChecks(r.status,r.headers.get('content-type')||'',await r.text());
  console.info('Review home document',sha.slice(0,12),'proxy',r.status,result.verified?'nuxt-skillor-html':'unverified-document',result.markers);
  return result.verified;
 }catch(e){console.warn('Review home document',sha.slice(0,12),'proxy',networkKind(e));return false;}
}
async function inspectAuthorizationTarget(env,name,sha,client){
 try{
  const raw=await fetch(privateUrl(name,'/auth/login?returnTo=%2F'),{headers:{'X-Github-Token':env.GITHUB_REVIEW_TOKEN,'X-Forwarded-Host':new URL(FIXED_ORIGIN).host,'X-Forwarded-Proto':'https','X-Skillor-Review-Auth-Envelope':'1',accept:'application/json'},redirect:'manual',signal:AbortSignal.timeout(10000),cache:'no-store'});
  const r=await unwrapAuthResponse(raw);
  if(r.status===200) {
   const body=await r.text();
   console.info('Review SDK transport',sha.slice(0,12),r.headers.get('content-type')?.includes('text/html')?'html':'other',/github|codespaces/i.test(body)?'github-marker':'no-github-marker',/skillor/i.test(body)?'skillor-marker':'no-skillor-marker');
  }
  const location=r.headers.get('location');
  const checks=await authorizationTargetChecks(location,r.status,responseCookies(r.headers).length>0,client);
  console.info('Review SDK redirect checks',sha.slice(0,12),checks);
  if(checks!=='ok')return 'sdk-unavailable';
  // No cookies, GitHub token or user credentials are forwarded. This is an
  // isolated provider preflight, not a user sign-in or an authorization exchange.
  const provider=await fetch(location,{redirect:'manual',signal:AbortSignal.timeout(8000),cache:'no-store',headers:{accept:'text/html'}});
  const next=provider.headers.get('location');
  let outcome='provider-unverified';
  if([302,303,307].includes(provider.status)&&next){
   const dest=new URL(next,AUTH0_ORIGIN);
   if(dest.origin===AUTH0_ORIGIN&&/^\/(?:u\/login(?:\/|$)|login(?:\/|$))/.test(dest.pathname))outcome='provider-login';
   else if(dest.searchParams.has('error'))outcome='provider-rejected';
  }else if(provider.status===400||provider.status===401||provider.status===403)outcome='provider-rejected';
  console.info('Review Auth0 provider preflight',sha.slice(0,12),provider.status,outcome);
  return outcome;
 }catch(e){console.warn('Review SDK redirect checks',sha.slice(0,12),networkKind(e));return 'provider-unavailable';}
}
function networkKind(e){
 const m=String(e?.message||'');
 if(e?.name==='TimeoutError'||e?.name==='AbortError'||/timed? ?out|timeout/i.test(m))return 'timeout';
 if(/different request|different I\/O context|I\/O on behalf/i.test(m))return 'request context mismatch';
 if(/DNS|resolve host|ENOTFOUND/i.test(m))return 'DNS failure';
 if(/TLS|SSL|certificate/i.test(m))return 'TLS failure';
 if(/redirect/i.test(m))return 'unexpected redirect';
 if(/not allowed|blocked|denied|prohibited/i.test(m))return 'network access rejected';
 if(/connection lost|connection reset|ECONNRESET|ECONNREFUSED/i.test(m))return 'connection failure';
 return 'network failure ('+(e?.name||'Error')+')';
}
async function gh(env,path,method='GET',body){
 if(!env.GITHUB_REVIEW_TOKEN)throw new ReviewError('GitHub authorization has not been configured.');
 const url='https://api.github.com'+path;
 const options={method,headers:{authorization:'Bearer '+env.GITHUB_REVIEW_TOKEN,accept:'application/vnd.github+json','x-github-api-version':'2022-11-28','user-agent':'Skillor-Review-v2',...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'manual'};
 let r;
 try{r=await fetch(url,{...options,signal:AbortSignal.timeout(12000)});}catch(e){
  const kind=networkKind(e);
  console.warn('GitHub review API',method,path.split('?')[0],kind);
  throw new ReviewError('GitHub API '+kind+'. The gateway did not receive a response.',503);
 }
 if(r.status===404&&method==='GET')return null;
 if(!r.ok){
  // Only fixed diagnostics may reach logs and review pages. GitHub error
  // bodies and SSO headers can contain account data or authorization URLs.
  let reason='GitHub rejected the review operation';
  if(r.status===401)reason='GitHub did not accept the review token';
  if(r.status===403||r.status===429){
   const message=await r.json().then(body=>String(body?.message||''),()=>'');
   if(r.status===429||r.headers.get('x-ratelimit-remaining')==='0'||/rate limit/i.test(message))reason='GitHub rate limit reached';
   else if(r.headers.has('x-github-sso')||/SAML|single sign-on/i.test(message))reason='GitHub requires organization sign-in authorization';
   else if(/resource not accessible by personal access token/i.test(message))reason='GitHub denied personal access token access to '+REPO+'. Check the resource owner, approval and repository permissions';
   else if(/IP allow list/i.test(message))reason='GitHub organization IP policy denied this request';
   else if(/codespaces/i.test(path))reason='GitHub denied Codespaces access for '+REPO;
  }
  console.warn('GitHub review API',method,path.split('?')[0],r.status,reason);
  throw new ReviewError(reason+' (HTTP '+r.status+').',[401,403,429].includes(r.status)?503:502);
 }
 return r.status===204?{}:r.json();
}
// Read-only diagnostic compares the Worker entrypoint with the coordinator's
// API path. Never returns a token, response body, user data or raw exception.
async function githubConnectivity(env){
 const repositoryUrl='https://api.github.com'+ROOT;
 const checks=[['public',repositoryUrl,false],['authorized',repositoryUrl+'/git/ref/heads/development',true]];
 return Promise.all(checks.map(async([label,url,auth])=>{
  try{
   const r=await fetch(url,{headers:{'user-agent':'Skillor-Review-v2',accept:'application/vnd.github+json',...(auth?{authorization:'Bearer '+env.GITHUB_REVIEW_TOKEN}:{})},redirect:'manual',signal:AbortSignal.timeout(8000)});
   console.info('Review connectivity',label,'HTTP',r.status);
   await r.body?.cancel();
   return {label,status:r.status};
  }catch(e){const failure=networkKind(e);console.warn('Review connectivity',label,failure);return {label,failure};}
 }));
}
async function revision(env,slot){
 const base=(await gh(env,ROOT+'/git/ref/heads/development'))?.object?.sha;
 if(!SHA.test(base||''))throw new ReviewError('Development revision unavailable.');
 if(slot==='combined')return {sha:base,base};
 const p=await gh(env,ROOT+'/pulls/'+slot.slice(3));
 // A 404 can mean the token has lost visibility. Only confirmed closure
 // or a confirmed change of base permits removal during scheduled cleanup.
 if(p?.state==='closed'||(p?.state==='open'&&p.base?.ref&&p.base.ref!=='development'))throw new ReviewError('This specific review is closed or unavailable.',410);
 if(p?.state!=='open'||!p.base?.ref)throw new ReviewError('GitHub could not confirm the pull request. The preview has been preserved.');
 if(p.head?.repo?.full_name!==REPO)throw new ReviewError('External-fork code cannot run in the private review environment.',403);
 if(p.mergeable===false)throw new ReviewError('The pull request conflicts with development.',409);
 if(p.mergeable!==true||!SHA.test(p.merge_commit_sha||''))throw new ReviewError('GitHub is calculating the proposed merge.',202);
 const commit=await gh(env,ROOT+'/commits/'+p.merge_commit_sha);
 if(!commit||!validMerge(p,base,commit))throw new ReviewError('Waiting for a merge commit against the latest development revision.',202);
 return {sha:commit.sha,base};
}
async function checkBootstrap(env,r){
 for(const path of BOOTSTRAP){
  const a=await gh(env,ROOT+'/contents/'+path+'?ref='+r.base);
  if(!a?.sha)throw new ReviewError('Review runtime is not yet integrated into development.');
  if(r.sha!==r.base){const b=await gh(env,ROOT+'/contents/'+path+'?ref='+r.sha);if(!b||b.sha!==a.sha)throw new ReviewError('This PR modifies trusted review infrastructure; merge after independent review first.',409);}
 }
}
async function inventory(env){
 const out=[];
 for(let page=1;page<=5;page++){
  const r=await gh(env,ROOT+'/codespaces?per_page=100&page='+page);
  if(!r||!Array.isArray(r.codespaces))throw new ReviewError('Codespace inventory unavailable.');
  out.push(...r.codespaces.filter(c=>c.repository?.full_name===REPO&&TAG.test(c.display_name||'')&&NAME.test(c.name||'')&&c.devcontainer_path===CONFIG));
  if(r.codespaces.length<100)return out;
 }
 throw new ReviewError('Codespace inventory exceeds safe pagination bounds.');
}
const csPath=c=>'/user/codespaces/'+encodeURIComponent(c.name);
const stopped=c=>['Shutdown','Archived'].includes(c.state);
const modified=c=>c.git_status?.has_uncommitted_changes||c.git_status?.has_unpushed_changes;
async function remove(env,c){await gh(env,csPath(c),'DELETE');}
export class ReviewCoordinator{
 constructor(state,env){this.state=state;this.env=env;this.tail=Promise.resolve();}
 async removeOwned(c){
  if(modified(c))throw new ReviewError('The review checkout has local changes. Automatic removal was skipped.',409);
  const slot=TAG.exec(c.display_name)?.[1];
  if(slot){await this.state.storage.delete('route:'+slot);await this.state.storage.delete('activity:'+slot);}
  await remove(this.env,c);
 }
 async oauth(req,op){
  const value=await req.json(),key=await oauthKey(value.kind,value.state),now=Date.now();
  if(op==='register'){
   if(!SLOT.test(value.slot||'')||!SHA.test(value.sha||'')||!CLIENT_FINGERPRINT.test(value.client||'')||!NAME.test(value.name||'')||!OAUTH_NONCE.test(value.browserDigest||'')||typeof value.gatewayState!=='boolean')throw new ReviewError('Invalid review transaction.',400);
   if(await this.state.storage.get(key))throw new ReviewError('Duplicate review transaction.',409);
   await this.state.storage.put(key,{slot:value.slot,sha:value.sha,client:value.client,name:value.name,browserDigest:value.browserDigest,gatewayState:value.gatewayState,expires:now+OAUTH_TTL});
   return json({ok:true});
  }
  const stored=await this.state.storage.get(key);
  if(!stored||stored.expires<now){if(stored)await this.state.storage.delete(key);throw new ReviewError('Authentication transaction expired or unknown. Start sign-in again.',400);}
  if(op==='consume'){
   if(stored.slot!==value.slot||stored.sha!==value.sha||stored.client!==value.client||stored.name!==value.name)throw new ReviewError('The review changed during authentication. Start sign-in again.',409);
   if(!OAUTH_NONCE.test(value.browserDigest||'')||value.browserDigest!==stored.browserDigest)throw new ReviewError('Authentication belongs to a different browser. Start sign-in again.',400);
   await this.state.storage.delete(key);
  }
  return json({slot:stored.slot,sha:stored.sha,client:stored.client,name:stored.name,gatewayState:stored.gatewayState===true});
 }
 fetch(req){const run=this.tail.then(()=>this.handle(req));this.tail=run.catch(()=>{});return run;}
 async handle(req){
  try{
   const u=new URL(req.url),path=u.pathname;
   if(path==='/cleanup'){await this.cleanup();return new Response('ok');}
   if(path==='/smoke'&&req.method==='POST')return this.smoke();
   if(path.startsWith('/oauth/')&&req.method==='POST'){
    const op=path.slice(7);
    if(!['register','lookup','consume'].includes(op))return json({error:'not found'},404);
    return await this.oauth(req,op);
   }
   const match=/^\/open\/(combined|pr-[1-9][0-9]{0,8})$/.exec(path);
   if(!match)return page('Not found','Unknown internal review route.',404);
   const slot=match[1];
   if(u.searchParams.get('fresh')!=='1'){
    const cached=await this.state.storage.get('route:'+slot);
    if(cached&&CLIENT_FINGERPRINT.test(cached.client||'')&&Date.now()-cached.verifiedAt<ROUTE_TTL){
     await this.touch(slot,cached.name);
     return json(cached);
    }
   }
   return await this.open(slot);
  }catch(e){const s=e instanceof ReviewError?e.status:503;if(s!==202)console.warn('Review operation',s,e instanceof ReviewError?e.message:'Unexpected internal failure');return page(s===202?'Preparing review':'Review unavailable',e instanceof ReviewError?e.message:'A review service operation failed. No stale site will be opened.',s,s===202);}
 }
 async touch(slot,name){
  const key='activity:'+slot,old=await this.state.storage.get(key),now=Date.now();
  if(!old||old.name!==name||now-old.at>=15000)await this.state.storage.put(key,{name,at:now});
 }
 async smoke(){
  // Deployment smoke testing is opt-in, internal-only, exact-revision-bound
  // and bounded. It never authenticates as a user or exposes response content.
  const expected=this.env.REVIEW_SMOKE_REVISION,until=Number(this.env.REVIEW_SMOKE_EXPIRES);
  const now=Date.now();
  if(!SHA.test(expected||'')||!Number.isFinite(until)||until<=now||until-now>20*60000)return json({enabled:false});
  const key='smoke:'+expected,stored=await this.state.storage.get(key),previous=stored?.until===until?stored:null;
  if(previous?.done||(previous?.attempts||0)>=10)return json({done:true});
  const attempts=(previous?.attempts||0)+1;
  await this.state.storage.put(key,{attempts,done:false,until});
  let status=503,detail='unexpected failure';
  try{
   const result=await this.open('combined',expected);
   status=result.status;
   if(status===200){const route=await result.json();if(route.sha!==expected)throw new ReviewError('Smoke revision mismatch.',409);const verified=await inspectHomeDocument(this.env,route);if(!verified){status=503;detail='private application HTML is not verified';}else{const auth=await inspectAuthorizationTarget(this.env,route.name,expected,route.client);detail='exact revision and private application HTML verified; Auth0 '+auth+'; database '+route.database;if(auth!=='provider-login'||route.database!=='ok')status=503;}}
   else if(status===202){
    const body=await result.text();
    const match=body.match(/Current startup phase: ([A-Za-z0-9 :()_-]{1,120})\./);
    detail=match?match[1]:'creation or restart in progress';
   }
  }catch(e){status=e instanceof ReviewError?e.status:503;detail=e instanceof ReviewError?e.message:'unexpected failure';}
  const done=status===200||status===409||status===403||status===410||detail.startsWith('Codespace startup failed:')||attempts>=10;
  await this.state.storage.put(key,{attempts,done,status,until,at:Date.now()});
  console.info('Review deployment smoke',expected.slice(0,12),attempts,status,detail);
  return json({done,status,attempts});
 }
 async open(slot,expected){
  const env=this.env,r=await revision(env,slot),tag=slotTag(slot,r.sha);
  if(expected&&r.sha!==expected)throw new ReviewError('Smoke target changed; no environment was created.',409);
  await this.state.storage.delete('route:'+slot);
  await checkBootstrap(env,r);
  const all=await inventory(env),owned=all.filter(c=>TAG.exec(c.display_name)[1]===slot);
  // Never delete a Codespace without the dedicated review marker, repository and config.
  for(const c of owned.filter(c=>c.display_name!==tag))await this.removeOwned(c);
  let candidates=owned.filter(c=>c.display_name===tag);
  candidates.sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at));
  let c=candidates.shift();
  for(const duplicate of candidates)await this.removeOwned(duplicate);
  let wake=await this.state.storage.get('wake:'+slot);
  if(!c&&wake?.sha===r.sha&&NAME.test(wake.name||'')&&Date.now()-wake.at<120000){
   const pending=await gh(env,'/user/codespaces/'+encodeURIComponent(wake.name));
   if(pending?.repository?.full_name===REPO&&pending.display_name===tag&&pending.devcontainer_path===CONFIG)c=pending;
   else return page('Preparing review','Waiting for GitHub to finish registering the Codespace.',202,true);
  }
  if(c?.state==='Archived'){await this.removeOwned(c);c=null;}
  if(!c){
   const m=await gh(env,ROOT+'/codespaces/machines?ref='+r.sha+'&devcontainer_path='+encodeURIComponent(CONFIG));
   const machine=m?.machines?.find(x=>x.cpus===2);
   if(!machine)throw new ReviewError('No 2-core Codespaces machine is available.');
   const at=Date.now();
   c=await gh(env,ROOT+'/codespaces','POST',{ref:r.sha,devcontainer_path:CONFIG,machine:machine.name,display_name:tag,idle_timeout_minutes:30,multi_repo_permissions_opt_out:true});
   if(!c?.name||!NAME.test(c.name))throw new ReviewError('Codespace creation returned no usable name.');
   await this.state.storage.put('wake:'+slot,{name:c.name,sha:r.sha,at});
   await this.touch(slot,c.name);
   return page('Creating review','GitHub is preparing the exact requested revision.',202,true);
  }
  await this.touch(slot,c.name);
  // GitHub cannot restart a Codespace during ShuttingDown. Record the owner's
  // bounded wake intent so the cleanup scheduler resumes it as soon as it stops.
  if(c.state==='ShuttingDown'){
   const key='resume:'+slot,prior=await this.state.storage.get(key);
   if(!prior||prior.name!==c.name||prior.sha!==r.sha||Date.now()-prior.at>=RESUME_TTL_MS){
    await this.state.storage.put(key,{name:c.name,sha:r.sha,at:Date.now()});
    console.info('Review restart queued',slot,r.sha.slice(0,12));
   }
   return page('Restarting review','GitHub is finishing the idle shutdown. The same review will restart automatically.',202,true);
  }
  if(stopped(c)){
   if(wake?.name===c.name&&wake.sha===r.sha&&wake.startRequested&&Date.now()-wake.at<45000)return page('Starting review','GitHub is processing the restart.',202,true);
   const at=Date.now();
   await gh(env,csPath(c)+'/start','POST');
   await this.state.storage.put('wake:'+slot,{name:c.name,sha:r.sha,at,startRequested:true});
   await this.state.storage.delete('resume:'+slot);
   console.info('Review restart requested',slot,r.sha.slice(0,12));
   return page('Starting review','The private Codespace is being restarted.',202,true);
  }
  if(['Failed','Deleted','Unavailable'].includes(c.state))throw new ReviewError('GitHub reports a failed review Codespace. Inspect GitHub Codespaces.');
  if(c.state!=='Available')return page('Preparing review','GitHub is preparing the private review environment ('+c.state+').',202,true);
  if(modified(c))throw new ReviewError('The review checkout was modified. A clean environment is required.',409);
  if(!wake||wake.name!==c.name||wake.sha!==r.sha){wake={name:c.name,sha:r.sha,at:Date.parse(c.created_at)};await this.state.storage.put('wake:'+slot,wake);}
  const probe=await probePrivatePort(env,c.name,r.sha);
  if(probe.status==='configuration')throw new ReviewError('The private supervisor did not confirm the configured development Auth0 client.');
  if(probe.status==='error')throw new ReviewError('Codespace startup failed: '+probe.stage+'.');
  if(probe.status!=='ok'){
   if(Date.now()-wake.at>BOOT_LIMIT_MS){
    if(probe.status==='denied')throw new ReviewError('GitHub did not authorize private port access. The application has not been exposed.');
    throw new ReviewError('The Codespace did not pass startup health verification.');
   }
   const phase=probe.status==='starting'?probe.stage:'private port initialization ('+(probe.detail||probe.status)+')';
   return page('Preparing review','Current startup phase: '+phase+'.',202,true);
  }
  const latest=await revision(env,slot);
  if(latest.sha!==r.sha)return page('Updating review','Development or the PR changed during preparation.',202,true);
  const route={slot,name:c.name,sha:r.sha,client:probe.client,database:probe.database,authentication:probe.authentication,verifiedAt:Date.now()};
  await this.state.storage.put('route:'+slot,route);
  await this.state.storage.delete('resume:'+slot);
  await this.touch(slot,c.name);
  return json(route);
 }
 async cleanup(){
  const env=this.env,all=await inventory(env);
  const records=await this.state.storage.list({prefix:'oauth:',limit:256});
  for(const [key,value] of records)if(value.expires<Date.now())await this.state.storage.delete(key);
  const bySlot=new Map();
  for(const c of all){const slot=TAG.exec(c.display_name)[1];if(!bySlot.has(slot))bySlot.set(slot,[]);bySlot.get(slot).push(c);}
  for(const [slot,items] of bySlot){
   let target;
   try{target=await revision(env,slot);}catch(e){
    if(e instanceof ReviewError&&e.status===410){
     for(const c of items)if(!modified(c))await this.removeOwned(c);
     for(const key of ['wake:','route:','resume:','activity:'])await this.state.storage.delete(key+slot);
    }
    continue;
   }
   const pending=await this.state.storage.get('resume:'+slot);
   if(pending&&(pending.sha!==target.sha||Date.now()-pending.at>=RESUME_TTL_MS))await this.state.storage.delete('resume:'+slot);
   for(const c of items){
    if(c.state==='Shutdown'&&pending?.sha===target.sha&&pending.name===c.name&&Date.now()-pending.at<RESUME_TTL_MS){
     // The same exact-revision, managed Codespace is resumed even if a browser
     // has closed its loading page. open() repeats all bootstrap/revision guards.
     try{await this.open(slot,target.sha);}catch(e){console.warn('Review queued restart',slot,e instanceof ReviewError?e.message:'unavailable');}
     continue;
    }
    if(stopped(c)&&c.display_name!==slotTag(slot,target.sha)){if(!modified(c))await this.removeOwned(c);continue;}
    if(c.state!=='Available')continue;
    const activity=await this.state.storage.get('activity:'+slot);
    const wake=await this.state.storage.get('wake:'+slot);
    const route=await this.state.storage.get('route:'+slot);
    const now=Date.now();
    // An active startup gets a bounded grace period; ready applications use
    // the actual gateway request timestamp. Native GitHub idle is a fallback.
    const preparing=wake?.name===c.name&&route?.name!==c.name&&now-wake.at<BOOT_LIMIT_MS;
    const last=activity?.name===c.name?activity.at:Date.parse(c.last_used_at||c.created_at);
    if(!preparing&&Number.isFinite(last)&&now-last>=IDLE_MS){
     console.info('Review idle shutdown',slot,target.sha.slice(0,12),c.name);
     await gh(env,csPath(c)+'/stop','POST');
     await this.state.storage.delete('route:'+slot);
    }
   }
  }
 }
}
const decoder=new TextDecoder();
function b64url(s){return Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-s.length%4)%4)),x=>x.charCodeAt(0));}
let jwks=null,jwksUntil=0;
async function authorized(req,env,ctx){
 const deny=reason=>{console.warn('Access validation',reason);return false;};
 // Cloudflare's runtime-verified Access context is not a caller-controlled header.
 // Prefer its native verification on direct HTTP invocations. Retain the
 // cryptographic JWT verifier for runtimes where this capability is absent.
 if(ctx?.access&&typeof ctx.access.getIdentity==='function'){
  try{
   const identity=await ctx.access.getIdentity();
   if(!identity||!env.OWNER_EMAIL||typeof identity.email!=='string'||identity.email.toLowerCase()!==env.OWNER_EMAIL.toLowerCase())return deny('native owner identity');
   return true;
  }catch(e){return deny('native identity unavailable '+(e?.name||'Error'));}
 }
 const token=req.headers.get('cf-access-jwt-assertion');
 if(!token||!env.ACCESS_AUD||!env.ACCESS_ISSUER||!env.OWNER_EMAIL)return deny('missing assertion or configuration');
 let stage='JWT decoding';
 try{
  const parts=token.split('.');if(parts.length!==3)return deny('invalid JWT structure');
  const head=JSON.parse(decoder.decode(b64url(parts[0]))),claims=JSON.parse(decoder.decode(b64url(parts[1])));
  const now=Math.floor(Date.now()/1000);
  if(head.alg!=='RS256')return deny('algorithm');
  if(claims.iss!==env.ACCESS_ISSUER)return deny('issuer');
  const expected=slotFromHost(new URL(req.url).hostname)==='combined'?env.ACCESS_AUD:env.ACCESS_SPECIFIC_AUD;
  if(!expected||!Array.isArray(claims.aud)||!claims.aud.includes(expected))return deny('audience');
  if(!Number.isFinite(claims.exp)||claims.exp<=now||(claims.nbf!=null&&(!Number.isFinite(claims.nbf)||claims.nbf>now)))return deny('expired or not active');
  if(String(claims.email).toLowerCase()!==env.OWNER_EMAIL.toLowerCase())return deny('owner identity');
  if(!jwks||Date.now()>jwksUntil||!jwks.some(k=>k.kid===head.kid)){
   stage='signing key fetch';
   const r=await fetch(env.ACCESS_ISSUER+'/cdn-cgi/access/certs',{redirect:'manual',signal:AbortSignal.timeout(8000)});
   if(r.status>=300&&r.status<400)return deny('issuer certificate redirected');
   if(!r.ok)return deny('issuer certificate HTTP '+r.status);stage='signing key response';const keys=(await r.json()).keys;if(!Array.isArray(keys))return deny('invalid issuer key set');jwks=keys;jwksUntil=Date.now()+300000;
  }
  const jwk=jwks.find(k=>k.kid===head.kid);if(!jwk)return deny('unknown signing key');
  stage='RSA key import';
  const key=await crypto.subtle.importKey('jwk',{kty:jwk.kty,n:jwk.n,e:jwk.e},{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  stage='RSA signature verification';
  return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,b64url(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1]))||deny('signature');
 }catch(e){return deny(stage+' '+(e?.name||'Error'));}
}
function coordinator(env){return env.COORDINATOR.get(env.COORDINATOR.idFromName('skillor'));}
async function transaction(env,op,value){
 const r=await coordinator(env).fetch('https://review.internal/oauth/'+op,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(value)});
 if(!r.ok)throw new ReviewError('Authentication transaction is missing, expired, or no longer matches this review.',r.status);
 return r.json();
}
function applicationHeaders(req,env,origin){
 const h=new Headers(req.headers);
 for(const key of [...h.keys()])if(key.startsWith('cf-')||key.startsWith('x-forwarded-')||['host','connection','transfer-encoding','content-length','upgrade','x-github-token','x-real-ip','forwarded','proxy-authorization','proxy-connection','x-skillor-review-auth-envelope'].includes(key))h.delete(key);
 const cookies=(h.get('cookie')||'').split(';').map(x=>x.trim()).filter(x=>x&&!/^CF_(?:Authorization|AppSession|Binding)=/i.test(x)&&!/^__cf_bm=/i.test(x)&&!/^cf_clearance=/i.test(x)&&!x.startsWith(OAUTH_COOKIE+'='));
 if(cookies.length)h.set('cookie',cookies.join('; '));else h.delete('cookie');
 h.set('X-Github-Token',env.GITHUB_REVIEW_TOKEN);
 h.set('X-Forwarded-Host',new URL(origin).host);h.set('X-Forwarded-Proto','https');
 return h;
}
function responseCookies(h){
 if(typeof h.getSetCookie==='function')return h.getSetCookie();
 if(typeof h.getAll==='function')return h.getAll('Set-Cookie');
 const one=h.get('set-cookie');return one?[one]:[];
}
export function sanitizeCookie(cookie){
 // Cookies from one review cannot be set for the parent zone or another review.
 if(/^\s*(?:CF_Authorization|CF_AppSession|CF_Binding|__cf_bm|cf_clearance)=/i.test(cookie))return null;
 return cookie.replace(/;\s*Domain\s*=\s*[^;]*/gi,'')+(/;\s*Secure(?:;|$)/i.test(cookie)?'':'; Secure');
}
// GitHub's forwarding service can transform browser redirects. A trusted
// supervisor returns a typed non-redirect envelope for auth redirects only.
async function unwrapAuthResponse(response){
 if(response.headers.get('content-type')?.split(';')[0]!==ENVELOPE_TYPE)return response;
 if(response.status!==200)throw new ReviewError('Invalid authentication transport.',502);
 let v;try{v=await response.json();}catch{throw new ReviewError('Invalid authentication transport.',502);}
 if(![302,303,307,308].includes(v?.status)||typeof v.location!=='string'||v.location.length>8192||!Array.isArray(v.cookies)||v.cookies.length>20||v.cookies.some(x=>typeof x!=='string'||x.length>16384))throw new ReviewError('Invalid authentication transport.',502);
 const h=new Headers({location:v.location,'cache-control':'no-store'});
 for(const cookie of v.cookies)h.append('set-cookie',cookie);
 return new Response(null,{status:v.status,headers:h});
}
async function proxy(req,env,route,slot,callback=null,signal){
 const u=new URL(req.url),publicOrigin=originForSlot(slot);
 // Auth0 echoes the gateway-only routing state. SDK 1.17.0 expects no
 // state for its PKCE-only transaction, so strip only our own verified state.
 if(callback?.gatewayState)u.searchParams.delete('state');
 const origin=privateUrl(route.name,u.pathname+u.search);
 const opts={method:req.method,headers:applicationHeaders(req,env,publicOrigin),redirect:'manual',cache:'no-store'};
 const authRoute=['/auth/login','/auth/callback','/auth/logout'].includes(u.pathname);
 if(authRoute)opts.headers.set('X-Skillor-Review-Auth-Envelope','1');
 // The authenticated Codespaces transport can return its own HTML for a
 // browser Accept header. Use the same server-to-server mode as the health
 // probe for page reads only. Preserve the app's response type and cookies.
 const pageRead=(req.method==='GET'||req.method==='HEAD')&&
  !/^\/(?:api|_nuxt|_ipx)(?:\/|$)/.test(u.pathname)&&
  (u.pathname==='/'||req.headers.get('sec-fetch-dest')==='document'||/\btext\/html\b/i.test(req.headers.get('accept')||''));
 if(authRoute||pageRead)opts.headers.set('accept','application/json');
 if(signal)opts.signal=signal;
 if(!['GET','HEAD'].includes(req.method)){opts.body=req.body;opts.duplex='half';}
 let upstream;
 try{upstream=await fetch(origin,opts);if(authRoute)upstream=await unwrapAuthResponse(upstream);}catch(e){if(e instanceof ReviewError)throw e;throw new ReviewError('The private application connection was interrupted. Reopen the review URL.',503);}
 const h=new Headers(upstream.headers);
 h.delete('set-cookie');
 for(const cookie of responseCookies(upstream.headers)){const safe=sanitizeCookie(cookie);if(safe)h.append('set-cookie',safe);}
 h.set('cache-control','private, no-store');
 h.set('x-robots-tag','noindex, nofollow');
 h.set('referrer-policy','no-referrer');
 h.set('x-skillor-review-revision',route.sha);
 for(const key of ['connection','transfer-encoding','x-github-token','cf-access-jwt-assertion'])h.delete(key);
 let location=upstream.headers.get('location');
 if(callback)h.append('set-cookie',oauthCookie('',0));
 if(authRoute&&upstream.status===200&&!location)throw new ReviewError('The private authorization route returned a page instead of an identity redirect. Sign-in is temporarily unavailable.',502);
 if(location&&upstream.status>=300&&upstream.status<400){
  const dest=new URL(location,publicOrigin);
  if(dest.origin===AUTH0_ORIGIN){
   if(u.pathname==='/auth/login'&&dest.pathname==='/authorize'){
    const q=dest.searchParams;
    if(await authorizationTargetChecks(dest.href,upstream.status,responseCookies(upstream.headers).some(c=>sanitizeCookie(c)),route.client)!=='ok')throw new ReviewError('The application returned an invalid development authorization redirect.');
    // SDK 1.17 uses PKCE without generating OAuth state. The gateway needs
    // its own one-time state to route a fixed callback back to the exact
    // initiating review and browser; it must not change the SDK transaction.
    const gatewayState=!q.has('state');
    const state=gatewayState?randomNonce():q.get('state');
    if(gatewayState){q.set('state',state);location=dest.href;}
    const nonce=randomNonce();
    await transaction(env,'register',{kind:'login',state,slot,sha:route.sha,client:route.client,name:route.name,browserDigest:await nonceDigest(nonce),gatewayState});
    h.append('set-cookie',oauthCookie(nonce));
   }else if(u.pathname==='/auth/logout'&&['/oidc/logout','/v2/logout'].includes(dest.pathname)){
    // Preserve the Auth0 SDK's original logout URL, including its return destination.
    const returned=dest.searchParams.get(dest.pathname==='/oidc/logout'?'post_logout_redirect_uri':'returnTo');
    if((returned!==FIXED_ORIGIN&&returned!==FIXED_ORIGIN+'/')||(dest.searchParams.has('client_id')&&!await matchesClient(dest.searchParams,route.client)))throw new ReviewError('Unexpected SDK logout destination.');
   }else throw new ReviewError('Unexpected identity-provider redirect.',502);
   h.set('location',location);
  }else if(dest.origin===FIXED_ORIGIN||dest.origin===origin.origin||dest.origin===publicOrigin){
   h.set('location',publicOrigin+dest.pathname+dest.search+dest.hash);
  }else throw new ReviewError('Unexpected upstream redirect. The private origin is not exposed.',502);
 }
 return new Response(upstream.body,{status:upstream.status,statusText:upstream.statusText,headers:h});
}
async function handlePublic(req,env,slot){
 const u=new URL(req.url),path=u.pathname;
 // A legacy link is an entry point, not a mutable browser-wide selection.
 if(slot==='combined'&&req.method==='GET'&&/^\/pr\/[1-9][0-9]{0,8}\/?$/.test(path))return redirectTo(originForSlot(slotFromPath(path))+'/');

 let callback=null;
 if(path==='/auth/callback'){
  if(req.method!=='GET')throw new ReviewError('Invalid authentication callback.',400);
  const state=u.searchParams.get('state');
  callback=await transaction(env,'lookup',{kind:'login',state});
  if(slot==='combined'&&callback.slot!=='combined')return redirectTo(originForSlot(callback.slot)+path+u.search);
  if(callback.slot!==slot)throw new ReviewError('Authentication belongs to a different review.',409);
 }
 const document=req.method==='GET'&&(req.headers.get('sec-fetch-dest')==='document'||req.headers.get('accept')?.includes('text/html')||path==='/'||path.startsWith('/auth/'));
 const fresh=document||!!callback;
 const resolution=await coordinator(env).fetch('https://review.internal/open/'+slot+'?fresh='+(fresh?'1':'0'));
 if(!resolution.ok||resolution.status!==200){
  if(document&&resolution.status===503){
   const body=await resolution.clone().text();
   if(body.includes('GitHub API ')&&body.includes('gateway did not receive a response')){
    const report=await githubConnectivity(env);
    const description=report.map(x=>x.label+': '+(x.status?'HTTP '+x.status:x.failure)).join('; ');
    return page('Review unavailable','The GitHub lifecycle request failed. Direct gateway connectivity check: '+description+'.',503);
   }
  }
  if(document)return resolution;
  return json({error:'Review is not ready. Reopen the permanent review URL.'},503);
 }
 const route=await resolution.json();
 if(route.slot!==slot||!SHA.test(route.sha||'')||!NAME.test(route.name||'')||!CLIENT_FINGERPRINT.test(route.client||''))throw new ReviewError('Invalid review route.');
 if(callback){
  if(callback.sha!==route.sha||callback.client!==route.client||callback.name!==route.name)throw new ReviewError('The review changed during sign-in. Start sign-in again.',409);
  await transaction(env,'consume',{kind:'login',state:u.searchParams.get('state'),slot,sha:route.sha,client:route.client,name:route.name,browserDigest:await nonceDigest(browserNonce(req))});
 }
 return proxy(req,env,route,slot,callback);
}
export default {
 async fetch(req,env,ctx){
  const u=new URL(req.url),slot=slotFromHost(u.hostname);
  if(!slot||u.protocol!=='https:'||!['GET','HEAD','POST','PUT','PATCH','DELETE','OPTIONS'].includes(req.method)||!await authorized(req,env,ctx))return page('Private review','Access is restricted to the authorized owner.',403);
  try{return await handlePublic(req,env,slot);}
  catch(e){const status=e instanceof ReviewError?e.status:503;console.warn('Public review operation',status,e instanceof ReviewError?e.message:'Unexpected internal failure');return page('Review unavailable',e instanceof ReviewError?e.message:'A review service operation failed.',status);}
 },
 async scheduled(event,env,ctx){if(env.GITHUB_REVIEW_TOKEN){const d=coordinator(env);await d.fetch('https://review.internal/cleanup');if(env.REVIEW_SMOKE_REVISION)await d.fetch('https://review.internal/smoke',{method:'POST'});}}
};

