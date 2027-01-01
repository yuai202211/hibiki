'use strict';
// Time boxing day sheet: the seventh button of the bottom row opens one day as a calendar column; boxes are finished or cut, never extended.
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
 const shot=async n=>{if(shots)await page.screenshot({path:path.join(shots,name+'-th-'+n+'.png')});};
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
 const hit=async sel=>{await bump();if(engine===webkit)await page.evaluate(sel=>{const b=document.querySelector(sel);if(!b)throw new Error('no '+sel);b.click();},sel);else await page.click(sel);await page.evaluate(()=>{kbxTick();kbhPaint();});};
 const rp=()=>page.evaluate(async()=>{kbxTick();await new Promise(r=>setTimeout(r,60));kbxTick();kbhPaint();});
 const chk=async tag=>{const g=await page.evaluate(()=>{const bad=[],P=document.getElementById('page'),pr=P.getBoundingClientRect(),sr=document.getElementById('khSc').getBoundingClientRect();
   P.querySelectorAll('.kh-it,.kh-it .nm,.kh-it button,.kh-free.sel,.kh-td,.kh-add,.kh-set,.kh-wh button,.kh-wh b,.kh-d,.kh-nx,.kh-nx .nm,.kh-go,.kh-th span').forEach(x=>{const r=x.getBoundingClientRect();if(!r.width)return;
     if(r.left<pr.left-0.5||r.right>pr.right+0.5)bad.push('out:'+x.className+':'+x.textContent.slice(0,8));if(x.scrollWidth>x.clientWidth+1)bad.push('clip:'+x.className+':'+x.textContent.slice(0,8));});
   const its=[...P.querySelectorAll('.kh-it')].map(x=>x.getBoundingClientRect());its.forEach((a,i)=>its.forEach((b,j)=>{if(i<j&&a.left<b.right-0.5&&b.left<a.right-0.5&&a.top<b.bottom-0.5&&b.top<a.bottom-0.5)bad.push('overlap');}));
   P.querySelectorAll('.kh-it').forEach(it=>{const r=it.getBoundingClientRect();it.querySelectorAll('button,.nm').forEach(b=>{const q=b.getBoundingClientRect();if(q.left<r.left-0.5||q.right>r.right+0.5||q.top<r.top-0.5||q.bottom>r.bottom+0.5)bad.push('inner-out:'+b.textContent.slice(0,8));});
     const bs=[...it.querySelectorAll('button,.nm')].map(b=>b.getBoundingClientRect());bs.forEach((a,i)=>bs.forEach((b,j)=>{if(i<j&&a.left<b.right-0.5&&b.left<a.right-0.5&&a.top<b.bottom-0.5&&b.top<a.bottom-0.5)bad.push('inner-overlap');}));
     it.querySelectorAll('button').forEach(b=>{if(b.getBoundingClientRect().height<33.5)bad.push('low:'+b.textContent);});});
   const parts=['khWk','khNext','khSc'].map(i=>document.getElementById(i).getBoundingClientRect()).concat([P.querySelector('.kh-tray').getBoundingClientRect()]).filter(r=>r.height>0);
   if(P.querySelector('.kh-body').getBoundingClientRect().bottom>document.getElementById('nav').getBoundingClientRect().top+0.5)bad.push('page-under-nav');
   for(let i=1;i<parts.length;i++)if(parts[i].top<parts[i-1].bottom-0.5)bad.push('stack:'+i);
   if(sr.height<150)bad.push('grid-small:'+Math.round(sr.height));
   const k=document.getElementById('kbx');if(k&&k.classList.contains('on'))bad.push('strip-shown');if(document.querySelectorAll('#kbx .kb-row').length)bad.push('strip-rows');
   P.querySelectorAll('#khNext .kh-run').forEach(row=>{const rr=row.getBoundingClientRect();if(rr.left<pr.left-0.5||rr.right>pr.right+0.5)bad.push('run-out');if(row.scrollWidth>row.clientWidth+1)bad.push('run-scroll');
     row.querySelectorAll('button,.nm,.num,.hd span').forEach(b=>{const q=b.getBoundingClientRect();if(q.left<rr.left-0.5||q.right>rr.right+0.5||q.top<rr.top-0.5||q.bottom>rr.bottom+0.5)bad.push('run-inner-out:'+b.textContent.slice(0,6));if(b.scrollWidth>b.clientWidth+1)bad.push('run-clip:'+b.textContent.slice(0,6));});
     const bs=[...row.querySelectorAll('button,.nm,.num')].map(b=>b.getBoundingClientRect());bs.forEach((a,i)=>bs.forEach((b,j)=>{if(i<j&&a.left<b.right-0.5&&b.left<a.right-0.5&&a.top<b.bottom-0.5&&b.top<a.bottom-0.5)bad.push('run-overlap');}));
     row.querySelectorAll('button').forEach(b=>{if(b.getBoundingClientRect().height<43.5)bad.push('run-low');});});
   if(getComputedStyle(P.querySelector('.kh-body')).backgroundColor!=='rgb(11, 11, 11)')bad.push('not-black');
   if(sr.height<149.5)bad.push('day-column-squeezed');
   return {bad,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth};});
  assert.deepEqual(g.bad,[],tag+' layout');assert.ok(g.sw<=g.cw+1,tag+' no sideways scroll');};
 await page.clock.setFixedTime(new Date('2026-12-28T14:40:00+09:00'));
 await page.goto('https://fixture.invalid/',{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForFunction(()=>window.testReady&&typeof kbxList==='function'&&typeof kbhOpen==='function'&&typeof kbhStep==='function'&&typeof kbxAct==='function'&&!!document.getElementById('navTimer')&&bnNavOrder.kbh===1);
 if(fonts)await page.evaluate(()=>Promise.race([document.fonts.load('800 14px "M PLUS Rounded 1c"','残り時間'),new Promise(r=>setTimeout(r,6000))]));
 await at('2026-12-28T14:40:00');
 await page.evaluate(()=>{const T='2026-12-28';window.DAY=T;
  mutate(()=>{state.entries[T]=Object.assign({},state.entries[T]||{},{r1:{k:'meal',p:'テスト',t:'',ph:[],s:'12:00',e:'12:30',ts:1}});
   state.plans=state.plans||{};state.plans[T]=Object.assign({},state.plans[T]||{},{pF:{t:'来店',hh:'16:00',pl:'',mm:60,e:'17:00',done:false,ts:1}});
   state.kbx=Object.assign({},state.kbx||{},{off:1});});
  window.S0=JSON.stringify(state.entries[T].r1);
  window.BOX=d=>Object.keys((state.plans||{})[d||T]||{}).map(k=>Object.assign({k},state.plans[d||T][k])).filter(x=>x.tb&&!x.del).sort((a,b)=>a.hh<b.hh?-1:1);
  window.TRAY=()=>[...document.querySelectorAll('#khTds .kh-td')].map(b=>b.textContent);
  window.CLS=k=>{const e=document.querySelector('#khGrid .kh-it[data-khk="'+k+'"]');return e?e.className.replace('kh-it ','')+':'+[...e.querySelectorAll('button')].map(b=>b.textContent).join(','):'';};
  window.UB=()=>((document.querySelector('#mgUndo')||{}).textContent||'');});
 const ids=[];for(const n of ['見積もりを送る','DMを5通送る','出品文を直す']){await bump();ids.push(await page.evaluate(n=>tdNew(n),n));}
 const [TA,TB,TC]=ids;assert.equal(new Set(ids).size,3);
 // the bottom row: the timer button is the seventh on the first page, the notebook is on the second page
 let s=await page.evaluate(()=>{const L=navOrd(),vis=[...document.querySelectorAll('#nvw .nb')].filter(b=>!b.classList.contains('nb-off')&&b.getBoundingClientRect().width>0).sort((a,b)=>a.getBoundingClientRect().left-b.getBoundingClientRect().left).map(b=>b.querySelector('span').textContent);
  const bs=[...document.querySelectorAll('#nvw .nb')].filter(b=>!b.classList.contains('nb-off')).map(b=>b.getBoundingClientRect());let ov=0;bs.forEach((a,i)=>bs.forEach((b,j)=>{if(i<j&&a.left<b.right-0.5&&b.left<a.right-0.5)ov++;}));
  const nv=document.getElementById('nav').getBoundingClientRect(),low=[...document.querySelectorAll('#nvw .nb:not(.nb-off)')].filter(b=>{const r=b.getBoundingClientRect(),sp=b.querySelector('span').getBoundingClientRect();return r.bottom>nv.bottom+0.5||sp.bottom>r.bottom+0.5||sp.left<r.left-0.5||sp.right>r.right+0.5;}).length,hs=[...new Set([...document.querySelectorAll('#nvw .nb:not(.nb-off)')].map(b=>Math.round(b.getBoundingClientRect().height)))];
  return {low,hs,i:L.indexOf('navTimer'),b:L.indexOf('navBookNotes'),vis,hoka:document.querySelector('#hokaBtn small').textContent,ov,cut:[...document.querySelectorAll('#nvw .nb:not(.nb-off) span')].filter(x=>x.scrollWidth>x.clientWidth+1).length,right:Math.max(...bs.map(r=>r.right)),w:innerWidth};});
 assert.equal(s.i,6);assert.ok(s.b>=7,'the notebook is on the second page');assert.equal(s.vis.length,7);assert.equal(s.vis[6],'タイムボクシング');assert.ok(!s.vis.includes('手帳'));assert.match(s.hoka,/手帳/);
 assert.deepEqual([s.ov,s.cut,s.low,s.hs.length],[0,0,0,1],'bottom row: no overlap, no cut name, the two-line name stays inside its button, all buttons the same height');assert.ok(s.right<=s.w+0.5);
 // 1) the sheet: one week on top, one day as a column with a label every hour, a red line at the present time
 await bump();await page.click('#navTimer');await rp();
 s=await page.evaluate(()=>{const P=document.getElementById('page'),fx=document.querySelector('#khGrid .kh-it.fix'),nw=document.getElementById('khNow');
  return {open:P.classList.contains('open'),mode:pageMode,on:document.getElementById('navTimer').classList.contains('on'),room:P.style.bottom!=='',mon:document.querySelector('.kh-wh b').textContent,
   days:[...document.querySelectorAll('.kh-d')].map(b=>b.querySelector('small').textContent+b.querySelector('b').textContent).join(','),today:[...document.querySelectorAll('.kh-d.on b')].map(b=>b.textContent).join(),sel:[...document.querySelectorAll('.kh-d.sel b')].map(b=>b.textContent).join(),
   hrs:[...document.querySelectorAll('#khGrid .kh-hr')].map(x=>x.textContent),ln:document.querySelectorAll('#khGrid .kh-ln').length,fix:fx.querySelector('.nm').textContent,fixRow:fx.style.gridRow.replace(/\s/g,''),fixBtn:[...fx.querySelectorAll('button')].map(b=>b.textContent).join(),
   tray:TRAY(),lb:document.getElementById('khTl').textContent,nowRow:nw?nw.style.gridRow.replace(/\s/g,''):'',nowTop:nw?nw.querySelector('i').style.top:'',next:document.getElementById('khNext').innerHTML,
   free:document.querySelectorAll('#khGrid .kh-free').length,first:(document.querySelector('#khGrid .kh-free')||{dataset:{}}).dataset.khs,top:document.getElementById('khSc').scrollTop>100};});
 assert.deepEqual({open:s.open,mode:s.mode,on:s.on,room:s.room,mon:s.mon,today:s.today,sel:s.sel},{open:true,mode:'kbt',on:true,room:true,mon:'12月',today:'28',sel:'28'});
 assert.equal(s.days,'日27,月28,火29,水30,木31,金1,土2');assert.equal(s.hrs.length,24);assert.deepEqual([s.hrs[0],s.hrs[9],s.hrs[23]],['0:00','9:00','23:00']);assert.equal(s.ln,48);
 assert.deepEqual([s.fix,s.fixRow,s.fixBtn],['📅 来店','33/35','▶ 始める']);assert.deepEqual(s.tray,['＋ 見積もりを送る','＋ DMを5通送る','＋ 出品文を直す']);assert.equal(s.lb,'やる事（押すと 15:00 に入る）');
 assert.match(s.nowRow,/^30(\/|$)/);assert.equal(s.nowTop,'33%');assert.equal(s.next,'<div class="kh-dc"><small>迷ったら時間を切って決める／予定が崩れた・空き時間ができたら代わりを出す</small><div class="kh-pair"><button type="button" data-khz="start">▶ 判断（15分）</button><button type="button" class="g" data-khbk="1">🔀 予定が崩れた</button></div></div>');assert.deepEqual([s.free,s.first,s.top],[16,'30',true]);
 await chk('open');await shot('1-open');
 // 2) one tap puts a to-do into the next free 30 minutes; a plan that is already there is kept clear
 await hit('#khTds [data-khtd="'+TA+'"]');
 s=await page.evaluate(()=>({b:BOX().map(x=>[x.t,x.hh,x.e,x.mm,x.td,x.done]),tray:TRAY(),lb:document.getElementById('khTl').textContent,ub:UB()}));
 assert.deepEqual(s.b,[['見積もりを送る','15:00','15:30',30,TA,false]]);assert.deepEqual(s.tray,['＋ DMを5通送る','＋ 出品文を直す']);assert.equal(s.lb,'やる事（押すと 15:30 に入る）');assert.match(s.ub,/15:00 に入れた：見積もりを送る/);
 await hit('#khTds [data-khtd="'+TB+'"]');await hit('#khTds [data-khtd="'+TC+'"]');
 s=await page.evaluate(()=>({b:BOX().map(x=>x.hh),tray:TRAY(),none:!!document.querySelector('#khTds .kh-none')}));assert.deepEqual(s,{b:['15:00','15:30','17:00'],tray:[],none:true});
 // undo takes the box out again; a chosen free time is used instead of the next one
 await hit('#mgUndo .ub-u');assert.deepEqual(await page.evaluate(()=>[BOX().length,TRAY()]),[2,['＋ 出品文を直す']]);
 await hit('#khGrid [data-khs="35"]');
 s=await page.evaluate(()=>[document.getElementById('khTl').textContent,document.querySelector('#khGrid .kh-free.sel').textContent,document.querySelectorAll('#khGrid .kh-free.sel').length]);assert.deepEqual(s,['やる事（押すと 17:30 に入る）','＋ ここに入れる（17:30）',1]);
 await chk('picked');
 await hit('#khTds [data-khtd="'+TC+'"]');assert.deepEqual(await page.evaluate(()=>BOX().map(x=>x.hh)),['15:00','15:30','17:30']);
 // a new to-do goes straight into a box; no second to-do is made
 await bump();await page.click('#khAdd');await page.waitForSelector('#khNew');assert.match(await page.evaluate(()=>document.querySelector('#sheet2 .sh-note').textContent),/^17:00 の箱に入る/);
 assert.equal(await page.evaluate(()=>document.getElementById('khNew').hasAttribute('maxlength')),false);
 await page.fill('#khNew','請求書を作る');await shut('#khOk');await rp();
 s=await page.evaluate(()=>({b:BOX().map(x=>x.t+'@'+x.hh),n:tdAll().filter(x=>x.t==='請求書を作る').length}));assert.deepEqual(s,{b:['見積もりを送る@15:00','DMを5通送る@15:30','請求書を作る@17:00','出品文を直す@17:30'],n:1});
 const K=await page.evaluate(()=>{const o={};BOX().forEach(x=>{o[x.t]=x.k;});return o;});
 // taking a box out returns the to-do to the list (nothing is deleted for good)
 await hit('#khGrid .kh-it[data-khk="'+K['請求書を作る']+'"] [data-khrm]');
 s=await page.evaluate(()=>[BOX().length,TRAY(),UB().includes('外した')]);assert.deepEqual(s,[3,['＋ 請求書を作る'],true]);
 await hit('#mgUndo .ub-u');assert.deepEqual(await page.evaluate(()=>[BOX().length,TRAY()]),[4,[]]);
 s=await page.evaluate(k=>[CLS(k.a),CLS('pF'),document.getElementById('khNext').textContent],{a:K['見積もりを送る']});
 assert.deepEqual(s,['box:▶ 始める,－30分,＋30分,✕ 外す','fix:▶ 始める','迷ったら時間を切って決める／予定が崩れた・空き時間ができたら代わりを出す▶ 判断（15分）🔀 予定が崩れた次の箱　15:00見積もりを送る▶ 始める']);
 await chk('placed');await shot('2-placed');
 // a box that has not started can be made 30 minutes longer or shorter, but never into the box behind it (nothing is moved to make room)
 const LEN=k=>page.evaluate(k=>{const x=state.plans[DAY][k],e=document.querySelector('#khGrid .kh-it[data-khk="'+k+'"]');return [x.hh,x.e,x.mm,e.style.gridRow.replace(/\s/g,''),[...e.querySelectorAll('[data-khm]')].map(b=>b.dataset.khm+(b.classList.contains('off')?':off':'')).join()];},k);
 assert.deepEqual(await LEN(K['見積もりを送る']),['15:00','15:30',30,'31/32','-30:off,30:off']);
 await hit('#khGrid .kh-it[data-khk="'+K['見積もりを送る']+'"] [data-khm="30"]');assert.deepEqual(await LEN(K['見積もりを送る']),['15:00','15:30',30,'31/32','-30:off,30:off'],'the next box is in the way');
 await hit('#khGrid .kh-it[data-khk="'+K['DMを5通送る']+'"] [data-khm="30"]');assert.deepEqual((await LEN(K['DMを5通送る'])).slice(0,3),['15:30','16:00',30],'a plan with a set time is in the way');
 assert.deepEqual(await LEN(K['出品文を直す']),['17:30','18:00',30,'36/37','-30:off,30']);
 await hit('#khGrid .kh-it[data-khk="'+K['出品文を直す']+'"] [data-khm="30"]');assert.deepEqual(await LEN(K['出品文を直す']),['17:30','18:30',60,'36/38','-30,30']);
 assert.match(await page.evaluate(k=>document.querySelector('#khGrid .kh-it[data-khk="'+k+'"] .nm small').textContent,K['出品文を直す']),/^17:30–18:30/);
 await hit('#khGrid .kh-it[data-khk="'+K['出品文を直す']+'"] [data-khm="30"]');assert.deepEqual((await LEN(K['出品文を直す'])).slice(1,4),['19:00',90,'36/39']);
 await chk('longer');await shot('2b-longer');
 await hit('#khGrid .kh-it[data-khk="'+K['出品文を直す']+'"] [data-khm="-30"]');await hit('#khGrid .kh-it[data-khk="'+K['出品文を直す']+'"] [data-khm="-30"]');
 assert.deepEqual(await LEN(K['出品文を直す']),['17:30','18:00',30,'36/37','-30:off,30']);
 await hit('#khGrid .kh-it[data-khk="'+K['出品文を直す']+'"] [data-khm="-30"]');assert.deepEqual((await LEN(K['出品文を直す'])).slice(0,3),['17:30','18:00',30],'never shorter than 30 minutes');
 assert.equal(await page.evaluate(()=>document.querySelectorAll('#khGrid .kh-it.fix [data-khm]').length),0,'a plan with a set time has no length buttons');
 // 3) start the box: nothing appears above the diary; the running box sits on top of this page with a countdown and two buttons only
 await hit('#khNext [data-khgo]');
 s=await page.evaluate(k=>{const L=kbxList(),T=L[0]||{},el=document.getElementById('kbx'),R=[...document.querySelectorAll('#khNext .kh-run')],r=R[0];
  return {n:L.length,nm:T.nm,m:T.m,td:(state.tbox[T.id]||{}).td,pln:T.k,strip:el.classList.contains('on'),srows:el.children.length,rows:R.length,name:r.querySelector('.nm').textContent,hd:r.querySelector('.hd').textContent,
   btn:[...r.querySelectorAll('button')].map(b=>b.dataset.kba+':'+b.textContent).join(','),bar:r.querySelectorAll('.kh-pb i').length,cd:r.querySelector('[data-khc]').textContent,cls:CLS(k),nx:document.querySelectorAll('#khNext .kh-nx').length,done:state.plans[DAY][k].done,
   sheet:document.getElementById('ovl2').classList.contains('open'),kbxh:getComputedStyle(document.documentElement).getPropertyValue('--kbxh').trim()};},K['見積もりを送る']);
 const cd3=s.cd;delete s.cd;
 assert.deepEqual(s,{n:1,nm:'📅 見積もりを送る',m:30,td:TA,pln:'pln',strip:false,srows:0,rows:1,name:'📅 見積もりを送る',hd:'今の箱　14:40 – 15:10残り',btn:'done:✓ 完了,cut:▶ 次へ',bar:1,cls:'run:',nx:0,done:true,sheet:false,kbxh:'0px'});
 assert.match(cd3,/^(29|30):\d\d$/);
 const idA=await page.evaluate(()=>kbxList()[0].id);
 await chk('running');await shot('3-running');
 // a second box cannot start while one is running
 await hit('#khGrid .kh-it[data-khk="'+K['DMを5通送る']+'"] [data-khgo]');assert.equal(await page.evaluate(()=>kbxList().length),1);
 // 4) time is up: red, one alert, the same two buttons. "next" cuts the box, returns the to-do, and starts the next box
 await at('2026-12-28T15:12:00');await rp();
 s=await page.evaluate(()=>{const r=document.querySelector('#khNext .kh-run');return [r.classList.contains('r'),r.querySelector('[data-khl]').textContent,r.querySelector('[data-khc]').textContent.slice(0,4),[...r.querySelectorAll('button')].map(b=>b.dataset.kba).join(),document.getElementById('ovl2').classList.contains('open')];});
 assert.deepEqual(s,[true,'超過','+02:','done,cut',false]);await chk('over');await shot('4-over');
 await at('2026-12-28T15:25:00');await rp();
 const cutNext=async()=>{await hit('#khNext [data-kb="'+idA+'"] [data-kba="cut"]');await rp();
  return page.evaluate(k=>{const L=kbxList(),T=L[0]||{},E=state.entries[DAY],a=E[state.plans[DAY][k.a].rk];return {aEnd:!!a.e,f:state.tbox[k.id].f,cut:state.plans[DAY][k.a].cut,aDone:tdDone(Object.assign({id:k.ta},state.todos[k.ta])),tray:TRAY(),n:L.length,nm:T.nm,td:(state.tbox[T.id]||{}).td,
    ub:UB(),a:CLS(k.a),b:CLS(k.b),sheet:document.getElementById('ovl2').classList.contains('open')};},{a:K['見積もりを送る'],b:K['DMを5通送る'],id:idA,ta:TA});};
 s=await cutNext();
 assert.deepEqual({aEnd:s.aEnd,f:s.f,cut:s.cut,aDone:s.aDone,tray:s.tray,n:s.n,nm:s.nm,td:s.td,a:s.a,b:s.b,sheet:s.sheet},{aEnd:true,f:'stop',cut:1,aDone:false,tray:['＋ 見積もりを送る'],n:1,nm:'📅 DMを5通送る',td:TB,a:'cut:',b:'run:',sheet:false});
 assert.match(s.ub,/見積もりを送る を途中で切った（残りは「やる事」に戻した）　→ ▶ DMを5通送る を始めた/);
 await chk('cut');await shot('5-cut-next');
 // the cut work is asked about once, without stopping the next box: later today / tomorrow
 const CONT=()=>page.evaluate(()=>{const c=document.querySelector('#khNext .kh-cont');if(!c)return null;const r=c.getBoundingClientRect(),bad=[];c.querySelectorAll('small,b,button').forEach(x=>{const q=x.getBoundingClientRect();if(q.left<r.left-0.5||q.right>r.right+0.5||q.top<r.top-0.5||q.bottom>r.bottom+0.5||x.scrollWidth>x.clientWidth+1)bad.push(x.textContent.slice(0,6));});
   c.querySelectorAll('button').forEach(b=>{if(b.getBoundingClientRect().height<43.5)bad.push('low');});const run=document.querySelector('#khNext .kh-run').getBoundingClientRect();if(r.top<run.bottom-0.5)bad.push('over-run');
   return {t:c.textContent,btn:[...c.querySelectorAll('button')].map(b=>b.dataset.khn).join(),bad};});
 assert.deepEqual(await CONT(),{t:'途中で切った見積もりを送る の続きは？今日また入れる明日へ',btn:'t,m',bad:[]});
 // one undo takes both steps back (and the question leaves with it)
 await hit('#mgUndo .ub-u');await rp();assert.equal(await CONT(),null);
 s=await page.evaluate(k=>{const L=kbxList(),P=state.plans[DAY],E=state.entries[DAY];return {ids:L.map(T=>T.id).join(),aOpen:!E[P[k.a].rk].e,f:state.tbox[k.id].f||'',cut:P[k.a].cut||0,bDone:P[k.b].done,bRk:P[k.b].rk||'',tray:TRAY(),a:CLS(k.a),b:CLS(k.b)};},{a:K['見積もりを送る'],b:K['DMを5通送る'],id:idA});
 assert.deepEqual(s,{ids:idA,aOpen:true,f:'',cut:0,bDone:false,bRk:'',tray:[],a:'run:',b:'box:▶ 始める,－30分,＋30分,✕ 外す'});
 s=await cutNext();assert.deepEqual([s.f,s.cut,s.n,s.nm,s.a,s.b],['stop',1,1,'📅 DMを5通送る','cut:','run:']);
 assert.equal((await CONT()).t,'途中で切った見積もりを送る の続きは？今日また入れる明日へ');
 await hit('#khNext [data-khn="t"]');
 s=await page.evaluate(()=>({b:BOX().filter(x=>!x.done).map(x=>x.t+'@'+x.hh+'-'+x.e+'/'+x.mm).join(),n:BOX().filter(x=>x.t==='見積もりを送る').length,tray:TRAY(),run:kbxList().length,ub:UB(),cont:!!document.querySelector('.kh-cont')}));
 assert.deepEqual({b:s.b,n:s.n,tray:s.tray,run:s.run,cont:s.cont},{b:'請求書を作る@17:00-17:30/30,出品文を直す@17:30-18:00/30,見積もりを送る@18:00-18:30/30',n:2,tray:[],run:1,cont:false});assert.match(s.ub,/今日 18:00 に入れた：見積もりを送る/);
 await chk('again today');await shot('5b-again-today');
 await hit('#mgUndo .ub-u');assert.deepEqual(await page.evaluate(()=>[BOX().filter(x=>!x.del&&x.t==='見積もりを送る').length,TRAY(),!!document.querySelector('.kh-cont')]),[1,['＋ 見積もりを送る'],true]);
 await hit('#khNext [data-khn="m"]');
 s=await page.evaluate(()=>({b:BOX('2026-12-29').map(x=>x.t+'@'+x.hh+'-'+x.e+'/'+x.td).join(),tray:TRAY(),ub:UB(),cont:!!document.querySelector('.kh-cont')}));
 assert.deepEqual({b:s.b,tray:s.tray,cont:s.cont},{b:'見積もりを送る@09:00-09:30/'+TA,tray:[],cont:false});assert.match(s.ub,/明日 09:00 に入れた：見積もりを送る/);
 await hit('#mgUndo .ub-u');assert.deepEqual(await page.evaluate(()=>[BOX('2026-12-29').length,TRAY(),!!document.querySelector('.kh-cont')]),[0,['＋ 見積もりを送る'],true]);
 // 5) "done" finishes the to-do as well; the next box is far away, so nothing starts by itself
 await at('2026-12-28T15:50:00');await rp();
 const idB=await page.evaluate(()=>kbxList()[0].id);
 await hit('#khNext [data-kb="'+idB+'"] [data-kba="done"]');await rp();
 s=await page.evaluate(k=>({bDone:tdDone(Object.assign({id:k.tb},state.todos[k.tb])),f:state.tbox[k.id].f,n:kbxList().length,strip:document.getElementById('kbx').classList.contains('on'),b:CLS(k.b),tray:TRAY(),next:document.getElementById('khNext').textContent,ub:UB()}),{b:K['DMを5通送る'],id:idB,tb:TB});
 assert.deepEqual({bDone:s.bDone,f:s.f,n:s.n,strip:s.strip,b:s.b,tray:s.tray,next:s.next},{bDone:true,f:'done',n:0,strip:false,b:'done:',tray:['＋ 見積もりを送る'],next:'迷ったら時間を切って決める／予定が崩れた・空き時間ができたら代わりを出す▶ 判断（15分）🔀 予定が崩れた次の箱　17:00請求書を作る▶ 始める'});
 assert.match(s.ub,/DMを5通送る 完了/);assert.ok(!s.ub.includes('→'));
 assert.equal(await CONT(),null,'the question does not outlive the next step');
 await chk('done');await shot('6-done');
 // 6) another day: tomorrow's boxes can be set the night before; a day that has passed takes none
 await hit('.kh-d[data-khd="2026-12-29"]');
 s=await page.evaluate(()=>[kbhDay(),[...document.querySelectorAll('.kh-d.sel b')].map(b=>b.textContent).join(),document.querySelectorAll('#khGrid .kh-it').length,!!document.getElementById('khNow'),document.getElementById('khTl').textContent]);
 assert.deepEqual(s,['2026-12-29','29',0,false,'やる事（押すと 09:00 に入る）']);
 await hit('#khTds [data-khtd="'+TA+'"]');
 s=await page.evaluate(()=>{const b=BOX('2026-12-29');return [b.map(x=>x.t+'@'+x.hh+'-'+x.e).join(),[...document.querySelectorAll('#khGrid .kh-it button')].map(x=>x.textContent).join(),TRAY()];});
 assert.deepEqual(s,['見積もりを送る@09:00-09:30','－30分,＋30分,✕ 外す',[]]);await chk('tomorrow');await shot('7-tomorrow');
 await hit('[data-khw="7"]');assert.deepEqual(await page.evaluate(()=>[kbhDay(),document.querySelector('.kh-wh b').textContent]),['2027-01-05','1月']);
 await hit('[data-khw="0"]');assert.deepEqual(await page.evaluate(()=>[kbhDay(),TRAY()]),['2026-12-28',[]]);
 await hit('.kh-d[data-khd="2026-12-27"]');
 s=await page.evaluate(()=>[document.getElementById('khTl').textContent,document.querySelectorAll('#khGrid .kh-free').length]);assert.deepEqual(s,['過ぎた日には入れられない',0]);
 await hit('[data-khw="0"]');
 // 7) the settings live behind one named button
 await bump();await page.click('#khSet');await page.waitForSelector('#sheet2 [data-kh="cfg"]');
 assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#sheet2 .kh-btn b')].map(x=>x.textContent)),['標準時間を決める','夜の時刻を決める','時間の知らせ','収益活動','着いた時に聞く','翌日準備（毎日21時）','収益ランクと配分','数字を見る','会議用にコピー']);
 s=await page.evaluate(()=>{const S=document.getElementById('sheet2').getBoundingClientRect(),bad=[];document.querySelectorAll('#sheet2 .kh-btn,#sheet2 .kh-btn b,#sheet2 .kh-btn small').forEach(x=>{const r=x.getBoundingClientRect();if(r.left<S.left-0.5||r.right>S.right+0.5||x.scrollWidth>x.clientWidth+1)bad.push(x.textContent.slice(0,8));});return bad;});assert.deepEqual(s,[]);
 await shot('8-settings');
 await bump();await page.evaluate(()=>document.querySelector('#sheet2 [data-kh="cfg"]').click());await page.waitForSelector('#kbCfgL');await page.evaluate(()=>closeSub());await page.waitForFunction(()=>!document.getElementById('ovl2').classList.contains('open'));
 // leaving gives the room back, and the notebook still opens from the second page
 await bump();await page.evaluate(()=>document.getElementById('pgBk').click());
 assert.deepEqual(await page.evaluate(()=>[document.getElementById('page').classList.contains('open'),document.getElementById('page').style.bottom,document.getElementById('navTimer').classList.contains('on')]),[false,'',false]);
 await page.evaluate(()=>document.getElementById('navBookNotes').click());assert.equal(await page.evaluate(()=>pageMode),'booknotes');await page.evaluate(()=>closePage());
 assert.equal(await page.evaluate(()=>JSON.stringify(state.entries[DAY].r1)===S0),true,'other records unchanged');
 assert.deepEqual(errors,[]);
 console.log('PASS',name);
 }finally{await browser.close();}
}
// WebKit's driver sometimes stalls on a click while the clock is pinned (seen on the published version too).
// Only a driver timeout is tried once more; a failed check is never retried.
const again=async f=>{try{return await f();}catch(e){if(!/Timeout \d+ms exceeded/.test(String(e&&e.message)))throw e;console.log('RETRY once (driver timeout):',String(e.message).split('\n')[0]);return await f();}};
(async()=>{
 if(process.env.TH_ONLY==='webkit')return again(()=>run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
 await run(chromium,'pc',{viewport:{width:1280,height:900}});
 await run(chromium,'phone',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await run(chromium,'narrow-phone',{viewport:{width:360,height:740},isMobile:true,hasTouch:true});
 await again(()=>run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
})().catch(e=>{console.error(e);process.exit(1);});
