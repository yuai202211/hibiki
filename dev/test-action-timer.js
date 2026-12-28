'use strict';
// The timer strip: one line for each running timer with two buttons only (done / next). No sheet opens, nothing is extended, one alert at the planned time.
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
   if(stage&&/^\/dev\/(action-timer|timer-stats|timer-link|timer-home)\.js$/.test(u.pathname))return r.fulfill({path:path.join(stage,path.basename(u.pathname))});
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
 const hit=async sel=>{await bump();if(engine===webkit)await page.evaluate(sel=>{const b=document.querySelector(sel);if(!b)throw new Error('no '+sel);b.click();},sel);else await page.click(sel);await tick();};
 const strip=async tag=>{const g=await page.evaluate(()=>{const el=document.getElementById('kbx'),app=document.querySelector('.app').getBoundingClientRect(),bad=[];
   el.querySelectorAll('.kb-row').forEach(row=>{const rr=row.getBoundingClientRect();if(rr.left<app.left-0.5||rr.right>app.right+0.5)bad.push('row-out');if(row.scrollWidth>row.clientWidth+1)bad.push('row-scroll');
     row.querySelectorAll('button,.kb-nm,.kb-cd,.kb-bar').forEach(b=>{const q=b.getBoundingClientRect();if(q.left<rr.left-0.5||q.right>rr.right+0.5||q.top<rr.top-0.5||q.bottom>rr.bottom+0.5)bad.push('out:'+b.textContent.slice(0,6));if(b.scrollWidth>b.clientWidth+1)bad.push('clip:'+b.textContent.slice(0,6));});
     const bs=[...row.querySelectorAll('button,.kb-nm,.kb-cd,.kb-bar')].map(b=>b.getBoundingClientRect());bs.forEach((a,i)=>bs.forEach((b,j)=>{if(i<j&&a.left<b.right-0.5&&b.left<a.right-0.5&&a.top<b.bottom-0.5&&b.top<a.bottom-0.5)bad.push('overlap');}));
     row.querySelectorAll('button').forEach(b=>{if(b.getBoundingClientRect().height<39.5)bad.push('low:'+b.textContent);});if(rr.height>96)bad.push('tall:'+Math.round(rr.height));});
   const top=document.querySelector('.app>.top').getBoundingClientRect(),r=el.getBoundingClientRect();if(top.top<r.bottom-1)bad.push('header-under-strip');
   return {bad,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth};});
  assert.deepEqual(g.bad,[],tag+' layout');assert.ok(g.sw<=g.cw+1,tag+' no sideways scroll');};
 await page.clock.setFixedTime(new Date('2026-12-28T14:40:00+09:00'));
 await page.goto('https://fixture.invalid/',{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForFunction(()=>window.testReady&&typeof kbxList==='function'&&typeof kbhStep==='function'&&typeof kblBeeps==='function'&&typeof ntfPlan==='function'&&ntfPlan.kbl===1);
 if(fonts)await page.evaluate(()=>Promise.race([document.fonts.load('800 14px "M PLUS Rounded 1c"','残り時間'),new Promise(r=>setTimeout(r,6000))]));
 await at('2026-12-28T14:40:00');
 const seed=await page.evaluate(()=>{const T='2026-12-28',old='2026-12-23';window.DAY=T;window.OLD=old;
  window.PUT=(key,k,s,extra)=>mutate(()=>{state.entries[T]=state.entries[T]||{};state.entries[T][key]=Object.assign({k,s,p:'テスト',t:'',ph:[],ts:Date.now()},extra||{});});
  window.EN=key=>(state.entries[T]||{})[key]||null;window.UB=()=>((document.querySelector('#mgUndo')||{}).textContent||'');
  mutate(()=>{state.kbx={off:1,ts:Date.now()};state.entries[old]={p1:{k:'ai',s:'10:00',e:'12:30',p:'過去',t:'過去の記録',ph:[],ts:1}};});
  PUT('a4','ai','14:30');PUT('b1','meal','14:00');PUT('w1','work','14:38');PUT('m1','ai','14:32',{mv:1});PUT('e1','read','13:00',{e:'13:30'});
  return {old:JSON.stringify(state.entries[old]),xp:tbXp()};});
 await tick();
 // 1) one line for each timer; two buttons; nothing else
 let s=await page.evaluate(()=>{const L=kbxList(),el=document.getElementById('kbx'),app=document.querySelector('.app').getBoundingClientRect(),r=el.getBoundingClientRect();
  return {ids:L.map(x=>x.id),m:L.map(x=>x.m),rows:[...el.querySelectorAll('.kb-row')].map(x=>x.className.replace('kb-row ','')),on:el.classList.contains('on'),top:Math.round(r.top-app.top),
   btn:[...el.querySelectorAll('.kb-row')].map(row=>[...row.querySelectorAll('button')].map(b=>b.dataset.kba+':'+b.textContent).join(',')),old:el.querySelectorAll('.kb-mini,.kb-night,.kb-warn,.kb-sub,.kb-btns,.kb-op,.kb-rev').length,
   cd:[...el.querySelectorAll('[data-kbc]')].map(x=>x.textContent),bar:[...el.querySelectorAll('[data-kbw]')].map(x=>parseInt(x.style.width,10)),recs:Object.keys(state.tbox||{}).filter(i=>state.tbox[i].st==='kt').sort(),xp:tbXp(),run:!!tbRun()};});
 assert.deepEqual(s.ids,['ktb1_meal','kta4_ai'],'only records with a standard time get a timer; overrun first');assert.deepEqual(s.m,[30,30]);
 assert.deepEqual(s.rows,['kb-one r','kb-one g']);assert.ok(s.on);assert.equal(s.top,0);
 assert.deepEqual(s.btn,['done:✓ 完了,cut:▶ 次へ','done:✓ 完了,cut:▶ 次へ']);assert.equal(s.old,0,'no night line, no warning, no folded rows, no extra buttons');
 assert.match(s.cd[0],/^⚠ 超過 10分/);assert.match(s.cd[1],/^残り 20分/);assert.equal(s.bar[0],100);assert.ok(s.bar[1]>=60&&s.bar[1]<=70,'the bar shows the time that is left: '+s.bar[1]);
 assert.deepEqual(s.recs,['kta4_ai','ktb1_meal']);assert.equal(s.xp,seed.xp,'the existing box score is not affected');assert.equal(s.run,false);
 await strip('two');await shot('1-two');
 // 2) the alert: only once, at the planned time (not 10 or 5 minutes before, not again after)
 const plan=()=>page.evaluate(()=>ntfPlan().filter(r=>/^kbt\|/.test(r.tag)).map(r=>r.tag.replace(/\|\d{6,}\|/,'|')+'@'+String(r.fire_at.getHours()).padStart(2,'0')+':'+String(r.fire_at.getMinutes()).padStart(2,'0')+' '+r.title+' / '+r.body));
 s=await plan();assert.equal(s.length,1,s.join('\n'));assert.match(s[0],/^kbt\|kta4_ai\|end@15:00 ⏰ .*AI 予定の時間 \/ ✓ 完了 か ▶ 次へ を押す$/);
 const b0=await page.evaluate(()=>kblBeeps());
 await at('2026-12-28T14:51:00');await at('2026-12-28T14:56:00');assert.equal(await page.evaluate(()=>kblBeeps()),b0,'no alert before the time');
 await at('2026-12-28T15:01:00');assert.equal(await page.evaluate(()=>kblBeeps()),b0+1,'one alert at the planned time');
 await at('2026-12-28T15:12:00');await at('2026-12-28T15:23:00');assert.equal(await page.evaluate(()=>kblBeeps()),b0+1,'no repeated alert');
 s=await page.evaluate(()=>[...document.querySelectorAll('#kbx .kb-row')].map(r=>r.className.replace('kb-row ','')+'|'+[...r.querySelectorAll('button')].map(b=>b.dataset.kba).join()));
 assert.deepEqual(s,['kb-one r|done,cut','kb-one r|done,cut']);await strip('over');await shot('2-over');
 // 3) "next" cuts the record at once: no sheet, no reason, and one tap takes it back
 await hit('#kbx [data-kb="ktb1_meal"] [data-kba="cut"]');
 s=await page.evaluate(()=>({e:EN('b1').e,f:state.tbox.ktb1_meal.f,n:kbxList().length,sheet:document.getElementById('ovl2').classList.contains('open')||document.getElementById('ovl').classList.contains('open'),ub:UB()}));
 assert.equal(s.e,'15:23');assert.deepEqual([s.f,s.n,s.sheet],['stop',1,false]);assert.match(s.ub,/食事.* を途中で切った/);assert.ok(!s.ub.includes('→'));
 await hit('#mgUndo .ub-u');
 s=await page.evaluate(()=>({e:EN('b1').e||'',f:state.tbox.ktb1_meal.f||'',n:kbxList().length}));assert.deepEqual(s,{e:'',f:'',n:2});
 // 4) "done"
 await hit('#kbx [data-kb="kta4_ai"] [data-kba="done"]');
 s=await page.evaluate(()=>({e:EN('a4').e,f:state.tbox.kta4_ai.f,n:kbxList().length,x:(state.tbox.kta4_ai.x||[]).length,ub:UB()}));assert.deepEqual([s.e,s.f,s.n,s.x],['15:23','done',1,0]);assert.match(s.ub,/AI 完了/);
 await strip('one');
 // a record ended in the usual way closes its timer; nothing is left on screen
 await bump();await page.evaluate(()=>{const a=EN('b1');mutate(()=>{a.e=nowMin();a.ts=Date.now();});});await tick();
 s=await page.evaluate(()=>({f:state.tbox.ktb1_meal.f,on:document.getElementById('kbx').classList.contains('on'),h:getComputedStyle(document.documentElement).getPropertyValue('--kbxh').trim(),cls:document.querySelector('.app').classList.contains('kbx-on')}));
 assert.deepEqual(s,{f:'done',on:false,h:'0px',cls:false});
 // 5) the settings page carries no entrance; everything is behind the timer button of the bottom row
 s=await page.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));openSetPage();await W(300);kbxTick();const inSet=!!document.querySelector('#page #kbSet,#page #kbSetN,#page #kbSetB,#page #kbSetR');closePage();
  kbhOpen();await W(200);const has=!!document.getElementById('khSet');closePage();kbxCfg();await W(200);const cfg=!!document.getElementById('kbCfgL');closeSub();await W(100);kbxNightCfg();await W(200);const night=!!document.getElementById('kbNok');closeSub();return {inSet,has,cfg,night};});
 assert.deepEqual(s,{inSet:false,has:true,cfg:true,night:true});
 // 6) late at night the strip still carries timers only (the night times stay in the settings and in the alerts)
 await page.evaluate(()=>{mutate(()=>{state.kbx={ts:Date.now()};});});
 await at('2026-12-28T23:40:00');await bump();await page.evaluate(()=>PUT('n1','ai','23:35'));await tick();
 s=await page.evaluate(()=>({ids:kbxList().map(x=>x.id).join(),rows:[...document.querySelectorAll('#kbx .kb-row')].map(r=>r.className.replace('kb-row ','')+'|'+[...r.querySelectorAll('button')].map(b=>b.dataset.kba).join()),night:!!kbxNight(Date.now()),old:document.querySelectorAll('#kbx .kb-night,#kbx .kb-warn,#kbx .kb-pcq').length}));
 assert.deepEqual(s,{ids:'ktn1_ai',rows:['kb-one g|done,cut'],night:true,old:0});await strip('night');await shot('3-night');
 await hit('#kbx [data-kb="ktn1_ai"] [data-kba="done"]');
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
