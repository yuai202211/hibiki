'use strict';
// Time boxing links (stage 4): alerts in the closed-app plan, the sound hook, a plan's minutes as the limit, earning activity.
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
 const shot=async n=>{if(shots)await page.screenshot({path:path.join(shots,name+'-tl-'+n+'.png')});};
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
 await page.clock.setFixedTime(new Date('2026-12-28T14:40:00+09:00'));
 await page.goto('https://fixture.invalid/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.testReady&&typeof kbxList==='function'&&typeof kblRevDay==='function'&&typeof kbsText==='function'&&typeof ntfPlan==='function'&&ntfPlan.kbl===1);
 if(fonts)await page.evaluate(()=>Promise.race([document.fonts.load('800 14px "M PLUS Rounded 1c"','残り時間'),new Promise(r=>setTimeout(r,6000))]));
 await page.evaluate(()=>{
  const T='2026-12-28',Y='2026-12-27',E={},put=(d,key,o)=>{(E[d]=E[d]||{})[key]=Object.assign({p:'テスト',t:'',ph:[],ts:1},o);};
  put(T,'r1',{k:'b_sell',s:'09:00',e:'09:40'});put(T,'r2',{k:'ai',s:'10:00',e:'10:30'});put(T,'r3',{k:'meal',s:'12:00',e:'12:30'});
  put(T,'a4',{k:'ai',s:'14:30'});put(T,'pe1',{s:'14:20',plk:'p1',pln:1,mn:1,mt:'s'});put(Y,'y1',{k:'c_sell',s:'10:00',e:'11:00'});
  mutate(()=>{Object.assign(state.entries,E);state.todos=Object.assign({},state.todos||{},{tk1:{t:'テストの作業',ts:1}});state.tbox=Object.assign({},state.tbox||{},{kta4_ai:{st:'kt',dd:T,rk:'a4',k:'ai',m:30,x:[],td:'tk1',ts:1}});state.plans=state.plans||{};state.plans[T]=Object.assign({},state.plans[T]||{},{p1:{t:'テスト予定',hh:'14:20',mm:45,done:true,rk:'pe1',ts:1}});});
  window.SNAP=()=>{const o=JSON.parse(JSON.stringify(state.entries));delete o['2026-12-28'].pe1;return JSON.stringify(o);};window.S0=SNAP();
 });
 await at('2026-12-28T14:40:00');
 // 1) a record that came from a plan is timed with the plan's minutes
 await page.waitForFunction(()=>typeof kbhOpen==='function'&&typeof kbxAct==='function'&&!!document.getElementById('navTimer'));
 let s=await page.evaluate(async()=>({L:kbxList().map(T=>[T.id,T.m,T.nm||'',new Date(T.z).getHours()+':'+String(new Date(T.z).getMinutes()).padStart(2,'0')]),rec:[state.tbox.ktpe1_pln.k,state.tbox.ktpe1_pln.m,state.tbox.ktpe1_pln.f||''],
  names:await (async()=>{kbhOpen();await new Promise(r=>setTimeout(r,300));const o=[...document.querySelectorAll('#khNext [data-kb]')].map(r=>r.dataset.kb+':'+r.querySelector('.nm').textContent.replace(/\s+/g,' ').trim().slice(0,12));closePage();return o;})(),strip:document.getElementById('kbx').children.length}));
 assert.equal(s.strip,0,'nothing is drawn above the diary');
 assert.deepEqual(s.L,[['kta4_ai',30,'☑ テストの作業','15:00'],['ktpe1_pln',45,'📅 テスト予定','15:05']]);assert.deepEqual(s.rec,['pln',45,'']);
 assert.ok(s.names.some(x=>/^ktpe1_pln:📅 テスト予定/.test(x)),'the panel names the plan: '+s.names.join(' / '));
 await shot('1-strip');
 // 2) the alerts are in the plan that rings even when the app is closed
 const plan=()=>page.evaluate(()=>ntfPlan().filter(r=>/^kb[tn]\|/.test(r.tag)).map(r=>r.tag.replace(/\|\d{6,}\|/,'|')+'@'+String(r.fire_at.getHours()).padStart(2,'0')+':'+String(r.fire_at.getMinutes()).padStart(2,'0')+' '+r.title));
 s=await plan();
 for(const x of ['kbt|kta4_ai|end@15:00','kbt|ktpe1_pln|end@15:05','kbn|2026-12-28|w30@23:00','kbn|2026-12-28|w0@23:30'])
  assert.ok(s.some(r=>r.startsWith(x+' ')),'plan has '+x+'\n'+s.join('\n'));
 assert.equal(s.filter(r=>r.startsWith('kbt|')).length,2);
 assert.ok(s.some(r=>/^kbt\|kta4_ai\|end@15:00 ⏰ .*テストの作業 予定の時間$/.test(r))&&s.some(r=>/^kbt\|ktpe1_pln\|end@15:05 ⏰ 📅 テスト予定 予定の時間$/.test(r)),s.join('\n'));
 assert.ok(await page.evaluate(()=>ntfPlan().length<=100&&ntfPlan().every(r=>r.tag.length<=80&&Array.from(r.title).length<=40&&Array.from(r.body).length<=60)));
 // 3) nothing sounds before the planned time (the one alert at the time is checked in test-action-timer)
 const b0=await page.evaluate(()=>kblBeeps());
 await at('2026-12-28T14:51:00');
 assert.equal(await page.evaluate(()=>kblBeeps()),b0,'no alert before the planned time');
 // 4) the alert settings: every press is saved at once
 await page.evaluate(()=>kblNtf());await page.waitForSelector('#klOn');
 s=await page.evaluate(()=>['klOn','klSnd'].map(i=>document.getElementById(i).getAttribute('aria-checked')).join(',')+'|'+document.querySelectorAll('#klP10,#klP5,#klRe').length+'|'+document.getElementById('klPush').textContent);
 assert.equal(s,'true,true|0|📱 閉じていても鳴らす（スマホの通知）：今は OFF');
 await layout('#sheet2','alerts');await shot('2-alerts');
 const b1=await page.evaluate(()=>kblBeeps());
 await tap('#klOn');assert.equal(await page.evaluate(()=>state.kbx.n.off),1);assert.equal((await plan()).length,0,'switched off: nothing is planned');
 await tap('#klOn');assert.equal(await page.evaluate(()=>state.kbx.n.off),0);assert.ok((await plan()).length>0);
 await tap('#klTry');await page.waitForFunction(b=>kblBeeps()>b,b1);await shut('#klNo');
 // nothing sounds 5 minutes before either
 const b2=await page.evaluate(()=>kblBeeps());await at('2026-12-28T14:56:00');assert.equal(await page.evaluate(()=>kblBeeps()),b2);
 // saving the night times keeps these settings
 await page.evaluate(()=>kbxNightCfg());await page.waitForSelector('#kbNok');await shut('#kbNok');
 assert.deepEqual(await page.evaluate(()=>[state.kbx.n.off,state.kbx.wend]),[0,'23:30']);
 // 5) finishing the plan's timer closes the record, like any other
 await bump();assert.equal(await page.evaluate(()=>kbxAct('ktpe1_pln','done')),true);await tick();
 s=await page.evaluate(()=>[!!state.entries['2026-12-28'].pe1.e,state.tbox.ktpe1_pln.f,kbxList().map(T=>T.id).join(',')]);assert.deepEqual(s,[true,'done','kta4_ai']);
 // 6) earning activity: time only
 await at('2026-12-28T14:57:00');
 s=await page.evaluate(()=>{const x=kblRevDay('2026-12-28'),R=kblRevStats({s:'2026-12-22',e:'2026-12-29'}).R;return {x:[x.min,x.goal,x.left,x.rate,x.done,x.first.s,x.first.k,x.first.rev],R:[R.days,R.done,R.some,R.none,R.sum,R.streak,R.firstN,R.firstRev],row:document.querySelectorAll('#kbx .kb-rev').length};});
 assert.deepEqual(s,{x:[40,60,20,67,false,'09:00','b_sell',true],R:[7,1,1,5,100,1,2,2],row:0});
 await page.evaluate(()=>kblRev());await page.waitForSelector('#klToday');
 s=await page.evaluate(()=>({t:[...document.querySelectorAll('#klToday .kl-t')].map(x=>x.querySelector('small').textContent+'='+x.querySelector('b').textContent),f:document.getElementById('klFirst').textContent,d:document.getElementById('klDays').textContent,
  on:[...document.querySelectorAll('#klList [data-klr].on')].length,ai:document.querySelector('#klList [data-klr="ai"]').getAttribute('aria-checked'),bs:document.querySelector('#klList [data-klr="b_sell"]').getAttribute('aria-checked')}));
 assert.deepEqual(s.t,['🎯 目標=60分','⌛ 実績=40分','⏳ 残り=20分','📈 達成率=67%']);assert.match(s.f,/^🥇 今日、最初にやった仕事：09:00 .*（収益活動 ✓）$/);
 assert.equal(s.d,'🔥 連続達成 1日／この30日：達成 1日・途中 1日・なし 28日');assert.ok(s.on>=10);assert.equal(s.ai,'false');assert.equal(s.bs,'true');
 await layout('#sheet2','earning');await shot('3-earning');
 assert.equal(await page.evaluate(()=>!!document.getElementById('klWarn')),false,'no switch for a line above the diary');await shut('#klNo2');await tick();
 assert.equal(await page.evaluate(()=>document.getElementById('kbx').children.length),0);
 // the line opens the same sheet; counting another action reaches the goal and the line leaves
 await page.evaluate(()=>kblRev());await page.waitForSelector('#klList');await tap('#klList [data-klr="ai"]');
 s=await page.evaluate(()=>{const x=kblRevDay('2026-12-28');return [state.kbx.rv.on.ai,x.min>=60,x.done,kblRevStats({s:'2026-12-22',e:'2026-12-29'}).R.streak,document.querySelector('#klToday .kl-t.ok b')!=null];});
 assert.deepEqual(s,[1,true,true,2,true]);
 await shut('#klNo2');await tick();assert.equal(await page.evaluate(()=>document.querySelectorAll('#kbx .kb-rev').length),0);
 await page.evaluate(()=>kblRev());await page.waitForSelector('#klList');await tap('#klList [data-klr="b_sell"]');assert.equal(await page.evaluate(()=>state.kbx.rv.on.b_sell),0);
 await bump();await page.selectOption('#klGoal','30');assert.deepEqual(await page.evaluate(()=>[state.kbx.rv.goal,kblRevDay('2026-12-28').goal]),[30,30]);
 await shut('#klNo2');
 // 7) the numbers reach the analysis card and the text for meetings
 const txt=await page.evaluate(()=>kbsText({s:'2026-12-28',e:'2027-01-04'}));
 assert.ok(/■ 収益活動を優先できているか（時間だけ。売上とは別）\n目標 1日 30分：達成 1\/1日・途中 0日・なし 0日・連続達成 \d+日/.test(txt),txt);
 assert.ok(/📅 予定から始めた記録/.test(txt)||!/pln/.test(txt),'a plan timer is named, never shown as a raw id');
 await page.evaluate(()=>{anaUnit='week';anaBase=todayStr();openAnaPage();});await page.waitForSelector('.kbs-sec [data-kbs-rev]');
 assert.equal(await page.evaluate(()=>document.querySelectorAll('.kbs-sec [data-kbs-rev] .kbs-t').length),6);
 await page.evaluate(()=>{document.querySelector('.kbs-sec [data-kbs-rev]').scrollIntoView({block:'center'});});await shot('5-card-earning');
 await page.evaluate(()=>closePage());
 // 8) both open from the settings of the time boxing page
 await page.waitForFunction(()=>typeof kbhOpen==='function'&&!!document.getElementById('navTimer'));
 s=await page.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));kbhOpen();await W(200);const o=[];for(const [b,probe] of [['ntf','klOn'],['rev','klToday']]){document.getElementById('khSet').click();await W(200);const el=document.querySelector('#sheet2 [data-kh="'+b+'"]');if(!el){o.push(false);continue;}el.click();await W(200);o.push(!!document.getElementById(probe));closeSub();await W(100);}closePage();return o;});
 assert.deepEqual(s,[true,true]);
 assert.equal(await page.evaluate(()=>SNAP()===S0),true,'other records unchanged');
 assert.deepEqual(errors,[]);
 console.log('PASS',name);
 }finally{await browser.close();}
}
// WebKit's driver sometimes stalls on a click while the clock is pinned (seen on the published version too).
// Only a driver timeout is tried once more; a failed check is never retried.
const again=async f=>{try{return await f();}catch(e){if(!/Timeout \d+ms exceeded/.test(String(e&&e.message)))throw e;console.log('RETRY once (driver timeout):',String(e.message).split('\n')[0]);return await f();}};
(async()=>{
 if(process.env.TL_ONLY==='webkit')return again(()=>run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
 await run(chromium,'pc',{viewport:{width:1280,height:900}});
 await run(chromium,'phone',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await run(chromium,'narrow-phone',{viewport:{width:360,height:740},isMobile:true,hasTouch:true});
 await again(()=>run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
})().catch(e=>{console.error(e);process.exit(1);});
