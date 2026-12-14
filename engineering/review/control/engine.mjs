import {createHash} from 'node:crypto';
// Deterministic GitHub-only lifecycle. Provider operations are injected for tests.
export const REPO='codewptech/skillor', SHA=/^[0-9a-f]{40}$/, NAME=/^[a-z0-9][a-z0-9-]{0,125}$/;
export const key=(n,h,b)=>n+':'+h+':'+b;
export function spec(p){if(!p||p.state!=='open'||p.base?.ref!=='development'||p.base?.repo?.full_name!==REPO||p.head?.repo?.full_name!==REPO||['main','development'].includes(p.head.ref)||!Number.isSafeInteger(p.number)||p.number<1||!SHA.test(p.head.sha)||!SHA.test(p.base.sha))return null;return {id:String(p.number),head:p.head.sha,base:p.base.sha,branch:p.head.ref,author:p.user?.login,kind:'specific'};}
// GitHub limits Codespaces display names to 48 characters. Hash the full candidate identity.
export const label=r=>r.kind==='combined'?'skillor-review-combined-v4':'skillor-review-pr-'+createHash('sha256').update(key(r.id,r.provisionedHead||r.head,r.provisionedBase||r.base)).digest('hex').slice(0,24)+'-v4';
export const owns=(s,r)=>s?.repository?.full_name===REPO&&NAME.test(s.name||'')&&s.name===r.name&&s.display_name===label(r);
export const clean=s=>s?.git_status?.has_uncommitted_changes===false&&s?.git_status?.has_unpushed_changes===false;
export function safeFailure(error){const msg=String(error?.message||'');return /^(Provider (?:startup not confirmed; last state=|cannot start workspace: )[A-Za-z]+|Dirty workspace preserved|Registry ownership mismatch|Concurrency limit|Unverified integrated development|Untrusted or unverified candidate|Application failed after launching session disconnected|Cold-resume recovery could not restore application|Provider policy mismatch|Private application port not verified)$/.test(msg)?msg:'Activation failed; see private workflow stage diagnostics';}
export const stopped=s=>['Shutdown','Stopped','Archived'].includes(s?.state);
export const identity=r=>key(r.id,r.head,r.base);
export function blank(){return {version:1,rows:{},accepted:{}}}
export function validate(state){if(state?.version!==1||!state.rows||!state.accepted)throw Error('Invalid durable registry');for(const [id,r] of Object.entries(state.rows)){if(r.id!==id||!SHA.test(r.head||'')||!SHA.test(r.base||'')||!['specific','combined'].includes(r.kind)||r.kind==='combined'&&id!=='combined'||r.kind==='specific'&&!/^[1-9][0-9]*$/.test(id)||r.name&&!NAME.test(r.name)||r.provisionedHead&&!SHA.test(r.provisionedHead)||r.provisionedBase&&!SHA.test(r.provisionedBase)||r.targetHead&&!SHA.test(r.targetHead)||r.targetBase&&!SHA.test(r.targetBase))throw Error('Invalid registry row');}return state;}
export class Engine {
 constructor({api,state,save,enabled=false,authors=[],maxRunning=2,maxRetained=7}){this.api=api;this.state=validate(state);this.save=save;this.enabled=enabled;this.authors=new Set(authors);this.maxRunning=maxRunning;this.maxRetained=maxRetained;}
 async persist(){await this.save(this.state);}
 async retire(r){r.status='retired';await this.persist();if(!r.name)return true;let s=await this.api.space(r.name);if(!s){r.name=null;await this.persist();return true;}if(!owns(s,r))throw Error('Refusing unrelated Codespace '+r.name);
  if(!stopped(s)){await this.api.stop(s.name);s=await this.api.waitStopped(s.name);if(!s){r.name=null;await this.persist();return true;}if(!owns(s,r)||!stopped(s))throw Error('Stop not confirmed');}
  if(!clean(s)){r.status='retired-preserved';await this.persist();return false;}
  await this.api.delete(s.name);if(await this.api.space(s.name))throw Error('Delete not confirmed');r.name=null;await this.persist();return true;
 }
 async reconcile(){const prs=await this.api.pulls(),live=new Map(prs.map(spec).filter(Boolean).map(r=>[r.id,r]));const head=await this.api.development();if(!SHA.test(head))throw Error('Invalid development head');live.set('combined',{id:'combined',kind:'combined',head,base:head,branch:'development'});
  for(const [id,r] of Object.entries(this.state.rows)){const c=live.get(id),accepted=this.state.accepted[id]===identity(r);
   if(!c||accepted&&identity(r)===identity(c)){
    if(await this.retire(r)){delete this.state.rows[id];await this.persist();}
   }else if(identity(r)!==identity(c)){
    if(r.name){r.provisionedHead??=r.head;r.provisionedBase??=r.base;r.targetHead=c.head;r.targetBase=c.base;r.author=c.author;delete r.url;r.status='update-required';}
    else {Object.assign(r,c);delete r.targetHead;delete r.targetBase;delete r.provisionedHead;delete r.provisionedBase;r.status='not-created';}
    await this.persist();
   }
   else if(r.name){const s=await this.api.space(r.name);if(!s){r.name=null;r.status='not-created';await this.persist();}else if(!owns(s,r))throw Error('Registry ownership mismatch');else if(stopped(s)){r.status='stopped';delete r.url;await this.persist();}}
  }
  for(const [id,r] of live)if(!this.state.rows[id]&&this.state.accepted[id]!==identity(r)){this.state.rows[id]={...r,name:null,status:'not-created'};await this.persist();}
  return this.state;
 }
 async accept(id,h,b){if(id==='combined')throw Error('Combined preview cannot be retired by acceptance');const p=spec(await this.api.pr(Number(id)));if(!p||p.head!==h||p.base!==b)throw Error('Stale acceptance');this.state.accepted[id]=identity(p);await this.persist();if(this.state.rows[id]){const r=this.state.rows[id];if(await this.retire(r)){delete this.state.rows[id];await this.persist();}}}
 async open(id,h,b){if(!this.enabled)throw Error('Provider zero-overage confirmation missing');await this.reconcile();const r=this.state.rows[id];if(!r||r.status.startsWith('retired'))throw Error('No active review');const expected=id==='combined'?await this.api.development():r.targetHead||r.head,expectedBase=id==='combined'?expected:r.targetBase||r.base;if(expected!==h||expectedBase!==b)throw Error('Stale open request');const candidate={...r,head:expected,base:expectedBase};if(r.kind==='specific'&&(!this.authors.has(candidate.author)||!await this.api.baseline(candidate)))throw Error('Untrusted or unverified candidate');if(r.kind==='combined'&&this.api.combinedBaseline&&!await this.api.combinedBaseline(expected))throw Error('Unverified integrated development');
  let s=r.name?await this.api.space(r.name):null;if(s&&!owns(s,r))throw Error('Unrelated environment');
  const inventory=await this.api.spaces();const managed=inventory.filter(x=>x.repository?.full_name===REPO&&/^skillor-review-.*-v4$/.test(x.display_name));
  if((!s||stopped(s))&&managed.filter(x=>!stopped(x)).length>=this.maxRunning)throw Error('Concurrency limit');
  let phase='creation',createdNow=false;
  try{
   if(!s){
    Object.assign(r,{head:expected,base:expectedBase});delete r.provisionedHead;delete r.provisionedBase;
    const dup=managed.filter(x=>x.display_name===label(r));
    if(dup.length)throw Error('Unregistered environment exists: inspect before retrying');
    if(managed.length>=this.maxRetained)throw Error('Retention limit');
    r.status='creating';delete r.url;await this.persist();
    s=await this.api.create(r,expected);
    if(!NAME.test(s?.name||'')||s.repository?.full_name!==REPO||s.display_name!==label(r))throw Error('Unverified creation response');
    r.name=s.name;createdNow=true;await this.persist();
   }else if(stopped(s)){phase='startup';r.status='starting';delete r.url;await this.persist();await this.api.start(s.name);}
   phase='startup';r.status='starting';delete r.url;await this.persist();
   const live=await this.api.waitReady(r.name);if(!owns(live,r)||live.idle_timeout_minutes!==5)throw Error('Provider policy mismatch');
   phase='verification';
   if(!createdNow&&(r.head!==expected||r.base!==expectedBase)){if(!clean(live))throw Error('Review environment has unsaved changes');await this.api.updateCandidate(live.name,expected,candidate.branch);}
   const port=await this.api.verify(live.name,expected,candidate);
   if(!port||port.visibility!=='private'||port.sourcePort!==3000||!port.browseUrl||!/^https:\/\/[a-z0-9-]+-3000\.[a-z0-9.-]+\/?$/.test(port.browseUrl))throw Error('Private application port not verified');
   if(r.kind==='specific'){const p=spec(await this.api.pr(Number(id)));if(!p||identity(p)!==identity(candidate))throw Error('Candidate changed during startup');}else if(await this.api.development()!==expected)throw Error('Development changed during startup');
   r.provisionedHead??=r.head;r.provisionedBase??=r.base;r.head=expected;r.base=expectedBase;delete r.targetHead;delete r.targetBase;r.status='verified';r.url=port.browseUrl;r.verifiedAt=new Date().toISOString();delete r.failure;await this.persist();return r;
  }catch(e){r.status=phase==='creation'?'creation-failed':phase==='startup'?'startup-failed':'verification-failed';delete r.url;r.failure=safeFailure(e);await this.persist();if(r.name){try{const v=await this.api.space(r.name);if(owns(v,r)&&!stopped(v))await this.api.stop(v.name);}catch(stopError){console.error('Review cleanup failed; inspect registered environment before retrying');}}throw e;}
 }
 async repairAll({last='53'}={}){
  await this.reconcile();const rows=Object.values(this.state.rows).filter(r=>r.name&&!r.status.startsWith('retired'));
  rows.sort((a,b)=>a.id===last?1:b.id===last?-1:a.kind==='combined'?-1:b.kind==='combined'?1:Number(a.id)-Number(b.id));
  const results=[];
  for(const r of rows){
   try{
    const before=await this.api.space(r.name),wasStopped=stopped(before);if(!owns(before,r))throw Error('Registry ownership mismatch');if(!clean(before))throw Error('Dirty workspace preserved');
    const h=r.targetHead||r.head,b=r.targetBase||r.base;
    const ready=await this.open(r.id,h,b);
    results.push({id:r.id,head:ready.head,status:'verified'});
    // Return other originally sleeping workspaces to sleep after testing, so
    // the requested last preview is available without extra compute.
    if(r.id!==last&&wasStopped){await this.api.stop(r.name);await this.api.waitStopped(r.name);r.status='stopped';delete r.url;await this.persist();}
   }catch(error){results.push({id:r.id,status:'failed',error:safeFailure(error)});}
  }
  return results;
 }

}
