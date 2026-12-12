import {execFileSync} from 'node:child_process';
import {REPO,label,NAME,SHA} from './engine.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export function verificationScript(h){if(!SHA.test(h))throw Error('Invalid SHA');return 'EXPECTED='+h+'\n'+"set -Eeuo pipefail\nstage=workspace\ntrap 'printf \"REVIEW_STAGE_FAILED=%s line=%s\\n\" \"$stage\" \"$LINENO\" >&2' ERR\nprintf 'REVIEW_STAGE=%s\\n' \"$stage\"\ncd /workspaces/skillor\nstage=revision\nactual=$(git rev-parse HEAD)\nprintf 'REVIEW_STAGE=revision expected=%s actual=%s\\n' \"$EXPECTED\" \"$actual\"\ntest \"$actual\" = \"$EXPECTED\"\nstage=credential-boundary\nif [[ -n \"${DATABASE_URL:-}${DIRECT_URL:-}${NUXT_AUTH0_CLIENT_SECRET:-}${NUXT_AUTH0_SESSION_SECRET:-}${AWS_SECRET_ACCESS_KEY:-}\" ]]; then echo 'Unexpected application credentials; refusing to run' >&2; exit 1; fi\nstage=build-readiness\nprintf 'REVIEW_STAGE=%s\\n' \"$stage\"\nfor i in $(seq 1 45); do test -s .output/server/index.mjs && break; sleep 2; done\nif ! test -s .output/server/index.mjs; then\n  stage=build-recovery\n  printf 'REVIEW_STAGE=%s\\n' \"$stage\"\n  if ps -eo comm= | grep -Eq '^(npm ci|npm install|npm run build|npm exec|nuxt)
export class GitHub {
 constructor(token){if(!token)throw Error('Missing dedicated Codespaces token');this.env={...process.env,GH_TOKEN:token,GH_PROMPT_DISABLED:'1',GIT_TERMINAL_PROMPT:'0'};}
 gh(a,timeout=120000){return execFileSync('gh',a,{encoding:'utf8',env:this.env,stdio:['ignore','pipe','pipe'],timeout}).trim();}
 api(p,a=[]){const v=this.gh(['api',p,...a]);return v?JSON.parse(v):null;}
 pages(p,field){return JSON.parse(this.gh(['api','--paginate','--slurp',p+(p.includes('?')?'&':'?')+'per_page=100'])).flatMap(x=>field?x[field]:x);}
 pulls(){return this.pages('repos/'+REPO+'/pulls?state=open&base=development');}
 pr(n){return this.api('repos/'+REPO+'/pulls/'+n);}
 development(){return this.api('repos/'+REPO+'/branches/development').commit.sha;}
 spaces(){return this.pages('user/codespaces','codespaces');}
 space(n){if(!NAME.test(n))throw Error('Invalid provider name');try{return this.api('user/codespaces/'+n);}catch(e){if(/HTTP 404/.test(String(e.stderr)))return null;throw e;}}
 stop(n){return this.api('user/codespaces/'+n+'/stop',['-X','POST']);}
 start(n){return this.api('user/codespaces/'+n+'/start',['-X','POST']);}
 delete(n){return this.api('user/codespaces/'+n,['-X','DELETE']);}
 create(r,expected){if(!SHA.test(expected)||typeof r.branch!=='string'||!r.branch)throw Error('Invalid candidate ref');const current=this.api('repos/'+REPO+'/branches/'+encodeURIComponent(r.branch)).commit.sha;if(current!==expected)throw Error('Branch changed before provisioning');return this.api('repos/'+REPO+'/codespaces',['-X','POST','-f','ref='+r.branch,'-f','display_name='+label(r),'-f','machine=basicLinux32gb','-F','idle_timeout_minutes='+5,'-F','retention_period_minutes=1440','-F','multi_repo_permissions_opt_out=true','-f','devcontainer_path=.devcontainer/review/devcontainer.json']);}
 async waitStopped(n){for(let i=0;i<24;i++){const s=this.space(n);if(!s||['Shutdown','Stopped','Archived'].includes(s.state))return s;await sleep(5000);}throw Error('Stop not confirmed');}
 async waitReady(n){for(let i=0;i<90;i++){const s=this.space(n);if(s?.state==='Available')return s;if(!s||['Failed','Deleted'].includes(s.state))throw Error('Codespace unavailable');await sleep(5000);}throw Error('Startup not confirmed');}
 async baseline(r){const exact=p=>p?.number===Number(r.id)&&p.head?.sha===r.head&&p.base?.sha===r.base&&p.base?.ref==='development';const checks=this.pages('repos/'+REPO+'/commits/'+r.head+'/check-runs','check_runs').filter(c=>c.name==='Development baseline'&&c.app?.id===15368&&c.head_sha===r.head&&c.pull_requests?.some(exact)).sort((a,b)=>b.id-a.id);const c=checks[0];if(!c||c.status!=='completed'||c.conclusion!=='success')return false;const m=String(c.details_url).match(/^https:\/\/github\.com\/codewptech\/skillor\/actions\/runs\/([0-9]+)\/job\/[0-9]+$/);if(!m)return false;const run=this.api('repos/'+REPO+'/actions/runs/'+m[1]);return run.event==='pull_request'&&run.head_sha===r.head&&run.path==='.github/workflows/engineering-review-v1.yml'&&run.check_suite_id===c.check_suite?.id&&run.status==='completed'&&run.conclusion==='success'&&run.pull_requests?.some(exact);}
 ssh(n,command,timeout=120000){if(!NAME.test(n))throw Error('Invalid name');return this.gh(['codespace','ssh','-c',n,'--',command],timeout);}
 async updateCombined(n,h){if(!SHA.test(h))throw Error('Invalid SHA');this.ssh(n,"cd /workspaces/skillor && test -z \"$(git status --porcelain)\" && git fetch origin development && test \"$(git rev-parse origin/development)\" = "+h+" && git checkout --detach "+h+" && npm ci && npx --no-install prisma generate && SKILLOR_REVIEW_PUBLIC_ONLY=1 npm run build && bash engineering/review/start.sh",600000);}
 async verify(n,h){if(!SHA.test(h))throw Error('Invalid SHA');const output=this.ssh(n,'bash -lc '+shellQuote(verificationScript(h)),600000);console.log(output);if(!output.split('\n').includes('REVIEW_RUNTIME_VERIFIED='+h))throw Error('Remote runtime verification marker missing');
  let port;
  for(let attempt=0;attempt<12;attempt++){const ports=JSON.parse(this.gh(['codespace','ports','-c',n,'--json','sourcePort,visibility,browseUrl']));port=ports.find(x=>x.sourcePort===3000);if(port)break;await sleep(2500);}
  if(!port)throw Error('Application is healthy but port 3000 was not forwarded');
  this.gh(['codespace','ports','visibility','3000:private','-c',n]);const ports=JSON.parse(this.gh(['codespace','ports','-c',n,'--json','sourcePort,visibility,browseUrl']));port=ports.find(x=>x.sourcePort===3000);if(!port||port.visibility!=='private')throw Error('Private port verification failed');return port;}
}
; then echo 'Setup is still running; refusing concurrent build' >&2; exit 1; fi\n  npm ci --no-audit --no-fund\n  npx --no-install prisma generate\n  SKILLOR_REVIEW_PUBLIC_ONLY=1 npm run build\nfi\ntest -s .output/server/index.mjs\nstage=start\nprintf 'REVIEW_STAGE=%s\\n' \"$stage\"\nbash engineering/review/start.sh\nstage=runtime-commit\nprintf 'REVIEW_STAGE=%s\\n' \"$stage\"\ntest \"$(cat /tmp/skillor-review/commit)\" = \"$EXPECTED\"\nstage=health\nprintf 'REVIEW_STAGE=%s\\n' \"$stage\"\ncurl -fsS --max-time 10 http://127.0.0.1:3000/api/v1/health >/dev/null\nstage=homepage\nprintf 'REVIEW_STAGE=%s\\n' \"$stage\"\ncurl -fsS --max-time 10 http://127.0.0.1:3000/ >/dev/null\nprintf 'REVIEW_RUNTIME_VERIFIED=%s\\n' \"$EXPECTED\"";}
export const shellQuote=s=>"'"+s.replaceAll("'","'\"'\"'")+"'";

export class GitHub {
 constructor(token){if(!token)throw Error('Missing dedicated Codespaces token');this.env={...process.env,GH_TOKEN:token,GH_PROMPT_DISABLED:'1',GIT_TERMINAL_PROMPT:'0'};}
 gh(a,timeout=120000){return execFileSync('gh',a,{encoding:'utf8',env:this.env,stdio:['ignore','pipe','pipe'],timeout}).trim();}
 api(p,a=[]){const v=this.gh(['api',p,...a]);return v?JSON.parse(v):null;}
 pages(p,field){return JSON.parse(this.gh(['api','--paginate','--slurp',p+(p.includes('?')?'&':'?')+'per_page=100'])).flatMap(x=>field?x[field]:x);}
 pulls(){return this.pages('repos/'+REPO+'/pulls?state=open&base=development');}
 pr(n){return this.api('repos/'+REPO+'/pulls/'+n);}
 development(){return this.api('repos/'+REPO+'/branches/development').commit.sha;}
 spaces(){return this.pages('user/codespaces','codespaces');}
 space(n){if(!NAME.test(n))throw Error('Invalid provider name');try{return this.api('user/codespaces/'+n);}catch(e){if(/HTTP 404/.test(String(e.stderr)))return null;throw e;}}
 stop(n){return this.api('user/codespaces/'+n+'/stop',['-X','POST']);}
 start(n){return this.api('user/codespaces/'+n+'/start',['-X','POST']);}
 delete(n){return this.api('user/codespaces/'+n,['-X','DELETE']);}
 create(r,expected){if(!SHA.test(expected)||typeof r.branch!=='string'||!r.branch)throw Error('Invalid candidate ref');const current=this.api('repos/'+REPO+'/branches/'+encodeURIComponent(r.branch)).commit.sha;if(current!==expected)throw Error('Branch changed before provisioning');return this.api('repos/'+REPO+'/codespaces',['-X','POST','-f','ref='+r.branch,'-f','display_name='+label(r),'-f','machine=basicLinux32gb','-F','idle_timeout_minutes='+5,'-F','retention_period_minutes=1440','-F','multi_repo_permissions_opt_out=true','-f','devcontainer_path=.devcontainer/review/devcontainer.json']);}
 async waitStopped(n){for(let i=0;i<24;i++){const s=this.space(n);if(!s||['Shutdown','Stopped','Archived'].includes(s.state))return s;await sleep(5000);}throw Error('Stop not confirmed');}
 async waitReady(n){for(let i=0;i<90;i++){const s=this.space(n);if(s?.state==='Available')return s;if(!s||['Failed','Deleted'].includes(s.state))throw Error('Codespace unavailable');await sleep(5000);}throw Error('Startup not confirmed');}
 async baseline(r){const exact=p=>p?.number===Number(r.id)&&p.head?.sha===r.head&&p.base?.sha===r.base&&p.base?.ref==='development';const checks=this.pages('repos/'+REPO+'/commits/'+r.head+'/check-runs','check_runs').filter(c=>c.name==='Development baseline'&&c.app?.id===15368&&c.head_sha===r.head&&c.pull_requests?.some(exact)).sort((a,b)=>b.id-a.id);const c=checks[0];if(!c||c.status!=='completed'||c.conclusion!=='success')return false;const m=String(c.details_url).match(/^https:\/\/github\.com\/codewptech\/skillor\/actions\/runs\/([0-9]+)\/job\/[0-9]+$/);if(!m)return false;const run=this.api('repos/'+REPO+'/actions/runs/'+m[1]);return run.event==='pull_request'&&run.head_sha===r.head&&run.path==='.github/workflows/engineering-review-v1.yml'&&run.check_suite_id===c.check_suite?.id&&run.status==='completed'&&run.conclusion==='success'&&run.pull_requests?.some(exact);}
 ssh(n,command,timeout=120000){if(!NAME.test(n))throw Error('Invalid name');return this.gh(['codespace','ssh','-c',n,'--',command],timeout);}
 async updateCombined(n,h){if(!SHA.test(h))throw Error('Invalid SHA');this.ssh(n,"cd /workspaces/skillor && test -z \"$(git status --porcelain)\" && git fetch origin development && test \"$(git rev-parse origin/development)\" = "+h+" && git checkout --detach "+h+" && npm ci && npx --no-install prisma generate && SKILLOR_REVIEW_PUBLIC_ONLY=1 npm run build && bash engineering/review/start.sh",600000);}
 async verify(n,h){if(!SHA.test(h))throw Error('Invalid SHA');const output=this.ssh(n,'bash -lc '+shellQuote(verificationScript(h)),600000);console.log(output);if(!output.split('\n').includes('REVIEW_RUNTIME_VERIFIED='+h))throw Error('Remote runtime verification marker missing');
  let port;
  for(let attempt=0;attempt<12;attempt++){const ports=JSON.parse(this.gh(['codespace','ports','-c',n,'--json','sourcePort,visibility,browseUrl']));port=ports.find(x=>x.sourcePort===3000);if(port)break;await sleep(2500);}
  if(!port)throw Error('Application is healthy but port 3000 was not forwarded');
  this.gh(['codespace','ports','visibility','3000:private','-c',n]);const ports=JSON.parse(this.gh(['codespace','ports','-c',n,'--json','sourcePort,visibility,browseUrl']));port=ports.find(x=>x.sourcePort===3000);if(!port||port.visibility!=='private')throw Error('Private port verification failed');return port;}
}
