import {execFileSync} from 'node:child_process';
import {readFileSync,existsSync} from 'node:fs';
import {REPO,label,NAME,SHA} from './engine.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export const nodeToolchainScript="review_node_path() {\n  local d\n  for d in /usr/local/share/nvm/current/bin /usr/local/bin /usr/bin /opt/node/bin \"$HOME/.nvm/current/bin\" /usr/local/share/nvm/versions/node/v24*/bin \"$HOME\"/.nvm/versions/node/v24*/bin; do\n    if [[ -x \"$d/node\" && -x \"$d/npm\" && -x \"$d/npx\" ]] && [[ $(\"$d/node\" -p 'process.versions.node.split(\".\")[0]') == 24 ]]; then\n      export PATH=\"$d:$PATH\"; hash -r; return 0\n    fi\n  done\n  if command -v node >/dev/null && command -v npm >/dev/null && command -v npx >/dev/null && [[ $(node -p 'process.versions.node.split(\".\")[0]') == 24 ]]; then return 0; fi\n  echo 'REVIEW_STAGE_FAILED=node-toolchain; Node 24 and npm not found; inspect Codespace creation logs for recovery mode' >&2\n  return 127\n}\nreview_node_path\nprintf 'REVIEW_NODE=%s NPM=%s\\n' \"$(node --version)\" \"$(npm --version)\"";
export function verificationScript(h,{target=null}={}){
 if(!SHA.test(h))throw Error('Invalid SHA');
 if(target&&(!/^https:\/\/[a-z0-9-]+-3000\.app\.github\.dev$/.test(target.origin)||!target.clientId||!target.databaseHost))throw Error('Invalid approved target');
 const pin=target?JSON.stringify(target):'';
 return 'EXPECTED='+h+'\n'+
 `set -Eeuo pipefail
stage=workspace
trap 'printf "REVIEW_STAGE_FAILED=%s line=%s\\n" "$stage" "$LINENO" >&2' ERR
cd /workspaces/skillor
stage=revision
test "$(git rev-parse HEAD)" = "$EXPECTED"
test -z "$(git status --porcelain)"
stage=node-toolchain
`+nodeToolchainScript+`
stage=credential-boundary
approval="$HOME/.config/skillor-review/approved-target.json"
mode=public-only
if test -f engineering/review/mode.sh; then
  # A candidate that supports real review auth must use a registered origin.
  test -n `+shellQuote(pin)+` || { echo 'Authenticated preview origin not approved'; exit 1; }
  umask 077
  mkdir -p "$(dirname "$approval")"
  printf '%s\\n' `+shellQuote(pin)+` > "$approval"
  export SKILLOR_REVIEW_AUTH=1
  unset SKILLOR_REVIEW_PUBLIC_ONLY
  mode=auth
else
  rm -f "$approval"
  unset DATABASE_URL DIRECT_URL NUXT_AUTH0_DOMAIN NUXT_AUTH0_CLIENT_ID NUXT_AUTH0_CLIENT_SECRET NUXT_AUTH0_SESSION_SECRET NUXT_AUTH0_APP_BASE_URL AWS_SECRET_ACCESS_KEY AWS_ACCESS_KEY_ID AWS_SESSION_TOKEN SKILLOR_REVIEW_AUTH
  export SKILLOR_REVIEW_PUBLIC_ONLY=1
fi
stage=build-readiness
# Always rebuild if the verified build revision/mode is missing or changed.
if ! test -s .output/server/index.mjs || test "$(cat /tmp/skillor-review/controller-build 2>/dev/null || true)" != "$EXPECTED:$mode"; then
  stage=build-recovery
  bash engineering/review/build.sh
  mkdir -p /tmp/skillor-review
  printf '%s\\n' "$EXPECTED:$mode" > /tmp/skillor-review/controller-build
fi
stage=start
bash engineering/review/start.sh
stage=runtime-commit
test "$(cat /tmp/skillor-review/commit)" = "$EXPECTED"
stage=health
curl -fsS --max-time 10 http://127.0.0.1:3000/api/v1/health >/dev/null
stage=homepage
curl -fsS --max-time 10 http://127.0.0.1:3000/ >/dev/null
if [[ "$mode" == auth ]]; then
  stage=auth-redirect
  test "$(cat /tmp/skillor-review/mode)" = auth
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
 async waitReady(n){for(let i=0;i<90;i++){const s=this.space(n);if(s?.state==='Available')return s;if(!s||['Failed','Deleted'].includes(s.state))throw Error('Codespace unavailable');await sleep(5000);}throw Error('Startup not confirmed');}
 async baseline(r){const exact=p=>p?.number===Number(r.id)&&p.head?.sha===r.head&&p.base?.sha===r.base&&p.base?.ref==='development';const checks=this.pages('repos/'+REPO+'/commits/'+r.head+'/check-runs','check_runs').filter(c=>c.name==='Development baseline'&&c.app?.id===15368&&c.head_sha===r.head&&c.pull_requests?.some(exact)).sort((a,b)=>b.id-a.id);const c=checks[0];if(!c||c.status!=='completed'||c.conclusion!=='success')return false;const m=String(c.details_url).match(/^https:\/\/github\.com\/codewptech\/skillor\/actions\/runs\/([0-9]+)\/job\/[0-9]+$/);if(!m)return false;const run=this.api('repos/'+REPO+'/actions/runs/'+m[1]);return run.event==='pull_request'&&run.head_sha===r.head&&run.path==='.github/workflows/engineering-review-v1.yml'&&run.check_suite_id===c.check_suite?.id&&run.status==='completed'&&run.conclusion==='success'&&run.pull_requests?.some(exact);}
 ssh(n,command,timeout=120000){if(!NAME.test(n))throw Error('Invalid name');return this.gh(['codespace','ssh','-c',n,'--',command],timeout);}
 async updateCandidate(n,h,branch){if(!SHA.test(h)||typeof branch!=='string'||!branch||branch.startsWith('-'))throw Error('Invalid candidate');const script="set -Eeuo pipefail\ncd /workspaces/skillor\ntest -z \"$(git status --porcelain)\"\ngit fetch origin "+shellQuote('refs/heads/'+branch)+"\ntest \"$(git rev-parse FETCH_HEAD)\" = "+h+"\ngit checkout --detach "+h;this.ssh(n,'bash -lc '+shellQuote(script),120000);}
 async verify(n,h){if(!SHA.test(h)||!NAME.test(n))throw Error('Invalid review identity');
  const origin='https://'+n+'-3000.app.github.dev';
  const approvals=existsSync('approved-targets.json')?JSON.parse(readFileSync('approved-targets.json','utf8')):{};
  const target=Object.hasOwn(approvals,origin)?{...approvals[origin],origin}:null;
  const output=this.ssh(n,'bash -lc '+shellQuote(verificationScript(h,{target})),600000);
  if(!output.split(/\r?\n/).includes('REVIEW_RUNTIME_VERIFIED='+h))throw Error('Remote runtime verification marker missing');
  console.log(output.split(/\r?\n/).filter(x=>/^REVIEW_RUNTIME_(VERIFIED|MODE)=/.test(x)).join('\n'));
  let port;
  for(let attempt=0;attempt<12;attempt++){const ports=JSON.parse(this.gh(['codespace','ports','-c',n,'--json','sourcePort,visibility,browseUrl']));port=ports.find(x=>x.sourcePort===3000);if(port)break;await sleep(2500);}
  if(!port)throw Error('Application is healthy but port 3000 was not forwarded');
  this.gh(['codespace','ports','visibility','3000:private','-c',n]);const ports=JSON.parse(this.gh(['codespace','ports','-c',n,'--json','sourcePort,visibility,browseUrl']));port=ports.find(x=>x.sourcePort===3000);if(!port||port.visibility!=='private')throw Error('Private port verification failed');return port;}
}
