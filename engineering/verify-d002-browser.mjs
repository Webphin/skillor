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
const pending=new Map(),fontRequests=[],remoteRequests=[],errors=[],pausedDiscovery=[];let serial=0;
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
 socket.addEventListener('message',e=>{const m=JSON.parse(String(e.data));if(m.id){const p=pending.get(m.id);if(!p)return;clearTimeout(p.timer);pending.delete(m.id);if(m.error)p.reject(Error(JSON.stringify(m.error)));else p.resolve(m.result);return;}if(m.method==='Network.requestWillBeSent'){const url=m.params.request.url;if(m.params.type==='Font')fontRequests.push(url);if(/^https?:/.test(url)&&!url.startsWith(origin+'/'))remoteRequests.push(url);}if(m.method==='Fetch.requestPaused')pausedDiscovery.push(m.params.requestId);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method));},30000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}));});
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
 const viewport=async width=>send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
 await viewport(1280);await send('Page.navigate',{url:origin+'/'});

 await eventually(()=>evaluate("location.pathname==='/' && document.readyState==='complete' && !!document.querySelector('.new-home h1')"),'Current homepage SSR view not loaded');
 const facts=await evaluate(`(async()=>{
   await document.fonts.ready;
   const requests=['400 16px Inter','italic 400 16px Inter','400 19px "Source Serif 4"','italic 400 19px "Source Serif 4"'];
   const loaded=await Promise.all(requests.map(x=>document.fonts.load(x).then(fs=>fs.length>0&&fs.every(f=>f.status==='loaded'))));
   const root=document.querySelector('.new-home');
   const action=root.querySelector('.hero-actions .sk-button,.home-hero .sk-button');
   const sample=document.createElement('p');sample.className='sk-editorial';document.body.append(sample);
   const editorial=getComputedStyle(sample).fontFamily;sample.remove();
   return {loaded,body:getComputedStyle(document.body).fontFamily,editorial,buttonHeight:action?.getBoundingClientRect().height??0,mainCount:document.querySelectorAll('main').length,h1Count:document.querySelectorAll('main h1').length,legacyViews:document.querySelectorAll('.foundation,.review-switch,.d001-review,.specimen,.destination-index').length,links:[...root.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'))}
 })()`);
 assert.ok(facts.loaded.every(Boolean));assert.match(facts.body,/Inter/);assert.match(facts.editorial,/Source Serif 4/);
 assert.ok(facts.buttonHeight>=44,'Usable homepage action');assert.equal(facts.mainCount,1);assert.equal(facts.h1Count,1);assert.equal(facts.legacyViews,0);
 for(const path of ['/courses','/articles','/careers','/projects','/webinars','/resources'])assert.ok(facts.links.includes(path),'Home lacks '+path);
 for(const [path,method,status] of [['/api/v1/health','GET',200],['/api/v1/health','HEAD',200],['/auth/login','GET',503],['/api/private','GET',503],['/','POST',503]]){
   const res=await fetch(origin+path,{method,redirect:'manual'});assert.equal(res.status,status,method+' '+path);assert.equal(res.headers.get('x-robots-tag'),'noindex, nofollow');
 }
 const d003Widths=[];
 for(const width of [320,375,479,480,767,768,1023,1024,1279,1280,1535,1536,1920]){
   await viewport(width);await eventually(()=>evaluate('innerWidth==='+width),'D003 viewport not applied');
   const actual=await evaluate('document.documentElement.scrollWidth');assert.ok(actual<=width+1,'D003 overflow at '+width+': '+actual);d003Widths.push({width,actual});
 }
 await viewport(320);await eventually(()=>evaluate('innerWidth===320'),'320 viewport not applied');
 const d003Zoom=await evaluate(`(()=>{document.documentElement.style.fontSize='200%';const s=document.createElement('style');s.id='d003-spacing';s.textContent='main *{letter-spacing:.12em!important;word-spacing:.16em!important}main p{line-height:1.5!important;margin-bottom:2em!important}';document.head.append(s);return document.documentElement.scrollWidth})()`);
 assert.ok(d003Zoom<=321,'D003 200% reflow '+d003Zoom);
 await evaluate("document.documentElement.style.fontSize='';document.querySelector('#d003-spacing').remove()");
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 const motion=await evaluate("parseFloat(getComputedStyle(document.querySelector('.hero-actions .sk-button,.home-hero .sk-button')).transitionDuration)");
 assert.ok(motion<.01,'Reduced motion not honored');
 console.log('D003_BROWSER_ACCEPTANCE',JSON.stringify({d003Widths,d003Zoom,motion}));
 assert.ok(fontRequests.length>=4,'Four self-hosted font requests not observed');
 assert.ok(fontRequests.every(x=>x.startsWith(origin+'/fonts/')),'External font request detected');
 assert.deepEqual(remoteRequests,[],'Unexpected third-party browser request');

 // Render useful landing content before optional catalogue network requests.
 // Public-only CI uses deterministic fixtures; interference is browser-side only.
 // A closing CTA is always one titled content block and one prominent action.
 const assertClosingCta=async expectedHref=>{
   const facts=await evaluate(`(()=>{
     const main=document.querySelector('main');
     const sections=[...main.querySelectorAll('.closing-cta')];
     const section=sections[0];
     if(!section)return {count:0};
     const actions=[...section.querySelectorAll('a,button')];
     const action=actions[0];
     let last=true,node=section;
     while(node&&node!==main){if(node.nextElementSibling)last=false;node=node.parentElement}
     const href=action?.getAttribute('href')??null;
     return {count:sections.length,actions:actions.length,title:section.querySelector('h2')?.textContent.trim(),copy:section.querySelector('p')?.textContent.trim(),label:action?.textContent.trim(),height:action?.getBoundingClientRect().height||0,last,href,validFragment:!href?.startsWith('#')||!!document.getElementById(href.slice(1)),prominent:action?.classList.contains('sk-button--prominent')};
   })()`);
   assert.equal(facts.count,1,'Exactly one closing CTA');
   assert.equal(facts.actions,1,'Exactly one closing CTA action');
   assert.ok(facts.title&&facts.copy&&facts.label,'Closing CTA content and button label');
   assert.ok(facts.last,'Closing CTA is last in main content before footer');
   assert.ok(facts.prominent&&facts.height>=44,'Closing CTA prominent usable button');
   assert.ok(facts.validFragment,'Closing CTA fragment resolves');
   if(expectedHref!==undefined)assert.equal(facts.href,expectedHref,'Closing CTA destination');
   return facts;
 };
 // The reader's visible section, not the last clicked fragment, controls each outline.
 const assertCleanHighlight=async(selector,state,label)=>{
   const activeSelector=JSON.stringify(selector+' a[aria-current="'+state+'"]');
   const peerSelector=JSON.stringify(selector+' a:not([aria-current]):not(.return-catalogue)');
   await eventually(async()=>{
     const highlight=await evaluate(`(()=>{const a=document.querySelector(${activeSelector}),p=document.querySelector(${peerSelector});if(!a||!p)return null;const c=getComputedStyle(a),n=getComputedStyle(p);return {background:c.backgroundColor,weight:c.fontWeight,peerWeight:n.fontWeight,shadow:c.boxShadow,border:c.borderInlineStartWidth,peerBorder:n.borderInlineStartWidth}})()`);
     return highlight && highlight.background!=='rgba(0, 0, 0, 0)' && Number(highlight.weight)<=400 && highlight.weight===highlight.peerWeight && highlight.shadow==='none' && highlight.border===highlight.peerBorder;
   },label+' requires the selected fill, unchanged normal font weight and no left indicator');
 };
 const assertSectionTracking=async(selector,label)=>{
   const selectorText=JSON.stringify(selector);
   const ids=await evaluate(`Array.from(document.querySelectorAll(${selectorText}+' a[href^="#"]:not(.return-catalogue)')).map(a=>decodeURIComponent(a.hash.slice(1)))`);
   assert.ok(ids.length>=2,label+' must have multiple trackable sections');
   const readActive=()=>evaluate(`Array.from(document.querySelectorAll(${selectorText}+' a[aria-current="location"]')).map(a=>decodeURIComponent(a.hash.slice(1)))`);
   const assertActive=async id=>{
     await eventually(async()=>JSON.stringify(await readActive())===JSON.stringify([id]),label+' current section did not follow '+id);
     // The reactive ARIA state can update before the CSS transition is painted.
     // Wait for the selected fill, and enforce an unembellished, normal-weight active link.
     await assertCleanHighlight(selector,'location',label+' active section '+id);
   };
   for(const index of [0,Math.floor(ids.length/2),ids.length-1,0]){
     const id=ids[index];
     await evaluate(`(()=>{const heading=document.getElementById(${JSON.stringify(id)});const header=document.querySelector('.app-header');const top=heading.getBoundingClientRect().top+scrollY-(header.getBoundingClientRect().bottom+8);window.scrollTo({top,behavior:'instant'})})()`);
     await assertActive(id);
   }
   const clicked=ids[1];
   await evaluate(`Array.from(document.querySelectorAll(${selectorText}+' a[href^="#"]:not(.return-catalogue)')).find(a=>decodeURIComponent(a.hash.slice(1))===${JSON.stringify(clicked)}).click()`);
   await assertActive(clicked);
   // Manual scrolling must update the state even while the URL still identifies the clicked section.
   const first=ids[0];
   await evaluate(`document.getElementById(${JSON.stringify(first)}).scrollIntoView({block:'start',behavior:'instant'})`);
   await assertActive(first);
   console.log('SECTION_TRACKING_ACCEPTANCE',{label,sections:ids.length});
 };
 const assertDropdowns=async(path,minimum=0)=>{
   const controls=await evaluate("Array.from(document.querySelectorAll('main select:not([multiple])')).filter(e=>e.getClientRects().length).map(e=>{const c=getComputedStyle(e);return {appearance:c.appearance,image:c.backgroundImage,positionX:c.backgroundPositionX,positionY:c.backgroundPositionY,padding:parseFloat(c.paddingInlineEnd),inset:c.getPropertyValue('--sk-select-chevron-inset').trim(),size:c.backgroundSize,height:e.getBoundingClientRect().height}})");
   assert.ok(controls.length>=minimum,path+' expected native dropdowns');
   for(const control of controls){
     assert.equal(control.appearance,'none',path+' customised native dropdown');
     assert.ok(control.image.includes('data:image/svg+xml'),path+' shared chevron asset');
     assert.equal(control.positionY,'50%',path+' vertically centred chevron');
     assert.ok(control.positionX!=='100%' && control.positionX!=='0%',path+' inset chevron positioning');
     assert.ok(control.padding>=40 && control.size==='16px 16px' && control.height>=44,path+' chevron spacing and control sizing');
     assert.equal(control.inset,'.9rem',path+' shared chevron inset');
   }
 };
 const deferredRoutes=[
  {path:'/',heading:'.new-home h1',grid:'.featured-grid',minWords:150},
  {path:'/courses',heading:'.section-story h1',grid:'.catalogue-grid',minWords:60},
  {path:'/articles',heading:'.section-story h1',grid:'.catalogue-grid',minWords:60},
  {path:'/careers',heading:'.section-story h1',grid:'.catalogue-grid',minWords:60},
  {path:'/projects',heading:'.section-story h1',grid:'.catalogue-grid',minWords:60},
  {path:'/webinars',heading:'.section-story h1',grid:'.catalogue-grid',minWords:60},
  {path:'/resources',heading:'.section-story h1',grid:'.catalogue-grid',minWords:60},
  {path:'/search',heading:'#search-title',grid:'.result-grid',minWords:15},
 ];
 for(const entry of deferredRoutes){
   const ssr=await fetch(origin+entry.path).then(r=>r.text());
   assert.match(ssr,/<h1\b[^>]*>/,entry.path+' should render its heading in SSR');
   assert.ok(!ssr.includes('class="'+entry.grid.slice(1)+'"'),entry.path+' SSR must not await catalogue data');
   const guideMarker=entry.path==='/'?'handbook-heading':entry.path==='/search'?'search-guide-title':'detailed-guide-title';
   assert.ok(ssr.includes('id="'+guideMarker+'"'),entry.path+' full editorial guide must be server-rendered');
   await viewport(1280);
   await send('Fetch.enable',{patterns:[{urlPattern:origin+'/api/v1/discovery*',requestStage:'Request'}]});
   try{
     await send('Page.navigate',{url:origin+entry.path});
     const path=JSON.stringify(entry.path),selector=JSON.stringify(entry.heading),grid=JSON.stringify(entry.grid);
     await eventually(()=>evaluate("location.pathname==="+path+" && !!document.querySelector("+selector+") && document.querySelector('main').innerText.trim().split(/\\s+/).length>"+entry.minWords),entry.path+' meaningful page unavailable while catalogue held');
     await eventually(()=>pausedDiscovery.length>0,entry.path+' did not defer discovery to browser');
     assert.equal(await evaluate("document.querySelectorAll("+grid+").length"),0,entry.path+' catalogue present before delayed response');
     await assertClosingCta(entry.path==='/'||entry.path==='/search'?'/courses':'#directory-title');
   }finally{
     for(const id of pausedDiscovery.splice(0))await send('Fetch.continueRequest',{requestId:id});
     await send('Fetch.disable');
   }
   await eventually(()=>evaluate('!!document.querySelector('+JSON.stringify(entry.grid+' a')+')'),entry.path+' deferred catalogue did not load');
   if(entry.path!=='/'){
     await assertDropdowns(entry.path,entry.path==='/articles'||entry.path==='/webinars'?2:1);
   }
   if(entry.path==='/'){
     assert.ok(await evaluate("document.querySelector('.handbook-prose').innerText.trim().split(/\\s+/).length>=580 && document.querySelectorAll('.handbook-prose section').length===5"), 'Homepage requires a detailed learning handbook');
     const homeCtas=await evaluate("Array.from(document.querySelectorAll('.hero-actions a')).map(a=>({href:a.getAttribute('href'),label:a.textContent.trim()}))");
     assert.deepEqual(homeCtas.map(a=>a.href),['/courses','/careers']);
     assert.ok(homeCtas.every(a=>a.label.length>0),'Homepage actions require visible labels');
     await assertSectionTracking('.handbook-nav','Homepage handbook');
   }else if(entry.path!=='/search'){
     const landingCtas=await evaluate("(()=>{const primary=document.querySelector('.story-actions a.sk-button--prominent');const secondary=document.querySelector('.story-actions a.sk-button--secondary');return {primary:primary?.getAttribute('href'),label:primary?.textContent.trim(),secondary:secondary?.getAttribute('href'),target:!!document.querySelector('#directory-title'),guide:!!document.querySelector('#guide-title'),size:primary?.getBoundingClientRect().height||0}})()");
     assert.equal(landingCtas.primary,'#directory-title',entry.path);
     assert.ok(landingCtas.label&&landingCtas.size>=44,entry.path+' actionable CTA');
     assert.equal(landingCtas.secondary,'#guide-title');
     assert.ok(landingCtas.target&&landingCtas.guide,entry.path+' fragment destinations');
     // The six primary sections are educational destinations, not directory-only pages.
     const guide = await evaluate("(()=>{const g=document.querySelector('.system-guide'), d=document.querySelector('.library'), e=document.querySelector('.section-story .example');return {guideBeforeCatalogue:g.compareDocumentPosition(d)&Node.DOCUMENT_POSITION_FOLLOWING, explanation:g.innerText.trim().split(/\\s+/).length, example:e.innerText.trim().split(/\\s+/).length, criteria:g.querySelectorAll('.method h4').length, buttons:document.querySelectorAll('.story-actions a').length}})()");
     assert.ok(guide.guideBeforeCatalogue && guide.explanation >= 65 && guide.example >= 25 && guide.criteria === 3 && guide.buttons === 2,entry.path+' requires a substantial educational introduction independent of catalogue data');

     const completeGuide=await evaluate("(()=>{const g=document.querySelector('.detailed-guide .detailed-prose');const sections=[...g.querySelectorAll('.guide-topic')];const links=[...document.querySelectorAll('.guide-outline a[href^=\"#guide-\"]')];return {words:g.innerText.trim().split(/\\s+/).length,sections:sections.length,paragraphs:sections.every(x=>x.querySelectorAll('p').length>=2),links:links.length,targets:links.every(a=>!!document.getElementById(a.hash.slice(1))),visible:!!g.getClientRects().length}})()");
     assert.ok(completeGuide.words>=650 && completeGuide.sections===5 && completeGuide.paragraphs && completeGuide.links===5 && completeGuide.targets && completeGuide.visible,entry.path+' requires a substantial, navigable long-form guide');
     await assertSectionTracking('.guide-outline',entry.path+' detailed guide');
     if(entry.path==='/courses'){
       await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
       const motionTrack=await evaluate(`(async()=>{window.scrollTo({top:0,behavior:'instant'});const target=document.querySelector('#directory-title');const start=scrollY;const distance=target.getBoundingClientRect().top;document.querySelector('.story-actions a.sk-button--prominent').click();const samples=[];for(let i=0;i<24;i++){await new Promise(requestAnimationFrame);samples.push(scrollY)}return {start,distance,samples,behavior:getComputedStyle(document.documentElement).scrollBehavior}})()`);
       assert.equal(motionTrack.behavior,'smooth','Default fragment navigation should be smooth');
       assert.ok(motionTrack.samples.some(y=>y>motionTrack.start+2&&y<motionTrack.distance-220),'Fragment should pass through intermediate positions, not teleport');
       await eventually(()=>evaluate("Math.abs(document.querySelector('#directory-title').getBoundingClientRect().top-document.querySelector('.app-header').getBoundingClientRect().bottom)<110"),'Smooth catalogue scroll did not settle');
       await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
       assert.equal(await evaluate("getComputedStyle(document.documentElement).scrollBehavior"),'auto','Reduced-motion fragment navigation should be immediate');
       console.log('SMOOTH_FRAGMENT_ACCEPTANCE',motionTrack);
     }
     if(entry.path==='/projects'){
       await evaluate("document.querySelector('.closing-cta .closing-cta-button').click()");
       await eventually(()=>evaluate("location.hash==='#directory-title'"),'Projects closing CTA did not navigate to catalogue');
     }
   }else{
     assert.ok(await evaluate("Array.from(document.querySelectorAll('.result-cta')).every(el=>el.textContent.trim().length>0)"),'Search result actions must be labelled');
     assert.ok(await evaluate("document.querySelector('.search-guide').innerText.trim().split(/\\s+/).length>=225"), 'Search requires its own substantive guidance');
   }
 }
 console.log('CTA_ACCEPTANCE',{home:true,landingRoutes:6,fragmentNavigation:true,search:true,closing:true});
 console.log('LANDING_DATA_INDEPENDENCE',{routes:deferredRoutes.map(entry=>entry.path),editorialSSR:true,delayedCatalogue:true,recovered:true});
 // Restore homepage for the cumulative navigation test.
 await send('Page.navigate',{url:origin+'/'});
 await eventually(()=>evaluate("location.pathname==='/' && document.readyState==='complete' && !!document.querySelector('.new-home h1')"),'Homepage did not restore');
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
 await eventually(()=>evaluate("document.querySelector('.learn-toggle').getAttribute('aria-expanded')==='true' && !!document.querySelector('#learn-panel a[href=\"/resources\"]') && !!document.querySelector('#learn-panel a[href=\"/courses\"]')"),'Learn label click did not open dropdown');
 await evaluate("document.querySelector('.learn-toggle svg').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
 await eventually(()=>evaluate("!document.querySelector('#learn-panel')"),'Arrow click did not close dropdown');
 await evaluate("document.querySelector('.learn-toggle').click()");
 await eventually(()=>evaluate("!!document.querySelector('#learn-panel')"),'Learn button click failed');
 assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('#learn-panel a')).map(a=>a.textContent.trim())"),['Courses','Resources']);
 await evaluate("document.querySelector('#learn-panel a[href=\"/courses\"]').click()");
 await eventually(()=>evaluate("location.pathname==='/courses' && document.querySelector('.learn-toggle').classList.contains('is-active') && !document.querySelector('#learn-panel')"),'Courses catalogue navigation failed');
 assert.equal(await evaluate("document.querySelector('main h1').textContent.trim()"),'Courses');
 assert.equal(await evaluate("document.title"),'Courses | Skillor');
 assert.equal(await evaluate("document.querySelector('#section-query').placeholder"),'Search courses…');
 assert.equal(await evaluate("document.querySelector('#section-category').getAttribute('aria-label')"),'Courses category');
 assert.equal(await evaluate("document.querySelector('.app-footer a[href=\"/courses\"]').textContent.trim()"),'Courses');

 await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:5,y:850});
 assert.equal(await evaluate("getComputedStyle(document.querySelector('.learn-toggle')).boxShadow"),'none');
 assert.notEqual(await evaluate("getComputedStyle(document.querySelector('.learn-toggle')).backgroundColor"),'rgba(0, 0, 0, 0)');
 // Global search stays in context until the user selects a suggestion or explicitly requests all results.
 const setQuery=async(id,value)=>evaluate(`(()=>{const el=document.getElementById(${JSON.stringify(id)});el.focus();el.value=${JSON.stringify(value)};el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 assert.equal(await evaluate("document.querySelectorAll('#header-query[role=combobox]').length"),1);
 assert.equal(await evaluate("document.querySelectorAll('.header-search-link').length"),0);
 await setQuery('header-query','finance');
 await eventually(()=>evaluate("location.pathname==='/courses' && document.querySelector('#header-query').getAttribute('aria-expanded')==='true' && document.querySelectorAll('#header-query-suggestions [role=option]').length>0"),'Global suggestions did not open on the current page');
 await evaluate("document.querySelector('#header-query').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}))");
 await eventually(()=>evaluate("!!document.querySelector('#header-query').getAttribute('aria-activedescendant')"),'Search keyboard selection failed');
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 await eventually(()=>evaluate("location.pathname==='/courses' && document.querySelector('#header-query').getAttribute('aria-expanded')==='false'"),'Escape should dismiss suggestions without navigation');
 await evaluate("document.querySelector('#header-query').form.requestSubmit()");
 await eventually(()=>evaluate("location.pathname==='/courses' && !!document.querySelector('.header-search .discovery-all-link') && document.querySelectorAll('#header-query-suggestions [role=option]').length>0"),'Header submit unexpectedly left the current page');
 await evaluate("document.querySelector('.header-search .discovery-all-link').click()");
 await eventually(()=>evaluate("location.pathname==='/search' && location.search.includes('q=finance') && !!document.querySelector('#search-q')"),'Explicit full results navigation failed');
 const filters=await evaluate("Array.from(document.querySelectorAll('.type-filters button')).map(b=>b.textContent.trim())");
 assert.deepEqual(filters,['All','Courses','Lessons','Articles','Careers','Projects','Webinars','Resources']);
 await setQuery('search-q','articles');
 await evaluate("document.querySelector('#search-q').form.requestSubmit()");
 await eventually(()=>evaluate("location.pathname==='/search'&&location.search.includes('q=articles')&&!!document.querySelector('#navigation-matches')"),'Search refinement failed');
 // All six catalogues share the same field and use their own route and filters.
 await send('Page.navigate',{url:origin+'/courses'});
 await eventually(()=>evaluate("location.pathname==='/courses'&&!!document.querySelector('#section-query')&&!!document.querySelector('#section-category')&&!!document.querySelector('.catalogue-grid')&&document.querySelectorAll('.catalogue-grid a').length>0"),'Scoped catalogue did not finish loading before interaction');
 await setQuery('section-query','finance');
 await eventually(()=>evaluate("document.querySelector('#section-query').getAttribute('aria-expanded')==='true' && document.querySelectorAll('#section-query-suggestions [role=option]').length>0"),'Scoped suggestions missing');
 await evaluate("document.querySelector('#section-query').form.requestSubmit()");
 await eventually(()=>evaluate("location.pathname==='/courses'&&location.search.includes('q=finance')"),'Scoped search should stay on its catalogue');
 await evaluate("(()=>{const el=document.querySelector('#section-category');if(el.options.length<2)throw Error('Expected published categories');el.selectedIndex=1;el.dispatchEvent(new Event('change',{bubbles:true}));})()");
 await eventually(()=>evaluate("location.pathname==='/courses'&&new URLSearchParams(location.search).has('category')"),'Scoped category filter did not update the same route');
 console.log('DISCOVERY_INTERACTION_ACCEPTANCE',{inlineGlobal:true,keyboard:true,explicitFullResults:true,scopedSearch:true,category:true});
 await viewport(375);await eventually(()=>evaluate('innerWidth===375'),'Mobile viewport restored');
 await evaluate("document.querySelector('.menu-toggle').click()");
 await eventually(()=>evaluate("!!document.querySelector('#mobile-navigation a[href=\"/articles\"]') && !!document.activeElement.closest('#mobile-navigation')"),'Mobile menu failed or focus not placed');
 assert.equal(await evaluate("document.querySelector('#mobile-navigation a[href=\"/courses\"]').textContent.trim()"),'Courses');
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 await eventually(()=>evaluate("!document.querySelector('#mobile-navigation')&&document.activeElement.classList.contains('menu-toggle')"),'Mobile menu focus restoration failed');
 for(const path of ['/courses','/articles','/careers','/projects','/webinars','/resources','/guidance','/about','/contact','/privacy','/terms','/search']){const res=await fetch(origin+path);assert.equal(res.status,200,path);const html=await res.text();assert.ok(html.includes('app-header')&&html.includes('app-footer'),path+' shared shell');}
 for(const path of ['/learn','/learn/00000001-9d04-4a17-8b01-54d001d00401/business-finance','/learn/00000001-9d04-4a17-8b01-54d001d00401/business-finance/lessons/00000003-9d04-4a17-8b01-54d001d00401/working-capital-practice','/not-a-page','/topics/finance','/articles/42/title','/articles/550e8400-e29b-41d4-a716-446655440000/title','/courses/550e8400-e29b-41d4-a716-446655440000/finance/lessons/7c499a13-705d-40ca-8a55-965b1c2350aa/lesson']){const res=await fetch(origin+path);assert.equal(res.status,404,path);}
 // Every actual static route gets the same cumulative shell and responsive checks.
 for(const path of ['/courses','/articles','/careers','/projects','/webinars','/resources','/search','/about','/guidance','/contact','/privacy','/terms']){
  await send('Page.navigate',{url:origin+path});
  await eventually(()=>evaluate("location.pathname==="+JSON.stringify(path)+" && document.readyState==='complete' && !!document.querySelector('main h1')"),'Route did not render '+path);
  await assertClosingCta();
  assert.equal(await evaluate("document.querySelectorAll('#header-query[role=combobox]').length"),1,path+' global search');
  if(['/courses','/articles','/careers','/projects','/webinars','/resources'].includes(path))assert.equal(await evaluate("document.querySelectorAll('#section-query[role=combobox]').length"),1,path+' scoped search');
  for(const width of [320,768,1024,1280]){
   await viewport(width);await eventually(()=>evaluate('innerWidth==='+width),'Viewport not applied');
   const facts=await evaluate("({scroll:document.documentElement.scrollWidth,main:document.querySelectorAll('main').length,h1:document.querySelectorAll('main h1').length,header:document.querySelectorAll('.app-header').length,footer:document.querySelectorAll('.app-footer').length})");
   assert.ok(facts.scroll<=width+1,path+' overflow at '+width);assert.deepEqual([facts.main,facts.h1,facts.header,facts.footer],[1,1,1,1],path+' landmarks');
   await assertDropdowns(path+' at '+width);
  }
 }
 const featuredResponse=await fetch(origin+'/api/v1/discovery/featured');
 assert.equal(featuredResponse.status,200);
 assert.equal(featuredResponse.headers.get('cache-control'),'no-store');
 const featuredBody=await featuredResponse.json();
 assert.equal(featuredBody.status,'ready');
 assert.deepEqual(featuredBody.items.map(item=>item.type),['course','article','career','project','webinar','resource']);
 assert.ok(featuredBody.items.every(item=>Object.keys(item).sort().join(',')==='summary,title,type,url'));
 assert.equal((await fetch(origin+'/api/v1/discovery/featured',{method:'POST'})).status,503);
 console.log('D006_FEATURED_ACCEPTANCE',{metadataOnly:true,independentSystems:featuredBody.items.length,readOnly:true});
 const discovery=await fetch(origin+'/api/v1/discovery?q=finance&scope=articles');assert.equal(discovery.status,200);assert.equal((await discovery.json()).status,'ready');assert.equal(discovery.headers.get('cache-control'),'no-store');
 assert.equal((await fetch(origin+'/api/v1/discovery?scope=topics')).status,400);
 assert.equal((await fetch(origin+'/api/v1/discovery',{method:'POST'})).status,503);
 assert.equal((await fetch(origin+'/api/private')).status,503);
 // Follow the actual directory links and operate the reader with a keyboard.
 await viewport(375);
 await send('Page.navigate',{url:origin+'/articles'});
 await eventually(()=>evaluate("location.pathname==='/articles' && !!document.querySelector('a.tile.lead') && !!document.querySelector('.catalogue-grid a.tile')"),'Article directory missing');
 const links=await evaluate("Array.from(document.querySelectorAll('a.tile'),a=>a.pathname)");
 assert.equal(new Set(links).size,links.length);
 await evaluate("document.querySelector('#section-category').value='Finance';document.querySelector('#section-category').dispatchEvent(new Event('change',{bubbles:true}))");
 await eventually(()=>evaluate("location.search.includes('category=Finance') && document.querySelectorAll('a.tile').length===1 && !!document.querySelector('a.tile[href*=profit-versus-cash]')"),'Subject filtering failed');
 await evaluate("document.querySelector('a.tile').click()");
 await eventually(()=>evaluate("location.pathname.endsWith('/profit-versus-cash') && !!document.querySelector('button.contents')"),'Article unavailable');
 await evaluate("document.querySelector('button.contents').focus();document.querySelector('button.contents').click()");
 await eventually(()=>evaluate("!!document.querySelector('dialog.sheet[open]') && !!document.activeElement.closest('dialog.sheet')"),'Contents focus missing');
 for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 await eventually(()=>evaluate("!document.querySelector('dialog[open]') && document.activeElement.matches('button.contents')"),'Contents dismissal failed');
 await evaluate("document.querySelector('button.contents').click();document.querySelector('dialog.sheet a:nth-of-type(2)').click()");
 await eventually(()=>evaluate("!!location.hash && document.activeElement.id===location.hash.slice(1)"),'Heading navigation failed');
 await eventually(()=>evaluate("document.querySelector('dialog.sheet a[aria-current=location]')?.hash===location.hash"),'Mobile contents active section did not follow the heading');
 await assertCleanHighlight('dialog.sheet','location','Mobile contents');
 const assertVerticalIllustration=async label=>{
   // Allow viewport changes to complete a layout/paint cycle before measuring the SVG.
   await evaluate('(async()=>{await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame)})()');
   const facts=await evaluate("(()=>{const f=document.querySelector('.article .reference-illustration'), i=f?.querySelector('svg'), c=f?.querySelector('figcaption');if(!f||!i||!c)return null;const r=f.getBoundingClientRect(),a=i.getBoundingClientRect(),b=c.getBoundingClientRect();return {layout:getComputedStyle(f).flexDirection,figureWidth:r.width,imageWidth:a.width,imageHeight:a.height,gap:b.top-a.bottom,imageCentered:Math.abs(a.left+a.width/2-r.left-r.width/2)<2,captionCentered:Math.abs(b.left+b.width/2-r.left-r.width/2)<2,within:a.left>=r.left-1&&a.right<=r.right+1}})()");
   assert.ok(facts&&facts.layout==='column'&&facts.gap>=8&&facts.imageCentered&&facts.captionCentered&&facts.within,label+' must stack the image above its centred caption');
   assert.ok(facts.imageWidth>=Math.min(facts.figureWidth-2,500),label+' illustration must use useful reading width');
   assert.ok(Math.abs(facts.imageHeight/facts.imageWidth-140/240)<.01,label+' illustration must preserve aspect ratio: '+JSON.stringify(facts));
 };
 for(const width of [320,768,1024,1440]){
   await viewport(width);
   await eventually(()=>evaluate('innerWidth==='+width),'Article viewport missing');
   assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'Article overflow at '+width);
   await assertVerticalIllustration('Finance article at '+width+'px');
 }
 assert.equal(await evaluate("getComputedStyle(document.querySelector('nav.outline')).position"),'sticky');
 const readingLayout = await evaluate("(()=>{const r=document.querySelector('.reference-body').getBoundingClientRect(),n=document.querySelector('nav.outline').getBoundingClientRect();return {width:r.width, separated:r.left>n.right, sidebar:n.width}})()");
 assert.ok(readingLayout.width>=680 && readingLayout.width<=800 && readingLayout.separated && readingLayout.sidebar>=190,'Article reading column must remain independently spacious beside desktop contents');
 await assertSectionTracking('nav.outline','Article reading outline');

 assert.ok(await evaluate("document.querySelector('#source-statements a').hostname==='www.sec.gov'"));
 await evaluate("document.querySelector('button.citation').focus();document.querySelector('button.citation').click()");
 await eventually(()=>evaluate("!!document.querySelector('dialog.reference-preview[open]') && !!document.activeElement.closest('dialog.reference-preview')"),'Citation preview did not open');
 await evaluate("document.querySelector('dialog.reference-preview[open] button').click()");
 await eventually(()=>evaluate("!document.querySelector('dialog.reference-preview[open]') && document.activeElement.matches('button.citation')"),'Citation focus restoration failed');

 await evaluate("document.querySelector('.reference-body figure button').click()");
 await eventually(()=>evaluate("!!document.querySelector('.reference-body dialog[open] input[type=range]')"),'Chart did not enlarge');
 await evaluate("document.querySelector('.reference-body dialog[open] button').click()");
 await eventually(()=>evaluate("!document.querySelector('dialog[open]')"),'Chart did not close');
 // The second illustration corresponds to the reported marketing-diagram layout.
 await send('Page.navigate',{url:origin+'/articles/00000005-9d04-4a17-8b01-54d001d00401/customer-segments'});
 await eventually(()=>evaluate("location.pathname.endsWith('/customer-segments') && !!document.querySelector('.reference-illustration svg.marketing')"),'Marketing article illustration missing');
 await assertVerticalIllustration('Marketing article at desktop');
 await viewport(320);
 await eventually(()=>evaluate('innerWidth===320'),'Marketing article mobile viewport missing');
 await assertVerticalIllustration('Marketing article on mobile');
 console.log('EDITORIAL_BROWSER_PASS' ,links.length);
 // Real protected-resource and session flow, not merely a successful HTTP route.
 await viewport(1280);await send('Page.navigate',{url:origin+'/resources'});
 await eventually(()=>evaluate("document.readyState==='complete' && !!document.querySelector('.catalogue-grid a[href*=\"cash-flow-worksheet\"]')"),'Resources catalogue missing');
 await evaluate("document.querySelector('.catalogue-grid a[href*=\"cash-flow-worksheet\"]').click()");
 await eventually(()=>evaluate("location.pathname.includes('cash-flow-worksheet') && !![...document.querySelectorAll('main a')].find(a=>a.textContent.includes('Sign in to download'))"),'Resource detail or guest prompt missing');
 const resourcePath=await evaluate('location.pathname');
 const guestResourceCta=await assertClosingCta();
 assert.equal(new URL(guestResourceCta.href,origin).pathname,'/sign-in');
 assert.equal(new URL(guestResourceCta.href,origin).searchParams.get('returnTo'),resourcePath);
 const downloadPath='/api/v1/review-download?id=00000009-9d04-4a17-8b01-54d001d00401';
 assert.equal((await fetch(origin+downloadPath)).status,401);
 await evaluate("[...document.querySelectorAll('main a')].find(a=>a.textContent.includes('Sign in to download')).click()");
 await eventually(()=>evaluate("location.pathname==='/sign-in' && !!document.querySelector('main button')"),'Sign in page did not open');
 await assertClosingCta('/courses');
 await eventually(async()=>{const current=await evaluate("location.pathname");if(current==='/sign-in')await evaluate("(()=>{const b=document.querySelector('main button');if(b&&!b.disabled)b.click()})()");return evaluate("location.pathname==="+JSON.stringify(resourcePath)+" && !!document.querySelector('main a[href*=\"review-download\"]')");},'Sign-in return or download action failed');
 await assertClosingCta(downloadPath);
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
 const protectedLesson='/courses/00000001-9d04-4a17-8b01-54d001d00401/business-finance/lessons/00000003-9d04-4a17-8b01-54d001d00401/working-capital-practice';
 const guest=await fetch(origin+protectedLesson,{redirect:'manual'});assert.ok([301,302,303,307,308].includes(guest.status));assert.match(guest.headers.get('location'),/sign-in/);
 assert.equal((await fetch(origin+'/api/v1/discovery?scope=learn')).status,400,'Retired discovery scope');
 const detailGuest=await fetch(origin+'/api/v1/discovery-detail?section=courses&publicId=00000003-9d04-4a17-8b01-54d001d00401&slug=working-capital-practice&coursePublicId=00000001-9d04-4a17-8b01-54d001d00401&courseSlug=business-finance').then(r=>r.json());assert.equal(detailGuest.status,'sign-in');assert.ok(!('body' in detailGuest));
 // D005 authenticated classroom: sign in through the existing flow independently of the D004 profile regression.
 const lessonId='00000003-9d04-4a17-8b01-54d001d00401';
 const lessonUrl=protectedLesson;
 await viewport(1280);await eventually(()=>evaluate('innerWidth===1280'),'D005 desktop not applied');
 await send('Page.navigate',{url:origin+lessonUrl});
 await eventually(()=>evaluate("location.pathname==='/sign-in' && !!document.querySelector('main button')"),'Protected classroom sign-in prompt missing');
 await eventually(async()=>{if(await evaluate("location.pathname==='/sign-in'"))await evaluate("(()=>{const b=document.querySelector('main button');if(b&&!b.disabled)b.click()})()");return evaluate("location.pathname==="+JSON.stringify(lessonUrl)+" && !!document.querySelector('.classroom-sidebar') && document.querySelectorAll('.practice-question').length===3");},'D005 classroom or three practice types unavailable');
 assert.equal(await evaluate("document.querySelectorAll('.classroom-sidebar a[aria-current=page]').length"),1);
 await assertCleanHighlight('.classroom-sidebar','page','Classroom current lesson');
 await assertClosingCta();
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
 // Verify the closing band on all six content detail types while signed in.
 const catalog=await fetch(origin+'/api/v1/discovery').then(r=>r.json());
 for(const type of ['course','article','career','project','webinar','resource']){
  const item=catalog.items.find(item=>item.type===type);assert.ok(item,'Missing '+type+' review record');
  await send('Page.navigate',{url:origin+item.url});
  await eventually(()=>evaluate("location.pathname==="+JSON.stringify(item.url)+" && document.readyState==='complete' && !!document.querySelector('.detail-main')"),'Detail did not render '+type);
  const details=await assertClosingCta();
  if(type==='course')assert.match(details.href,/\/lessons\//,'Course closing CTA should open a lesson');
  if(type==='resource')assert.ok(details.href.startsWith('/api/v1/review-download')||details.href==='/projects','Resource action uses available access');
 }
 await send('Page.navigate',{url:origin+'/not-a-page'});
 await eventually(()=>evaluate("document.readyState==='complete' && !!document.querySelector('#error-title')"),'Error page did not render');
 await assertClosingCta(null);
 await evaluate("document.querySelector('.closing-cta .closing-cta-button').click()");
 await eventually(()=>evaluate("location.pathname==='/' && !!document.querySelector('.new-home h1')"),'Error recovery CTA did not return home');
 console.log('CLOSING_CTA_ACCEPTANCE',{staticRoutes:13,detailTypes:6,lesson:true,signIn:true,errorRecovery:true,singleAction:true,lastBeforeFooter:true});
 console.log('D005_CLASSROOM_ACCEPTANCE',{practice:practiceResult.status,feedback:true,csrf:403,mobile:true,profile:true});
 console.log('D004_FUNCTIONAL_ACCEPTANCE',{resourceDownload:200,guestDownload:401,signInReturn:true,signOut:true,protectedLesson:true});
 console.log('D004_STATIC_ROUTE_REFLOW',48);
 console.log('D004_NAVIGATION_ACCEPTANCE',JSON.stringify({primary:nav,staticRoutes:12,invalidOrUnpublished:5}));
 assert.deepEqual(remoteRequests,[],'Unexpected third-party browser request');
 assert.deepEqual(errors,[],'Browser runtime exceptions');
 console.log('CUMULATIVE_BROWSER_ACCEPTANCE',JSON.stringify({facts,d003Widths,d003Zoom,motion,fontRequests,remoteRequests}));
} catch(e){console.error(serverLines.join('').slice(-5000));throw e;}finally{for(const p of pending.values())clearTimeout(p.timer);socket?.close();browser?.kill();server?.kill();if(profile){await delay(400);try{rmSync(profile,{recursive:true,force:true});}catch{}}}
