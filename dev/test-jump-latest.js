'use strict';
// Isolated, disposable browser context with synthetic records. No external requests or real accounts.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.join(__dirname,'..');
const shots=process.env.JL_SHOTS||'';
const html=fs.readFileSync(process.argv[2]||path.join(root,'index.html'),'utf8')
 .replace('boot().then(()=>cloudBoot())','boot().then(()=>{localOnly=true;window.testReady=true})');
async function run(engine,name,opts){
 // Falls back to the installed Chrome when the bundled browser build is missing.
 let browser;
 try{browser=await engine.launch({headless:true});}
 catch(e){if(engine!==chromium)return console.log('SKIP',name,'(browser build not installed)');browser=await chromium.launch({headless:true,channel:'chrome'});}
 try{
 const page=await browser.newPage(Object.assign({locale:'ja-JP',serviceWorkers:'block'},opts));
 page.setDefaultTimeout(8000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message.slice(0,140)));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(u.origin==='https://fixture.invalid'){
   if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:html});
   if(/^\/(dev\/[a-z-]+\.js|todo-flow\.css)$/.test(u.pathname))return r.fulfill({path:path.join(root,u.pathname)});
  }
  return r.abort();
 });
 await page.goto('https://fixture.invalid/');
 await page.waitForFunction(()=>window.testReady);
 await page.evaluate(()=>{
  const d=todayStr(),pad=n=>String(n).padStart(2,'0'),hm=m=>pad(Math.floor(m/60))+':'+pad(m%60);
  mutate(()=>{
   state.entries[d]=state.entries[d]||{};
   for(let i=0;i<14;i++)state.entries[d]['e'+(1000+i)]={s:hm(360+i*25),e:hm(360+i*25+25),p:'テスト場所'+i,t:'テスト記録'+i,ph:[],ts:Date.now()+i,entryMode:'one'};
   const acts=[];for(let i=0;i<12;i++)acts.push({t:'テスト作業'+(i+1),s:hm(720+i*30),e:i<11?hm(750+i*30):'',c:'メモ'+(i+1)});
   state.entries[d].e2000={s:'12:00',p:'テスト作業場',t:'',acts,ph:[],ts:Date.now()+50,entryMode:'multi'};
  });
  topView='diary';ui.tab='di';ui.date=d;render();
 });
 await page.waitForSelector('#jlBtn');
 await page.waitForTimeout(900);
 const box=()=>page.evaluate(()=>{const b=document.getElementById('jlBtn'),r=b.getBoundingClientRect(),a=b.parentNode.getBoundingClientRect();
  const lows=['nowBar','mvp','nav'].map(id=>document.getElementById(id)).filter(x=>x&&x.offsetHeight>0).map(x=>x.getBoundingClientRect().top);
  const foot=document.querySelector('#sheet>.sh-btns.main');
  return {show:getComputedStyle(b).display!=='none',sheet:b.classList.contains('jl-sheet'),text:b.textContent,w:Math.round(r.width),h:Math.round(r.height),
   inApp:r.left>=a.left&&r.right<=a.right&&r.top>=a.top&&r.bottom<=a.bottom,gapRight:Math.round(a.right-r.right),
   overBars:lows.length?Math.round(Math.min(...lows)-r.bottom):null,overFoot:foot&&foot.offsetHeight?Math.round(foot.getBoundingClientRect().top-r.bottom):null};});
 // 1) the diary list
 let b=await box();
 assert(b.show&&!b.sheet&&b.inApp,'list: button visible inside the app '+JSON.stringify(b));
 assert.equal(b.text,'🚀最新');assert(b.h>=44,'tap height');assert(b.overBars>=0,'list: clear of the bottom bars '+JSON.stringify(b));
 const pair=()=>page.evaluate(()=>{const f=document.getElementById('jfBtn'),l=document.getElementById('jlBtn'),fr=f.getBoundingClientRect(),lr=l.getBoundingClientRect(),a=f.parentNode.getBoundingClientRect();
  return {show:getComputedStyle(f).display!=='none',text:f.textContent,h:Math.round(fr.height),gap:Math.round(lr.top-fr.bottom),sameRight:Math.abs(fr.right-lr.right)<=1,inApp:fr.left>=a.left&&fr.top>=a.top,sheet:f.classList.contains('jl-sheet')};});
 let f=await pair();
 assert(f.show&&f.inApp&&!f.sheet,'list: first button visible '+JSON.stringify(f));
 assert.equal(f.text,'🐣はじめ');assert(f.h>=44&&f.gap>=4&&f.gap<=16&&f.sameRight,'list: first button sits right above the newest button '+JSON.stringify(f));
 await page.evaluate(()=>{$('scr').scrollTop=0;});
 if(shots)await page.screenshot({path:path.join(shots,name+'-1-list-top.png')});
 await page.locator('#jlBtn').click();
 await page.waitForTimeout(700);
 const listJump=await page.evaluate(()=>{const a=[...document.querySelectorAll('#pane .hour.filled[data-k]')],el=a.find(x=>x.dataset.k==='e2000'),r=el.getBoundingClientRect(),s=$('scr').getBoundingClientRect();
  return {top:$('scr').scrollTop,bottomIn:Math.round(s.bottom-r.bottom),clearOfButton:Math.round(document.getElementById('jlBtn').getBoundingClientRect().top-r.bottom),date:ui.date===todayStr()};});
 assert(listJump.top>0&&listJump.bottomIn>=0&&listJump.clearOfButton>=0&&listJump.date,'list: newest record is on screen '+JSON.stringify(listJump));
 const clearOfFirst=await page.evaluate(()=>{const el=[...document.querySelectorAll('#pane .hour.filled[data-k]')].find(x=>x.dataset.k==='e2000');return Math.round(document.getElementById('jfBtn').getBoundingClientRect().top-el.getBoundingClientRect().bottom);});
 assert(clearOfFirst>=0,'list: newest record is clear of both buttons '+clearOfFirst);
 if(shots)await page.screenshot({path:path.join(shots,name+'-2-list-jumped.png')});
 // the first button: back to the first record of the day, fully visible
 const keep=await page.evaluate(()=>JSON.stringify(state.entries[todayStr()]));
 await page.locator('#jfBtn').click();
 await page.waitForTimeout(500);
 const listFirst=await page.evaluate(()=>{const el=[...document.querySelectorAll('#pane .hour.filled[data-k]')].find(x=>x.dataset.k==='e1000'),r=el.getBoundingClientRect(),s=$('scr').getBoundingClientRect();
  const at=document.elementFromPoint(r.left+r.width/2,r.top+4);
  return {fromTop:Math.round(r.top-s.top),seen:!!at&&el.contains(at),marked:el.classList.contains('jl-hit'),date:ui.date===todayStr()};});
 assert(listFirst.fromTop>=0&&listFirst.fromTop<260&&listFirst.seen&&listFirst.marked&&listFirst.date,'list: first record is at the top and not covered '+JSON.stringify(listFirst));
 assert.equal(await page.evaluate(()=>JSON.stringify(state.entries[todayStr()])),keep,'first button writes nothing');
 if(shots)await page.screenshot({path:path.join(shots,name+'-2a-list-first.png')});
 // another day returns to today
 await page.evaluate(()=>{ui.date=addDays(todayStr(),-3);render();});
 await page.waitForTimeout(700);
 await page.locator('#jlBtn').click();await page.waitForTimeout(500);
 assert(await page.evaluate(()=>ui.date===todayStr()),'list: other day returns to today');
 // 2) the open record with many groups
 await page.evaluate(()=>{openEntrySheet(todayStr(),{key:'e2000'});});
 await page.waitForTimeout(900);
 const rows=await page.evaluate(()=>document.querySelectorAll('#sheet #acRows .actrow').length);
 assert.equal(rows,12,'sheet: twelve groups');
 b=await box();
 assert(b.show&&b.sheet&&b.inApp,'sheet: button visible '+JSON.stringify(b));assert(b.overFoot>=0,'sheet: clear of the save bar '+JSON.stringify(b));
 await page.evaluate(()=>{$('sheet').scrollTop=0;});
 if(shots)await page.screenshot({path:path.join(shots,name+'-3-sheet-top.png')});
 await page.locator('#jlBtn').click();
 await page.waitForTimeout(500);
 const sheetJump=await page.evaluate(()=>{const r=[...document.querySelectorAll('#sheet #acRows .actrow')],last=r[r.length-1].getBoundingClientRect(),s=$('sheet').getBoundingClientRect(),f=document.querySelector('#sheet>.sh-btns.main').getBoundingClientRect();
  return {scroll:Math.round($('sheet').scrollTop),fromTop:Math.round(last.top-s.top),aboveFoot:Math.round(f.top-last.top),open:$('ovl').classList.contains('open'),label:r[r.length-1].textContent.includes('12組目')};});
 assert(sheetJump.open&&sheetJump.scroll>0&&sheetJump.fromTop>=0&&sheetJump.aboveFoot>80&&sheetJump.label,'sheet: last group is on screen '+JSON.stringify(sheetJump));
 if(shots)await page.screenshot({path:path.join(shots,name+'-4-sheet-jumped.png')});
 // second press: on to the add-row button, without pressing it
 await page.locator('#jlBtn').click();
 await page.waitForTimeout(500);
 const second=await page.evaluate(()=>{const add=$('acAdd').getBoundingClientRect(),s=$('sheet').getBoundingClientRect(),btn=document.getElementById('jlBtn').getBoundingClientRect(),up=document.getElementById('jfBtn').getBoundingClientRect(),f=document.querySelector('#sheet>.sh-btns.main').getBoundingClientRect();
  const under=[...document.querySelectorAll('#sheet>*:not(.sh-btns):not(#jlPadSheet), #sheet #acChips, #sheet #frAdd2')].filter(x=>x.offsetHeight>0).map(x=>x.getBoundingClientRect()).filter(r=>r.bottom>up.top&&r.top<btn.bottom&&r.right>Math.min(btn.left,up.left)).length;
  return {rows:document.querySelectorAll('#sheet #acRows .actrow').length,addTop:Math.round(add.top-s.top),clearOfButton:Math.round(up.top-add.bottom),aboveFoot:Math.round(f.top-add.bottom),under,marked:$('acAdd').classList.contains('jl-hit')};});
 assert(second.rows===12&&second.addTop>=0&&second.clearOfButton>=0&&second.aboveFoot>0&&second.under===0&&second.marked,'sheet: second press shows the add-row button '+JSON.stringify(second));
 if(shots)await page.screenshot({path:path.join(shots,name+'-4a-sheet-second-press.png')});
 await page.locator('#jlBtn').click();
 await page.waitForTimeout(500);
 f=await pair();
 assert(f.show&&f.sheet&&f.gap>=4&&f.sameRight,'sheet: first button above the newest button '+JSON.stringify(f));
 await page.locator('#jfBtn').click();
 await page.waitForTimeout(500);
 const sheetFirst=await page.evaluate(()=>{const r=[...document.querySelectorAll('#sheet #acRows .actrow')];return {fromTop:Math.round(r[0].getBoundingClientRect().top-$('sheet').getBoundingClientRect().top),rows:r.length,open:$('ovl').classList.contains('open'),label:r[0].textContent.includes('1組目')};});
 assert(sheetFirst.fromTop===8&&sheetFirst.rows===12&&sheetFirst.open,'sheet: first button returns to the first group '+JSON.stringify(sheetFirst));
 if(shots)await page.screenshot({path:path.join(shots,name+'-4c-sheet-first.png')});
 await page.locator('#jlBtn').click();
 await page.waitForTimeout(500);
 const third=await page.evaluate(()=>{const r=[...document.querySelectorAll('#sheet #acRows .actrow')];return Math.round(r[r.length-1].getBoundingClientRect().top-$('sheet').getBoundingClientRect().top);});
 assert.equal(third,8,'sheet: third press returns to the newest group');
 const sheetEnd=await page.evaluate(()=>{const sh=$('sheet');sh.scrollTop=sh.scrollHeight;const p=document.getElementById('jlPadSheet'),prev=p&&p.previousElementSibling;
  return {pad:!!p,clear:prev?Math.round(document.getElementById('jfBtn').getBoundingClientRect().top-prev.getBoundingClientRect().bottom):null};});
 assert(sheetEnd.pad&&sheetEnd.clear>=0,'sheet: nothing stays under the button at the end '+JSON.stringify(sheetEnd));
 if(shots)await page.screenshot({path:path.join(shots,name+'-4b-sheet-end.png')});
 // 3) keyboard up: stay out of the way
 const kb=await page.evaluate(async()=>{const real=window.visualViewport;
  Object.defineProperty(window,'visualViewport',{configurable:true,get:()=>({height:innerHeight-336,offsetTop:0,width:innerWidth,addEventListener(){},removeEventListener(){}})});
  await new Promise(r=>setTimeout(r,900));const hidden=getComputedStyle(document.getElementById('jlBtn')).display==='none'&&getComputedStyle(document.getElementById('jfBtn')).display==='none';
  delete window.visualViewport;await new Promise(r=>setTimeout(r,900));
  return {hidden,back:getComputedStyle(document.getElementById('jlBtn')).display!=='none'&&getComputedStyle(document.getElementById('jfBtn')).display!=='none'};});
 assert(kb.hidden&&kb.back,'keyboard: hidden while typing, back afterwards '+JSON.stringify(kb));
 // 4) nothing was written by jumping
 const before=await page.evaluate(()=>JSON.stringify(state.entries[todayStr()]));
 await page.locator('#jlBtn').click();await page.waitForTimeout(300);
 assert.equal(await page.evaluate(()=>JSON.stringify(state.entries[todayStr()])),before,'jump writes nothing');
 // 5) a record with one group, and other screens: no button
 await page.evaluate(()=>{closeSheet();});await page.waitForTimeout(500);
 await page.evaluate(()=>{openEntrySheet(todayStr(),{key:'e1003'});});await page.waitForTimeout(900);
 assert(!(await box()).show&&!(await pair()).show,'sheet with one group: no button');
 await page.evaluate(()=>{closeSheet();});await page.waitForTimeout(500);
 const why=await page.evaluate(()=>({kbfit:$('app').classList.contains('kbfit'),kb:document.body.classList.contains('kb'),ovl:$('ovl').classList.contains('open'),ovl2:$('ovl2').classList.contains('open'),page:$('page').offsetHeight,flash:$('flash').offsetHeight,viewer:$('viewer').offsetHeight,topView,scr:$('scr').offsetHeight,vv:window.visualViewport?innerHeight-window.visualViewport.height:null,active:document.activeElement&&document.activeElement.tagName}));
 assert((await box()).show,'back on the list '+JSON.stringify(why));
 await page.evaluate(()=>{$('navTodo').click();});await page.waitForTimeout(900);
 const other=await box();
 if(shots)await page.screenshot({path:path.join(shots,name+'-5-other-screen.png')});
 assert(!other.show&&!(await pair()).show,'other screen: no button '+JSON.stringify(other));
 assert.deepEqual(errors,[]);
 console.log('PASS',name,JSON.stringify({list:listJump,first:listFirst,sheet:sheetJump,sheetFirst,second,keyboard:kb}));
 }finally{await browser.close();}
}
(async()=>{
 await run(chromium,'pc',{viewport:{width:1280,height:900}});
 await run(chromium,'phone',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
})().catch(e=>{console.error(e);process.exitCode=1;});
