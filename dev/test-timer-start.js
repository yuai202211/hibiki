'use strict';
// Time boxing: one tap on a plan row or a to-do card starts the record and its timer; no double records, no second to-do.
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
 const shot=async n=>{if(shots)await page.screenshot({path:path.join(shots,name+'-tg-'+n+'.png')});};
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
 const press=async(id,act)=>{await bump();const mini=page.locator('#kbx .kb-mini[data-kb="'+id+'"]');if(await mini.count())await mini.click();await page.click('#kbx [data-kb="'+id+'"] [data-kba="'+act+'"]');};
 const fit=async(sel,tag)=>{const g=await page.evaluate(sel=>{const bad=[];document.querySelectorAll(sel).forEach(b=>{const r=b.getBoundingClientRect(),c=(b.closest('.tf-card,.pln-row,.kb-row')||document.body).getBoundingClientRect();if(!r.width){bad.push('hidden:'+b.textContent.slice(0,8));return;}
    if(r.left<c.left-0.5||r.right>c.right+0.5||r.bottom>c.bottom+0.5)bad.push('out:'+b.textContent.slice(0,8));if(b.scrollWidth>b.clientWidth+1)bad.push('clip:'+b.textContent.slice(0,8));const sb=[...b.parentNode.children].filter(x=>x!==b&&x.tagName==='BUTTON').map(x=>x.getBoundingClientRect().height).filter(Boolean);if(b.tagName==='BUTTON'&&r.height<Math.min(30,...sb,30)-0.5)bad.push('low:'+b.textContent.slice(0,8));
    const sib=[...b.parentNode.children].filter(x=>x!==b).map(x=>x.getBoundingClientRect()).filter(q=>q.width);sib.forEach(q=>{if(r.left<q.right-0.5&&q.left<r.right-0.5&&r.top<q.bottom-0.5&&q.top<r.bottom-0.5)bad.push('overlap:'+b.textContent.slice(0,8));});});
   return {bad,n:document.querySelectorAll(sel).length,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth};},sel);
  assert.deepEqual(g.bad,[],tag+' layout');assert.ok(g.n>0,tag+' present');assert.ok(g.sw<=g.cw+1,tag+' no sideways scroll');};
 await page.clock.setFixedTime(new Date('2026-12-28T14:40:00+09:00'));
 await page.goto('https://fixture.invalid/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.testReady&&typeof kbxList==='function'&&typeof kblGoTodo==='function'&&typeof plnRowHtml==='function'&&plnRowHtml.kbl===1&&typeof tfCard==='function'&&tfCard.kbl===1);
 if(fonts)await page.evaluate(()=>Promise.race([document.fonts.load('800 14px "M PLUS Rounded 1c"','残り時間'),new Promise(r=>setTimeout(r,6000))]));
 await page.evaluate(()=>{
  const T='2026-12-28',N='2026-12-29';
  mutate(()=>{state.entries[T]=Object.assign({},state.entries[T]||{},{r1:{k:'meal',p:'テスト',t:'',ph:[],s:'12:00',e:'12:30',ts:1}});
   state.plans=state.plans||{};state.plans[T]=Object.assign({},state.plans[T]||{},{pA:{t:'テスト商談の準備',hh:'15:00',mm:45,ts:1},pB:{t:'時間を決めていない予定',ts:1},pC:{t:'済んだ予定',hh:'09:00',mm:30,done:true,ts:1}});
   state.plans[N]=Object.assign({},state.plans[N]||{},{pT:{t:'明日の予定',hh:'10:00',mm:30,ts:1}});
   state.todos=Object.assign({},state.todos||{},{td1:{t:'テストの見積もりを作る',d:T,ts0:1,ts:1},td2:{t:'とても長い名前のToDoで行が折り返しても切れない事を確かめるための項目',c:'内容のメモ',d:T,ts0:2,ts:1},td3:{t:'済んだToDo',d:T,done:1,dn:T,ts0:3,ts:1}});
   state.kbx=Object.assign({},state.kbx||{},{off:1});});
  window.EN=k=>state.entries['2026-12-28'][k];window.S0=JSON.stringify(EN('r1'));
  window.WORK=()=>Object.keys(state.entries['2026-12-28']).filter(k=>EN(k)&&!EN(k).del&&EN(k).k==='work');
  window.PLN=p=>Object.keys(state.entries['2026-12-28']).filter(k=>EN(k)&&!EN(k).del&&EN(k).plk===p);
  openTodoPage();});
 await at('2026-12-28T14:40:00');
 // to-do cards: one named button on each open card, none on a finished one
 let s=await page.evaluate(()=>{const q=id=>{const b=document.querySelector('.tf-card[data-row="'+id+'"] [data-kbtd]');return b?b.textContent:null;};return {a:q('td1'),b:q('td2'),c:q('td3'),done:document.querySelectorAll('#tfDone [data-kbtd]').length};});
 assert.deepEqual(s,{a:'▶ 始める（25分）',b:'▶ 始める（25分）',c:null,done:0});
 await fit('.tf-card [data-kbtd]','todo buttons');await shot('1-todo');
 await bump();await page.click('.tf-card[data-row="td1"] [data-kbtd]');await tick();
 s=await page.evaluate(()=>{const w=WORK(),en=EN(w[0]),id='kt'+w[0]+'_work',T=kbxList().find(x=>x.id===id),b=document.querySelector('.tf-card[data-row="td1"] [data-kbtd]');
  return {n:w.length,s:en.s,e:en.e||'',t:en.t,td:state.tbox[id].td,m:T&&T.m,nm:T&&T.nm,btn:b.textContent,dis:b.disabled,row:document.querySelector('#kbx [data-kb="'+id+'"] .kb-nm').textContent,cd:document.querySelector('#kbx [data-kb="'+id+'"] [data-kbc]').textContent,id};});
 const tid=s.id;delete s.id;
 assert.deepEqual(s,{n:1,s:'14:40',e:'',t:'テストの見積もりを作る',td:'td1',m:25,nm:'☑ テストの見積もりを作る',btn:'⏱ 計っている（上の帯）',dis:true,row:'☑ テストの見積もりを作る',cd:s.cd});assert.match(s.cd,/^残り 2[45]分/);
 await page.evaluate(()=>kblGoTodo('td1'));assert.equal(await page.evaluate(()=>WORK().length),1,'the same to-do is never started twice');
 await fit('#kbx .kb-nm,#kbx [data-kba],.tf-card [data-kbtd]','running');await shot('2-todo-running');
 // done: the record ends and the to-do is checked; undo puts both back
 await press(tid,'done');
 s=await page.evaluate(id=>({e:/^\d\d:\d\d$/.test(EN(WORK()[0]).e||''),f:state.tbox[id].f,done:tdDone(Object.assign({id:'td1'},state.todos.td1))}),tid);assert.deepEqual(s,{e:true,f:'done',done:true});
 await bump();await page.click('#mgUndo .ub-u');
 s=await page.evaluate(id=>({e:EN(WORK()[0]).e||'',f:state.tbox[id].f||'',done:tdDone(Object.assign({id:'td1'},state.todos.td1)),n:kbxList().filter(x=>x.id===id).length}),tid);assert.deepEqual(s,{e:'',f:'',done:false,n:1});
 // next: the record is cut at once; the to-do stays open, keeps its date, and no second to-do is made; undo opens the record again
 await at('2026-12-28T15:30:00');
 await press(tid,'cut');
 s=await page.evaluate(id=>({sd:state.todos.td1.sd||'',n:tdAll().length,f:state.tbox[id].f,e:!!EN(WORK()[0]).e,done:tdDone(Object.assign({id:'td1'},state.todos.td1)),sheet:document.getElementById('ovl2').classList.contains('open')}),tid);assert.deepEqual(s,{sd:'',n:3,f:'stop',e:true,done:false,sheet:false});
 await bump();await page.click('#mgUndo .ub-u');
 s=await page.evaluate(id=>({sd:state.todos.td1.sd||'',n:tdAll().length,f:state.tbox[id].f||'',e:EN(WORK()[0]).e||''}),tid);assert.deepEqual(s,{sd:'',n:3,f:'',e:''});
 await press(tid,'done');
 // plan rows: today's open plans get the button, finished and tomorrow's do not
 await page.evaluate(()=>{openTodoPage();const d=document.querySelector('details.tf-plans');if(d)d.open=true;});await tick();
 s=await page.evaluate(()=>{const q=k=>{const r=document.querySelector('.pln-row[data-plnk="'+k+'"]'),b=r&&r.querySelector('[data-kbgo]');return r?(b?b.textContent:'none'):'no-row';};return [q('pA'),q('pB'),q('pC'),q('pT')];});
 assert.deepEqual(s.slice(0,2),['▶ 今から始める（45分）','▶ 今から始める']);assert.ok(s[2]!=='▶ 今から始める（30分）'&&!/始める/.test(s[2]));assert.ok(!/始める/.test(s[3]));
 await page.evaluate(()=>document.querySelector('.pln-row[data-plnk="pA"]').scrollIntoView({block:'center'}));
 await fit('.pln-row [data-kbgo]','plan buttons');await shot('3-plan');
 await bump();await page.click('.pln-row[data-plnk="pA"] [data-kbgo]');await tick();
 s=await page.evaluate(()=>{const k=PLN('pA'),en=EN(k[0]),p=state.plans['2026-12-28'].pA,T=kbxList().find(x=>x.id==='kt'+k[0]+'_pln');return {n:k.length,s:en.s,e:en.e||'',done:p.done===true,rk:p.rk===k[0],m:T&&T.m,nm:T&&T.nm,ub:document.querySelector('#mgUndo').textContent.includes('45分のタイマー'),btn:!!document.querySelector('.pln-row[data-plnk="pA"] [data-kbgo]')};});
 assert.deepEqual(s,{n:1,s:'15:30',e:'',done:true,rk:true,m:45,nm:'📅 テスト商談の準備',ub:true,btn:false});
 await page.evaluate(()=>{kblGoPlan('2026-12-28','pA');});assert.equal(await page.evaluate(()=>PLN('pA').length),1,'a started plan cannot be started again');
 await fit('#kbx .kb-nm,#kbx [data-kba]','plan running');await shot('4-plan-running');
 await bump();await page.click('#mgUndo .ub-u');await tick();
 s=await page.evaluate(()=>{const p=state.plans['2026-12-28'].pA;return {n:PLN('pA').length,done:!!p.done,rk:p.rk||'',t:kbxList().filter(x=>x.k==='pln').length};});assert.deepEqual(s,{n:0,done:false,rk:'',t:0});
 // a plan without a time starts a record, with no timer
 await page.evaluate(()=>{openTodoPage();const d=document.querySelector('details.tf-plans');if(d)d.open=true;});
 await bump();await page.click('.pln-row[data-plnk="pB"] [data-kbgo]');await tick();
 s=await page.evaluate(()=>({n:PLN('pB').length,t:kbxList().filter(x=>x.k==='pln').length,ub:document.querySelector('#mgUndo').textContent.includes('タイマーなし')}));assert.deepEqual(s,{n:1,t:0,ub:true});
 assert.equal(await page.evaluate(()=>JSON.stringify(EN('r1'))===S0),true,'other records unchanged');
 assert.deepEqual(errors,[]);
 console.log('PASS',name);
 }finally{await browser.close();}
}
// WebKit's driver sometimes stalls on a click while the clock is pinned (seen on the published version too).
// Only a driver timeout is tried once more; a failed check is never retried.
const again=async f=>{try{return await f();}catch(e){if(!/Timeout \d+ms exceeded/.test(String(e&&e.message)))throw e;console.log('RETRY once (driver timeout):',String(e.message).split('\n')[0]);return await f();}};
(async()=>{
 if(process.env.TG_ONLY==='webkit')return again(()=>run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
 await run(chromium,'pc',{viewport:{width:1280,height:900}});
 await run(chromium,'phone',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await run(chromium,'narrow-phone',{viewport:{width:360,height:740},isMobile:true,hasTouch:true});
 await again(()=>run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
})().catch(e=>{console.error(e);process.exit(1);});
