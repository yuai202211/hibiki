'use strict';
// Arrival prompt (c50.70): five minutes after arriving anywhere (home included) with nothing recorded, one card asks whether to set up the time boxes.
// Three answers: yes / not now / never at this place. The last one can be taken back in three places. The to-do page has one button that opens the time boxing page.
// Isolated, disposable browser context with synthetic records and a pinned clock. No real accounts; nothing is sent anywhere.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=process.env.AT_ROOT||path.join(__dirname,'..'),stage=process.env.AT_STAGE||'';
const shots=process.env.JL_SHOTS||'',fonts=process.env.AT_FONTS==='1';
const html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace('boot().then(()=>cloudBoot())','boot().then(()=>{localOnly=true;window.testReady=true})');
assert.ok(/dev\/action-timer\.js/.test(html),'the timer part is in the page');
async function run(engine,name,opts){
 let browser;
 try{browser=await engine.launch({headless:true});}
 catch(e){if(engine!==chromium)return console.log('SKIP',name,'(browser build not installed)');browser=await chromium.launch({headless:true,channel:'chrome'});}
 try{
 const page=await browser.newPage(Object.assign({locale:'ja-JP',timezoneId:'Asia/Tokyo',serviceWorkers:'block'},opts));
 page.setDefaultTimeout(8000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message.slice(0,160)));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(u.origin==='https://fixture.invalid'){
   if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:html});
   if(stage&&/^\/dev\/(action-timer|timer-stats|timer-link|timer-home|timer-rank)\.js$/.test(u.pathname))return r.fulfill({path:path.join(stage,path.basename(u.pathname))});
   if(/^\/(dev\/[a-z-]+\.js|todo-flow\.css)$/.test(u.pathname))return r.fulfill({path:path.join(root,u.pathname)});
  }
  if(fonts&&/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return r.continue();
  return r.abort();
 });
 const shot=async n=>{if(shots)await page.screenshot({path:path.join(shots,name+'-ak-'+n+'.png')});};
 let base=0,off=0;
 const bump=async()=>{off+=1000;await page.clock.setFixedTime(new Date(base+off));};
 const tick=()=>page.evaluate(async()=>{kbxTick();await new Promise(r=>setTimeout(r,60));kbxTick();});
 const at=async iso=>{base=new Date(iso+'+09:00').getTime();off=0;await page.clock.setFixedTime(new Date(base));await tick();};
 const tap=async sel=>{await bump();await page.click(sel);};
 const shut=async sel=>{await bump();await page.evaluate(sel=>document.querySelector(sel).click(),sel);await page.waitForFunction(()=>!document.getElementById('ovl2').classList.contains('open'));};   // buttons that remove their own sheet: WebKit's driver can stall on a real click here
 const layout=async(sel,tag)=>{const g=await page.evaluate(sel=>{const C=document.querySelector(sel),cr=C.getBoundingClientRect(),bad=[];
   C.querySelectorAll('.kl-t,.kl-t b,.kl-t small,.kl-sw,.kl-sw .tl,.kl-row>span,.kl-row,.kl-row select,.kl-btn,.kl-l,.kl-n,.kb-rev,.kb-rev .kb-nn,button.savebtn').forEach(x=>{const r=x.getBoundingClientRect();if(!r.width)return;
    if(r.left<cr.left-0.5||r.right>cr.right+0.5)bad.push('out:'+x.className+':'+x.textContent.slice(0,10));if(x.scrollWidth>x.clientWidth+1)bad.push('clip:'+x.className+':'+x.textContent.slice(0,10));});
   C.querySelectorAll('.kl-box:not(.kl-list)').forEach(b=>{if(b.scrollHeight>b.clientHeight+1)bad.push('box-cut:'+b.textContent.slice(0,10));});C.querySelectorAll('.kl-sw,.kl-row').forEach(x=>{if(x.getBoundingClientRect().height<40)bad.push('low:'+x.textContent.slice(0,10));});
   const ts=[...C.querySelectorAll('.kl-t')].map(x=>x.getBoundingClientRect()).filter(r=>r.width);ts.forEach((a,i)=>ts.forEach((b,j)=>{if(i<j&&a.left<b.right-0.5&&b.left<a.right-0.5&&a.top<b.bottom-0.5&&b.top<a.bottom-0.5)bad.push('overlap');}));
   return {bad,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth};},sel);
  assert.deepEqual(g.bad,[],tag+' layout');assert.ok(g.sw<=g.cw+1,tag+' no sideways scroll');};
 const rp=()=>page.evaluate(async()=>{kbxTick();await new Promise(r=>setTimeout(r,60));kbxTick();try{kbhPaint();}catch(e){}});
 const hit=async sel=>{await bump();if(engine===webkit)await page.evaluate(sel=>{const b=document.querySelector(sel);if(!b)throw new Error('no '+sel);b.click();},sel);else await page.click(sel);await rp();};
 const card=async tag=>{const g=await page.evaluate(()=>{const el=document.getElementById('kbx'),app=document.querySelector('.app').getBoundingClientRect(),c=el.querySelector('.kh-ask'),bad=[];if(!c)return {bad:['no-card'],sw:0,cw:0};const cr=c.getBoundingClientRect();
   if(!el.classList.contains('on'))bad.push('host-off');if(cr.left<app.left-0.5||cr.right>app.right+0.5)bad.push('card-out');if(c.scrollWidth>c.clientWidth+1)bad.push('card-scroll');
   c.querySelectorAll('small,b,button').forEach(x=>{const q=x.getBoundingClientRect();if(q.left<cr.left-0.5||q.right>cr.right+0.5||q.top<cr.top-0.5||q.bottom>cr.bottom+0.5)bad.push('out:'+x.textContent.slice(0,6));if(x.scrollWidth>x.clientWidth+1)bad.push('clip:'+x.textContent.slice(0,6));});
   const bs=[...c.querySelectorAll('small,b,button')].map(x=>x.getBoundingClientRect());bs.forEach((a,i)=>bs.forEach((b,j)=>{if(i<j&&a.left<b.right-0.5&&b.left<a.right-0.5&&a.top<b.bottom-0.5&&b.top<a.bottom-0.5)bad.push('overlap');}));
   c.querySelectorAll('button').forEach(b=>{if(b.getBoundingClientRect().height<43.5)bad.push('low');});
   const B=[...c.querySelectorAll('button')].map(b=>b.getBoundingClientRect());if(B[2].top-Math.max(B[0].bottom,B[1].bottom)<12)bad.push('never-too-close');   // the "never here" button sits apart from the other two
   const top=document.querySelector('.app>.top').getBoundingClientRect(),r=el.getBoundingClientRect();if(top.top<r.bottom-1)bad.push('header-under-card');if(r.height>innerHeight*0.4)bad.push('tall');
   if(getComputedStyle(c).backgroundColor!=='rgb(11, 11, 11)')bad.push('not-black');
   return {bad,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth};});
  assert.deepEqual(g.bad,[],tag+' layout');assert.ok(g.sw<=g.cw+1,tag+' no sideways scroll');};
 await page.clock.setFixedTime(new Date('2026-12-28T15:58:00+09:00'));
 await page.goto('https://fixture.invalid/',{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForFunction(()=>window.testReady&&typeof kbxList==='function'&&typeof kbhOpen==='function'&&typeof kbhAsk==='function'&&typeof kbhAskAt==='function'&&typeof ntfPlan==='function'&&ntfPlan.kbl===1&&!!document.getElementById('navTimer'));
 if(fonts)await page.evaluate(()=>Promise.race([document.fonts.load('800 14px "M PLUS Rounded 1c"','残り時間'),new Promise(r=>setTimeout(r,6000))]));
 await at('2026-12-28T15:58:00');
 await page.evaluate(()=>{const T='2026-12-28';window.DAY=T;
  mutate(()=>{state.entries[T]=Object.assign({},state.entries[T]||{},{r1:{k:'meal',p:'テスト',t:'',ph:[],s:'12:00',e:'12:30',ts:1}});state.kbx=Object.assign({},state.kbx||{},{off:1});state.todos=Object.assign({},state.todos||{},{tq1:{t:'テストの作業',ts:1}});});
  window.S0=JSON.stringify(state.entries[T].r1);
  window.ASK=()=>{const c=document.querySelector('#kbx .kh-ask');return c?c.textContent:'';};
  window.PLAN=()=>ntfPlan().filter(r=>/^kba\|/.test(r.tag)).map(r=>r.tag+'@'+String(r.fire_at.getHours()).padStart(2,'0')+':'+String(r.fire_at.getMinutes()).padStart(2,'0')+' '+r.title);
  window.STAY=(key,p,s,extra)=>mutate(()=>{state.entries[T][key]=Object.assign({p,t:'',ph:[],s,ts:Date.now(),mn:1,mt:'s'},extra||{});});
  window.END=(key,e)=>mutate(()=>{const x=state.entries[T][key];x.e=e;x.ts=Date.now();});
  window.UB=()=>((document.querySelector('#mgUndo')||{}).textContent||'');});
 await rp();assert.equal(await page.evaluate(()=>ASK()),'','nothing is asked while no stay is open');
 const TXT='📍 16:00 到着（テスト作業場）タイムボクシングを設定する？✓ はい今はいいこの場所では聞かない';
 // 1) arrival: nothing for the first 5 minutes, then one card and one alert
 await at('2026-12-28T16:00:00');await bump();await page.evaluate(()=>STAY('sA','テスト作業場','16:00'));await rp();
 assert.deepEqual(await page.evaluate(()=>[ASK(),PLAN()]),['',['kba|sA|ask@16:05 ⏱ タイムボクシングを設定する？']]);
 await at('2026-12-28T16:04:00');await rp();assert.equal(await page.evaluate(()=>ASK()),'');
 await at('2026-12-28T16:05:00');await rp();assert.equal(await page.evaluate(()=>ASK()),TXT);
 assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#kbx .kh-ask button')].map(b=>b.dataset.khq)),['y','l','n']);
 await card('shown');await shot('1-card');
 // 2) "never here": the card leaves, this place is not asked again; the undo bar takes it back at once
 await hit('#kbx [data-khq="n"]');
 let s=await page.evaluate(()=>({ask:ASK(),on:document.getElementById('kbx').classList.contains('on'),nop:state.kbx.nop,a:state.kbx.ask,ub:UB(),plan:PLAN(),open:document.getElementById('page').classList.contains('open')}));
 assert.deepEqual({ask:s.ask,on:s.on,nop:s.nop,a:s.a,plan:s.plan,open:s.open},{ask:'',on:false,nop:{'テスト作業場':1},a:{k:'sA',a:'n'},plan:[],open:false});assert.match(s.ub,/この場所では聞かない：テスト作業場/);
 await hit('#mgUndo .ub-u');
 s=await page.evaluate(()=>({ask:ASK(),nop:state.kbx.nop,a:state.kbx.ask}));assert.deepEqual(s,{ask:TXT,nop:{},a:null});
 // 3) "never here" again; later, while still at that place, the time boxing page shows one line on top that turns it back on
 await hit('#kbx [data-khq="n"]');await bump();await page.evaluate(()=>kbhOpen());await page.waitForSelector('#khOff .kh-off');
 s=await page.evaluate(()=>{const o=document.querySelector('#khOff .kh-off'),r=o.getBoundingClientRect(),wk=document.getElementById('khWk').getBoundingClientRect(),b=o.querySelector('button').getBoundingClientRect(),bad=[];
   o.querySelectorAll('span,button').forEach(x=>{const q=x.getBoundingClientRect();if(q.left<r.left-0.5||q.right>r.right+0.5||q.top<r.top-0.5||q.bottom>r.bottom+0.5||x.scrollWidth>x.clientWidth+1)bad.push(x.textContent.slice(0,6));});
   return {t:o.textContent,first:r.bottom<=wk.top+0.5,h:b.height>=39.5,bad};});
 assert.deepEqual(s,{t:'📍 ここでは聞かない設定中（テスト作業場）また聞く',first:true,h:true,bad:[]});await shot('2-off-line');
 await hit('#khOff [data-khon]');
 s=await page.evaluate(()=>({off:document.getElementById('khOff').children.length,nop:state.kbx.nop,a:state.kbx.ask}));assert.deepEqual(s,{off:0,nop:{},a:null});
 await page.evaluate(()=>closePage());await rp();assert.equal(await page.evaluate(()=>ASK()),TXT,'asked again at once');
 // 4) "not now": the card leaves for this stay only; nothing is saved for the place
 await hit('#kbx [data-khq="l"]');
 s=await page.evaluate(()=>({ask:ASK(),nop:state.kbx.nop,a:state.kbx.ask,plan:PLAN(),open:document.getElementById('page').classList.contains('open')}));
 assert.deepEqual(s,{ask:'',nop:{},a:{k:'sA',a:'l'},plan:[],open:false});
 await at('2026-12-28T16:30:00');await bump();await page.evaluate(()=>{END('sA','16:20');STAY('sB','テスト作業場','16:30');});
 await at('2026-12-28T16:36:00');await rp();assert.match(await page.evaluate(()=>ASK()),/^📍 16:30 到着（テスト作業場）/,'the next arrival at the same place asks again');
 // 5) "yes": the time boxing page opens; to-dos go in one tap each; the same stay is never asked twice
 await hit('#kbx [data-khq="y"]');
 await page.waitForFunction(()=>document.getElementById('page').classList.contains('open')&&pageMode==='kbt'&&!!document.getElementById('khGrid'));
 s=await page.evaluate(()=>({ask:ASK(),a:state.kbx.ask,plan:PLAN(),lb:document.getElementById('khTl').textContent,off:document.getElementById('khOff').children.length}));
 assert.deepEqual(s,{ask:'',a:{k:'sB',a:'y'},plan:[],lb:'やる事（押すと 17:00 に入る）',off:0});
 await shot('3-opened');await page.evaluate(()=>closePage());await rp();assert.equal(await page.evaluate(()=>ASK()),'');
 // 6) asked at home too; not asked once something is recorded, for a move, when boxes are set, or while a box runs
 await at('2026-12-28T16:50:00');await bump();await page.evaluate(()=>{END('sB','16:40');STAY('sC','自宅','16:50');});
 await at('2026-12-28T16:56:00');await rp();assert.match(await page.evaluate(()=>ASK()),/^📍 16:50 到着（自宅）/,'home is asked too');await card('home');
 const ask=async f=>{await bump();await page.evaluate(f);await rp();return page.evaluate(()=>ASK()!=='');};
 assert.equal(await ask(()=>mutate(()=>{state.entries[DAY].sC.acts=[{s:'16:52',e:'',k:'ai',t:'',m:1}];state.entries[DAY].sC.ts=Date.now();})),false,'something is recorded');
 assert.equal(await ask(()=>mutate(()=>{delete state.entries[DAY].sC.acts;state.entries[DAY].sC.ts=Date.now();})),true);
 assert.equal(await ask(()=>mutate(()=>{state.entries[DAY].sC.k='ai';state.entries[DAY].sC.ts=Date.now();})),false,'a button is on the record');
 assert.equal(await ask(()=>mutate(()=>{delete state.entries[DAY].sC.k;state.entries[DAY].sC.ts=Date.now();})),true);
 assert.equal(await ask(()=>mutate(()=>{state.entries[DAY].sC.mv=1;state.entries[DAY].sC.ts=Date.now();})),false,'a move is not a stay');
 assert.equal(await ask(()=>mutate(()=>{delete state.entries[DAY].sC.mv;state.entries[DAY].sC.ts=Date.now();})),true);
 assert.equal(await ask(()=>mutate(()=>{state.plans=state.plans||{};state.plans[DAY]=Object.assign({},state.plans[DAY]||{},{pB:{t:'テストの箱',hh:'17:30',pl:'',mm:30,e:'18:00',done:false,tb:1,ts:Date.now()}});})),false,'boxes are already set');
 assert.equal(await ask(()=>mutate(()=>{state.plans[DAY].pB={del:1,ts:Date.now()};})),true);
 assert.equal(await ask(()=>mutate(()=>{state.entries[DAY].w9={k:'work',s:'16:55',p:'自宅',t:'',ph:[],ts:Date.now()};state.tbox=Object.assign({},state.tbox||{},{ktw9_work:{st:'kt',dd:DAY,rk:'w9',k:'work',m:30,x:[],td:'tq1',ts:Date.now()}});})),false,'a box is running');
 assert.equal(await page.evaluate(()=>kbxList().length),1);
 assert.equal(await ask(()=>mutate(()=>{state.entries[DAY].w9={del:1,ts:Date.now()};})),true);
 // 7) the settings list the places that were turned off; "ask again" turns one back on
 await hit('#kbx [data-khq="n"]');
 await bump();await page.evaluate(()=>kbhOpen());await page.waitForSelector('#khSet');
 await bump();await page.evaluate(()=>document.getElementById('khSet').click());await page.waitForSelector('#sheet2 [data-kh="ask"]');
 await bump();await page.evaluate(()=>document.querySelector('#sheet2 [data-kh="ask"]').click());await page.waitForSelector('#khPl [data-khpl]');
 s=await page.evaluate(()=>{const S=document.getElementById('sheet2').getBoundingClientRect(),bad=[];document.querySelectorAll('#khPl .kh-pl,#khPl .kh-pl span,#khPl .kh-pl button').forEach(x=>{const r=x.getBoundingClientRect();if(r.left<S.left-0.5||r.right>S.right+0.5||x.scrollWidth>x.clientWidth+1)bad.push(x.textContent.slice(0,8));});
  return {names:[...document.querySelectorAll('#khPl .kh-pl span')].map(x=>x.textContent),btn:[...document.querySelectorAll('#khPl .kh-pl button')].map(x=>x.textContent),h:document.querySelector('#khPl .kh-pl button').getBoundingClientRect().height>=39.5,bad};});
 assert.deepEqual(s,{names:['自宅'],btn:['↩ また聞く'],h:true,bad:[]});await shot('4-places');
 await bump();await page.evaluate(()=>document.querySelector('#khPl [data-khpl="0"]').click());await page.waitForFunction(()=>!document.querySelector('#khPl [data-khpl]'));
 s=await page.evaluate(()=>[state.kbx.nop,document.getElementById('khPl').textContent]);assert.deepEqual(s,[{},'聞かない場所は、まだ無い。']);
 await shut('#khPlNo');await page.evaluate(()=>closePage());await rp();
 assert.match(await page.evaluate(()=>ASK()),/^📍 16:50 到着（自宅）/);
 // 8) one hour after arriving the card leaves by itself (nothing is saved for the place)
 await at('2026-12-28T17:49:00');await rp();assert.equal(await page.evaluate(()=>ASK()!==''),true);
 await at('2026-12-28T17:51:00');await rp();assert.deepEqual(await page.evaluate(()=>[ASK(),state.kbx.nop]),['',{}]);
 // 9) the to-do page: one named button on top opens the time boxing page; the "start this one" button of a card is still there
 await bump();await page.evaluate(()=>openTodoPage());await page.waitForSelector('.tf-root .kh-todo');
 s=await page.evaluate(()=>{const b=document.querySelector('.tf-root .kh-todo'),r=b.getBoundingClientRect(),root=document.querySelector('.tf-root'),rr=root.getBoundingClientRect(),hd=root.querySelector('.tf-head').getBoundingClientRect();
   return {t:b.textContent,first:root.firstElementChild===b,n:document.querySelectorAll('.kh-todo').length,h:r.height>=44,in:r.left>=rr.left-0.5&&r.right<=rr.right+0.5,clip:b.scrollWidth>b.clientWidth+1,above:r.bottom<=hd.top+0.5,one:document.querySelectorAll('.tf-card [data-kbtd]').length,sw:document.documentElement.scrollWidth<=document.documentElement.clientWidth+1};});
 assert.deepEqual(s,{t:'⏱ タイムボクシングに並べる',first:true,n:1,h:true,in:true,clip:false,above:true,one:1,sw:true});await shot('5-todo-button');
 await hit('.tf-root .kh-todo');await page.waitForFunction(()=>pageMode==='kbt'&&!!document.getElementById('khGrid'));
 assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#khTds .kh-td')].map(b=>b.textContent)),['＋ テストの作業']);
 assert.equal(await page.evaluate(()=>JSON.stringify(state.entries[DAY].r1)===S0),true,'other records unchanged');
 assert.deepEqual(errors,[]);
 console.log('PASS',name);
 }finally{await browser.close();}
}
// WebKit's driver sometimes stalls on a click while the clock is pinned (seen on the published version too).
// Only a driver timeout is tried once more; a failed check is never retried.
const again=async f=>{try{return await f();}catch(e){if(!/Timeout \d+ms exceeded/.test(String(e&&e.message)))throw e;console.log('RETRY once (driver timeout):',String(e.message).split('\n')[0]);return await f();}};
(async()=>{
 if(process.env.AK_ONLYWK==='webkit')return again(()=>run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
 await run(chromium,'pc',{viewport:{width:1280,height:900}});
 await run(chromium,'phone',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await run(chromium,'narrow-phone',{viewport:{width:360,height:740},isMobile:true,hasTouch:true});
 await again(()=>run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
})().catch(e=>{console.error(e);process.exit(1);});
