'use strict';
// Time boxing numbers (stage 3). Isolated, disposable browser context with synthetic records and a pinned clock. No real accounts.
// AT_ROOT / AT_STAGE let the parts be tested before they are placed in the repository. AT_FONTS=1 loads the web font for width checks.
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
 const setDate=async(sel,v)=>{await page.evaluate(({sel,v})=>{const a=document.querySelector(sel);a.value=v;a.dispatchEvent(new Event('change',{bubbles:true}));},{sel,v});};   // typed dates differ per engine; the handler is what is under test
 const shot=async n=>{if(shots)await page.screenshot({path:path.join(shots,name+'-ts-'+n+'.png')});};
 let base=new Date('2026-12-28T15:00:00+09:00').getTime(),off=0;
 const bump=async()=>{off+=1000;await page.clock.setFixedTime(new Date(base+off));};
 await page.clock.setFixedTime(new Date(base));
 await page.goto('https://fixture.invalid/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.testReady&&typeof kbxCfg==='function'&&typeof kbsText==='function'&&typeof renderAnaPage==='function');
 if(fonts)await page.evaluate(()=>Promise.race([document.fonts.load('800 14px "M PLUS Rounded 1c"','残り時間'),new Promise(r=>setTimeout(r,6000))]));
 // synthetic records: this week (from Monday 12/28) and the week before
 await page.evaluate(()=>{
  const ms=(d,t)=>new Date(d+'T'+t+':00+09:00').getTime(),T='2026-12-28',Y='2026-12-27',D26='2026-12-26',D25='2026-12-25';
  const E={},put=(d,key,o)=>{(E[d]=E[d]||{})[key]=Object.assign({p:'ひみつの場所',t:'ひみつの本文',ph:[],ts:1},o);};
  put(T,'a1',{k:'ai',s:'10:00',e:'10:50'});put(T,'a2',{k:'meal',s:'12:00',e:'12:20'});put(T,'a3',{k:'read',s:'13:00',e:'13:10'});
  put(T,'a4',{k:'ai',s:'14:30'});put(T,'a5',{k:'rest',s:'09:00',e:'09:15'});put(T,'s1',{k:'sleep',s:'02:30',e:'08:30'});
  put(Y,'b1',{k:'ai',s:'22:00',e:'01:30',ed:1});put(Y,'b2',{k:'aibiz',s:'20:00',e:'21:00'});
  put(D26,'c1',{k:'ai',s:'10:00',e:'10:20'});put(D26,'c2',{k:'nap',s:'15:00',e:'15:30'});put(D26,'c3',{k:'dreambook',s:'08:00',e:'08:10'});
  put(D26,'c4',{k:'ai',s:'10:30',noT:1});put(D26,'c5',{k:'ai',s:'01:00',e:'15:00'});put(D26,'c6',{k:'work',s:'16:00',e:'17:00',acts:[{k:'ai',s:'16:00',e:'16:40'}]});
  put(D25,'d1',{k:'video',s:'01:30',e:'03:00'});
  const B={},kt=(d,key,k,o)=>{B['kt'+key+'_'+k]=Object.assign({st:'kt',dd:d,rk:key,k,x:[],ts:1},o);};
  kt(T,'a1','ai',{m:30,x:[[10,'見積もり不足',1],[10,'AIの過集中',2]],f:'done',ft:ms(T,'10:50')});
  kt(T,'a2','meal',{m:30,f:'done',ft:ms(T,'12:20')});kt(T,'a3','read',{m:30,f:'stop',ft:ms(T,'13:10')});
  kt(T,'a4','ai',{m:30,w:['go','AIの過集中',3]});kt(T,'a5','rest',{m:0,f:'done',ft:ms(T,'09:15')});
  kt(Y,'b1','ai',{m:60,f:'done',ft:ms(T,'01:30'),w:['idea','',4]});B['kn'+T]={st:'kn',dd:T,pc:1,ts:1};B['kn'+Y]={st:'kn',dd:Y,pc:0,ts:1};kt(Y,'b2','aibiz',{m:60,f:'carry',ft:ms(Y,'21:00')});
  mutate(()=>{Object.assign(state.entries,E);state.tbox=Object.assign({},state.tbox||{},B);state.kbx={off:1,ts:Date.now()};});
  window.SNAP=()=>JSON.stringify(state.entries);window.S0=SNAP();
 });
 // 1) the numbers themselves
 const W={s:'2026-12-28',e:'2027-01-04'},P={s:'2026-12-21',e:'2026-12-28'};
 let s=await page.evaluate(r=>{const A=kbsStats(r),T=A.T,pk=o=>[o.n,o.plan,o.act,o.ov,o.ovm,o.ext,o.stop,o.carry];
  return {t:[T.use,T.n,T.run,T.none,T.odd,T.plan,T.act,T.inT,T.ov,T.ovm,T.ext,T.extm,T.stop,T.carry],why:T.why,ai:pk(T.by.ai),meal:pk(T.by.meal),read:pk(T.by.read),keys:Object.keys(T.by).sort(),
   p:[A.P.use,A.P.n,A.P.plan,A.P.act,A.P.ov,A.P.ovm,A.P.carry],l:[A.L.days,A.L.rec,A.L.bedN,A.L.bedOk,A.L.wakeN,A.L.wakeOk,A.L.slpOk,A.L.short,A.L.ai]};},W);
 assert.deepEqual(s,{t:[5,3,1,1,0,90,80,2,1,20,2,20,1,0],why:{'見積もり不足':1,'AIの過集中':1},ai:[1,30,50,1,20,2,0,0],meal:[1,30,20,0,0,0,0,0],read:[1,30,10,0,0,0,1,0],keys:['ai','meal','read'],
  p:[2,2,120,270,1,150,1],l:[1,1,1,0,1,1,0,1,0]});
 s=await page.evaluate(r=>{const A=kbsStats(r),h=A.H.ai;return {ai:[h.n,h.sum,h.avg,h.med,h.min,h.max,h.std,h.over,h.open,h.unk,h.odd],night:[A.L.ai,A.L.aiN],late:A.L.late,nap:[A.H.nap.n,A.H.nap.sum],book:[A.H.dreambook.n,A.H.dreambook.sum]};},P);
 assert.deepEqual(s,{ai:[3,270,90,40,20,210,30,2,0,1,1],night:[120,1],late:{video:60},nap:[1,30],book:[1,10]});
 s=await page.evaluate(()=>{const t=todayStr(),h=kbsHist('ai',{s:addDays(t,-29),e:addDays(t,1)});return [h.n,h.sum,h.avg,h.med,h.min,h.max,h.over,h.open,h.unk,h.odd];});
 assert.deepEqual(s,[4,320,80,45,20,210,3,1,1,1]);
 // 2) the text for meetings: items and numbers only
 const txt=await page.evaluate(r=>kbsText(r),W);
 for(const line of ['【HIBIKI タイムボクシング集計】2026-12-28 〜 2027-01-03（7日間）','タイマー使用：5回（集計の対象 3・進行中 1・計らない 1・12時間超 0）','当初の予定：1時間30分／実績：1時間20分／差：−10分',
  '時間内の完了率：67%（2/3）／超過率：33%（1/3）／累計超過：20分','延長：2回（合計 20分）／中断：1回／繰り越し：0回','超過率：50% → 33%（改善）／累計超過：2時間30分 → 20分／延長：0回 → 2回',
  '確保できた時間（前の期間の累計超過 − 今の期間の累計超過）：＋2時間10分','夜の知らせへの答え：理由を付けて続ける 1回（続けた理由：AIの過集中 1回）','PCを充電しながら使わない（22時の確認）：守った 1日・使った 0日','夜のAI（作業終了 23:30 〜 起床）：0分（0回）／延長の理由「AIの過集中」：1回','大きくずれている行動はなし','就寝目標 02:00：0/1日（0%）／起床目標 09:00：1/1日（100%）','目標の睡眠 7時間：0/1日（0%）・平均 6時間・6時間以下 1日'])
  assert.ok(txt.includes(line),'text has: '+line+'\n'+txt);
 assert.ok(/・[^\n]*AI[^\n]*：1回・予定 30分・実績 50分・超過 1回（＋20分）・延長 2回・前の期間より同じ/.test(txt),txt);
 assert.ok(!/ひみつ/.test(txt),'no diary text or place in the copy');
 // 3) the card on the analysis page
 await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.CP=t;return Promise.resolve();}},configurable:true});anaUnit='week';anaBase=todayStr();openAnaPage();});
 await page.waitForSelector('.kbs-sec.open .kbs-g');
 const layout=async(sel,tag)=>{const g=await page.evaluate(sel=>{const C=document.querySelector(sel),cr=C.getBoundingClientRect(),bad=[];
   C.querySelectorAll('.kbs-t,.kbs-r,.kbs-b,.kbs-b em,.kbs-n,.kbs-e,.kbs-cp,.kbs-p,.kbs-p input,.kbs-ch button,.kbs-ad button,.kb-hs,.kbs-t b,.kbs-t small,.kbs-r .n,.kbs-r .h,button.savebtn').forEach(x=>{const r=x.getBoundingClientRect();if(!r.width)return;
    if(r.left<cr.left-0.5||r.right>cr.right+0.5)bad.push('out:'+x.className+':'+x.textContent.slice(0,10));if(x.scrollWidth>x.clientWidth+1)bad.push('clip:'+x.className+':'+x.textContent.slice(0,10));});
   const ts=[...C.querySelectorAll('.kbs-t,.kbs-ad button,.kbs-ch button')].map(x=>x.getBoundingClientRect()).filter(r=>r.width);ts.forEach((a,i)=>ts.forEach((b,j)=>{if(i<j&&a.left<b.right-0.5&&b.left<a.right-0.5&&a.top<b.bottom-0.5&&b.top<a.bottom-0.5)bad.push('overlap');}));
   return {bad,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth};},sel);
  assert.deepEqual(g.bad,[],tag+' layout');assert.ok(g.sw<=g.cw+1,tag+' no sideways scroll');};
 s=await page.evaluate(()=>{const c=document.querySelector('.kbs-sec'),t=[...c.querySelectorAll('.kbs-g')].map(g=>[...g.querySelectorAll('.kbs-t')].map(x=>x.querySelector('small').textContent+'='+x.querySelector('b').textContent));
  return {now:c.querySelector('.kbs-now').textContent,base:t[0],cmp:t[1],life:t[2].slice(0,4),rows:[...c.querySelectorAll('[data-kbk]')].map(r=>r.dataset.kbk+'|'+r.querySelector('.h').textContent),why:[...c.querySelectorAll('.kbs-r:not([data-kbk]):not([data-kbans]) .a')].slice(0,2).map(x=>x.textContent)};});
 assert.match(s.now,/12\/28 – 1\/3（この画面の期間）/);
 assert.deepEqual(s.base,['⏱ タイマー使用=5回','🎯 当初の予定=1時間30分','⌛ 実績=1時間20分','± 予定との差=−10分','✅ 時間内の完了率=67%','⚠ 超過率=33%','➕ 累計超過=20分','＋ 延長=2回','⏸ 中断=1回','📅 繰り越し=0回']);
 assert.deepEqual(s.cmp,['⚠ 超過率=50% → 33%','➕ 累計超過=2時間30分 → 20分','🕊 確保できた時間=＋2時間10分']);
 assert.deepEqual(s.life,['🛏 就寝目標 02:00 の達成=0%（0/1日）','🌞 起床目標 09:00 の達成=100%（1/1日）','😴 目標の睡眠 7時間 の達成=0%（0/1日）','😵 6時間以下の日=1日']);
 assert.deepEqual(s.rows,['ai|超過 ＋20分','meal|時間内','read|時間内']);
 assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.kbs-sec [data-kbans]')].map(r=>r.dataset.kbans+'|'+r.querySelector('.h').textContent+'|'+((r.querySelector('small')||{}).textContent||''))),['go|1回|AIの過集中 1回','pc|守った 1日・使った 0日|']);assert.deepEqual(s.why.sort(),['AIの過集中1回','見積もり不足1回']);
 await layout('.kbs-sec','card');await shot('1-card');
 await page.evaluate(()=>document.querySelector('[data-kbk]').scrollIntoView({block:'start'}));await shot('1b-rows');
 await page.evaluate(()=>document.querySelector('[data-kbs-cp]').scrollIntoView({block:'center'}));await shot('2-card-low');
 await page.click('[data-kbs-cp]');assert.equal(await page.evaluate(()=>window.CP),txt,'the copy button copies the same text');
 if(shots)await page.waitForTimeout(2800);   // let the toast leave before the next pictures
 // a period of one's own, and back
 await setDate('[data-kbs-s]','2026-12-21');await setDate('[data-kbs-e]','2026-12-27');await page.waitForSelector('[data-kbs-x]');
 s=await page.evaluate(()=>{const c=document.querySelector('.kbs-sec');return [c.querySelector('.kbs-now').textContent,c.querySelector('.kbs-t b').textContent,[...c.querySelectorAll('.kbs-h')].some(h=>/就寝目標 02:00 のあとまで続いた行動/.test(h.textContent))];});
 assert.deepEqual(s,['📆 2026年 12/21 〜 12/27（指定した期間）','2回',true]);
 await layout('.kbs-sec','card-custom');
 await page.click('[data-kbs-x]');assert.match(await page.evaluate(()=>document.querySelector('.kbs-sec .kbs-now').textContent),/この画面の期間/);
 // folding the card is remembered by the page's own setting
 await page.click('[data-kbs-as]');assert.equal(await page.evaluate(()=>!!document.querySelector('.kbs-sec .an-sb')),false);await page.click('[data-kbs-as]');await page.waitForSelector('.kbs-sec.open .kbs-g');
 await page.evaluate(()=>closePage());
 // 4) the standard-time list: one line of past results per action, and the sheet behind it
 await page.evaluate(()=>kbxCfg());await page.waitForSelector('#kbCfgL [data-kbh="ai"]');
 assert.equal(await page.evaluate(()=>document.querySelector('#kbCfgL [data-kbh="ai"]').textContent),'📊 30日の実績：平均 1時間20分・中央値 45分・4回');
 assert.match(await page.evaluate(()=>document.querySelector('#kbCfgL [data-kbh="shower"]').textContent),/過去の実績を見る（30日は 0回）/);
 await layout('#sheet2','cfg');await shot('3-cfg');
 await page.click('#kbCfgL [data-kbh="ai"]');await page.waitForSelector('#kbsCnt');
 s=await page.evaluate(()=>({t:[...document.querySelectorAll('#sheet2 .kbs-t')].map(x=>x.querySelector('small').textContent+'='+x.querySelector('b').textContent),n:document.getElementById('kbsCnt').textContent,ad:[...document.querySelectorAll('#sheet2 [data-kbad]')].map(b=>b.textContent+(b.disabled?'*':'')),on:document.querySelector('#sheet2 .kbs-ch .on').textContent}));
 assert.deepEqual(s,{t:['🔢 回数=4回','➗ 平均=1時間20分','🎯 中央値=45分','⬇ 最短=20分','⬆ 最長=3時間30分','∑ 累計=5時間20分','⏱ 今の標準時間=30分','📈 標準時間をこえた割合=75%（3/4回）'],
  n:'数に入れた 4件。入れていない：終わりの時刻なし 1件・時間が分からない 1件・12時間をこえる 1件',ad:['➗ 平均を採用（1時間20分）','🎯 中央値を採用（45分）'],on:'30日'});
 await layout('#sheet2','hist');await shot('4-hist');
 // nothing is adopted until the button is pressed; pressing it can be undone
 assert.equal(await page.evaluate(()=>kbxStd('ai')),30);
 await bump();await page.click('#sheet2 [data-kbad="45"]');
 s=await page.evaluate(()=>({std:kbxStd('ai'),run:state.tbox.kta4_ai.m,cur:[...document.querySelectorAll('#sheet2 [data-kbad]')].map(b=>b.disabled),undo:!!document.querySelector('#mgUndo.show .ub-u')}));
 assert.deepEqual(s,{std:45,run:30,cur:[false,true],undo:true});
 await bump();await page.click('#mgUndo .ub-u');assert.equal(await page.evaluate(()=>kbxStd('ai')),30);
 // periods
 await page.click('#sheet2 [data-kbp="0"]');assert.equal(await page.evaluate(()=>document.querySelector('#sheet2 .kbs-t b').textContent),'4回');
 await page.click('#sheet2 [data-kbp="-1"]');await page.waitForSelector('#kbsS');await setDate('#kbsS','2026-12-28');await page.waitForFunction(()=>document.getElementById('kbsS').value==='2026-12-28');await setDate('#kbsE','2026-12-28');
 await page.waitForFunction(()=>(document.querySelector('#sheet2 .kbs-t b')||{}).textContent==='1回');
 await layout('#sheet2','hist-custom');
 await page.click('#sheet2 [data-kbp="7"]');assert.equal(await page.evaluate(()=>document.querySelector('#sheet2 .kbs-t b').textContent),'4回');
 await page.click('#sheet2 [data-kbp="30"]');
 // an action with no record
 await page.click('#kbsBk');await page.waitForSelector('#kbCfgL');await page.click('#kbCfgL [data-kbh="shower"]');await page.waitForSelector('#kbsCnt');
 s=await page.evaluate(()=>[!!document.querySelector('#sheet2 .kbs-e'),document.querySelectorAll('#sheet2 [data-kbad]').length,document.getElementById('kbsCnt').textContent]);
 assert.deepEqual(s,[true,0,'数に入れた 0件。入れていない：終わりの時刻なし 0件・時間が分からない 0件・12時間をこえる 0件']);
 await page.click('#kbsOwn');await page.waitForSelector('#kbCfgL');await page.click('#kbNo');
 // the records themselves were never touched
 assert.equal(await page.evaluate(()=>SNAP()===S0),true,'records unchanged');
 assert.deepEqual(errors,[]);
 console.log('PASS',name);
 }finally{await browser.close();}
}
// WebKit's driver sometimes stalls on a click while the clock is pinned (seen on the published version too).
// Only a driver timeout is tried once more; a failed check is never retried.
const again=async f=>{try{return await f();}catch(e){if(!/Timeout \d+ms exceeded/.test(String(e&&e.message)))throw e;console.log('RETRY once (driver timeout):',String(e.message).split('\n')[0]);return await f();}};
(async()=>{
 await run(chromium,'pc',{viewport:{width:1280,height:900}});
 await run(chromium,'phone',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await run(chromium,'narrow-phone',{viewport:{width:360,height:740},isMobile:true,hasTouch:true});
 await again(()=>run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
})().catch(e=>{console.error(e);process.exit(1);});
