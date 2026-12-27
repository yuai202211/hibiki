'use strict';
// Isolated, disposable browser context with synthetic records. No real accounts. MW_FONTS=1 lets the web font load for width checks.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.join(__dirname,'..');
const shots=process.env.JL_SHOTS||'',fonts=process.env.MW_FONTS==='1';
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
  if(fonts&&/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return r.continue();
  return r.abort();
 });
 await page.goto('https://fixture.invalid/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.testReady&&typeof mwStats==='function');
 const base=await page.evaluate(()=>{
  const d=addDays(todayStr(),-3);window.TD=d;
  mutate(()=>{
   state.entries[d]={
    e3000:{s:'08:00',e:'11:30',p:'テスト駅',t:'',acts:[
     {t:'読書',k:'mwait',kx:['read'],s:'08:00',e:'08:20',c:'',m:20},
     {t:'待ち',k:'mwait',s:'09:00',e:'09:10',c:'',m:10},
     {t:'スマホ',k:'spplay',kx:['mwait'],s:'10:00',e:'10:30',c:'',m:30},
     {t:'読書だけ',k:'read',s:'11:00',e:'11:30',c:'',m:30}],ph:[],ts:Date.now(),entryMode:'multi'},
    e3001:{s:'18:00',e:'18:15',p:'テスト停留所',t:'バス待ち',k:'mwait',ph:[],ts:Date.now()},
    e3002:{s:'19:00',e:'19:20',p:'消した記録',t:'',k:'mwait',del:1,ph:[],ts:Date.now()}};
  });
  const k=kindOf('mwait');
  return {lb:k&&k.lb,ic:k&&k.ic,muda:k&&k.muda,listed:kindList().some(x=>x&&x.id==='mwait'),before:JSON.stringify(state.entries[d])};
 });
 assert.deepEqual([base.lb,base.ic,base.muda,base.listed],['移動待機','⏳',false,true],'the kind exists and is not marked as waste');
 const S=await page.evaluate(()=>mwStats({s:TD,e:addDays(TD,1)}));
 assert.deepEqual({total:S.total,count:S.count,avg:S.avg,idle:S.idle,active:S.active,rate:S.rate,by:S.by},
  {total:75,count:4,avg:19,idle:25,active:20,rate:27,by:{read:20,spplay:30}},'each wait is counted once and shared with what was done meanwhile');
 const none=await page.evaluate(()=>mwStats({s:addDays(TD,-9),e:addDays(TD,-8)}));
 assert.equal(none.count,0);assert.equal(none.total,0);
 await page.evaluate(()=>{localStorage.removeItem('hibiki-mwait-range');anaBase=TD;anaUnit='day';renderAnaPage();});
 await page.waitForSelector('#page .mw-sec .mw-g');
 if(fonts)await page.evaluate(()=>Promise.race([document.fonts.load('800 16px "M PLUS Rounded 1c"','待機'),new Promise(r=>setTimeout(r,6000))]));
 const look=()=>page.evaluate(()=>{const sec=document.querySelector('#page .mw-sec'),pb=document.querySelector('#page .page-body'),R=x=>x.getBoundingClientRect(),pr=R(pb);
  if(!sec)return {text:'NO CARD mode='+pageMode+' body='+(pb?pb.children.length:-1),tiles:[],rows:[],out:0,clip:[],first:false,sideways:false};
  sec.scrollIntoView({block:'start'});
  const all=[...sec.querySelectorAll('.mw-t,.mw-r,.mw-p,.mw-p input,.mw-p button,.an-sh')];
  return {text:sec.innerText.replace(/\s+/g,' '),first:pb.querySelector('.an-sec')===sec,
   out:all.filter(x=>R(x).left<pr.left-1||R(x).right>pr.right+1).length,
   clip:all.filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.className||x.tagName),
   tiles:[...sec.querySelectorAll('.mw-t b')].map(x=>x.textContent),rows:[...sec.querySelectorAll('.mw-r')].map(x=>x.innerText.replace(/\s+/g,' ')),
   sideways:pb.scrollWidth>pb.clientWidth+1};});
 let v=await look();
 assert.deepEqual(v.tiles,['1時間15分','4回','19分','27%','25分'],'totals shown '+JSON.stringify(v));
 assert(v.rows.length===2&&/スマホ操作.*活用には数えない.*30分/.test(v.rows[0])&&/読書.*20分/.test(v.rows[1]),'what was done meanwhile '+JSON.stringify(v.rows));
 assert(v.first&&!v.out&&!v.clip.length&&!v.sideways,'the card sits first, inside the page and nothing is cut '+JSON.stringify(v));
 assert(/この画面の期間/.test(v.text));
 if(shots)await page.screenshot({path:path.join(shots,name+'-mw-1-card.png')});
 const setRange=async(s,e)=>{await page.evaluate(({s,e})=>{const a=document.querySelector('#page [data-mw-s]'),b=document.querySelector('#page [data-mw-e]');a.value=s;a.dispatchEvent(new Event('change',{bubbles:true}));const b2=document.querySelector('#page [data-mw-e]');b2.value=e;b2.dispatchEvent(new Event('change',{bubbles:true}));},{s,e});await page.waitForTimeout(200);};
 const far=await page.evaluate(()=>[addDays(TD,-9),addDays(TD,-8)]);
 await setRange(far[0],far[1]);
 v=await look();assert(/指定した期間/.test(v.text)&&/まだ無い/.test(v.text)&&!v.tiles.length&&!v.out&&!v.clip.length,'a chosen period without waits '+JSON.stringify(v));
 const wide=await page.evaluate(()=>[addDays(TD,-9),TD]);
 await setRange(wide[0],wide[1]);
 v=await look();assert.deepEqual(v.tiles,['1時間15分','4回','19分','27%','25分'],'a chosen period that holds the day '+JSON.stringify(v));
 if(shots)await page.screenshot({path:path.join(shots,name+'-mw-2-range.png')});
 await page.evaluate(()=>{anaUnit='week';renderAnaPage(true);});await page.waitForTimeout(150);
 v=await look();assert(/指定した期間/.test(v.text),'the chosen period stays when the page period changes');
 await page.locator('#page [data-mw-x]').click();await page.waitForTimeout(150);
 v=await look();assert(/この画面の期間/.test(v.text)&&await page.locator('#page [data-mw-x]').count()===0,'back to the page period');
 await page.locator('#page [data-mw-as]').click();await page.waitForTimeout(150);
 assert.equal(await page.locator('#page .mw-sec .an-sb').count(),0,'folds like the other sections');
 await page.locator('#page [data-mw-as]').click();await page.waitForTimeout(150);
 assert.equal(await page.locator('#page .mw-sec .an-sb').count(),1);
 assert.equal(await page.evaluate(()=>JSON.stringify(state.entries[TD])),base.before,'records are never changed by the card');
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
