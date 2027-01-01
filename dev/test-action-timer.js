'use strict';
// Timers (c50.69): nothing is drawn above the diary. Each running timer is one panel on top of the time boxing page with two buttons only (done / next). One alert at the planned time.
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
 const shot=async n=>{if(shots)await page.screenshot({path:path.join(shots,name+'-at-'+n+'.png')});};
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
 const panel=async tag=>{const g=await page.evaluate(()=>{const P=document.getElementById('page'),pr=P.getBoundingClientRect(),bad=[],k=document.getElementById('kbx');
   if(k.classList.contains('on')||k.children.length)bad.push('strip-shown');
   const rows=[...P.querySelectorAll('#khNext .kh-run')];if(!rows.length)bad.push('no-panel');
   rows.forEach(row=>{const rr=row.getBoundingClientRect();if(rr.left<pr.left-0.5||rr.right>pr.right+0.5)bad.push('row-out');if(row.scrollWidth>row.clientWidth+1)bad.push('row-scroll');
     row.querySelectorAll('button,.nm,.num,.hd span,.kh-pb').forEach(b=>{const q=b.getBoundingClientRect();if(q.left<rr.left-0.5||q.right>rr.right+0.5||q.top<rr.top-0.5||q.bottom>rr.bottom+0.5)bad.push('out:'+b.textContent.slice(0,6));if(b.scrollWidth>b.clientWidth+1)bad.push('clip:'+b.textContent.slice(0,6));});
     const bs=[...row.querySelectorAll('button,.nm,.num,.kh-pb')].map(b=>b.getBoundingClientRect());bs.forEach((a,i)=>bs.forEach((b,j)=>{if(i<j&&a.left<b.right-0.5&&b.left<a.right-0.5&&a.top<b.bottom-0.5&&b.top<a.bottom-0.5)bad.push('overlap');}));
     row.querySelectorAll('button').forEach(b=>{if(b.getBoundingClientRect().height<43.5)bad.push('low:'+b.textContent);});});
   const rs=rows.map(r=>r.getBoundingClientRect());for(let i=1;i<rs.length;i++)if(rs[i].top<rs[i-1].bottom-0.5)bad.push('rows-overlap');
   const parts=['khWk','khNext','khSc'].map(i=>document.getElementById(i).getBoundingClientRect()).concat([P.querySelector('.kh-tray').getBoundingClientRect()]).filter(r=>r.height>0);
   if(P.querySelector('.kh-body').getBoundingClientRect().bottom>document.getElementById('nav').getBoundingClientRect().top+0.5)bad.push('page-under-nav');
   for(let i=1;i<parts.length;i++)if(parts[i].top<parts[i-1].bottom-0.5)bad.push('stack:'+i);
   if(document.getElementById('khSc').getBoundingClientRect().height<149.5)bad.push('day-column-squeezed');
   return {bad,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth};});
  assert.deepEqual(g.bad,[],tag+' layout');assert.ok(g.sw<=g.cw+1,tag+' no sideways scroll');};
 const rows=()=>page.evaluate(()=>[...document.querySelectorAll('#khNext .kh-run')].map(r=>r.dataset.kb+'|'+(r.classList.contains('r')?'r':'g')+'|'+[...r.querySelectorAll('button')].map(b=>b.dataset.kba+':'+b.textContent).join(',')));
 await page.clock.setFixedTime(new Date('2026-12-28T14:40:00+09:00'));
 await page.goto('https://fixture.invalid/',{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForFunction(()=>window.testReady&&typeof kbxList==='function'&&typeof kbhStep==='function'&&typeof kbhOpen==='function'&&typeof kbxAct==='function'&&typeof kblBeeps==='function'&&typeof ntfPlan==='function'&&ntfPlan.kbl===1&&!!document.getElementById('navTimer'));
 if(fonts)await page.evaluate(()=>Promise.race([document.fonts.load('800 14px "M PLUS Rounded 1c"','残り時間'),new Promise(r=>setTimeout(r,6000))]));
 await at('2026-12-28T14:40:00');
 const seed=await page.evaluate(()=>{const T='2026-12-28',old='2026-12-23';window.DAY=T;window.OLD=old;
  window.PUT=(key,k,s,extra)=>mutate(()=>{state.entries[T]=state.entries[T]||{};state.entries[T][key]=Object.assign({k,s,p:'テスト',t:'',ph:[],ts:Date.now()},extra||{});});
  window.EN=key=>(state.entries[T]||{})[key]||null;window.UB=()=>((document.querySelector('#mgUndo')||{}).textContent||'');
  window.TD=(id,t)=>mutate(()=>{state.todos=state.todos||{};state.todos[id]={t,ts:Date.now()};});
  window.RUN=(key,k,td,m)=>mutate(()=>{state.tbox=state.tbox||{};state.tbox['kt'+key+'_'+k]={st:'kt',dd:T,rk:key,k,m,x:[],td,ts:Date.now()};});   // what the "start" buttons write
  mutate(()=>{state.kbx={off:1,ts:Date.now()};state.entries[old]={p1:{k:'ai',s:'10:00',e:'12:30',p:'過去',t:'過去の記録',ph:[],ts:1}};});
  TD('t1','テストの資料を作る');TD('t2','テストの昼を食べる');TD('t3','テストの夜の作業');
  PUT('a4','ai','14:30');PUT('b1','meal','14:00');RUN('a4','ai','t1',30);RUN('b1','meal','t2',30);
  PUT('c5','ai','14:35');PUT('c6','meal','14:36');PUT('c7','read','14:37');   // buttons with a standard time, pressed in the diary: nothing starts by itself
  PUT('w1','work','14:38');PUT('m1','ai','14:32',{mv:1});PUT('e1','read','13:00',{e:'13:30'});
  return {old:JSON.stringify(state.entries[old]),xp:tbXp()};});
 await tick();
 // 1) the diary screen: timers run, but nothing is drawn above the diary
 let s=await page.evaluate(()=>{const L=kbxList(),el=document.getElementById('kbx');return {ids:L.map(x=>x.id),m:L.map(x=>x.m),on:el.classList.contains('on'),kids:el.children.length,h:getComputedStyle(document.documentElement).getPropertyValue('--kbxh').trim(),cls:document.querySelector('.app').classList.contains('kbx-on'),
   recs:Object.keys(state.tbox||{}).filter(i=>state.tbox[i].st==='kt').sort(),xp:tbXp(),run:!!tbRun()};});
 assert.deepEqual(s.ids,['ktb1_meal','kta4_ai'],'only what the user started is timed (a diary button alone starts nothing); overrun first');assert.deepEqual(s.m,[30,30]);
 assert.deepEqual([s.on,s.kids,s.h,s.cls],[false,0,'0px',false],'no strip above the diary');
 assert.deepEqual(s.recs,['kta4_ai','ktb1_meal'],'no timer record is written for the other open records');assert.equal(s.xp,seed.xp,'the existing box score is not affected');assert.equal(s.run,false);
 await shot('1-diary-no-strip');
 // 2) the time boxing page: one panel for each timer, two buttons, a countdown and a line that shrinks
 await bump();await page.click('#navTimer');await rp();
 assert.deepEqual(await rows(),['ktb1_meal|r|done:✓ 完了,cut:▶ 次へ','kta4_ai|g|done:✓ 完了,cut:▶ 次へ']);
 s=await page.evaluate(()=>({cd:[...document.querySelectorAll('#khNext [data-khc]')].map(x=>x.textContent),lb:[...document.querySelectorAll('#khNext [data-khl]')].map(x=>x.textContent),bar:[...document.querySelectorAll('#khNext [data-khb]')].map(x=>parseInt(x.style.width,10)),hd:[...document.querySelectorAll('#khNext .hd span:first-child')].map(x=>x.textContent),nx:document.querySelectorAll('#khNext .kh-nx').length}));
 assert.match(s.cd[0],/^\+10:\d\d$/);assert.match(s.cd[1],/^(19|20):\d\d$/);assert.deepEqual(s.lb,['超過','残り']);assert.equal(s.bar[0],100);assert.ok(s.bar[1]>=60&&s.bar[1]<=70,'the line shows the time that is left: '+s.bar[1]);
 assert.deepEqual(s.hd,['今の箱　14:00 – 14:30','今の箱　14:30 – 15:00']);assert.equal(s.nx,0);
 await panel('two');await shot('2-two');
 // the countdown moves every second without redrawing the panel
 const c0=await page.evaluate(()=>{window.__r=document.querySelector('#khNext .kh-run');return document.querySelectorAll('#khNext [data-khc]')[1].textContent;});
 await page.clock.setFixedTime(new Date(new Date('2026-12-28T14:40:30+09:00').getTime()));await page.waitForFunction(c=>document.querySelectorAll('#khNext [data-khc]')[1].textContent!==c,c0,{timeout:5000});
 s=await page.evaluate(()=>[document.querySelectorAll('#khNext [data-khc]')[1].textContent,window.__r===document.querySelector('#khNext .kh-run')]);assert.deepEqual(s,['19:30',true]);
 // 3) the alert: only once, at the planned time (not 10 or 5 minutes before, not again after)
 const plan=()=>page.evaluate(()=>ntfPlan().filter(r=>/^kbt\|/.test(r.tag)).map(r=>r.tag.replace(/\|\d{6,}\|/,'|')+'@'+String(r.fire_at.getHours()).padStart(2,'0')+':'+String(r.fire_at.getMinutes()).padStart(2,'0')+' '+r.title+' / '+r.body));
 s=await plan();assert.equal(s.length,1,s.join('\n'));assert.match(s[0],/^kbt\|kta4_ai\|end@15:00 ⏰ .*テストの資料を作る 予定の時間 \/ ✓ 完了 か ▶ 次へ を押す$/);
 const b0=await page.evaluate(()=>kblBeeps());
 await at('2026-12-28T14:51:00');await at('2026-12-28T14:56:00');assert.equal(await page.evaluate(()=>kblBeeps()),b0,'no alert before the time');
 await at('2026-12-28T15:01:00');assert.equal(await page.evaluate(()=>kblBeeps()),b0+1,'one alert at the planned time');
 await at('2026-12-28T15:12:00');await at('2026-12-28T15:23:00');assert.equal(await page.evaluate(()=>kblBeeps()),b0+1,'no repeated alert');
 await rp();assert.deepEqual((await rows()).map(x=>x.split('|').slice(0,2).join('|')),['ktb1_meal|r','kta4_ai|r']);await panel('over');await shot('3-over');
 // 4) "next" cuts the record at once: no sheet, no reason, and one tap takes it back
 await hit('#khNext [data-kb="ktb1_meal"] [data-kba="cut"]');
 s=await page.evaluate(()=>({e:EN('b1').e,f:state.tbox.ktb1_meal.f,n:kbxList().length,sheet:document.getElementById('ovl2').classList.contains('open')||document.getElementById('ovl').classList.contains('open'),ub:UB(),rows:document.querySelectorAll('#khNext .kh-run').length}));
 assert.equal(s.e,'15:23');assert.deepEqual([s.f,s.n,s.sheet,s.rows],['stop',1,false,1]);assert.match(s.ub,/テストの昼を食べる.* を途中で切った/);assert.ok(!s.ub.includes('→'));
 await hit('#mgUndo .ub-u');
 s=await page.evaluate(()=>({e:EN('b1').e||'',f:state.tbox.ktb1_meal.f||'',n:kbxList().length,rows:document.querySelectorAll('#khNext .kh-run').length}));assert.deepEqual(s,{e:'',f:'',n:2,rows:2});
 // 5) "done"
 await hit('#khNext [data-kb="kta4_ai"] [data-kba="done"]');
 s=await page.evaluate(()=>({e:EN('a4').e,f:state.tbox.kta4_ai.f,n:kbxList().length,x:(state.tbox.kta4_ai.x||[]).length,ub:UB()}));assert.deepEqual([s.e,s.f,s.n,s.x],['15:23','done',1,0]);assert.match(s.ub,/テストの資料を作る.*完了/);
 await panel('one');
 // a record ended in the usual way closes its timer; the panel leaves
 await bump();await page.evaluate(()=>{const a=EN('b1');mutate(()=>{a.e=nowMin();a.ts=Date.now();});});await rp();
 s=await page.evaluate(()=>({f:state.tbox.ktb1_meal.f,on:document.getElementById('kbx').classList.contains('on'),rows:document.querySelectorAll('#khNext .kh-run').length}));
 assert.deepEqual(s,{f:'done',on:false,rows:0});
 await page.evaluate(()=>closePage());
 // 6) the settings page carries no entrance; everything is behind the time boxing button of the bottom row
 s=await page.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));openSetPage();await W(300);kbxTick();const inSet=!!document.querySelector('#page #kbSet,#page #kbSetN,#page #kbSetB,#page #kbSetR');closePage();
  kbhOpen();await W(200);const has=!!document.getElementById('khSet');closePage();kbxCfg();await W(200);const cfg=!!document.getElementById('kbCfgL');closeSub();await W(100);kbxNightCfg();await W(200);const night=!!document.getElementById('kbNok'),note=(document.querySelector('#sheet2 .sh-note')||{}).textContent||'';closeSub();return {inSet,has,cfg,night,strip:/上の帯/.test(note)};});
 assert.deepEqual(s,{inSet:false,has:true,cfg:true,night:true,strip:false});
 // 7) late at night: still nothing above the diary; the panel carries timers only
 await page.evaluate(()=>{mutate(()=>{state.kbx={ts:Date.now()};});});
 await at('2026-12-28T23:40:00');await bump();await page.evaluate(()=>{PUT('n1','ai','23:35');PUT('n2','ai','23:36');RUN('n1','ai','t3',30);});await tick();
 s=await page.evaluate(()=>({ids:kbxList().map(x=>x.id).join(),night:!!kbxNight(Date.now()),on:document.getElementById('kbx').classList.contains('on'),kids:document.getElementById('kbx').children.length}));
 assert.deepEqual(s,{ids:'ktn1_ai',night:true,on:false,kids:0});
 await bump();await page.evaluate(()=>kbhOpen());await page.waitForSelector('#khNext .kh-run');await rp();
 assert.deepEqual(await rows(),['ktn1_ai|g|done:✓ 完了,cut:▶ 次へ']);await panel('night');await shot('4-night');
 await hit('#khNext [data-kb="ktn1_ai"] [data-kba="done"]');assert.equal(await page.evaluate(()=>kbxList().length),0);
 assert.equal(await page.evaluate(()=>JSON.stringify(state.entries[OLD])),seed.old,'old records unchanged');
 assert.deepEqual(errors,[]);
 console.log('PASS',name);
 }finally{await browser.close();}
}
// WebKit's driver sometimes stalls on a click while the clock is pinned (seen on the published version too).
// Only a driver timeout is tried once more; a failed check is never retried.
const again=async f=>{try{return await f();}catch(e){if(!/Timeout \d+ms exceeded/.test(String(e&&e.message)))throw e;console.log('RETRY once (driver timeout):',String(e.message).split('\n')[0]);return await f();}};
(async()=>{
 if(process.env.AT_ONLYWK==='webkit')return again(()=>run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
 await run(chromium,'pc',{viewport:{width:1280,height:900}});
 await run(chromium,'phone',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await run(chromium,'narrow-phone',{viewport:{width:360,height:740},isMobile:true,hasTouch:true});
 await again(()=>run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
})().catch(e=>{console.error(e);process.exit(1);});
