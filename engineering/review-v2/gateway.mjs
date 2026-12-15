const REPO='codewptech/skillor';
const ROOT='/repos/'+REPO;
const CONFIG='.devcontainer/review/devcontainer.json';
const PREFIX='skrev2-';
const BOOTSTRAP=[CONFIG,'engineering/review-v2/launch.sh','engineering/review-v2/serve.mjs'];
const HOST='review.skillor.in';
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

const AUTH0_ORIGIN='https://skillor-us-prod.us.auth0.com';
const REVIEW_ORIGIN=/^https:\/\/[a-z0-9-]{1,128}-3000\.app\.github\.dev$/;
function authConfigured(env){
 if(!/^[A-Za-z0-9_-]+$/.test(env.AUTH0_REVIEW_CLIENT_ID||'')||!env.AUTH0_MANAGEMENT_CLIENT_ID||!env.AUTH0_MANAGEMENT_CLIENT_SECRET||env.AUTH0_REVIEW_CLIENT_ID===env.AUTH0_MANAGEMENT_CLIENT_ID)throw new ReviewError('Real development authentication is not configured. Add the isolated Auth0 gateway credentials.');
}
export async function authClientFingerprint(id){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id));
 return Array.from(new Uint8Array(bytes)).map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,16);
}
export function desiredAuthUrls(client,add,remove){
 const fields={callbacks:['/auth/callback'],allowed_logout_urls:['','/'],web_origins:['']};
 const result={};
 for(const [key,suffixes] of Object.entries(fields)){
  const old=Array.isArray(client[key])?client[key]:[];
  if(old.some(x=>typeof x!=='string'||x.includes('*')))throw new ReviewError('Remove wildcard URLs from the isolated Auth0 development application.');
  const deleted=new Set(remove.flatMap(o=>suffixes.map(s=>o+s)));
  const added=add.flatMap(o=>suffixes.map(s=>o+s));
  if(![...add,...remove].every(o=>REVIEW_ORIGIN.test(o)))throw new ReviewError('Invalid review origin.');
  result[key]=[...new Set([...old.filter(x=>!deleted.has(x)),...added])];
 }
 return result;
}
async function authRequest(path,token,method='GET',body){
 const r=await fetch(AUTH0_ORIGIN+path,{method,headers:{authorization:'Bearer '+token,accept:'application/json',...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw new ReviewError('Auth0 management request failed (HTTP '+r.status+').');
 return r.json();
}
async function managementToken(env){
 authConfigured(env);
 const r=await fetch(AUTH0_ORIGIN+'/oauth/token',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({grant_type:'client_credentials',client_id:env.AUTH0_MANAGEMENT_CLIENT_ID,client_secret:env.AUTH0_MANAGEMENT_CLIENT_SECRET,audience:AUTH0_ORIGIN+'/api/v2/'}),redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw new ReviewError('Auth0 management authorization failed (HTTP '+r.status+').');
 const v=await r.json();if(!v.access_token)throw new ReviewError('Auth0 management token missing.');
 return {token:v.access_token,expires:Date.now()+Math.max(0,Math.min(Number(v.expires_in)||0,3600)-60)*1000};
}

async function gh(env,path,method='GET',body){
 if(!env.GITHUB_REVIEW_TOKEN)throw new ReviewError('GitHub authorization has not been configured.');
 const r=await fetch('https://api.github.com'+path,{method,headers:{authorization:'Bearer '+env.GITHUB_REVIEW_TOKEN,accept:'application/vnd.github+json','x-github-api-version':'2022-11-28','user-agent':'Skillor-Review-v2',...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(20000)});
 if(r.status===404)return null;
 if(!r.ok){console.warn('GitHub review API',method,path.split('?')[0],r.status);throw new ReviewError('GitHub rejected the review operation (HTTP '+r.status+').',r.status===401||r.status===403?503:502);}
 return r.status===204?{}:r.json();
}
async function revision(env,slot){
 const base=(await gh(env,ROOT+'/git/ref/heads/development'))?.object?.sha;
 if(!SHA.test(base||''))throw new ReviewError('Development revision unavailable.');
 if(slot==='combined')return {sha:base,base};
 const p=await gh(env,ROOT+'/pulls/'+slot.slice(3));
 if(!p||p.state!=='open'||p.base?.ref!=='development')throw new ReviewError('This specific review is closed or unavailable.',410);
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
async function remove(env,c){await gh(env,csPath(c),'DELETE');}
function readyReceipt(status,c,after){
 const url='https://'+c.name+'-3000.app.github.dev';
 const s=status?.statuses?.find(x=>x.context==='skillor-review-v2/'+c.name);
 if(!s||s.target_url!==url||Date.parse(s.updated_at)<after)return null;
 return s;
}
export class ReviewCoordinator{
 constructor(state,env){this.state=state;this.env=env;this.tail=Promise.resolve();this.authToken=null;}
 async syncAuth(add=[],remove=[]){
  if(!add.length&&!remove.length)return;
  authConfigured(this.env);
  if(!this.authToken||this.authToken.expires<=Date.now())this.authToken=await managementToken(this.env);
  const path='/api/v2/clients/'+encodeURIComponent(this.env.AUTH0_REVIEW_CLIENT_ID);
  const query='?fields=client_id,name,app_type,callbacks,allowed_logout_urls,web_origins&include_fields=true';
  const client=await authRequest(path+query,this.authToken.token);
  if(client.client_id!==this.env.AUTH0_REVIEW_CLIENT_ID||client.app_type!=='regular_web'||!/^Skillor\s*[-–—]\s*Development$/.test(client.name||''))throw new ReviewError('Auth0 target is not the isolated Skillor Development application.');
  const next=desiredAuthUrls(client,add,remove);
  const changed=Object.keys(next).some(key=>JSON.stringify(next[key])!==JSON.stringify(client[key]||[]));
  if(changed)await authRequest(path,this.authToken.token,'PATCH',next);
  const verified=changed?await authRequest(path+query,this.authToken.token):client;
  for(const key of Object.keys(next))if(next[key].some(x=>!verified[key]?.includes(x))||remove.some(o=>!add.includes(o)&&verified[key]?.some(x=>x===o||x===o+'/'||x===o+'/auth/callback')))throw new ReviewError('Auth0 callback verification failed.');
 }
 async removeOwned(c){
  const origin='https://'+c.name+'-3000.app.github.dev';
  // Remove callback permission before deleting a previously approved review origin.
  await this.syncAuth([],[origin]);
  await remove(this.env,c);
 }
 fetch(req){const run=this.tail.then(()=>this.handle(req));this.tail=run.catch(()=>{});return run;}
 async handle(req){
  try{
   const path=new URL(req.url).pathname;
   if(path==='/cleanup'){await this.cleanup();return new Response('ok');}
   const slot=slotFromPath(path);
   if(!slot)return page('Not found','Use the Combined or a specific PR review URL.',404);
   return await this.open(slot);
  }catch(e){const s=e instanceof ReviewError?e.status:503;if(s!==202)console.warn('Review operation',s,e instanceof ReviewError?e.message:'Unexpected internal failure');return page(s===202?'Preparing review':'Review unavailable',e instanceof ReviewError?e.message:'A review service operation failed. No stale site will be opened.',s,s===202);}
 }
 async open(slot){
  const env=this.env;authConfigured(env);const r=await revision(env,slot),tag=slotTag(slot,r.sha);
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
   c=await gh(env,ROOT+'/codespaces','POST',{ref:r.sha,devcontainer_path:CONFIG,machine:machine.name,display_name:tag,idle_timeout_minutes:5,multi_repo_permissions_opt_out:true});
   if(!c?.name||!NAME.test(c.name))throw new ReviewError('Codespace creation returned no usable name.');
   await this.state.storage.put('wake:'+slot,{name:c.name,sha:r.sha,at});
   return page('Creating review','GitHub is preparing the exact requested revision.',202,true);
  }
  if(stopped(c)){
   if(wake?.name===c.name&&wake.sha===r.sha&&wake.startRequested&&Date.now()-wake.at<45000)return page('Starting review','GitHub is processing the restart.',202,true);
   const at=Date.now();
   await gh(env,csPath(c)+'/start','POST');
   await this.state.storage.put('wake:'+slot,{name:c.name,sha:r.sha,at,startRequested:true});
   return page('Starting review','The private Codespace is being restarted.',202,true);
  }
  if(['Failed','Deleted','Unavailable'].includes(c.state))throw new ReviewError('GitHub reports a failed review Codespace. Inspect GitHub Codespaces.');
  if(c.state!=='Available')return page('Preparing review','GitHub reports: '+c.state+'.',202,true);
  if(c.git_status?.has_uncommitted_changes||c.git_status?.has_unpushed_changes)throw new ReviewError('The review checkout was modified. A clean environment is required.',409);
  if(!wake||wake.name!==c.name||wake.sha!==r.sha){wake={name:c.name,sha:r.sha,at:Date.parse(c.created_at)};await this.state.storage.put('wake:'+slot,wake);}
  const receipt=readyReceipt(await gh(env,ROOT+'/commits/'+r.sha+'/status'),c,wake.at-5000);
  if(receipt?.state==='failure'||receipt?.state==='error')throw new ReviewError('The application failed its startup or health verification.');
  if(receipt?.state!=='success'){
   if(Date.now()-wake.at>12*60000)throw new ReviewError('The application did not provide a fresh readiness receipt. Inspect startup logs.');
   return page('Building review','Waiting for the exact revision and successful local application health check.',202,true);
  }
  const fingerprint=await authClientFingerprint(env.AUTH0_REVIEW_CLIENT_ID);
  if(receipt.description!=='Auth ready; client='+fingerprint)throw new ReviewError('The Codespace authentication configuration does not match the isolated Auth0 application.');
  const origin='https://'+c.name+'-3000.app.github.dev';
  await this.syncAuth([origin],[]);
  const latest=await revision(env,slot);
  if(latest.sha!==r.sha)return page('Updating review','Development or the PR changed during preparation.',202,true);
  return new Response(null,{status:302,headers:{...headers,location:receipt.target_url}});
 }
 async cleanup(){
  const env=this.env;authConfigured(env);const all=await inventory(env);
  const bySlot=new Map();
  for(const c of all){const slot=TAG.exec(c.display_name)[1];if(!bySlot.has(slot))bySlot.set(slot,[]);bySlot.get(slot).push(c);}
  for(const [slot,items] of bySlot){
   let target;
   try{target=await revision(env,slot);}catch(e){
    if(e instanceof ReviewError&&e.status===410){for(const c of items)await this.removeOwned(c);await this.state.storage.delete('wake:'+slot);}
    continue;
   }
   for(const c of items)if(stopped(c)&&c.display_name!==slotTag(slot,target.sha))await this.removeOwned(c);
  }
 }
}
const decoder=new TextDecoder();
function b64url(s){return Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-s.length%4)%4)),x=>x.charCodeAt(0));}
let jwks=null,jwksUntil=0;
async function authorized(req,env){
 const deny=reason=>{console.warn('Access validation',reason);return false;};
 const token=req.headers.get('cf-access-jwt-assertion');
 if(!token||!env.ACCESS_AUD||!env.ACCESS_ISSUER||!env.OWNER_EMAIL)return deny('missing assertion or configuration');
 try{
  const parts=token.split('.');if(parts.length!==3)return deny('invalid JWT structure');
  const head=JSON.parse(decoder.decode(b64url(parts[0]))),claims=JSON.parse(decoder.decode(b64url(parts[1])));
  const now=Math.floor(Date.now()/1000);
  if(head.alg!=='RS256')return deny('algorithm');
  if(claims.iss!==env.ACCESS_ISSUER)return deny('issuer');
  if(!Array.isArray(claims.aud)||!claims.aud.includes(env.ACCESS_AUD))return deny('audience');
  if(!Number.isFinite(claims.exp)||claims.exp<=now||(claims.nbf!=null&&(!Number.isFinite(claims.nbf)||claims.nbf>now)))return deny('expired or not active');
  if(String(claims.email).toLowerCase()!==env.OWNER_EMAIL.toLowerCase())return deny('owner identity');
  if(!jwks||Date.now()>jwksUntil||!jwks.some(k=>k.kid===head.kid)){
   const r=await fetch(env.ACCESS_ISSUER+'/cdn-cgi/access/certs',{redirect:'error',signal:AbortSignal.timeout(8000)});
   if(!r.ok)return deny('issuer certificate fetch');jwks=(await r.json()).keys;jwksUntil=Date.now()+300000;
  }
  const jwk=jwks.find(k=>k.kid===head.kid);if(!jwk)return deny('unknown signing key');
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,b64url(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1]))||deny('signature');
 }catch{return deny('verification exception');}
}
export default {
 async fetch(req,env){
  const u=new URL(req.url);
  if(u.hostname!==HOST||u.protocol!=='https:'||req.method!=='GET'||!await authorized(req,env))return page('Private review','Access is restricted to the authorized owner.',403);
  if(!slotFromPath(u.pathname))return page('Not found','Use the Combined or a specific PR review URL.',404);
  const id=env.COORDINATOR.idFromName('skillor');
  return env.COORDINATOR.get(id).fetch('https://review.internal'+u.pathname);
 },
 async scheduled(event,env,ctx){if(env.GITHUB_REVIEW_TOKEN)ctx.waitUntil(env.COORDINATOR.get(env.COORDINATOR.idFromName('skillor')).fetch('https://review.internal/cleanup'));}
};
