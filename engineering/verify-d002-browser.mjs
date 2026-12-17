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
 await eventually(()=>evaluate("document.readyState==='complete' && !!document.querySelector('.foundation')"),'Current foundation SSR view not loaded');
 const facts=await evaluate(`(async()=>{await document.fonts.ready;const requests=['400 16px Inter','italic 400 16px Inter','400 19px "Source Serif 4"','italic 400 19px "Source Serif 4"'];const loaded=await Promise.all(requests.map(x=>document.fonts.load(x).then(fs=>fs.length>0&&fs.every(f=>f.status==='loaded'))));const root=document.querySelector('.foundation'),action=root.querySelector('.hero .sk-button');return {loaded,body:getComputedStyle(document.body).fontFamily,editorial:getComputedStyle(root.querySelector('.sk-editorial')).fontFamily,hero:getComputedStyle(root.querySelector('.hero-surface')).backgroundColor,primary:getComputedStyle(action).backgroundColor,iconCount:root.querySelectorAll('.topic-title svg').length,illustrations:root.querySelectorAll('.education-art').length,buttonHeight:action.getBoundingClientRect().height,mainCount:document.querySelectorAll('main').length,legacyViews:document.querySelectorAll('.review-switch,.d001-review,.specimen').length}})()`);
 assert.ok(facts.loaded.every(Boolean));assert.match(facts.body,/Inter/);assert.match(facts.editorial,/Source Serif 4/);assert.equal(facts.hero,'rgb(247, 245, 240)');assert.equal(facts.primary,'rgb(0, 84, 223)');assert.equal(facts.iconCount,3);assert.equal(facts.illustrations,4);assert.ok(facts.buttonHeight>=52);assert.equal(facts.mainCount,1);assert.equal(facts.legacyViews,0);
 await eventually(async()=>{await evaluate("document.querySelectorAll('.topic-card button')[1].click()");return evaluate("document.querySelector('.selection-summary').textContent.includes('Marketing') && document.querySelectorAll('.topic-card button')[1].getAttribute('aria-pressed')==='true'");},'Topic selection did not update');
 const density=await evaluate("getComputedStyle(document.querySelector('.practice-grid .sk-card')).paddingTop");
 await evaluate("document.querySelector('.practice-toolbar .sk-button').click()");
 await eventually(()=>evaluate("document.querySelector('.practice-grid').classList.contains('sk-compact')"),'Compact density did not apply');
 const compactPadding=await evaluate("getComputedStyle(document.querySelector('.practice-grid .sk-card')).paddingTop");
 assert.ok(parseFloat(compactPadding)<parseFloat(density),'Compact density did not reduce card padding');
 await evaluate("document.querySelector('.practice-toolbar .sk-button').click()");
 await eventually(()=>evaluate("!document.querySelector('.practice-grid').classList.contains('sk-compact')"),'Comfortable density did not restore');
 await evaluate("document.querySelectorAll('.topic-card button')[0].click()");
 await eventually(()=>evaluate("document.querySelector('.selection-summary').textContent.includes('Finance')"),'Topic selection reset failed');
 for(const [path,method,status] of [['/api/v1/health','GET',200],['/api/v1/health','HEAD',200],['/auth/login','GET',503],['/api/private','GET',503],['/','POST',503]]){
   const res=await fetch(origin+path,{method,redirect:'manual'});assert.equal(res.status,status,method+' '+path);assert.equal(res.headers.get('x-robots-tag'),'noindex, nofollow');
 }
 const d003Widths=[];
 for(const width of [320,375,479,480,767,768,1023,1024,1279,1280,1535,1536,1920]){
   await viewport(width);await eventually(()=>evaluate('innerWidth==='+width),'D003 viewport not applied');
   const actual=await evaluate('document.documentElement.scrollWidth');assert.ok(actual<=width+1,'D003 overflow at '+width+': '+actual);d003Widths.push({width,actual});
 }
 await viewport(320);await eventually(()=>evaluate('innerWidth===320'),'320 viewport not applied');
 const d003Zoom=await evaluate(`(()=>{document.documentElement.style.fontSize='200%';const s=document.createElement('style');s.id='d003-spacing';s.textContent='.foundation *{letter-spacing:.12em!important;word-spacing:.16em!important}.foundation p{line-height:1.5!important;margin-bottom:2em!important}';document.head.append(s);return document.documentElement.scrollWidth})()`);
 assert.ok(d003Zoom<=321,'D003 200% reflow '+d003Zoom);
 await evaluate("document.documentElement.style.fontSize='';document.querySelector('#d003-spacing').remove()");
 await evaluate("document.querySelector('.foundation form button').click()");
 await eventually(()=>evaluate("document.querySelector('#practice-name').getAttribute('aria-invalid')==='true'"),'D003 validation failed');
 await evaluate("[...document.querySelectorAll('.foundation button')].find(b=>b.textContent.trim()==='Open discussion').click()");
 await eventually(()=>evaluate("document.querySelector('.foundation dialog').open"),'D003 dialog did not open');
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 await eventually(()=>evaluate("!document.querySelector('.foundation dialog').open && document.activeElement.textContent.trim()==='Open discussion'"),'Dialog escape/focus restoration failed');
 await evaluate("[...document.querySelectorAll('.foundation button')].find(b=>b.textContent.trim()==='error').click()");
 await eventually(()=>evaluate("!!document.querySelector('.feedback--error')"),'Error state missing');
 await evaluate("document.querySelector('.feedback--error button').click()");
 await eventually(()=>evaluate("!!document.querySelector('.feedback--success')"),'Retry state failed');
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 const motion=await evaluate("parseFloat(getComputedStyle(document.querySelector('.hero .sk-button')).transitionDuration)");
 assert.ok(motion<.01,'Reduced motion not honored');
 console.log('D003_BROWSER_ACCEPTANCE',JSON.stringify({d003Widths,d003Zoom,motion}));
 assert.ok(fontRequests.length>=4,'Four self-hosted font requests not observed');
 assert.ok(fontRequests.every(x=>x.startsWith(origin+'/fonts/')),'External font request detected');
 assert.deepEqual(remoteRequests,[],'Unexpected third-party browser request');
 // D004 actual navigation and URL semantics, separate from content service acceptance.
 await viewport(1280);await eventually(()=>evaluate('innerWidth===1280'),'Desktop restored');
 const nav=await evaluate("Array.from(document.querySelectorAll('.desktop-nav > a,.learn-toggle')).filter(x=>x.getClientRects().length).map(x=>x.textContent.trim())");
 assert.deepEqual(nav,['Learn','Articles','Careers','Projects','Webinars']);
 assert.equal(await evaluate("document.querySelectorAll('.learn-entry > button').length"),1);
 assert.equal(await evaluate("document.querySelectorAll('.learn-entry > a').length"),0);
 const learnPoint=await evaluate("(()=>{const b=document.querySelector('.learn-toggle span').getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()");
 await send('Input.dispatchMouseEvent',{type:'mouseMoved',...learnPoint});
 await eventually(()=>evaluate("getComputedStyle(document.querySelector('.learn-toggle')).backgroundColor!=='rgba(0, 0, 0, 0)'"),'Unified Learn hover highlight missing');
 await evaluate("document.querySelector('.learn-toggle span').click()");
 await eventually(()=>evaluate("document.querySelector('.learn-toggle').getAttribute('aria-expanded')==='true' && !!document.querySelector('#learn-panel a[href=\"/resources\"]') && !!document.querySelector('#learn-panel a[href=\"/learn\"]')"),'Learn label click did not open dropdown');
 await evaluate("document.querySelector('.learn-toggle svg').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
 await eventually(()=>evaluate("!document.querySelector('#learn-panel')"),'Arrow click did not close dropdown');
 await evaluate("document.querySelector('.learn-toggle').click()");
 await eventually(()=>evaluate("!!document.querySelector('#learn-panel')"),'Learn button click failed');
 assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('#learn-panel a')).map(a=>a.textContent.trim())"),['Learn','Resources']);
 await evaluate("document.querySelector('#learn-panel a[href=\"/learn\"]').click()");
 await eventually(()=>evaluate("location.pathname==='/learn' && document.querySelector('.learn-toggle').classList.contains('is-active') && !document.querySelector('#learn-panel')"),'Learn catalogue navigation failed');
 await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:5,y:850});
 assert.equal(await evaluate("getComputedStyle(document.querySelector('.learn-toggle')).boxShadow"),'none');
 assert.notEqual(await evaluate("getComputedStyle(document.querySelector('.learn-toggle')).backgroundColor"),'rgba(0, 0, 0, 0)');
 await evaluate("document.querySelector('.search-toggle').click()");
 await eventually(()=>evaluate("location.pathname==='/search' && !!document.querySelector('#search-q')"),'Dedicated search navigation failed');
 await evaluate("(()=>{const el=document.querySelector('#search-q');const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;setter.call(el,'articles');el.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('.search-form').requestSubmit()})()");
 await eventually(()=>evaluate("location.pathname==='/search'&&location.search.includes('q=articles')&&!!document.querySelector('#navigation-matches')"),'Dedicated search route failed');
 await viewport(375);await eventually(()=>evaluate('innerWidth===375'),'Mobile viewport restored');
 await evaluate("document.querySelector('.menu-toggle').click()");
 await eventually(()=>evaluate("!!document.querySelector('#mobile-navigation a[href=\"/articles\"]') && !!document.activeElement.closest('#mobile-navigation')"),'Mobile menu failed or focus not placed');
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 await eventually(()=>evaluate("!document.querySelector('#mobile-navigation')&&document.activeElement.classList.contains('menu-toggle')"),'Mobile menu focus restoration failed');
 for(const path of ['/learn','/articles','/careers','/projects','/webinars','/resources','/guidance','/about','/contact','/privacy','/terms','/search']){const res=await fetch(origin+path);assert.equal(res.status,200,path);const html=await res.text();assert.ok(html.includes('app-header')&&html.includes('app-footer'),path+' shared shell');}
 for(const path of ['/not-a-page','/topics/finance','/articles/42/title','/articles/550e8400-e29b-41d4-a716-446655440000/title','/learn/550e8400-e29b-41d4-a716-446655440000/finance/lessons/7c499a13-705d-40ca-8a55-965b1c2350aa/lesson']){const res=await fetch(origin+path);assert.equal(res.status,404,path);}
 // Every actual static route gets the same cumulative shell and responsive checks.
 for(const path of ['/learn','/articles','/careers','/projects','/webinars','/resources','/search','/about','/guidance','/contact','/privacy','/terms']){
  await send('Page.navigate',{url:origin+path});
  await eventually(()=>evaluate("location.pathname==="+JSON.stringify(path)+" && document.readyState==='complete' && !!document.querySelector('main h1')"),'Route did not render '+path);
  for(const width of [320,768,1024,1280]){
   await viewport(width);await eventually(()=>evaluate('innerWidth==='+width),'Viewport not applied');
   const facts=await evaluate("({scroll:document.documentElement.scrollWidth,main:document.querySelectorAll('main').length,h1:document.querySelectorAll('main h1').length,header:document.querySelectorAll('.app-header').length,footer:document.querySelectorAll('.app-footer').length})");
   assert.ok(facts.scroll<=width+1,path+' overflow at '+width);assert.deepEqual([facts.main,facts.h1,facts.header,facts.footer],[1,1,1,1],path+' landmarks');
  }
 }
 const discovery=await fetch(origin+'/api/v1/discovery?q=finance&scope=articles');assert.equal(discovery.status,200);assert.equal((await discovery.json()).status,'ready');assert.equal(discovery.headers.get('cache-control'),'no-store');
 assert.equal((await fetch(origin+'/api/v1/discovery?scope=topics')).status,400);
 assert.equal((await fetch(origin+'/api/v1/discovery',{method:'POST'})).status,503);
 assert.equal((await fetch(origin+'/api/private')).status,503);
 // Real protected-resource and session flow, not merely a successful HTTP route.
 await viewport(1280);await send('Page.navigate',{url:origin+'/resources'});
 await eventually(()=>evaluate("document.readyState==='complete' && !!document.querySelector('.catalogue-grid a[href*=\"cash-flow-worksheet\"]')"),'Resources catalogue missing');
 await evaluate("document.querySelector('.catalogue-grid a[href*=\"cash-flow-worksheet\"]').click()");
 await eventually(()=>evaluate("location.pathname.includes('cash-flow-worksheet') && !![...document.querySelectorAll('main a')].find(a=>a.textContent.includes('Sign in to download'))"),'Resource detail or guest prompt missing');
 const resourcePath=await evaluate('location.pathname');
 const downloadPath='/api/v1/review-download?id=00000009-9d04-4a17-8b01-54d001d00401';
 assert.equal((await fetch(origin+downloadPath)).status,401);
 await evaluate("[...document.querySelectorAll('main a')].find(a=>a.textContent.includes('Sign in to download')).click()");
 await eventually(()=>evaluate("location.pathname==='/sign-in' && !!document.querySelector('main button')"),'Sign in page did not open');
 await eventually(async()=>{const current=await evaluate("location.pathname");if(current==='/sign-in')await evaluate("(()=>{const b=document.querySelector('main button');if(b&&!b.disabled)b.click()})()");return evaluate("location.pathname==="+JSON.stringify(resourcePath)+" && !!document.querySelector('main a[href*=\"review-download\"]')");},'Sign-in return or download action failed');
 const downloaded=await evaluate("(async()=>{const r=await fetch("+JSON.stringify(downloadPath)+");return {status:r.status,text:await r.text(),disposition:r.headers.get('content-disposition')}})()");
 assert.equal(downloaded.status,200);assert.match(downloaded.text,/Opening cash/);assert.match(downloaded.disposition,/attachment/);
 await eventually(()=>evaluate("!!document.querySelector('.profile-toggle svg') && !document.querySelector('.account-link')"),'Signed-in profile icon missing');
 await evaluate("document.querySelector('.profile-toggle').click()");
 await eventually(()=>evaluate("document.querySelector('.profile-toggle').getAttribute('aria-expanded')==='true' && document.activeElement.classList.contains('account-action')"),'Profile disclosure/focus failed');
 await viewport(375);await eventually(()=>evaluate('innerWidth===375'),'Profile mobile viewport failed');
 await eventually(()=>evaluate("!document.querySelector('#profile-panel')"),'Breakpoint did not close profile');
 await evaluate("document.querySelector('.profile-toggle').click()");
 await eventually(()=>evaluate("(()=>{const p=document.querySelector('#profile-panel');if(!p)return false;const b=p.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth})()"),'Mobile profile overflow');
 await evaluate("document.querySelector('.account-action').click()");
 await eventually(()=>evaluate("location.pathname==='/' && document.querySelector('.account-link').textContent.trim()==='Sign in'"),'Sign out failed');
 assert.equal(await evaluate("(async()=> (await fetch("+JSON.stringify(downloadPath)+")).status)()"),401);
 assert.equal((await fetch(origin+'/api/v1/review-sign-in',{method:'POST'})).status,403);
 const protectedLesson='/learn/00000001-9d04-4a17-8b01-54d001d00401/business-finance/lessons/00000003-9d04-4a17-8b01-54d001d00401/working-capital-practice';
 const guest=await fetch(origin+protectedLesson,{redirect:'manual'});assert.ok([301,302,303,307,308].includes(guest.status));assert.match(guest.headers.get('location'),/sign-in/);
 const detailGuest=await fetch(origin+'/api/v1/discovery-detail?section=learn&publicId=00000003-9d04-4a17-8b01-54d001d00401&slug=working-capital-practice&coursePublicId=00000001-9d04-4a17-8b01-54d001d00401&courseSlug=business-finance').then(r=>r.json());assert.equal(detailGuest.status,'sign-in');assert.ok(!('body' in detailGuest));
 // D005 authenticated classroom: sign in through the existing flow independently of the D004 profile regression.
 const lessonId='00000003-9d04-4a17-8b01-54d001d00401';
 const lessonUrl=protectedLesson;
 await viewport(1280);await eventually(()=>evaluate('innerWidth===1280'),'D005 desktop not applied');
 await send('Page.navigate',{url:origin+lessonUrl});
 await eventually(()=>evaluate("location.pathname==='/sign-in' && !!document.querySelector('main button')"),'Protected classroom sign-in prompt missing');
 await eventually(async()=>{if(await evaluate("location.pathname==='/sign-in'"))await evaluate("(()=>{const b=document.querySelector('main button');if(b&&!b.disabled)b.click()})()");return evaluate("location.pathname==="+JSON.stringify(lessonUrl)+" && !!document.querySelector('.classroom-sidebar') && document.querySelectorAll('.practice-question').length===3");},'D005 classroom or three practice types unavailable');
 assert.equal(await evaluate("document.querySelectorAll('.classroom-sidebar a[aria-current=page]').length"),1);
 const practiceResult=await evaluate("(async()=>{const r=await fetch('/api/v1/review-practice',{method:'POST',headers:{'Content-Type':'application/json','x-skillor-review-action':'1'},body:JSON.stringify({publicId:"+JSON.stringify(lessonId)+",questionId:'cash-three',response:['8000']})});return {status:r.status,body:await r.json()}})()");
 assert.equal(practiceResult.status,200);assert.equal(practiceResult.body.correct,true);
 assert.equal(await evaluate("(async()=> (await fetch('/api/v1/review-practice',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status)()"),403);
 // Interact with the actual Vue-rendered input and check button, proving hydration.
 await eventually(async()=>{await evaluate("(()=>{const el=document.querySelector('#answer-cash-three');if(el){el.value='8000';el.dispatchEvent(new Event('input',{bubbles:true}));}})()");return evaluate("(()=>{const el=document.querySelector('#answer-cash-three');return el&& !el.closest('form').querySelector('button').disabled})()");},'Practice numeric input not interactive');
 await evaluate("document.querySelector('#answer-cash-three').closest('form').querySelector('button').click()");
 await eventually(()=>evaluate("document.querySelector('#answer-cash-three').closest('form').textContent.includes('Correct.')"),'Practice feedback not rendered');
 await viewport(320);await eventually(()=>evaluate('innerWidth===320'),'D005 narrow viewport not applied');
 const classroomFacts=await evaluate("({width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('main *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,20).map(e=>({tag:e.tagName,cls:e.className,right:e.getBoundingClientRect().right}))})");assert.ok(classroomFacts.scroll<=321,'Classroom overflow: '+JSON.stringify(classroomFacts));
 await viewport(1280);await eventually(()=>evaluate("innerWidth===1280 && matchMedia('(min-width: 64rem)').matches && !!document.querySelector('.profile-toggle svg')"),'D005 desktop not restored');
 await delay(200);
 await evaluate("document.querySelector('.profile-toggle').click()");
 await eventually(()=>evaluate("document.querySelector('.profile-toggle').getAttribute('aria-expanded')==='true' && document.activeElement.classList.contains('account-action')"),'D005 classroom profile disclosure/focus failed');
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 await eventually(()=>evaluate("!document.querySelector('#profile-panel')"),'D005 classroom profile did not close');
 console.log('D005_CLASSROOM_ACCEPTANCE',{practice:practiceResult.status,feedback:true,csrf:403,mobile:true,profile:true});
 console.log('D004_FUNCTIONAL_ACCEPTANCE',{resourceDownload:200,guestDownload:401,signInReturn:true,signOut:true,protectedLesson:true});
 console.log('D004_STATIC_ROUTE_REFLOW',48);
 console.log('D004_NAVIGATION_ACCEPTANCE',JSON.stringify({primary:nav,staticRoutes:12,invalidOrUnpublished:5}));
 assert.deepEqual(errors,[],'Browser runtime exceptions');
 console.log('CUMULATIVE_BROWSER_ACCEPTANCE',JSON.stringify({facts,d003Widths,d003Zoom,motion,fontRequests,remoteRequests}));
} catch(e){console.error(serverLines.join('').slice(-5000));throw e;}finally{for(const p of pending.values())clearTimeout(p.timer);socket?.close();browser?.kill();server?.kill();if(profile){await delay(400);try{rmSync(profile,{recursive:true,force:true});}catch{}}}
