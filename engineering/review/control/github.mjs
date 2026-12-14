import {execFileSync} from 'node:child_process';
import {readFileSync,existsSync} from 'node:fs';
import {REPO,label,NAME,SHA} from './engine.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export const nodeToolchainScript="review_node_path() {\n  local d\n  for d in /usr/local/share/nvm/current/bin /usr/local/bin /usr/bin /opt/node/bin \"$HOME/.nvm/current/bin\" /usr/local/share/nvm/versions/node/v24*/bin \"$HOME\"/.nvm/versions/node/v24*/bin; do\n    if [[ -x \"$d/node\" && -x \"$d/npm\" && -x \"$d/npx\" ]] && [[ $(\"$d/node\" -p 'process.versions.node.split(\".\")[0]') == 24 ]]; then\n      export PATH=\"$d:$PATH\"; hash -r; return 0\n    fi\n  done\n  if command -v node >/dev/null && command -v npm >/dev/null && command -v npx >/dev/null && [[ $(node -p 'process.versions.node.split(\".\")[0]') == 24 ]]; then return 0; fi\n  echo 'REVIEW_STAGE_FAILED=node-toolchain; Node 24 and npm not found; inspect Codespace creation logs for recovery mode' >&2\n  return 127\n}\nreview_node_path\nprintf 'REVIEW_NODE=%s NPM=%s\\n' \"$(node --version)\" \"$(npm --version)\"";
export function verificationScript(h,{target=null,runtime=null}={}){
 if(!SHA.test(h))throw Error('Invalid SHA');
 if(target&&(!/^https:\/\/[a-z0-9-]+-3000\.app\.github\.dev$/.test(target.origin)||!target.clientId||!target.databaseHost))throw Error('Invalid approved target');
 const pin=target?JSON.stringify(target):'';
 const source=runtime??readFileSync(new URL('./runtime.sh',import.meta.url),'utf8');
 return 'EXPECTED='+h+'\n'+
 `set -Eeuo pipefail
stage=workspace
trap 'printf "REVIEW_STAGE_FAILED=%s line=%s\\n" "$stage" "$LINENO" >&2' ERR
cd /workspaces/skillor
test "$(git rev-parse HEAD)" = "$EXPECTED"
test -z "$(git status --porcelain)"
stage=node-toolchain
`+nodeToolchainScript+`
stage=credential-boundary
umask 077
mkdir -p /workspaces/.skillor-review "$HOME/.config/skillor-review"
approval="$HOME/.config/skillor-review/approved-target.json"
mode=public-only
if test -f engineering/review/mode.sh; then
  test -n `+shellQuote(pin)+` || { echo 'Authenticated preview origin not approved'; exit 1; }
  printf '%s\\n' `+shellQuote(pin)+` > "$approval"
  cp "$approval" /workspaces/.skillor-review/approved-target.json
  export SKILLOR_REVIEW_AUTH=1
  unset SKILLOR_REVIEW_PUBLIC_ONLY
  source engineering/review/mode.sh
  review_mode
  test "$REVIEW_MODE" = auth
  test -n "$SKILLOR_REVIEW_CONFIRMED_TARGET"
  mode=auth
else
  rm -f "$approval" /workspaces/.skillor-review/approved-target.json
  unset DATABASE_URL DIRECT_URL NUXT_AUTH0_DOMAIN NUXT_AUTH0_CLIENT_ID NUXT_AUTH0_CLIENT_SECRET NUXT_AUTH0_SESSION_SECRET NUXT_AUTH0_APP_BASE_URL AWS_SECRET_ACCESS_KEY AWS_ACCESS_KEY_ID AWS_SESSION_TOKEN SKILLOR_REVIEW_AUTH SKILLOR_REVIEW_CONFIRMED_TARGET
  export SKILLOR_REVIEW_PUBLIC_ONLY=1
fi
stage=runtime-install
printf '%s' `+shellQuote(source)+` > /workspaces/.skillor-review/runtime.sh.new
chmod 700 /workspaces/.skillor-review/runtime.sh.new
mv /workspaces/.skillor-review/runtime.sh.new /workspaces/.skillor-review/runtime.sh
printf '%s:%s\\n' "$EXPECTED" "$mode" > /workspaces/.skillor-review/desired.new
mv /workspaces/.skillor-review/desired.new /workspaces/.skillor-review/desired
stage=runtime-start
bash /workspaces/.skillor-review/runtime.sh "$EXPECTED" "$mode"
stage=auth-redirect
if [[ "$mode" == auth ]]; then
 node --input-type=module -e 'const r=await fetch("http://127.0.0.1:3000/auth/login?returnTo=%2Flearn",{redirect:"manual"});if(![302,303,307].includes(r.status))throw Error("Auth redirect status");const u=new URL(r.headers.get("location"));if(u.hostname!==process.env.NUXT_AUTH0_DOMAIN||u.pathname!=="/authorize"||u.searchParams.get("client_id")!==process.env.NUXT_AUTH0_CLIENT_ID||u.searchParams.get("connection")!=="Skillor-Development-Users")throw Error("Auth redirect target");'
 if test -f engineering/review/verify-d004-runtime.mjs; then
  stage=d004-data-verification
  node engineering/review/verify-d004-runtime.mjs
 fi
fi
printf 'REVIEW_RUNTIME_VERIFIED=%s\\n' "$EXPECTED"
printf 'REVIEW_RUNTIME_MODE=%s\\n' "$mode"
`;
}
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
 create(r,expected){if(!SHA.test(expected)||typeof r.branch!=='string'||!r.branch)throw Error('Invalid candidate ref');const current=this.api('repos/'+REPO+'/branches/'+encodeURIComponent(r.branch)).commit.sha;if(current!==expected)throw Error('Branch changed before provisioning');return this.api('repos/'+REPO+'/codespaces',['-X','POST','-f','ref='+r.branch,'-f','display_name='+label(r),'-f','machine=basicLinux32gb','-F','idle_timeout_minutes='+5,'-F','retention_period_minutes='+ (r.kind==='combined'?43200:1440),'-F','multi_repo_permissions_opt_out=true','-f','devcontainer_path=.devcontainer/review/devcontainer.json']);}
 async waitStopped(n){for(let i=0;i<24;i++){const s=this.space(n);if(!s||['Shutdown','Stopped','Archived'].includes(s.state))return s;await sleep(5000);}throw Error('Stop not confirmed');}
 async waitReady(n){let previous='',last='Unknown',retry=false;for(let i=0;i<48;i++){const s=this.space(n);last=s?.state||'Missing';if(last!==previous){console.log('REVIEW_PROVIDER_STATE '+n+' '+last);previous=last;}if(last==='Available')return s;if(!s||['Failed','Deleted','Archived','Unavailable'].includes(last))throw Error('Provider cannot start workspace: '+last);if(last==='Shutdown'&&i>=3&&!retry){retry=true;console.log('REVIEW_PROVIDER_RETRY '+n);this.start(n);}await sleep(5000);}throw Error('Provider startup not confirmed; last state='+last);}
 async combinedBaseline(h){const runs=this.pages('repos/'+REPO+'/actions/runs?head_sha='+h+'&event=push','workflow_runs').filter(r=>r.head_sha===h&&r.event==='push'&&r.path==='.github/workflows/engineering-review-v1.yml'&&r.head_branch==='development').sort((a,b)=>b.id-a.id);return runs[0]?.status==='completed'&&runs[0]?.conclusion==='success';}
 inventory(){return this.spaces().filter(s=>s.repository?.full_name===REPO&&/^skillor-review-.*-v4$/.test(s.display_name)).map(s=>({name:s.name,state:s.state,clean:s.git_status?.has_uncommitted_changes===false&&s.git_status?.has_unpushed_changes===false,idle:s.idle_timeout_minutes}));}
 async baseline(r){const exact=p=>p?.number===Number(r.id)&&p.head?.sha===r.head&&p.base?.sha===r.base&&p.base?.ref==='development';const checks=this.pages('repos/'+REPO+'/commits/'+r.head+'/check-runs','check_runs').filter(c=>c.name==='Development baseline'&&c.app?.id===15368&&c.head_sha===r.head&&c.pull_requests?.some(exact)).sort((a,b)=>b.id-a.id);const c=checks[0];if(!c||c.status!=='completed'||c.conclusion!=='success')return false;const m=String(c.details_url).match(/^https:\/\/github\.com\/codewptech\/skillor\/actions\/runs\/([0-9]+)\/job\/[0-9]+$/);if(!m)return false;const run=this.api('repos/'+REPO+'/actions/runs/'+m[1]);return run.event==='pull_request'&&run.head_sha===r.head&&run.path==='.github/workflows/engineering-review-v1.yml'&&run.check_suite_id===c.check_suite?.id&&run.status==='completed'&&run.conclusion==='success'&&run.pull_requests?.some(exact);}
 ssh(n,command,timeout=120000){if(!NAME.test(n))throw Error('Invalid name');try{return this.gh(['codespace','ssh','-c',n,'--',command],timeout);}catch(e){const safe=(String(e.stdout||'')+'\n'+String(e.stderr||'')).split(/\r?\n/).map(x=>x.match(/REVIEW_STAGE_FAILED=[a-z0-9-]+ line=[0-9]+|REVIEW_TARGET_MISMATCH_FIELD [A-Za-z]+/g)||[]).flat();for(const marker of [...new Set(safe)])console.log(marker);throw Error('Workspace SSH operation failed');}}
 async updateCandidate(n,h,branch){if(!SHA.test(h)||typeof branch!=='string'||!branch||branch.startsWith('-'))throw Error('Invalid candidate');const script="set -Eeuo pipefail\ncd /workspaces/skillor\ntest -z \"$(git status --porcelain)\"\ngit fetch origin "+shellQuote('refs/heads/'+branch)+"\ntest \"$(git rev-parse FETCH_HEAD)\" = "+h+"\ngit checkout --detach "+h;this.ssh(n,'bash -lc '+shellQuote(script),120000);}
 async verify(n,h){if(!SHA.test(h)||!NAME.test(n))throw Error('Invalid review identity');
  const origin='https://'+n+'-3000.app.github.dev';
  const approvals=existsSync('approved-targets.json')?JSON.parse(readFileSync('approved-targets.json','utf8')):{};
  const target=Object.hasOwn(approvals,origin)?{...approvals[origin],origin}:null;
  const launch=()=>{const output=this.ssh(n,'bash -lc '+shellQuote(verificationScript(h,{target})),600000);
   if(!output.split(/\r?\n/).includes('REVIEW_RUNTIME_VERIFIED='+h))throw Error('Remote runtime verification marker missing');
   console.log(output.split(/\r?\n/).filter(x=>/^REVIEW_RUNTIME_(VERIFIED|MODE)=/.test(x)).join('\n'));};
  const probe=()=>this.ssh(n,'bash -lc '+shellQuote('set -e; test "$(cat /tmp/skillor-review/commit)" = '+h+'; test -s /workspaces/.skillor-review/ready; curl -fsS --max-time 10 http://127.0.0.1:3000/api/v1/health >/dev/null; curl -fsS --max-time 15 http://127.0.0.1:3000/ >/dev/null; echo REVIEW_FRESH_SESSION_HEALTHY'),45000);
  const waitProbe=async(attempts)=>{for(let i=0;i<attempts;i++){try{if(probe().split(/\r?\n/).includes('REVIEW_FRESH_SESSION_HEALTHY'))return true;}catch{}await sleep(5000);}return false;};
  launch();
  // Do not trust a process observed solely in its launching SSH session.
  await sleep(3000);
  if(!await waitProbe(3))throw Error('Application failed after launching session disconnected');
  console.log('REVIEW_FRESH_SESSION_HEALTHY');
  if(process.env.REVIEW_COLD_TEST==='1'){
   const live=this.space(n);if(!live||live.repository?.full_name!==REPO||live.git_status?.has_uncommitted_changes!==false||live.git_status?.has_unpushed_changes!==false)throw Error('Cold resume test requires clean registered workspace');
   await this.stop(n);await this.waitStopped(n);await this.start(n);await this.waitReady(n);
   if(await waitProbe(12)){console.log('REVIEW_COLD_RESUME_VERIFIED');}
   else{
    console.log('REVIEW_COLD_RESUME_NATIVE_FAILED');
    try{console.log(this.ssh(n,'bash -lc '+shellQuote('tail -n 12 /workspaces/.skillor-review/lifecycle.log 2>/dev/null || true'),45000));}catch{}
    launch();
    if(!await waitProbe(3))throw Error('Cold-resume recovery could not restore application');
    console.log('REVIEW_COLD_RESUME_CONTROLLER_RECOVERED');
   }
  }
  let port;
  for(let attempt=0;attempt<12;attempt++){const ports=JSON.parse(this.gh(['codespace','ports','-c',n,'--json','sourcePort,visibility,browseUrl']));port=ports.find(x=>x.sourcePort===3000);if(port)break;await sleep(2500);}
  if(!port)throw Error('Application is healthy but port 3000 was not forwarded');
  this.gh(['codespace','ports','visibility','3000:private','-c',n]);const ports=JSON.parse(this.gh(['codespace','ports','-c',n,'--json','sourcePort,visibility,browseUrl']));port=ports.find(x=>x.sourcePort===3000);if(!port||port.visibility!=='private')throw Error('Private port verification failed');return port;}
}
