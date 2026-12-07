'use strict';
// Isolated, disposable browser context. No external requests or real accounts.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {webkit}=require('playwright');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(process.argv[2]||path.join(root,'index.html'),'utf8')
 .replace('boot().then(()=>cloudBoot())','boot().then(()=>{localOnly=true;window.testReady=true})');
(async()=>{
 const browser=await webkit.launch({headless:true});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ja-JP',serviceWorkers:'block'});
 page.setDefaultTimeout(5000);
 page.on('pageerror',e=>console.log('page error',e.message.slice(0,110)));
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
 await page.evaluate(()=>{topView='diary';ui.tab='di';ui.date=todayStr();render();openEntrySheet(ui.date,{wr:true,hour:10});});
 for(const [mode,selector,text] of [['1','#o1t','漢字'],['2','#acRows .ac-t','日本語']]){
  await page.evaluate(m=>document.querySelector('[data-cn="'+m+'"]').click(),mode);
  const field=page.locator(selector).first();
  await field.tap();
  const result=await field.evaluate(async(el,text)=>{
   const active=()=>el===document.activeElement&&el.isConnected&&el.offsetHeight>0;
   if(!active())return {focus:document.activeElement.id,inline:false};
   const emit=(type,data)=>el.dispatchEvent(new CompositionEvent(type,{bubbles:true,data}));
   const input=(value,ime)=>{el.value=value;el.dispatchEvent(new InputEvent('input',{bubbles:true,data:value,isComposing:ime,inputType:ime?'insertCompositionText':'insertText'}));};
   emit('compositionstart','');input('か',true);emit('compositionupdate','かんじ');input('かんじ',true);
   const mirror=document.querySelector('.ac-t').value;
   renderSoon();window.visualViewport.dispatchEvent(new Event('resize'));
   await new Promise(r=>setTimeout(r,900));
   const intact=active()&&el.value==='かんじ';
   input(text,true);emit('compositionend',text);input(text,false);
   const draft=sheetSt.mkDraft();
   return {inline:active(),intact,mirror,saved:draft?.e.acts?.[0]?.t,proxy:!!document.querySelector('#cmBar.open')};
  },text);
  console.log(mode,result);
  assert(result.inline&&result.intact&&!result.proxy);assert.equal(result.saved,text);
  if(mode==='1')assert.notEqual(result.mirror,'かんじ');
 }
 await page.evaluate(()=>{$('shPlace').value='テスト';$('shSave').click();});
 const saved=await page.evaluate(()=>Object.values(state.entries[todayStr()]||{}).some(e=>e.acts?.some(a=>a.t==='日本語')));
 assert(saved,'save failed');
 console.log('PASS WebKit: touch, native focus, IME events, background refresh, draft and save');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
