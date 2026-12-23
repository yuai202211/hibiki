'use strict';
// Isolated, disposable browser context with synthetic records. No external requests or real accounts.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.join(__dirname,'..');
const shots=process.env.JL_SHOTS||'';
const html=fs.readFileSync(process.argv[2]||path.join(root,'index.html'),'utf8')
 .replace('boot().then(()=>cloudBoot())','boot().then(()=>{localOnly=true;window.testReady=true})');
async function run(engine,name,opts){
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
  const d=addDays(todayStr(),-3);window.TD=d;
  mutate(()=>{
   state.entries[d]=state.entries[d]||{};
   state.entries[d].e3000={s:'23:30',e:'00:40',ed:1,p:'テスト作業場',t:'',acts:[{t:'テスト作業1',s:'23:30',e:'23:55',c:'メモ1'},{t:'テスト作業2',s:'23:55',e:'',c:'メモ2'}],ph:[],ts:Date.now(),entryMode:'multi'};
  });
  topView='diary';ui.tab='di';ui.date=d;render();
 });
 const open=async()=>{await page.evaluate(()=>{openEntrySheet(TD,{key:'e3000'});});await page.waitForTimeout(900);};
 const row=i=>page.locator('#sheet #acRows .actrow').nth(i);
 const setEnd=async(i,v)=>{await row(i).locator('.ac-e').fill(v);await row(i).locator('.ac-e').evaluate(el=>{el.dispatchEvent(new Event('change',{bubbles:true}));el.blur();});await page.waitForTimeout(450);};
 const look=i=>page.evaluate(i=>{const r=document.querySelectorAll('#sheet #acRows .actrow')[i],sel=r.querySelector('.ac-ed'),e=r.querySelector('.ac-e'),sr=sel.getBoundingClientRect(),er=e.getBoundingClientRect(),sh=document.getElementById('sheet').getBoundingClientRect();
  return {inW:Math.round(Math.min(er.width,r.querySelector('.ac-s').getBoundingClientRect().width)),dBelow:(()=>{const d=r.querySelector('.ac-d');return !d.offsetHeight||d.getBoundingClientRect().top>=er.bottom-2;})(),v:sel.value,hand:r.dataset.ed||'',text:sel.options[sel.selectedIndex].textContent,d:r.querySelector('.ac-d').textContent,sameLine:Math.abs((sr.top+sr.height/2)-(er.top+er.height/2))<=6,rightOfEnd:sr.left>=er.right,inside:sr.right<=sh.right-4,h:Math.round(sr.height),w:Math.round(sr.width),shown:sel.offsetHeight>0};},i);
 const save=async()=>{await page.evaluate(()=>{const b=[...document.querySelectorAll('#sheet>.sh-btns.main button')].find(x=>/記/.test(x.textContent)&&/録/.test(x.textContent));b.click();});await page.waitForTimeout(900);};
 const act=i=>page.evaluate(i=>{const a=state.entries[TD].e3000.acts[i];return {s:a.s,e:a.e,m:a.m,ed:a.ed===undefined?null:a.ed,t:a.t};},i);
 await open();
 await page.waitForSelector('#sheet #acRows .actrow .ac-ed');
 assert.equal(await page.locator('#sheet #acRows .actrow').count(),2,'two groups');
 let a=await look(0);
 assert(a.shown&&a.v==='0'&&a.text==='当日'&&a.sameLine&&a.rightOfEnd&&a.inside&&a.h>=36,'same-day group: switch sits right of the end time '+JSON.stringify(a));
 a=await look(1);assert(a.shown&&a.v==='0','no end time yet: same day '+JSON.stringify(a));
 // end earlier than start: next day by itself
 await setEnd(1,'00:29');
 a=await look(1);assert(a.v==='1'&&a.text==='翌日'&&/34分/.test(a.d)&&a.sameLine&&a.inside,'end before start becomes next day '+JSON.stringify(a));
 assert(a.inW>=(page.viewportSize().width>=390?104:90)&&a.dBelow,'time fields keep their width and the length sits on its own line '+JSON.stringify(a));
 if(shots){await row(1).evaluate(r=>r.querySelector('.ac-ed').scrollIntoView({block:'center'}));await page.waitForTimeout(200);await page.screenshot({path:path.join(shots,name+'-gd-1-next-day.png')});}
 // it cannot be forced back to the same day
 await row(1).locator('.ac-ed').selectOption('0');await page.waitForTimeout(300);
 a=await look(1);assert(a.v==='1','stays next day while the end is before the start '+JSON.stringify(a));
 await save();
 assert(!(await page.evaluate(()=>document.getElementById('ovl').classList.contains('open'))),'saved and closed');
 let s=await act(1);assert.deepEqual(s,{s:'23:55',e:'00:29',m:34,ed:null,t:'テスト作業2'},'saved as before: wraps by itself, nothing extra stored '+JSON.stringify(s));
 await open();
 a=await look(1);assert(a.v==='1'&&/34分/.test(a.d),'reopened: still shown as next day '+JSON.stringify(a));
 // end after start: same day again, and next day by hand means a full day more
 await setEnd(1,'23:58');
 a=await look(1);assert(a.v==='0'&&/3分/.test(a.d)&&!/時間/.test(a.d),'end after start is the same day '+JSON.stringify(a));
 await row(1).locator('.ac-ed').selectOption('1');await page.waitForTimeout(300);
 a=await look(1);assert(a.v==='1'&&a.hand==='1'&&/24時間3分/.test(a.d),'next day by hand '+JSON.stringify(a));
 if(shots){await row(1).evaluate(r=>r.querySelector('.ac-ed').scrollIntoView({block:'center'}));await page.waitForTimeout(200);await page.screenshot({path:path.join(shots,name+'-gd-2-by-hand.png')});}
 await save();
 s=await act(1);assert(s.ed===1&&s.m===1443&&s.e==='23:58','by hand is stored '+JSON.stringify(s));
 await open();
 a=await look(1);assert(a.v==='1'&&a.hand==='1'&&/24時間3分/.test(a.d),'reopened: by hand is kept '+JSON.stringify(a));
 await row(1).locator('.ac-ed').selectOption('0');await page.waitForTimeout(300);
 a=await look(1);assert(a.v==='0'&&/3分/.test(a.d)&&!/時間/.test(a.d),'back to the same day by hand '+JSON.stringify(a));
 await save();
 s=await act(1);assert(s.ed===null&&s.m===3,'same day again: nothing extra stored '+JSON.stringify(s));
 const first=await act(0);assert(first.s==='23:30'&&first.e==='23:55'&&first.m===25&&first.ed===null,'the other group is untouched '+JSON.stringify(first));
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
