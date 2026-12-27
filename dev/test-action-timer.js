'use strict';
// Isolated, disposable browser context with synthetic records. No real accounts. AT_FONTS=1 lets the web font load for width checks.
// AT_ROOT / AT_STAGE let the part be tested before it is placed in the repository.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=process.env.AT_ROOT||path.join(__dirname,'..'),stage=process.env.AT_STAGE||'';
const shots=process.env.JL_SHOTS||'',fonts=process.env.AT_FONTS==='1';
let html=fs.readFileSync(process.argv[2]||path.join(root,'index.html'),'utf8')
 .replace('boot().then(()=>cloudBoot())','boot().then(()=>{localOnly=true;window.testReady=true})');
if(!/dev\/action-timer\.js/.test(html)){const m=html.match(/<script src="\.\/dev\/move-wait\.js\?v=[^"]+"><\/script>/);assert.ok(m,'anchor');html=html.replace(m[0],m[0]+'<script src="./dev/action-timer.js?v=test"></script>');}
async function run(engine,name,opts){
 let browser;
 try{browser=await engine.launch({headless:true});}
 catch(e){if(engine!==chromium)return console.log('SKIP',name,'(browser build not installed)');browser=await chromium.launch({headless:true,channel:'chrome'});}
 try{
 const page=await browser.newPage(Object.assign({locale:'ja-JP',serviceWorkers:'block'},opts));
 page.setDefaultTimeout(8000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message.slice(0,160)));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(u.origin==='https://fixture.invalid'){
   if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:html});
   if(stage&&u.pathname==='/dev/action-timer.js')return r.fulfill({path:path.join(stage,'action-timer.js')});
   if(/^\/(dev\/[a-z-]+\.js|todo-flow\.css)$/.test(u.pathname))return r.fulfill({path:path.join(root,u.pathname)});
  }
  if(fonts&&/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return r.continue();
  return r.abort();
 });
 const shot=async n=>{if(shots)await page.screenshot({path:path.join(shots,name+'-at-'+n+'.png')});};
 const press=async(id,act)=>{const mini=page.locator('#kbx .kb-mini[data-kb="'+id+'"]');if(await mini.count())await mini.click();await page.click('#kbx [data-kb="'+id+'"] [data-kba="'+act+'"]');};
 const settle=()=>page.evaluate(async()=>{kbxTick();await new Promise(r=>setTimeout(r,60));kbxTick();});
 await page.goto('https://fixture.invalid/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.testReady&&typeof kbxList==='function');
 if(fonts)await page.evaluate(()=>Promise.race([document.fonts.load('800 14px "M PLUS Rounded 1c"','残り時間'),new Promise(r=>setTimeout(r,6000))]));
 const base=await page.evaluate(()=>{
  const ago=n=>{const t=new Date(Date.now()-n*60000),p=x=>String(x).padStart(2,'0');return {d:t.getFullYear()+'-'+p(t.getMonth()+1)+'-'+p(t.getDate()),s:p(t.getHours())+':'+p(t.getMinutes())};};
  window.AGO=ago;window.PUT=(key,k,n,extra)=>{const a=ago(n);mutate(()=>{state.entries[a.d]=state.entries[a.d]||{};state.entries[a.d][key]=Object.assign({k,s:a.s,p:'テスト',t:'',ph:[],ts:Date.now()},extra||{});});return a.d;};
  window.EN=key=>{for(const d in state.entries)if(state.entries[d][key])return state.entries[d][key];return null;};
  const old=addDays(todayStr(),-5);window.OLD=old;
  mutate(()=>{state.entries[old]={p1:{k:'ai',s:'10:00',e:'12:30',p:'過去',t:'過去の記録',ph:[],ts:1}};});
  PUT('tA','ai',5);PUT('tB','meal',40);PUT('tC','work',3);PUT('tS','sleep',20);PUT('tM','ai',8,{mv:1});PUT('tE','read',50,{e:AGO(10).s});
  return {old:JSON.stringify(state.entries[old]),xp:tbXp()};
 });
 await settle();
 let s=await page.evaluate(()=>{const L=kbxList(),el=document.getElementById('kbx'),app=document.querySelector('.app').getBoundingClientRect(),r=el.getBoundingClientRect(),top=document.querySelector('.app>.top').getBoundingClientRect();
  return {ids:L.map(x=>x.id),m:L.map(x=>x.m),rows:[...el.querySelectorAll('.kb-row')].map(x=>x.className.replace('kb-row ','')),on:el.classList.contains('on'),stripTop:Math.round(r.top-app.top),topBelow:top.top>=r.bottom-1,
   recs:Object.keys(state.tbox||{}).filter(i=>state.tbox[i].st==='kt').sort(),recM:Object.values(state.tbox||{}).filter(x=>x.st==='kt').map(x=>x.m),xp:tbXp(),run:!!tbRun(),day:tbDay(todayStr()).length,
   btns:[...el.querySelectorAll('.kb-row.r [data-kba]')].map(b=>b.dataset.kba).join(','),mini:[...el.querySelectorAll('.kb-mini')].map(b=>b.dataset.kb+':'+b.querySelector('.kb-op').textContent).join(','),
   cd:[...el.querySelectorAll('[data-kbc]')].map(x=>x.textContent)};});
 assert.deepEqual(s.ids,['kttB_meal','kttA_ai'],'only records with a standard time get a timer; overrun first');
 assert.deepEqual(s.m,[30,30]);assert.deepEqual(s.rows,['r','kb-mini g']);assert.ok(s.on);assert.equal(s.stripTop,0);assert.ok(s.topBelow,'the header sits below the strip');
 assert.deepEqual(s.recs,['kttA_ai','kttB_meal']);assert.deepEqual(s.recM,[30,30]);
 assert.equal(s.xp,base.xp,'the existing box score is not affected');assert.equal(s.run,false);assert.equal(s.day,0);
 assert.equal(s.btns,'done,ext,stop,c1,cn');assert.equal(s.mini,'kttA_ai:▼ 開く');
 assert.match(s.cd[0],/^⚠ 超過 (9|10)分/);assert.match(s.cd[1],/^残り 2[45]分/);
 const layout=async tag=>{const g=await page.evaluate(()=>{const el=document.getElementById('kbx'),app=document.querySelector('.app').getBoundingClientRect(),bad=[];
   el.querySelectorAll('.kb-row').forEach(row=>{const rr=row.getBoundingClientRect();if(rr.left<app.left-0.5||rr.right>app.right+0.5)bad.push('row-out');if(row.scrollWidth>row.clientWidth+1)bad.push('row-scroll');
    row.querySelectorAll('button,.kb-nm,.kb-cd,.kb-sub,.kb-op').forEach(b=>{const r=b.getBoundingClientRect();if(r.left<rr.left-0.5||r.right>rr.right+0.5)bad.push('out:'+b.textContent.slice(0,8));if(b.scrollWidth>b.clientWidth+1)bad.push('clip:'+b.textContent.slice(0,8));if(b.tagName==='BUTTON'&&r.height<32)bad.push('small:'+b.textContent);});
    const bs=[...row.querySelectorAll('button')].map(b=>b.getBoundingClientRect());bs.forEach((a,i)=>bs.forEach((b,j)=>{if(i<j&&a.left<b.right-0.5&&b.left<a.right-0.5&&a.top<b.bottom-0.5&&b.top<a.bottom-0.5)bad.push('overlap');}));});
   return {bad,h:el.offsetHeight,vh:innerHeight,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,scr:document.getElementById('scr').getBoundingClientRect().height};});
  assert.deepEqual(g.bad,[],tag+' layout');assert.ok(g.sw<=g.cw+1,tag+' no sideways scroll');assert.ok(g.h<=g.vh*0.40+1,tag+' strip height');assert.ok(g.scr>=(tag==='overrun'?140:200),tag+' the diary keeps room: '+g.scr);
  const j=await page.evaluate(()=>{const st=document.getElementById('scr').getBoundingClientRect().top;return ['jfBtn','jlBtn'].map(i=>{const b=document.getElementById(i);if(!b||!b.offsetParent||getComputedStyle(b).visibility==='hidden')return 'ok';return b.getBoundingClientRect().top>=st?'ok':'on-header';});});
  assert.deepEqual(j,['ok','ok'],tag+' the floating buttons never sit on the header');};
 await layout('two');await shot('1-two');
 // pages and the record sheet start below the strip
 s=await page.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),bot=()=>document.getElementById('kbx').getBoundingClientRect().bottom;openAnaPage();await W(300);kbxTick();
  const p=document.getElementById('page').getBoundingClientRect().top>=bot()-1;closePage();await W(200);
  const a=AGO(3);openEntrySheet(a.d,{key:'tC'});await W(700);kbxTick();const o=document.getElementById('ovl').getBoundingClientRect().top>=bot()-1,sh=document.getElementById('sheet').getBoundingClientRect().top>=bot()-1;closeSheet();await W(300);return {p,o,sh};});
 assert.ok(s.p,'pages start below the strip');assert.ok(s.o&&s.sh,'the record sheet starts below the strip');
 // extend: minutes, then a reason (2 taps); the first plan is kept
 await press('kttB_meal','ext');
 assert.equal(await page.locator('#sheet2 [data-kbm]').count(),6);assert.equal(await page.locator('#sheet2 [data-kbw]').count(),9);
 await shot('2-extend');
 await page.click('#sheet2 [data-kbm="30"]');await page.click('#sheet2 [data-kbw="AIの過集中"]');
 s=await page.evaluate(()=>{const r=state.tbox.kttB_meal,T=kbxList().find(x=>x.id==='kttB_meal');return {m:r.m,x:r.x.map(v=>[v[0],v[1]]),ext:T.ext,n:T.n,cls:document.querySelector('#kbx [data-kb="kttB_meal"]').className,open:document.getElementById('ovl2').classList.contains('open')};});
 assert.deepEqual(s,{m:30,x:[[30,'AIの過集中']],ext:30,n:1,cls:'kb-row g',open:false});
 // extend with a typed number
 await press('kttB_meal','ext');await page.fill('#kbAny','7');await page.click('#sheet2 [data-kbw="その他"]');
 assert.deepEqual(await page.evaluate(()=>state.tbox.kttB_meal.x.map(v=>[v[0],v[1]])),[[30,'AIの過集中'],[7,'その他']]);
 // a compact row opens with one tap and shows its own buttons
 await page.click('#kbx .kb-mini[data-kb="kttA_ai"]');
 assert.deepEqual(await page.evaluate(()=>[[...document.querySelectorAll('#kbx [data-kb="kttA_ai"] [data-kba]')].map(b=>b.dataset.kba).join(','),document.querySelectorAll('#kbx .kb-mini').length,document.querySelector('#kbx .kb-mini').dataset.kb]),['done,ext,stop,chg',1,'kttB_meal']);
 // change for this time only
 await press('kttA_ai','chg');await shot('3-change');await page.click('#sheet2 [data-kbn="60"]');
 assert.deepEqual(await page.evaluate(()=>[state.tbox.kttA_ai.m,kbxStd('ai'),(state.kinds||{}).ai||null]),[60,30,null]);
 // settings: the usual time per action; running timers keep their own time
 await page.evaluate(()=>kbxCfg());await shot('4-settings');
 s=await page.evaluate(()=>{const S=document.getElementById('sheet2'),L=document.getElementById('kbCfgL'),bad=[];S.querySelectorAll('.kb-cr').forEach(r=>{if(r.scrollWidth>r.clientWidth+1)bad.push(r.textContent.slice(0,8));r.querySelectorAll('select').forEach(x=>{const a=x.getBoundingClientRect(),b=r.getBoundingClientRect();if(a.right>b.right+0.5||a.left<b.left-0.5)bad.push('sel:'+r.textContent.slice(0,6));});});
  return {bad,rows:S.querySelectorAll('.kb-cr').length,withTime:S.querySelectorAll('[data-kbx]').length,fits:L.getBoundingClientRect().right<=S.getBoundingClientRect().right+0.5};});
 assert.deepEqual(s.bad,[]);assert.ok(s.rows>100);assert.equal(s.withTime,19);assert.ok(s.fits);
 await page.selectOption('#sheet2 [data-kbs="ai"]','45');await page.selectOption('#sheet2 [data-kbx="ai"]','1');await page.selectOption('#sheet2 [data-kbs="work"]','20');
 await page.selectOption('#sheet2 [data-kbs="read"]','x');await page.fill('#sheet2 .kb-cr input[type=number]','25');await page.locator('#sheet2 .kb-cr input[type=number]').dispatchEvent('change');
 await page.click('#kbNo');await settle();
 s=await page.evaluate(()=>({k:[state.kinds.ai.tbm,state.kinds.ai.tbx,state.kinds.work.tbm,state.kinds.read.tbm],lb:kindOf('ai').lb+kindOf('work').lb,std:[kbxStd('ai'),kbxStd('work'),kbxStd('read'),kbxStd('meal')],run:state.tbox.kttA_ai.m,ids:kbxList().map(x=>x.id).sort(),old:JSON.stringify(state.entries[OLD])}));
 assert.deepEqual(s.k,[45,1,20,25]);assert.equal(s.lb,'AI仕事');assert.deepEqual(s.std,[45,20,25,30]);assert.equal(s.run,60,'a running timer keeps the time it started with');
 assert.deepEqual(s.ids,['kttA_ai','kttB_meal','kttC_work']);assert.equal(s.old,base.old,'past records are never changed');
 await layout('three');await shot('5-three');
 // the cap on extensions
 await press('kttA_ai','ext');await page.click('#sheet2 [data-kbm="5"]');await page.click('#sheet2 [data-kbw="区切りが悪い"]');
 await press('kttA_ai','ext');await page.click('#sheet2 [data-kbw="区切りが悪い"]');
 assert.equal(await page.evaluate(()=>state.tbox.kttA_ai.x.length),1,'no more than the cap');
 // done, then undo
 await press('kttA_ai','done');
 s=await page.evaluate(()=>({e:EN('tA').e,f:state.tbox.kttA_ai.f,n:kbxList().length}));assert.match(s.e,/^\d\d:\d\d$/);assert.equal(s.f,'done');assert.equal(s.n,2);
 await page.click('#mgUndo .ub-u');
 s=await page.evaluate(()=>({e:EN('tA').e||'',f:state.tbox.kttA_ai.f||'',n:kbxList().length,m:kbxList().find(x=>x.id==='kttA_ai').m}));assert.deepEqual(s,{e:'',f:'',n:3,m:60});
 // stop
 await press('kttC_work','stop');
 s=await page.evaluate(()=>({e:!!EN('tC').e,f:state.tbox.kttC_work.f}));assert.deepEqual(s,{e:true,f:'stop'});
 // carry to tomorrow / to a later day
 await page.evaluate(()=>{PUT('tF','read',50);PUT('tG','snack',30);});await settle();
 assert.equal(await page.evaluate(()=>document.querySelectorAll('#kbx .kb-row.r').length),2);assert.equal(await page.evaluate(()=>document.querySelectorAll('#kbx .kb-row:not(.kb-mini)').length),1,'one row is open at a time');
 await layout('overrun');await shot('6-overrun');
 await press('kttF_read','c1');
 await press('kttG_snack','cn');await shot('7-later');await page.click('#kbDayGo');
 s=await page.evaluate(()=>{const T=tdAll().filter(x=>/の続き/.test(x.t)).map(x=>[x.t.replace(/（.*/,''),x.sd]).sort();return {T,f:[state.tbox.kttF_read.f,state.tbox.kttG_snack.f],e:[!!EN('tF').e,!!EN('tG').e],tm:[addDays(todayStr(),1),addDays(todayStr(),2)],m:state.tbox.kttF_read.m};});
 assert.deepEqual(s.T,[['🍪 おやつ・間食 の続き',s.tm[1]],['📖 読書 の続き',s.tm[0]]]);assert.deepEqual(s.f,['carry','carry']);assert.deepEqual(s.e,[true,true]);assert.equal(s.m,25);
 // a record ended in the usual way closes its timer
 await page.evaluate(()=>{const a=EN('tB');mutate(()=>{a.e=nowMin();a.ts=Date.now();});});await settle();
 assert.equal(await page.evaluate(()=>state.tbox.kttB_meal.f),'done');
 // saving the record from its sheet keeps the timer
 s=await page.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));let d='';for(const x in state.entries)if(state.entries[x].tA)d=x;openEntrySheet(d,{key:'tA'});await W(900);document.getElementById('shSave').click();await W(900);const ae=document.activeElement;window.AE=(ae&&ae.tagName||'')+'#'+(ae&&ae.id||'');if(ae&&ae.blur)ae.blur();await W(120);kbxTick();
  const T=kbxList().find(x=>x.id==='kttA_ai');return {ae:window.AE,open:!EN('tA').e,m:T&&T.m,ext:T&&T.ext,rows:document.querySelectorAll('#kbx .kb-row').length,sub:(document.querySelector('#kbx .kb-sub')||{}).textContent||''};});
 console.log('  focus after save:',s.ae);assert.deepEqual([s.open,s.m,s.ext,s.rows],[true,60,5,1]);assert.match(s.sub,/開始 \d\d:\d\d → 終了予定 \d\d:\d\d・設定 1時間・延長 1回（＋5分）・経過 \d+分/);
 await layout('one');await shot('8-one');
 // messages that pop up while a sheet is open stay below the strip
 s=await page.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));let d='';for(const x in state.entries)if(state.entries[x].tA)d=x;openEntrySheet(d,{key:'tA'});await W(700);kbxTick();toast('テスト');undoBar('テスト',()=>{});await W(450);
  const bot=document.getElementById('kbx').getBoundingClientRect().bottom,o={t:document.querySelector('.app>.toast').getBoundingClientRect().top>=bot-1,u:document.getElementById('mgUndo').getBoundingClientRect().top>=bot-1};closeSheet();await W(300);return o;});
 assert.deepEqual(s,{t:true,u:true});
 // typing (keyboard up): every row is one line, and the sheet keeps room
 s=await page.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));let d='';for(const x in state.entries)if(state.entries[x].tA)d=x;openEntrySheet(d,{key:'tA'});await W(900);const ta=document.querySelector('#sheet textarea');ta.focus();await W(200);kbxTick();
  const el=document.getElementById('kbx'),r=el.getBoundingClientRect(),sh=document.getElementById('sheet').getBoundingClientRect();const o={mini:el.querySelectorAll('.kb-mini').length,rows:el.querySelectorAll('.kb-row').length,h:Math.round(r.height),below:sh.top>=r.bottom-1};ta.blur();closeSheet();await W(300);kbxTick();o.back=el.querySelectorAll('.kb-row:not(.kb-mini)').length;return o;});
 assert.deepEqual([s.mini,s.rows,s.below,s.back],[1,1,true,1]);assert.ok(s.h<=52,'one line while typing: '+s.h);
 // the settings page has one entrance
 s=await page.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));openSetPage();await W(300);kbxTick();const b=document.getElementById('kbSet');if(!b)return {has:false};const r=b.getBoundingClientRect(),pb=document.querySelector('#page .page-body').getBoundingClientRect();b.click();await W(200);
  const open=!!document.getElementById('kbCfgL');closeSub();return {has:true,in:r.left>=pb.left-1&&r.right<=pb.right+1&&r.height>=44,open};});
 assert.deepEqual(s,{has:true,in:true,open:true});await shot('9-setpage');
 await page.evaluate(()=>closePage());
 // nothing left when no record is open
 await press('kttA_ai','done');await settle();
 s=await page.evaluate(()=>({on:document.getElementById('kbx').classList.contains('on'),h:getComputedStyle(document.documentElement).getPropertyValue('--kbxh').trim(),cls:document.querySelector('.app').classList.contains('kbx-on'),old:JSON.stringify(state.entries[OLD]),xp:tbXp()}));
 assert.deepEqual([s.on,s.h,s.cls],[false,'0px',false]);assert.equal(s.old,base.old);assert.equal(s.xp,base.xp);
 assert.deepEqual(errors,[]);
 console.log('PASS',name);
 }finally{await browser.close();}
}
(async()=>{
 await run(chromium,'pc',{viewport:{width:1280,height:900}});
 await run(chromium,'phone',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await run(chromium,'narrow-phone',{viewport:{width:360,height:740},isMobile:true,hasTouch:true});
 await run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
})().catch(e=>{console.error(e);process.exitCode=1;});
