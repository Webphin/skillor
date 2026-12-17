// Browser acceptance for the current Skillor UI; no retired foundation/demo assumptions.
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const origin='http://127.0.0.1:3000';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function eventually(fn,label,attempts=60){let error;for(let i=0;i<attempts;i++){try{const v=await fn();if(v)return v;}catch(e){error=e;}await sleep(500);}throw Error(label+(error?': '+error.message:''));}
let server,browser,socket,profile;let seq=0;const pending=new Map(),errors=[];
try{
 const chrome=execFileSync('bash',['-c','command -v google-chrome || command -v chromium || command -v chromium-browser'],{encoding:'utf8'}).trim();
 server=spawn(process.execPath,['.output/server/index.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'3000',NODE_ENV:'production'},stdio:'ignore'});
 await eventually(async()=>{const r=await fetch(origin+'/api/v1/health');return r.ok},'Preview server unavailable',120);
 profile=mkdtempSync(join(tmpdir(),'skillor-ui-'));
 browser=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
 const port=await eventually(()=>readFileSync(join(profile,'DevToolsActivePort'),'utf8').split('\n')[0],'Chrome debugger unavailable');
 const target=await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'}).then(r=>r.json());
 socket=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true})});
 socket.addEventListener('message',e=>{const m=JSON.parse(String(e.data));if(m.id){const p=pending.get(m.id);if(!p)return;clearTimeout(p.timer);pending.delete(m.id);if(m.error)p.reject(Error(JSON.stringify(m.error)));else p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method))},30000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}))});
 const evalJS=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 await send('Page.enable');await send('Runtime.enable');
 const widths=[320,375,480,768,1024,1280,1536,1920],routes=['/','/learn','/articles','/careers','/projects','/webinars','/resources','/search'];
 for(const width of widths){
  await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  for(const route of routes){
   await send('Page.navigate',{url:origin+route});
   await eventually(()=>evalJS("document.readyState==='complete' && !!document.querySelector('.app-header') && !!document.querySelector('main')"),'Page failed '+route);
   const dimensions=await evalJS("({width:document.documentElement.scrollWidth,viewport:innerWidth,header:document.querySelector('.app-header').getBoundingClientRect().width})");
   assert.ok(dimensions.width<=width+1,'Horizontal overflow at '+route+' '+width+': '+JSON.stringify(dimensions));
   assert.ok(dimensions.header<=width+1,'Header overflow at '+route+' '+width);
  }
 }
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:origin+'/search'});
 await eventually(()=>evalJS("!!document.querySelector('#search-q')"),'Search input missing');
 assert.equal(await evalJS("document.querySelectorAll('.header-search-link').length"),1);
 assert.equal(await evalJS("document.querySelectorAll('.header-search,.search-suggestions').length"),0);
 assert.equal(await evalJS("document.querySelectorAll('.type-filters button').length"),7);
 await send('Page.navigate',{url:origin+'/learn'});
 await eventually(()=>evalJS("!!document.querySelector('.directory-search')"),'Directory search missing');
 assert.equal(await evalJS("document.querySelectorAll('.directory-search').length"),1);
 await send('Page.navigate',{url:origin+'/'});
 await eventually(()=>evalJS("!!document.querySelector('.new-home')"),'New homepage missing');
 assert.equal(await evalJS("document.querySelectorAll('.destination-index,.featured-art>span:not(.featured-art-shape)').length"),0);
 assert.deepEqual(errors,[],'Uncaught browser exceptions');
 console.log('SKILLOR_UI_BROWSER_ACCEPTANCE',JSON.stringify({widths,routes,search:true,retiredUIAbsent:true}));
}finally{for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('Browser shutdown'))}pending.clear();try{socket?.close()}catch{};try{browser?.kill('SIGKILL')}catch{};try{server?.kill('SIGKILL')}catch{};if(profile)try{rmSync(profile,{recursive:true,force:true})}catch{}}
