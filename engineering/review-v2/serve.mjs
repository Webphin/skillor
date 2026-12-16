import { createServer, request } from 'node:http';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
const [revision,state]=process.argv.slice(2);
if(!/^[a-f0-9]{40}$/.test(revision||'')||!state)throw Error('Invalid supervisor arguments');
const client=createHash('sha256').update((process.env.NUXT_AUTH0_CLIENT_ID||'').trim()).digest('hex').slice(0,16);
const stageFile=join(state,'stage');
const pidFile=join(state,'supervisor.pid');
writeFileSync(stageFile,'configuration\n',{mode:0o600});
const authFile=join(state,'authentication');
writeFileSync(authFile,'checking\n',{mode:0o600});
function authenticationStatus(){
 try{const value=readFileSync(authFile,'utf8').trim();return /^(checking|ok|unavailable-(http-[1-5][0-9][0-9]|target|cookie|network|probe))$/.test(value)?value:'checking';}catch{return 'checking';}
}
const databaseFile=join(state,'database');
writeFileSync(databaseFile,'checking\n',{mode:0o600});
function databaseStatus(){
 try{const value=readFileSync(databaseFile,'utf8').trim();return ['checking','ok','unavailable'].includes(value)?value:'checking';}catch{return 'checking';}
}
let child,ended=false,stopping=false;
const stages=/^(?:configuration(?:-(?:codespaces|repository|forwarding|missing-(?:DATABASE_URL|DIRECT_URL|NUXT_AUTH0_DOMAIN|NUXT_AUTH0_CLIENT_ID|NUXT_AUTH0_CLIENT_SECRET|NUXT_AUTH0_SESSION_SECRET)|auth0-domain|auth0-client|session-secret|database-url|database-host|database-name|database-role|database-tls))?|dependencies|build|application|database|authentication|ready|error:(?:configuration(?:-(?:codespaces|repository|forwarding|missing-(?:DATABASE_URL|DIRECT_URL|NUXT_AUTH0_DOMAIN|NUXT_AUTH0_CLIENT_ID|NUXT_AUTH0_CLIENT_SECRET|NUXT_AUTH0_SESSION_SECRET)|auth0-domain|auth0-client|session-secret|database-url|database-host|database-name|database-role|database-tls))?|dependencies|build|application|database|authentication|ready))$/;
function phase(){
 if(ended)return 'error:application';
 try{const value=readFileSync(stageFile,'utf8').trim();return stages.test(value)?value:'configuration';}catch{return 'configuration';}
}
const server=createServer(async(req,res)=>{
 if(req.url==='/__skillor_review_ready'){
  let stage=phase();
  if(stage==='ready'){
   try{const r=await fetch('http://127.0.0.1:3100/api/v1/health',{signal:AbortSignal.timeout(2500)});if(!r.ok||(await r.json()).status!=='ok')stage='error:application';}catch{stage='error:application';}
  }
  res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});
  return res.end(JSON.stringify({status:stage==='ready'?'ok':stage.startsWith('error:')?'error':'starting',stage,revision,client,database:databaseStatus(),authentication:authenticationStatus()}));
 }
 if(phase()!=='ready'){res.writeHead(503,{'cache-control':'no-store'});return res.end('Review application is not ready');}
 const headers={...req.headers};
 for(const key of Object.keys(headers))if(key==='x-github-token'||key.startsWith('cf-access-')||key==='cf-authorization')delete headers[key];
 const envelope=headers['x-skillor-review-auth-envelope']==='1'&&req.method==='GET'&&['/auth/login','/auth/callback','/auth/logout'].includes(new URL(req.url,'http://localhost').pathname);
 delete headers['x-skillor-review-auth-envelope'];
 const upstream=request({hostname:'127.0.0.1',port:3100,path:req.url,method:req.method,headers},r=>{
  if(envelope&&[302,303,307,308].includes(r.statusCode)&&typeof r.headers.location==='string'){
   r.resume();
   res.writeHead(200,{'content-type':'application/vnd.skillor.review-auth+json','cache-control':'private, no-store'});
   return res.end(JSON.stringify({status:r.statusCode,location:r.headers.location,cookies:r.headers['set-cookie']||[]}));
  }
  res.writeHead(r.statusCode||502,r.headers);r.pipe(res);
 });
 upstream.on('error',()=>{if(!res.headersSent)res.writeHead(503,{'cache-control':'no-store'});res.end('Review application unavailable');});
 req.on('aborted',()=>upstream.destroy());req.pipe(upstream);
});
server.on('error',e=>{console.error('Review supervisor listener failed:',e.code||e.name);process.exit(1);});
server.listen(3000,'0.0.0.0',()=>{
 writeFileSync(pidFile,String(process.pid)+'\n',{mode:0o600});
 console.log('Review supervisor listening at http://localhost:3000');
 child=spawn('bash',['engineering/review-v2/launch.sh','run'],{env:process.env,stdio:'inherit'});
 child.on('error',()=>{ended=true;});
 child.on('exit',()=>{if(!phase().startsWith('error:'))ended=true;});
});
const stop=()=>{if(stopping)return;stopping=true;child?.kill('SIGTERM');server.close();setTimeout(()=>process.exit(0),1500).unref();};
process.on('SIGTERM',stop);process.on('SIGINT',stop);

