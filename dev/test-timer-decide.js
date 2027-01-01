'use strict';
// Decision timer (c50.71): one tap starts 15 minutes on a "thinking" record (or on the open one); it ends with one of four answers and can be extended once, only when the time is up.
// Pressing the diary button alone starts nothing.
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
 const shot=async n=>{if(shots)await page.screenshot({path:path.join(shots,name+'-dc-'+n+'.png')});};
 let base=0,off=0;
 const bump=async()=>{off+=1000;await page.clock.setFixedTime(new Date(base+off));};
 const tick=()=>page.evaluate(async()=>{kbxTick();await new Promise(r=>setTimeout(r,60));kbxTick();});
 const at=async iso=>{base=new Date(iso+'+09:00').getTime();off=0;await page.clock.setFixedTime(new Date(base));await tick();};
 const tap=async sel=>{await bump();await page.click(sel);};
 const shut=async sel=>{await bump();await page.evaluate(sel=>document.querySelector(sel).click(),sel);await page.waitForFunction(()=>!document.getElementById('ovl2').classList.contains('open'));};   // buttons that remove their own sheet: WebKit's driver can stall on a real click here
 const rp=()=>page.evaluate(async()=>{kbxTick();await new Promise(r=>setTimeout(r,60));kbxTick();try{kbhPaint();}catch(e){}});
 const hit=async sel=>{await bump();if(engine===webkit)await page.evaluate(sel=>{const b=document.querySelector(sel);if(!b)throw new Error('no '+sel);b.click();},sel);else await page.click(sel);await rp();};
 // nothing sticks out of its card, nothing is clipped, nothing overlaps, every button is tall enough to press, the page does not scroll sideways
 const fit=async(sel,tag,scroll)=>{const g=await page.evaluate(([sel,scroll])=>{const C=document.querySelector(sel);if(!C)return {bad:['none'],sw:0,cw:0};const cr=C.getBoundingClientRect(),bad=[],vis=x=>{const r=x.getBoundingClientRect();return r.width>0&&r.height>0;};
   const L=[...C.querySelectorAll('button,small,b,p,textarea,.nm,.num,.kq-nt,.kq-ck,.kq-ck span,.hd>span')].filter(vis);
   L.forEach(x=>{const r=x.getBoundingClientRect(),n=(x.textContent||x.className).slice(0,8);if(r.left<cr.left-0.5||r.right>cr.right+0.5)bad.push('out:'+n);if(!scroll&&(r.top<cr.top-0.5||r.bottom>cr.bottom+0.5))bad.push('out-v:'+n);
    if(x.scrollWidth>x.clientWidth+1)bad.push('clip:'+n);if(x.tagName==='TEXTAREA'&&x.scrollHeight>x.clientHeight+2&&getComputedStyle(x).overflowY!=='auto')bad.push('cut:'+x.dataset.kpt);});
   const rgb=c=>{const m=String(c).match(/[\d.]+/g)||[];return m.length<3?null:{l:(+m[0])+(+m[1])+(+m[2]),a:m.length>3?+m[3]:1};},bgOf=x=>{for(let e=x;e;e=e.parentElement){const b=rgb(getComputedStyle(e).backgroundColor);if(b&&b.a>0.5)return b.l;}return 765;};
   L.forEach(x=>{if(!(x.textContent||'').trim()&&x.tagName!=='TEXTAREA')return;const c=rgb(getComputedStyle(x).color);if(c&&Math.abs(c.l-bgOf(x))<200)bad.push('unreadable:'+(x.textContent||x.className).slice(0,8));});   // letters must stand out from what is behind them
   const leaf=L.filter(x=>!L.some(y=>y!==x&&x.contains(y))).map(x=>[x.getBoundingClientRect(),(x.textContent||x.className).slice(0,6)]);
   leaf.forEach((a,i)=>leaf.forEach((b,j)=>{if(i<j&&a[0].left<b[0].right-0.5&&b[0].left<a[0].right-0.5&&a[0].top<b[0].bottom-0.5&&b[0].top<a[0].bottom-0.5)bad.push('overlap:'+a[1]+'/'+b[1]);}));
   C.querySelectorAll('button').forEach(b=>{if(vis(b)&&b.getBoundingClientRect().height<39.5)bad.push('low:'+b.textContent.slice(0,6));});
   if(getComputedStyle(C).color!=='rgb(255, 255, 255)')bad.push('not-white-on-black');
   return {bad,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth};},[sel,!!scroll]);
  assert.deepEqual(g.bad,[],tag+' layout');assert.ok(g.sw<=g.cw+1,tag+' no sideways scroll');};
 await page.clock.setFixedTime(new Date('2026-12-28T14:30:00+09:00'));
 await page.goto('https://fixture.invalid/',{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForFunction(()=>window.testReady&&typeof kbxList==='function'&&typeof kbhOpen==='function'&&typeof kbhPrep==='function'&&typeof kbhDecide==='function'&&typeof ntfPlan==='function'&&ntfPlan.kbl===1&&!!document.getElementById('navTimer'));
 if(fonts)await page.evaluate(()=>Promise.race([document.fonts.load('800 14px "M PLUS Rounded 1c"','残り時間'),new Promise(r=>setTimeout(r,6000))]));
 await at('2026-12-28T14:30:00');
 await page.evaluate(()=>{const T='2026-12-28';window.DAY=T;
  mutate(()=>{state.entries[T]=Object.assign({},state.entries[T]||{},{r1:{k:'meal',p:'テスト',t:'',ph:[],s:'12:00',e:'12:30',ts:1}});state.kbx=Object.assign({},state.kbx||{},{off:1});});
  window.S0=JSON.stringify(state.entries[T].r1);
  window.PLAN=re=>ntfPlan().filter(r=>re.test(r.tag)).map(r=>r.tag.replace(/\|\d{6,}\|/,'|#|')+'@'+(r.fire_at.getMonth()+1)+'/'+r.fire_at.getDate()+' '+String(r.fire_at.getHours()).padStart(2,'0')+':'+String(r.fire_at.getMinutes()).padStart(2,'0')+' '+r.title);
  window.UB=()=>((document.querySelector('#mgUndo')||{}).textContent||'');
  window.ENT=()=>Object.keys(state.entries[T]).filter(k=>!state.entries[T][k].del);});
 const CARD=()=>page.evaluate(()=>{const r=document.querySelector('#khNext .kh-dec');if(!r)return null;return {hd:r.querySelector('.hd').textContent,nm:r.querySelector('.nm').textContent,over:r.classList.contains('r'),
   chips:[...r.querySelectorAll('.kh-four button')].map(b=>b.textContent+(b.classList.contains('on')?'*':'')).join(','),btn:[...r.querySelectorAll('[data-khz]')].map(b=>b.dataset.khz+':'+b.textContent).join(',')};});
 const B4='go:🟢 決断・実行,hold:🟡 保留,wait:🔵 返答待ち,no:🔴 やらない';
 // 1) the start button sits on top of the time boxing page; the diary button alone starts nothing
 await bump();await page.evaluate(()=>kbhOpen());await page.waitForSelector('#khNext .kh-dc');
 assert.equal(await page.evaluate(()=>document.querySelector('#khNext .kh-dc').textContent),'迷ったら時間を切って決める／予定が崩れた・空き時間ができたら代わりを出す▶ 判断（15分）🔀 予定が崩れた');await fit('#khNext .kh-dc','start');await shot('1-start');
 await bump();await page.evaluate(()=>mutate(()=>{state.entries[DAY].s0={k:'seiri',s:'14:30',p:'',t:'テストの見積もりの値段',ph:[],ts:Date.now()};}));await rp();
 assert.deepEqual(await page.evaluate(()=>[kbxList().length,!!document.querySelector('#khNext .kh-dc'),document.getElementById('kbx').children.length]),[0,true,0],'the diary button alone starts nothing');
 // 2) one tap: 15 minutes from now, on the record that is already open (no second record)
 await at('2026-12-28T14:40:00');const n0=(await page.evaluate(()=>ENT())).length;
 await hit('#khNext [data-khz="start"]');
 let s=await page.evaluate(()=>{const L=kbxList(),T=L[0]||{},c=state.tbox.kts0_seiri||{};return {n:L.length,id:T.id,m:T.m,ent:ENT().length,dc:c.dc,nw:c.nw,cm:c.m,strip:document.getElementById('kbx').children.length,dcBtn:!!document.querySelector('#khNext .kh-dc'),sheet:document.getElementById('ovl2').classList.contains('open')};});
 assert.deepEqual(s,{n:1,id:'kts0_seiri',m:15,ent:n0,dc:1,nw:0,cm:15,strip:0,dcBtn:false,sheet:false});
 assert.deepEqual(await CARD(),{hd:'判断中　14:40 – 14:55残り',nm:'🧩 思考整理',over:false,chips:'3分,15分*,30分,個別',btn:B4});
 assert.deepEqual(await page.evaluate(()=>PLAN(/^kbt\|/)),['kbt|kts0_seiri|#|end@12/28 14:55 ⏰ 判断の時間です']);
 await fit('#khNext .kh-dec','running');await shot('2-running');
 // 3) the length changes in one tap; "other" takes any number of minutes
 await hit('#khNext [data-khzm="3"]');assert.deepEqual([(await CARD()).hd,(await CARD()).chips],['判断中　14:40 – 14:43残り','3分*,15分,30分,個別']);
 await hit('#khNext [data-khzm="30"]');assert.equal((await CARD()).hd,'判断中　14:40 – 15:10残り');
 await bump();await page.evaluate(()=>document.querySelector('#khNext [data-khzm="x"]').click());await page.waitForSelector('#khMin');
 await page.fill('#khMin','0');await bump();await page.evaluate(()=>document.getElementById('khMinOk').click());assert.equal(await page.evaluate(()=>document.getElementById('ovl2').classList.contains('open')),true,'0 minutes is refused');
 await page.fill('#khMin','45');await shut('#khMinOk');await rp();
 assert.deepEqual([(await CARD()).hd,(await CARD()).chips],['判断中　14:40 – 15:25残り','3分,15分,30分,個別（45分）*']);await fit('#khNext .kh-dec','custom');
 await hit('#khNext [data-khzm="15"]');assert.equal((await CARD()).hd,'判断中　14:40 – 14:55残り');
 // a box cannot start while a decision runs
 await bump();await page.evaluate(()=>mutate(()=>{state.plans=state.plans||{};state.plans[DAY]={pB:{t:'テストの箱',hh:'15:00',pl:'',mm:30,e:'15:30',done:false,tb:1,ts:Date.now()}};}));await rp();
 await hit('#khGrid .kh-it[data-khk="pB"] [data-khgo]');assert.equal(await page.evaluate(()=>kbxList().length),1);
 // 4) time is up: red, the four answers, and one extension of the same length - once only
 await at('2026-12-28T14:56:00');await rp();await page.evaluate(()=>new Promise(r=>setTimeout(r,1200)));await rp();
 s=await CARD();assert.deepEqual(s,{hd:'判断中　14:40 – 14:55時間です。決める',nm:'🧩 思考整理',over:true,chips:'',btn:B4+',ext:⏳ 延長（あと15分・1回だけ）'});
 await fit('#khNext .kh-dec','over');await shot('3-over');
 await hit('#khNext [data-khz="ext"]');
 s=await CARD();assert.deepEqual(s,{hd:'判断中　14:40 – 15:10残り',nm:'🧩 思考整理',over:false,chips:'',btn:B4});
 await at('2026-12-28T15:11:00');await rp();await page.evaluate(()=>new Promise(r=>setTimeout(r,1200)));await rp();
 s=await CARD();assert.deepEqual([s.over,s.btn],[true,B4],'no second extension');await fit('#khNext .kh-dec','over-2');
 // 5) "hold": the record ends and tomorrow gets a plan at the same time; undo takes all of it back
 await hit('#khNext [data-khz="hold"]');
 s=await page.evaluate(()=>{const c=state.tbox.kts0_seiri,P=state.plans['2026-12-29']||{},L=Object.keys(P).map(k=>P[k]).filter(x=>!x.del);return {n:kbxList().length,f:c.f,res:c.res,end:!!state.entries[DAY].s0.e,t:state.entries[DAY].s0.t,plan:L.map(x=>x.t+'@'+x.hh+'-'+x.e+'/'+x.mm+'/'+(x.tb||0)).join(),ub:UB(),dcBtn:!!document.querySelector('#khNext .kh-dc')};});
 assert.deepEqual({n:s.n,f:s.f,res:s.res,end:s.end,t:s.t,plan:s.plan,dcBtn:s.dcBtn},{n:0,f:'done',res:'hold',end:true,t:'テストの見積もりの値段',plan:'🟡 再判断：テストの見積もりの値段@14:40-14:55/15/0',dcBtn:true});
 assert.match(s.ub,/🟡 保留　→ 明日 14:40 に「再判断」を入れた（31分）/);
 await hit('#mgUndo .ub-u');
 s=await page.evaluate(()=>{const c=state.tbox.kts0_seiri,P=state.plans['2026-12-29']||{};return {n:kbxList().length,f:c.f||'',res:c.res||'',end:!!state.entries[DAY].s0.e,plan:Object.keys(P).filter(k=>!P[k].del).length};});
 assert.deepEqual(s,{n:1,f:'',res:'',end:false,plan:0});
 // 6) "waiting for an answer": one to-do, never a second one with the same name
 const TD=()=>page.evaluate(()=>tdAll().filter(x=>!x.del&&/^返答待ち：/.test(x.t)).map(x=>x.t));
 await hit('#khNext [data-khz="wait"]');assert.deepEqual(await TD(),['返答待ち：テストの見積もりの値段']);assert.match(await page.evaluate(()=>UB()),/🔵 返答待ち　→ ToDo に「返答待ち」を入れた/);
 assert.equal(await page.evaluate(()=>state.tbox.kts0_seiri.res),'wait');
 await at('2026-12-28T15:20:00');await bump();await page.evaluate(()=>mutate(()=>{state.entries[DAY].s1={k:'mayoi',s:'15:20',p:'',t:'テストの見積もりの値段',ph:[],ts:Date.now()};}));await rp();
 await hit('#khNext [data-khz="start"]');
 s=await page.evaluate(()=>{const T=kbxList()[0]||{};return [T.id,(state.tbox[T.id]||{}).dc,document.querySelector('#khNext .kh-dec .nm').textContent];});assert.deepEqual(s,['kts1_mayoi',1,'🤔 迷い・判断待ち'],'an open "waiting" record is used as well');
 await hit('#khNext [data-khz="wait"]');assert.deepEqual(await TD(),['返答待ち：テストの見積もりの値段']);assert.match(await page.evaluate(()=>UB()),/ToDo にもうある/);
 // 7) nothing open: the tap makes one "thinking" record; the answer is written on it (it had no words yet)
 await at('2026-12-28T15:30:00');const n1=(await page.evaluate(()=>ENT())).length;
 await hit('#khNext [data-khz="start"]');
 s=await page.evaluate(()=>{const T=kbxList()[0]||{},c=state.tbox[T.id]||{},e=state.entries[DAY][T.key]||{};window.KF=T.key;return {n:ENT().length,k:e.k,s:e.s,t:e.t,nw:c.nw,hd:document.querySelector('#khNext .kh-dec .hd').textContent};});
 assert.deepEqual(s,{n:n1+1,k:'seiri',s:'15:30',t:'',nw:1,hd:'判断中　15:30 – 15:45残り'});
 await at('2026-12-28T15:38:00');await rp();
 await hit('#khNext [data-khz="go"]');
 s=await page.evaluate(()=>{const e=state.entries[DAY][KF],c=state.tbox['kt'+KF+'_seiri'];return [e.t,!!e.e,c.res,c.f,kbxList().length,UB()];});
 assert.deepEqual(s.slice(0,5),['🟢 決断・実行',true,'go','done',0]);assert.match(s[5],/🟢 決断・実行（8分）/);
 await hit('#mgUndo .ub-u');assert.deepEqual(await page.evaluate(()=>{const e=state.entries[DAY][KF];return [e.t,!!e.e,kbxList().length];}),['',false,1]);
 await hit('#khNext [data-khz="no"]');
 s=await page.evaluate(()=>{const e=state.entries[DAY][KF],c=state.tbox['kt'+KF+'_seiri'];return [e.t,!!e.e,c.res,kbxList().length,ENT().length];});assert.deepEqual(s,['🔴 やらない',true,'no',0,n1+1]);
 assert.equal(await page.evaluate(()=>JSON.stringify(state.entries[DAY].r1)===S0),true,'other records unchanged');
 assert.deepEqual(errors,[]);
 console.log('PASS',name);
 }finally{await browser.close();}
}
// WebKit's driver sometimes stalls on a click while the clock is pinned (seen on the published version too).
// Only a driver timeout is tried once more; a failed check is never retried.
const again=async f=>{try{return await f();}catch(e){if(!/Timeout \d+ms exceeded/.test(String(e&&e.message)))throw e;console.log('RETRY once (driver timeout):',String(e.message).split('\n')[0]);return await f();}};
(async()=>{
 if(process.env.DC_ONLYWK==='webkit')return again(()=>run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
 await run(chromium,'pc',{viewport:{width:1280,height:900}});
 await run(chromium,'phone',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await run(chromium,'narrow-phone',{viewport:{width:360,height:740},isMobile:true,hasTouch:true});
 await again(()=>run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
})().catch(e=>{console.error(e);process.exit(1);});
