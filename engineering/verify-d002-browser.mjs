// CI-only real browser smoke using the runner's installed Chrome and Node 24 CDP.
// No external services, no production configuration, no browser package dependency.
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const origin='http://127.0.0.1:3000';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function eventually(fn,label,attempts=60){let error;for(let i=0;i<attempts;i++){try{const v=await fn();if(v)return v;}catch(e){error=e;}await delay(500);}throw Error(label+(error?': '+error.message:''));}
let browser,server,socket,profile;
const pending=new Map(),fontRequests=[],remoteRequests=[],errors=[];let serial=0;
const serverLines=[];
try{
 const chrome=execFileSync('bash',['-c','command -v google-chrome || command -v chromium || command -v chromium-browser'],{encoding:'utf8'}).trim();
 assert.ok(chrome,'Chromium-compatible browser is required');
 server=spawn(process.execPath,['.output/server/index.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'3000',NODE_ENV:'production'},stdio:['ignore','pipe','pipe']});
 for(const s of [server.stdout,server.stderr])s.on('data',b=>{serverLines.push(String(b));if(serverLines.length>100)serverLines.shift()});
 await eventually(async()=>{const r=await fetch(origin+'/api/v1/health');return r.ok},'Preview health unavailable');
 profile=mkdtempSync(join(tmpdir(),'skillor-chrome-'));
 browser=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
 const port=await eventually(()=>readFileSync(join(profile,'DevToolsActivePort'),'utf8').split('\n')[0],'Chrome debugging endpoint unavailable');
 const target=await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'}).then(r=>r.json());
 socket=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
 socket.addEventListener('message',e=>{const m=JSON.parse(String(e.data));if(m.id){const p=pending.get(m.id);if(!p)return;clearTimeout(p.timer);pending.delete(m.id);if(m.error)p.reject(Error(JSON.stringify(m.error)));else p.resolve(m.result);return;}if(m.method==='Network.requestWillBeSent'){const url=m.params.request.url;if(m.params.type==='Font')fontRequests.push(url);if(/^https?:/.test(url)&&!url.startsWith(origin+'/'))remoteRequests.push(url);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method));},30000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}));});
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
 const viewport=async width=>send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
 await viewport(1280);await send('Page.navigate',{url:origin+'/'});
 await eventually(()=>evaluate("document.readyState==='complete' && !!document.querySelector('.specimen')"),'D002 SSR view not loaded');
 const facts=await evaluate(`(async()=>{await document.fonts.ready;const requests=['400 16px Inter','italic 400 16px Inter','400 19px "Source Serif 4"','italic 400 19px "Source Serif 4"'];const loaded=await Promise.all(requests.map(x=>document.fonts.load(x).then(fs=>fs.length>0&&fs.every(f=>f.status==='loaded'))));return {loaded,body:getComputedStyle(document.body).fontFamily,editorial:getComputedStyle(document.querySelector('.sk-editorial')).fontFamily,icons:document.querySelectorAll('.icon-row svg').length,duotone:document.querySelectorAll('.art svg').length,illustrations:document.querySelectorAll('.education-art').length,controls:[...document.querySelectorAll('.icon-row button')].every(x=>x.getBoundingClientRect().height>=44&&x.getBoundingClientRect().width>=44&&x.getAttribute('aria-label')),width:document.documentElement.scrollWidth,viewport:innerWidth}})()`);
 assert.ok(facts.loaded.every(Boolean),'Not all four font faces loaded');assert.match(facts.body,/Inter/);assert.match(facts.editorial,/Source Serif 4/);assert.equal(facts.icons,6);assert.equal(facts.duotone,6);assert.equal(facts.illustrations,3);assert.ok(facts.controls);assert.ok(facts.width<=facts.viewport+1);
 // Confirm Vue hydrated and the original D001 specimen remains available.
 await eventually(async()=>{await evaluate("document.querySelectorAll('.review-switch button')[0].click()");return evaluate("!!document.querySelector('.d001-review')");},'D001 review switch failed');
 // Validate the integrated D001 specimen, rather than merely checking that it exists.
 const d001=await evaluate(`(()=>{const root=document.querySelector('.d001-review');const first=root.querySelector('.primary');const initial=first.getAttribute('aria-pressed');first.click();return {font:getComputedStyle(root).fontFamily,body:getComputedStyle(root).fontSize,initial}})()`);
 assert.match(d001.font,/Inter/);assert.equal(d001.body,'16px');
 await eventually(()=>evaluate("document.querySelector('.d001-review .primary').getAttribute('aria-pressed')==='true' && document.querySelector('.d001-review .selection').textContent.trim()==='Selected state'"),'D001 selection state did not update');
 await evaluate("document.querySelector('.d001-review .primary').click()");
 await eventually(()=>evaluate("document.querySelector('.d001-review .primary').getAttribute('aria-pressed')==='false'"),'D001 deselection failed');
 await viewport(360);
 await eventually(()=>evaluate('innerWidth===360'),'D001 mobile viewport not applied');
 const d001Zoom=await evaluate(`(()=>{document.documentElement.style.fontSize='200%';const s=document.createElement('style');s.id='d001-user-spacing';s.textContent='.d001-review *{letter-spacing:.12em!important;word-spacing:.16em!important}.d001-review p{line-height:1.5!important;margin-bottom:2em!important}';document.head.append(s);return {width:document.documentElement.scrollWidth,viewport:innerWidth}})()`);
 assert.ok(d001Zoom.width<=d001Zoom.viewport+1,'D001 text resizing overflow: '+JSON.stringify(d001Zoom));
 await evaluate("document.documentElement.style.fontSize='';document.querySelector('#d001-user-spacing').remove()");
 await viewport(1280);
 // Isolated server boundary must reject protected and mutation requests.
 for(const [path,method,status] of [['/api/v1/health','GET',200],['/api/v1/health','HEAD',200],['/auth/login','GET',503],['/api/private','GET',503],['/','POST',503]]){
   const res=await fetch(origin+path,{method,redirect:'manual'});assert.equal(res.status,status,method+' '+path);assert.equal(res.headers.get('x-robots-tag'),'noindex, nofollow');
 }
 await evaluate("document.querySelectorAll('.review-switch button')[1].click()");
 await eventually(()=>evaluate("!!document.querySelector('.specimen')"),'D002 review switch failed');
 await viewport(360);
 await eventually(()=>evaluate('innerWidth===360'),'Mobile viewport not applied');
 assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'Mobile horizontal overflow');
 // 200% text sizing plus user text-spacing override, not a claim of full WCAG conformance.
 const zoom=await evaluate(`(()=>{document.documentElement.style.fontSize='200%';const s=document.createElement('style');s.id='user-text-spacing';s.textContent='.specimen *{letter-spacing:.12em!important;word-spacing:.16em!important}.specimen p{line-height:1.5!important;margin-bottom:2em!important}';document.head.append(s);return {width:document.documentElement.scrollWidth,viewport:innerWidth,offenders:[...document.querySelectorAll('body *')].map(e=>({tag:e.tagName,cls:typeof e.className==='string'?e.className:'svg',right:Math.round(e.getBoundingClientRect().right),left:Math.round(e.getBoundingClientRect().left)})).filter(e=>e.right>innerWidth+1||e.left< -1).slice(0,12)}})()`);
 assert.ok(zoom.width<=zoom.viewport+1,'Text resizing/spacing causes horizontal overflow: '+JSON.stringify(zoom));
 // D003 is exercised on the same integrated application, with D001/D002 regressions above.
 await evaluate("document.documentElement.style.fontSize='';document.querySelector('#user-text-spacing').remove();document.querySelectorAll('.review-switch button')[2].click()");
 await eventually(()=>evaluate("!!document.querySelector('.d003')"),'D003 review switch failed');
 const d003Widths=[];
 for(const width of [320,375,479,480,767,768,1023,1024,1279,1280,1535,1536,1920]){
   await viewport(width);await eventually(()=>evaluate('innerWidth==='+width),'D003 viewport not applied');
   const actual=await evaluate('document.documentElement.scrollWidth');assert.ok(actual<=width+1,'D003 overflow at '+width+': '+actual);d003Widths.push({width,actual});
 }
 await viewport(320);await eventually(()=>evaluate('innerWidth===320'),'320 viewport not applied');
 const d003Zoom=await evaluate(`(()=>{document.documentElement.style.fontSize='200%';const s=document.createElement('style');s.id='d003-spacing';s.textContent='.d003 *{letter-spacing:.12em!important;word-spacing:.16em!important}.d003 p{line-height:1.5!important;margin-bottom:2em!important}';document.head.append(s);return document.documentElement.scrollWidth})()`);
 assert.ok(d003Zoom<=321,'D003 200% reflow '+d003Zoom);
 await evaluate("document.documentElement.style.fontSize='';document.querySelector('#d003-spacing').remove()");
 await evaluate("document.querySelector('.d003 form button').click()");
 await eventually(()=>evaluate("document.querySelector('#d003-name').getAttribute('aria-invalid')==='true'"),'D003 validation failed');
 await evaluate("document.querySelector('.d003 button.sk-button--secondary[ref]')?.click()"); // actual trigger is located by accessible text
 await evaluate("[...document.querySelectorAll('.d003 button')].find(b=>b.textContent.trim()==='Open dialog').click()");
 await eventually(()=>evaluate("document.querySelector('.d003 dialog').open"),'D003 dialog did not open');
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 await eventually(()=>evaluate("!document.querySelector('.d003 dialog').open && document.activeElement.textContent.trim()==='Open dialog'"),'Dialog escape/focus restoration failed');
 await evaluate("[...document.querySelectorAll('.d003 button')].find(b=>b.textContent.trim()==='error').click()");
 await eventually(()=>evaluate("!!document.querySelector('.feedback--error')"),'Error state missing');
 await evaluate("document.querySelector('.feedback--error button').click()");
 await eventually(()=>evaluate("!!document.querySelector('.feedback--success')"),'Retry state failed');
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 const motion=await evaluate("parseFloat(getComputedStyle(document.querySelector('.d003 .sk-button')).transitionDuration)");
 assert.ok(motion<.01,'Reduced motion not honored');
 console.log('D003_BROWSER_ACCEPTANCE',JSON.stringify({d003Widths,d003Zoom,motion}));
 assert.ok(fontRequests.length>=4,'Four self-hosted font requests not observed');
 assert.ok(fontRequests.every(x=>x.startsWith(origin+'/fonts/')),'External font request detected');
 assert.deepEqual(remoteRequests,[],'Unexpected third-party browser request');
 assert.deepEqual(errors,[],'Browser runtime exceptions');
 console.log('D002_BROWSER_ACCEPTANCE',JSON.stringify({facts,d001,d001Zoom,zoom,fontRequests,remoteRequests}));
} catch(e){console.error(serverLines.join('').slice(-5000));throw e;}finally{for(const p of pending.values())clearTimeout(p.timer);socket?.close();browser?.kill();server?.kill();if(profile){await delay(400);try{rmSync(profile,{recursive:true,force:true});}catch{}}}
