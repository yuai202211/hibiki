'use strict';
// Evening check list (c50.71): every day at 21:00 one alert; the page lists seven things for tomorrow. Three of them are written, and show on top of the time boxing page the next day.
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
 const shot=async n=>{if(shots)await page.screenshot({path:path.join(shots,name+'-pp-'+n+'.png')});};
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
 await page.clock.setFixedTime(new Date('2026-12-28T20:50:00+09:00'));
 await page.goto('https://fixture.invalid/',{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForFunction(()=>window.testReady&&typeof kbxList==='function'&&typeof kbhOpen==='function'&&typeof kbhPrep==='function'&&typeof kbhDecide==='function'&&typeof ntfPlan==='function'&&ntfPlan.kbl===1&&!!document.getElementById('navTimer'));
 if(fonts)await page.evaluate(()=>Promise.race([document.fonts.load('800 14px "M PLUS Rounded 1c"','残り時間'),new Promise(r=>setTimeout(r,6000))]));
 await at('2026-12-28T20:50:00');
 await page.evaluate(()=>{const T='2026-12-28';window.DAY=T;
  mutate(()=>{state.entries[T]=Object.assign({},state.entries[T]||{},{r1:{k:'meal',p:'テスト',t:'',ph:[],s:'12:00',e:'12:30',ts:1}});state.kbx=Object.assign({},state.kbx||{},{off:1});});
  window.S0=JSON.stringify(state.entries[T].r1);
  window.PLAN=re=>ntfPlan().filter(r=>re.test(r.tag)).map(r=>r.tag.replace(/\|\d{6,}\|/,'|#|')+'@'+(r.fire_at.getMonth()+1)+'/'+r.fire_at.getDate()+' '+String(r.fire_at.getHours()).padStart(2,'0')+':'+String(r.fire_at.getMinutes()).padStart(2,'0')+' '+r.title);
  window.UB=()=>((document.querySelector('#mgUndo')||{}).textContent||'');
  window.ENT=()=>Object.keys(state.entries[T]).filter(k=>!state.entries[T][k].del);});
 const KP=d=>page.evaluate(d=>JSON.parse(JSON.stringify(state.tbox['kp'+d]||null)),d);
 const ROWS=()=>page.evaluate(()=>[...document.querySelectorAll('#kpBody [data-kpm]')].map(e=>(e.classList.contains('on')?'✓':'□')+e.textContent.replace('✓','')).join('|'));
 const N=()=>page.evaluate(()=>document.getElementById('kpN').textContent);
 // 1) before 21:00 nothing shows; the alerts for today and tomorrow are planned
 await bump();await page.evaluate(()=>kbhOpen());await page.waitForSelector('#khGrid');
 assert.deepEqual(await page.evaluate(()=>[document.getElementById('khPrep').children.length,document.getElementById('khTop').children.length,PLAN(/^kbp\|/)]),[0,0,['kbp|2026-12-28|21@12/28 21:00 🌙 翌日準備の時間（21:00〜21:15）','kbp|2026-12-29|21@12/29 21:00 🌙 翌日準備の時間（21:00〜21:15）']]);
 // 2) from 21:00 one line on top of the time boxing page opens the list
 await at('2026-12-28T21:00:00');await rp();await page.evaluate(()=>new Promise(r=>setTimeout(r,1200)));await rp();
 assert.equal(await page.evaluate(()=>document.getElementById('khPrep').textContent),'🌃 翌日準備（0/7）始める');await fit('#khPrep .kh-off','line');await shot('1-line');
 await hit('#khPrep [data-khprep]');await page.waitForSelector('#kpBody');
 let s=await page.evaluate(()=>({mode:pageMode,tt:document.querySelector('#page .tt').textContent,nt:document.querySelector('.kq-nt').textContent.slice(0,12),go:[...document.querySelectorAll('#kpBody [data-kpo]')].map(b=>b.dataset.kpo+':'+b.textContent).join(),
   ta:[...document.querySelectorAll('#kpBody [data-kpt]')].map(x=>x.dataset.kpt+(x.hasAttribute('maxlength')?'!':'')).join(),ck:document.querySelectorAll('#kpBody button[data-kpc]').length}));
 assert.deepEqual(s,{mode:'kbp',tt:'🌃 翌日準備',nt:'12/29（火）の準備。',go:'bk:開く ›,rf:未完了 0件 ›,pl:開く ›,tb:開く ›',ta:'rf,t3,mn,al',ck:4});
 assert.equal(await ROWS(),'□熊谷手帳の確認|□今日の反省・未完了|□翌日の予定・移動経路|□翌日の最重要事項3つ|□お金を稼ぐ具体的な行動|□予定が崩れた場合の代替案|□翌日のタイムボクシング設定');assert.equal(await N(),'0/7');
 await fit('#kpBody','list',true);await shot('2-list');
 // 3) a tap checks a row (and unchecks it again)
 await hit('#kpBody [data-kpc="rf"]');assert.deepEqual([await N(),(await KP('2026-12-28')).c],['1/7',{rf:1}]);
 await hit('#kpBody [data-kpc="rf"]');assert.deepEqual([await N(),(await KP('2026-12-28')).c],['0/7',{}]);
 await hit('#kpBody [data-kpc="rf"]');
 // 4) writing saves by itself, keeps the cursor, grows the field, and checks the row; no length limit
 const LONG='1 テストの見積もりを送る\n2 テストのDMを5通\n3 テストの請求書'+'。長い文'.repeat(80);
 await bump();await page.fill('#kpBody [data-kpt="t3"]',LONG);await page.evaluate(()=>new Promise(r=>setTimeout(r,1000)));
 s=await page.evaluate(()=>{const ta=document.querySelector('#kpBody [data-kpt="t3"]');return {v:(state.tbox['kp'+DAY].v||{}).t3,focus:document.activeElement===ta,val:ta.value.length,h:ta.getBoundingClientRect().height>100,cut:ta.scrollHeight>ta.clientHeight+2&&getComputedStyle(ta).overflowY!=='auto'};});   // phones cap a text field at about half the screen (the app's own rule); beyond that it scrolls inside, nothing is lost
 assert.deepEqual(s,{v:LONG,focus:true,val:LONG.length,h:true,cut:false});assert.equal(await N(),'2/7');
 await bump();await page.fill('#kpBody [data-kpt="mn"]','テストの商談を1件');await bump();await page.fill('#kpBody [data-kpt="al"]','テストのDMを10通に切り替える');
 await bump();await page.evaluate(()=>document.querySelector('#kpBody [data-kpt="al"]').dispatchEvent(new Event('change',{bubbles:true})));
 assert.deepEqual(await page.evaluate(()=>{const v=state.tbox['kp'+DAY].v;return [v.mn,v.al];}),['テストの商談を1件','テストのDMを10通に切り替える']);assert.equal(await N(),'4/7');
 await fit('#kpBody','written',true);await shot('3-written');
 // 5) "open" jumps to the screen that is already there and checks the row
 await hit('#kpBody [data-kpo="tb"]');await page.waitForSelector('#khGrid');
 s=await page.evaluate(()=>({mode:pageMode,day:kbhDay(),c:state.tbox['kp'+DAY].c,top:document.getElementById('khTop').textContent,prep:document.getElementById('khPrep').children.length}));
 assert.deepEqual({mode:s.mode,day:s.day,c:s.c,prep:s.prep},{mode:'kbt',day:'2026-12-29',c:{rf:1,tb:1},prep:0});
 assert.match(s.top,/^12\/29やる事（前の晩に決めた）直す最重要3つ1 テストの見積もりを送る/);assert.ok(s.top.includes('お金を稼ぐ行動テストの商談を1件予定が崩れたらテストのDMを10通に切り替える'));
 await hit('[data-khw="0"]');
 s=await page.evaluate(()=>[kbhDay(),document.getElementById('khTop').children.length,document.getElementById('khPrep').textContent]);assert.deepEqual(s,['2026-12-28',0,'🌃 翌日準備（5/7）続ける']);
 await hit('#khPrep [data-khprep]');await page.waitForSelector('#kpBody');
 assert.equal(await page.evaluate(()=>document.querySelector('#kpBody [data-kpt="mn"]').value),'テストの商談を1件','what was written is still there');
 await hit('#kpBody [data-kpo="rf"]');await page.waitForFunction(()=>pageMode==='todo');assert.deepEqual((await KP('2026-12-28')).c,{rf:1,tb:1});
 await bump();await page.evaluate(()=>kbhPrep());await page.waitForSelector('#kpBody');
 await hit('#kpBody [data-kpo="pl"]');await page.waitForFunction(()=>pageMode==='todo');assert.deepEqual((await KP('2026-12-28')).c,{rf:1,tb:1,pl:1});
 await bump();await page.evaluate(()=>kbhPrep());await page.waitForSelector('#kpBody');
 await hit('#kpBody [data-kpo="bk"]');await page.waitForFunction(()=>pageMode!=='kbp');assert.deepEqual((await KP('2026-12-28')).c,{rf:1,tb:1,pl:1,bk:1});
 // 6) all seven done: the line on the time boxing page leaves, and only tomorrow's alert is left. The list also opens from the settings
 await bump();await page.evaluate(()=>kbhOpen());await page.waitForSelector('#khGrid');
 assert.deepEqual(await page.evaluate(()=>[document.getElementById('khPrep').children.length,PLAN(/^kbp\|/)]),[0,['kbp|2026-12-29|21@12/29 21:00 🌙 翌日準備の時間（21:00〜21:15）']]);
 await bump();await page.evaluate(()=>document.getElementById('khSet').click());await page.waitForSelector('#sheet2 [data-kh="prep"]');
 await bump();await page.evaluate(()=>document.querySelector('#sheet2 [data-kh="prep"]').click());await page.waitForSelector('#kpBody');assert.equal(await N(),'7/7');
 // 7) the next day: what was written the night before is on top of the time boxing page, and can be corrected
 await at('2026-12-29T09:00:00');await bump();await page.evaluate(()=>kbhOpen());await page.waitForSelector('#khTop .kh-top');
 s=await page.evaluate(()=>({hd:document.querySelector('#khTop .hd').textContent,p:[...document.querySelectorAll('#khTop p')].map(x=>x.textContent.split('\n')[0]),first:document.getElementById('khTop').getBoundingClientRect().bottom<=document.getElementById('khWk').getBoundingClientRect().top+0.5}));
 assert.deepEqual(s,{hd:'今日やる事（前の晩に決めた）直す',p:['1 テストの見積もりを送る','テストの商談を1件','テストのDMを10通に切り替える'],first:true});
 await fit('#khTop .kh-top','top');await shot('4-next-day');
 await hit('#khTop [data-khprep]');await page.waitForSelector('#kpBody');
 assert.equal(await page.evaluate(()=>document.querySelector('.kq-nt').textContent.slice(0,6)),'12/29（','it opens the list of the night before');
 await bump();await page.fill('#kpBody [data-kpt="al"]','テストの電話を3件');await bump();await page.evaluate(()=>document.getElementById('pgBk').click());
 assert.equal(await page.evaluate(()=>state.tbox['kp2026-12-28'].v.al),'テストの電話を3件','leaving the page saves what was typed');
 await bump();await page.evaluate(()=>kbhOpen());await page.waitForSelector('#khTop .kh-top');assert.ok((await page.evaluate(()=>document.getElementById('khTop').textContent)).endsWith('予定が崩れたらテストの電話を3件'));
 assert.equal(await page.evaluate(()=>JSON.stringify(state.entries['2026-12-28'].r1)===S0),true,'other records unchanged');
 assert.deepEqual(errors,[]);
 console.log('PASS',name);
 }finally{await browser.close();}
}
// WebKit's driver sometimes stalls on a click while the clock is pinned (seen on the published version too).
// Only a driver timeout is tried once more; a failed check is never retried.
const again=async f=>{try{return await f();}catch(e){if(!/Timeout \d+ms exceeded/.test(String(e&&e.message)))throw e;console.log('RETRY once (driver timeout):',String(e.message).split('\n')[0]);return await f();}};
(async()=>{
 if(process.env.PP_ONLYWK==='webkit')return again(()=>run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
 await run(chromium,'pc',{viewport:{width:1280,height:900}});
 await run(chromium,'phone',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await run(chromium,'narrow-phone',{viewport:{width:360,height:740},isMobile:true,hasTouch:true});
 await again(()=>run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
})().catch(e=>{console.error(e);process.exit(1);});
