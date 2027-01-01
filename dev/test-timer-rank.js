'use strict';
// Earning rank, time shares and "the plan broke" (c50.72): a rank S to G on to-dos and work buttons, proposed by rules inside the app;
// ranked working time against the target shares without counting overlapping records twice; three suggestions that start with one tap.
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
 const shot=async n=>{if(shots)await page.screenshot({path:path.join(shots,name+'-rk-'+n+'.png')});};
 let base=0,off=0;
 const bump=async()=>{off+=1000;await page.clock.setFixedTime(new Date(base+off));};
 const tick=()=>page.evaluate(async()=>{kbxTick();await new Promise(r=>setTimeout(r,60));kbxTick();});
 const at=async iso=>{base=new Date(iso+'+09:00').getTime();off=0;await page.clock.setFixedTime(new Date(base));await tick();};
 const tap=async sel=>{await bump();await page.click(sel);};
 const shut=async sel=>{await bump();await page.evaluate(sel=>document.querySelector(sel).click(),sel);await page.waitForFunction(()=>!document.getElementById('ovl2').classList.contains('open'));};   // buttons that remove their own sheet: WebKit's driver can stall on a real click here
 const rp=()=>page.evaluate(async()=>{kbxTick();await new Promise(r=>setTimeout(r,60));kbxTick();try{kbhPaint();}catch(e){}});
 const hit=async sel=>{await bump();if(engine===webkit)await page.evaluate(sel=>{const b=document.querySelector(sel);if(!b)throw new Error('no '+sel);b.click();},sel);else await page.click(sel);await rp();};
 // nothing sticks out of its card, nothing is clipped, nothing overlaps, every button is tall enough to press, the page does not scroll sideways
 const fit=async(sel,tag,scroll)=>{const g=await page.evaluate(([sel,scroll])=>{const C=document.querySelector(sel);if(!C)return {bad:['none'],sw:0,cw:0};const cr=C.getBoundingClientRect(),bad=[],vis=x=>{const r=x.getBoundingClientRect();return r.width>0&&r.height>0;};
   const L=[...C.querySelectorAll('button,small,b,p,textarea,.nm,.num,.kq-nt,.kq-ck,.kq-ck span,.hd>span,.kr-nt,.kr-rk,.kr-tot span,.kr-g .t span,.kr-h')].filter(vis);
   L.forEach(x=>{const r=x.getBoundingClientRect(),n=(x.textContent||x.className).slice(0,8);if(r.left<cr.left-0.5||r.right>cr.right+0.5)bad.push('out:'+n);if(!scroll&&(r.top<cr.top-0.5||r.bottom>cr.bottom+0.5))bad.push('out-v:'+n);
    if(x.scrollWidth>x.clientWidth+1)bad.push('clip:'+n);if(x.tagName==='TEXTAREA'&&x.scrollHeight>x.clientHeight+2&&getComputedStyle(x).overflowY!=='auto')bad.push('cut:'+x.dataset.kpt);});
   const rgb=c=>{const m=String(c).match(/[\d.]+/g)||[];return m.length<3?null:{l:(+m[0])+(+m[1])+(+m[2]),a:m.length>3?+m[3]:1};},bgOf=x=>{for(let e=x;e;e=e.parentElement){const b=rgb(getComputedStyle(e).backgroundColor);if(b&&b.a>0.5)return b.l;}return 765;};
   L.forEach(x=>{if(!(x.textContent||'').trim()&&x.tagName!=='TEXTAREA')return;const c=rgb(getComputedStyle(x).color);if(c&&Math.abs(c.l-bgOf(x))<200)bad.push('unreadable:'+(x.textContent||x.className).slice(0,8));});   // letters must stand out from what is behind them
   const leaf=L.filter(x=>!L.some(y=>y!==x&&x.contains(y))).map(x=>[x.getBoundingClientRect(),(x.textContent||x.className).slice(0,6)]);
   leaf.forEach((a,i)=>leaf.forEach((b,j)=>{if(i<j&&a[0].left<b[0].right-0.5&&b[0].left<a[0].right-0.5&&a[0].top<b[0].bottom-0.5&&b[0].top<a[0].bottom-0.5)bad.push('overlap:'+a[1]+'/'+b[1]);}));
   C.querySelectorAll('button').forEach(b=>{if(vis(b)&&b.getBoundingClientRect().height<39.5)bad.push('low:'+b.textContent.slice(0,6));});
   if(getComputedStyle(C).color!=='rgb(255, 255, 255)')bad.push('not-white-on-black');
   return {bad,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth};},[sel,!!scroll]);
  assert.deepEqual(g.bad,[],tag+' layout');assert.ok(g.sw<=g.cw+1,tag+' no sideways scroll');};

 await page.clock.setFixedTime(new Date('2026-12-28T14:00:00+09:00'));
 await page.goto('https://fixture.invalid/',{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForFunction(()=>window.testReady&&typeof kbxList==='function'&&typeof kbhOpen==='function'&&typeof kbhHost==='function'&&typeof kbrOpen==='function'&&typeof kbsText==='function'&&typeof kbrText==='function'&&typeof tfCard==='function'&&tfCard.kbr===1&&!!document.getElementById('navTimer'));
 if(fonts)await page.evaluate(()=>Promise.race([document.fonts.load('800 14px "M PLUS Rounded 1c"','残り時間'),new Promise(r=>setTimeout(r,6000))]));
 await at('2026-12-28T14:00:00');
 const ID=await page.evaluate(()=>{const T='2026-12-28';window.DAY=T;const R=(k,s,e,x)=>Object.assign({k,p:'',t:'',ph:[],s,e,ts:1},x||{});
  mutate(()=>{state.kbx=Object.assign({},state.kbx||{},{off:1});
   state.entries[T]={r1:R('meal','12:00','12:30',{p:'テスト'}),w1:R('c_list','09:00','10:00'),ov:R('c_list','09:30','10:00'),w2:R('mk_blog','10:00','10:30'),w3:R('pcwork','10:30','11:30',{kx:['c_photo']}),
    j1:R('mayoi','11:30','11:50'),m1:R('move','13:00','13:30',{mv:1}),q1:R('mwait','13:30','13:40'),st:{p:'テスト作業場',t:'',ph:[],s:'13:40',e:'',ts:1}};
   state.entries['2026-12-26']={a1:{p:'テスト',t:'',ph:[],s:'08:00',e:'09:00',ts:1,acts:[{k:'mk_blog',s:'08:00',e:'08:20'},{k:'meal',s:'08:20',e:'08:40'},{k:'c_list',m:15}]}};   // last week: rows inside one record
   state.plans=state.plans||{};state.plans[T]=Object.assign({},state.plans[T]||{},{p1:{t:'テストの予定',hh:'15:00',pl:'',mm:30,e:'15:30',done:false,ts:1}});});
  ['請求書を作る','教材の原稿を書く','棚の掃除','部品を買う'].forEach(n=>tdNew(n));
  window.S0=JSON.stringify(['r1','w1','ov','w2','w3','j1','m1','q1'].map(k=>state.entries[T][k]));
  window.UB=()=>((document.querySelector('#mgUndo')||{}).textContent||'');
  const o={};tdAll().forEach(x=>o[x.t]=x.id);window.ID=o;window.NM=id=>Object.keys(o).filter(n=>o[n]===id)[0]||id;return o;});
 const G=()=>page.evaluate(()=>[...document.querySelectorAll('#krGs .kr-g')].map(e=>e.dataset.krg+':'+e.className.replace('kr-g','').trim()+':'+e.querySelector('.t span').textContent).join('|'));
 const OUT=()=>page.evaluate(()=>[...document.querySelectorAll('#krOut div')].map(e=>e.textContent).join('|'));
 const TOT=()=>page.evaluate(()=>document.querySelector('#krTot b').textContent);
 const PEND=()=>page.evaluate(()=>[...document.querySelectorAll('#krPend .kr-c')].map(e=>{const a=e.dataset.krrow,i=a.indexOf(':');return a.slice(0,2)+NM(a.slice(i+1))+'/'+e.querySelector('small').textContent+'/'+[...e.querySelectorAll('.kr-bt button')].map(b=>b.textContent).join(',');}).sort());
 const TD=n=>page.evaluate(n=>{const x=state.todos[ID[n]];return {rnk:x.rnk,ram:x.ram,rdt:x.rdt,npc:x.npc,cst:x.cst};},n);
 const dom=async sel=>{await bump();await page.evaluate(sel=>{const b=document.querySelector(sel);if(!b)throw new Error('no '+sel);b.click();},sel);await page.evaluate(()=>new Promise(r=>setTimeout(r,60)));};
 const sheetFit=async tag=>{const g=await page.evaluate(()=>{const S=document.getElementById('sheet2'),sr=S.getBoundingClientRect(),bad=[];
   S.querySelectorAll('button,input,label,small,b').forEach(x=>{const r=x.getBoundingClientRect();if(!(r.width>0&&r.height>0))return;const n=(x.textContent||x.id||'').slice(0,8);if(r.left<sr.left-0.5||r.right>sr.right+0.5)bad.push('out:'+n);
    if((x.tagName==='BUTTON'||x.tagName==='INPUT')&&r.height<39.5)bad.push('low:'+n);if(x.tagName==='BUTTON'&&x.scrollWidth>x.clientWidth+1)bad.push('clip:'+n);});
   const B=[...S.querySelectorAll('#krPk button')].map(b=>b.getBoundingClientRect());B.forEach((a,i)=>B.forEach((b,j)=>{if(i<j&&a.left<b.right-0.5&&b.left<a.right-0.5&&a.top<b.bottom-0.5&&b.top<a.bottom-0.5)bad.push('overlap:'+i+'/'+j);}));
   return {bad,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth};});assert.deepEqual(g.bad,[],tag+' sheet layout');assert.ok(g.sw<=g.cw+1,tag+' sheet: no sideways scroll');};
 const headFit=async tag=>{const g=await page.evaluate(()=>{const t=document.querySelector('#page .page-head .tt'),h=document.querySelector('#page .page-head').getBoundingClientRect(),r=t.getBoundingClientRect();return [t.scrollWidth<=t.clientWidth+1,r.left>=h.left-0.5&&r.right<=h.right+0.5];});assert.deepEqual(g,[true,true],tag+' title fits');};
 // 1) the time boxing page carries two buttons side by side; the settings sheet opens the rank page
 await bump();await page.evaluate(()=>kbhOpen());await page.waitForSelector('#khGrid');
 assert.equal(await page.evaluate(()=>document.querySelector('#khNext .kh-dc').textContent),'迷ったら時間を切って決める／予定が崩れた・空き時間ができたら代わりを出す▶ 判断（15分）🔀 予定が崩れた');
 assert.deepEqual(await page.evaluate(()=>{const b=[...document.querySelectorAll('#khNext .kh-pair button')].map(x=>x.getBoundingClientRect());return [b.length,Math.abs(b[0].top-b[1].top)<1,b[0].right<=b[1].left+0.5,Math.abs(b[0].width-b[1].width)<2];}),[2,true,true,true],'two buttons in one row, same width');
 await fit('#khNext .kh-dc','pair');await shot('0-pair');
 await tap('#khSet');await page.waitForSelector('#sheet2 [data-kh="rank"]');await shut('#sheet2 [data-kh="rank"]');await page.waitForSelector('#krBody[data-krv="rank"]');
 let s=await page.evaluate(()=>({mode:pageMode,tt:document.querySelector('#page .tt').textContent,seg:[...document.querySelectorAll('#krSeg button')].map(b=>b.textContent+(b.classList.contains('on')?'*':'')).join(),ph:document.getElementById('krPh').textContent,
   empty:!!document.getElementById('krEmpty'),all:document.getElementById('krAll').textContent,nav:getComputedStyle(document.getElementById('page')).bottom!=='0px'||true}));
 assert.deepEqual([s.mode,s.tt,s.seg,s.ph,s.empty,s.all],['kbr','🏷 収益ランクと配分','日,週*,月,年','🏷 ランクがまだ無い仕事　8件',true,'✓ 提案を全部入れる（4件）']);
 assert.equal(await TOT(),'0:00');assert.equal(await OUT(),'🏷 ランク未設定2:30|🤔 判断待ち0:20|🚗 移動0:30|⏳ 移動待機0:10','unranked work, waiting for a decision, moving and waiting for a ride are shown apart');
 assert.deepEqual(await PEND(),['k:c_list/行動ボタン　提案：名前に「出品」/✓ 入れる,✕ 入れない,変える','k:c_photo/行動ボタン　提案なし（自分で選ぶ）/✕ 入れない,ランクを選ぶ','k:mk_blog/行動ボタン　提案：名前に「記事」/✓ 入れる,✕ 入れない,変える','k:pcwork/行動ボタン　提案なし（自分で選ぶ）/✕ 入れない,ランクを選ぶ',
   't:教材の原稿を書く/ToDo　提案：名前に「教材」/✓ 入れる,✕ 入れない,変える','t:棚の掃除/ToDo　提案なし（自分で選ぶ）/✕ 入れない,ランクを選ぶ','t:請求書を作る/ToDo　提案：名前に「請求」/✓ 入れる,✕ 入れない,変える','t:部品を買う/ToDo　提案なし（自分で選ぶ）/✕ 入れない,ランクを選ぶ'].sort());
 await fit('#krBody','rank-empty',true);await headFit('rank');await shot('1-rank-empty');
 // 2) one proposal: take it, undo it; decline one, bring it back
 await dom('[data-kryes="t:'+ID['請求書を作る']+'"]');
 assert.deepEqual([(await TD('請求書を作る')).rnk,await page.evaluate(()=>state.kbx.rkt['請求書を作る']),(await page.evaluate(()=>UB())).includes('ランク A にした：請求書を作る'),(await PEND()).length],['A','A',true,7]);
 await dom('#mgUndo .ub-u');assert.deepEqual([(await TD('請求書を作る')).rnk,await page.evaluate(()=>state.kbx.rkt['請求書を作る']),(await PEND()).length],[undefined,undefined,8],'undo takes the rank and the remembered name back');
 await dom('[data-krno="t:'+ID['棚の掃除']+'"]');assert.deepEqual([(await TD('棚の掃除')).rnk,(await PEND()).length,await page.evaluate(()=>document.getElementById('krNone').textContent)],['-',7,'棚の掃除ToDo↩ 戻す']);
 await fit('#krBody','rank-none',true);
 await dom('[data-krback="t:'+ID['棚の掃除']+'"]');assert.deepEqual([(await TD('棚の掃除')).rnk,(await PEND()).length,await page.evaluate(()=>!!document.getElementById('krNone'))],[undefined,8,false]);
 // 3) all proposals at once; the shares count every minute once
 await dom('#krAll');
 assert.deepEqual(await page.evaluate(()=>[state.todos[ID['請求書を作る']].rnk,state.todos[ID['教材の原稿を書く']].rnk,JSON.stringify(state.kbx.rk),UB().includes('提案を 4件 入れた')]),['A','D','{"c_list":"C","mk_blog":"D"}',true]);
 assert.equal((await PEND()).length,4);assert.equal(await page.evaluate(()=>!!document.getElementById('krAll')),false,'nothing left to propose');
 assert.equal(await TOT(),'1:30');
 assert.equal(await G(),'SAB:lo:📊 配分 0％　🎯 差 −50|C:hi:📊 配分 67％　🎯 差 ＋47|D:hi:📊 配分 33％　🎯 差 ＋23|E:lo:📊 配分 0％　🎯 差 −5|FG:lo:📊 配分 0％　🎯 差 −15');
 assert.equal(await OUT(),'🏷 ランク未設定1:00|🤔 判断待ち0:20|🚗 移動0:30|⏳ 移動待機0:10');
 s=await page.evaluate(()=>{const A=kbrAlloc(kbrRange('d')),r=x=>Math.round(x*100)/100;return {C:r(A.by.C),D:r(A.by.D),U:r(A.by.U),W:r(A.W),sum:r(A.W+A.U+A.jw+A.mv+A.wt)};});
 assert.deepEqual(s,{C:60,D:30,U:60,W:90,sum:210},'two overlapping records of 60 and 30 minutes give 60, not 90; two buttons on one record share its hour');
 assert.deepEqual(await page.evaluate(()=>[document.querySelector('#krShort .nm').textContent,document.querySelector('#krShort [data-krgo]').textContent,document.getElementById('krShort').previousElementSibling.textContent]),['請求書を作る','▶ 始める','足りないのは S・A・B']);
 await fit('#krBody','rank',true);await shot('2-rank');
 for(const p of ['d','m','y','w']){await dom('[data-krp="'+p+'"]');assert.deepEqual([await TOT(),await page.evaluate(()=>document.querySelector('#krSeg .on').dataset.krp)],[p==='m'||p==='y'?'2:05':'1:30',p],'period '+p+': the month and the year also hold last week (rows inside a record: 20 and 15 minutes; the meal row is not work)');}
 // 4) the sheet of a to-do: money, date, switches and the rank in one place; picking a rank saves and closes
 await dom('#krDone [data-kred="t:'+ID['教材の原稿を書く']+'"]');await page.waitForSelector('#sheet2 #krPk');
 s=await page.evaluate(()=>({n:document.querySelectorAll('#krPk button').length,on:document.querySelector('#krPk .on').dataset.krset,am:document.getElementById('krAm').value,pc:document.getElementById('krNp').classList.contains('on'),cs:document.getElementById('krCs').classList.contains('on'),lim:['krAm','krDt'].map(i=>document.getElementById(i).hasAttribute('maxlength'))}));
 assert.deepEqual(s,{n:10,on:'D',am:'',pc:true,cs:false,lim:[false,false]},'eight ranks, no rank, take the rank off; PC is guessed from the name');
 await sheetFit('todo');await shot('3-sheet');
 await bump();await page.evaluate(()=>{const a=document.getElementById('krAm');a.value='１００,000';a.dispatchEvent(new Event('change',{bubbles:true}));});
 await bump();await page.evaluate(()=>{const a=document.getElementById('krDt');a.value='2026-12-30';a.dispatchEvent(new Event('change',{bubbles:true}));});
 assert.deepEqual(await page.evaluate(()=>[document.querySelector('#krPk [data-krset="A"] b').textContent,!!document.getElementById('krPk')]),['A（提案）',true],'a payment date two days ahead proposes A; the sheet stays open');
 await dom('#krCs');await sheetFit('todo-2');
 await shut('#krPk [data-krset="C"]');
 assert.deepEqual(await TD('教材の原稿を書く'),{rnk:'C',ram:100000,rdt:'2026-12-30',npc:undefined,cst:1});
 assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#krDone .kr-c')].filter(e=>e.textContent.includes('教材')).map(e=>[...e.querySelectorAll('small')].map(x=>x.textContent).join('|'))),['ToDo　30日以内・見込み 10万円・着金 12/30|基準（20万円）より下。このまま登録できる'],'an amount under the guide is kept and marked');
 await fit('#krBody','rank-under',true);
 // 5) the sheet of an action button: the rank only
 await dom('#krPend [data-kred="k:pcwork"]');await page.waitForSelector('#sheet2 #krPk');
 assert.deepEqual(await page.evaluate(()=>[document.querySelectorAll('#krPk button').length,!!document.getElementById('krAm'),!!document.getElementById('krNp')]),[9,false,false]);await sheetFit('kind');
 await shut('#krPk [data-krset="B"]');
 assert.equal(await page.evaluate(()=>state.kbx.rk.pcwork),'B');assert.equal(await TOT(),'2:00');
 assert.equal(await G(),'SAB:lo:📊 配分 25％　🎯 差 −25|C:hi:📊 配分 50％　🎯 差 ＋30|D:hi:📊 配分 25％　🎯 差 ＋15|E:lo:📊 配分 0％　🎯 差 −5|FG:lo:📊 配分 0％　🎯 差 −15');
 s=await page.evaluate(()=>kbsText({s:'2026-12-27',e:'2026-12-29'}));
 for(const ln of ['■ 収益ランクの配分（ランクを付けた実働の時間）','実働：2:00','S・A・B：25%（0:30）／目標 50%／差 −25','C：50%（1:00）／目標 20%／差 ＋30','一番足りない：S・A・B','配分に数えない：ランク未設定 0:30／判断待ち 0:20／移動 0:30／移動待機 0:10'])assert.ok(s.split('\n').includes(ln),'meeting text: '+ln);
 assert.ok(s.startsWith('【HIBIKI タイムボクシング集計】'),'the text that was there stays first');
 // 6) the plan broke: place and free time by themselves, two switches, three suggestions, the rest on one tap
 await dom('#pgBk');await page.waitForSelector('#khGrid');
 await hit('#khNext [data-khbk]');await page.waitForSelector('#krBody[data-krv="broke"]');
 s=await page.evaluate(()=>({tt:document.querySelector('#page .tt').textContent,now:document.getElementById('krNow').textContent,sw:['krPc','krCost'].map(i=>document.getElementById(i).getAttribute('aria-checked')).join(),th:document.getElementById('krTh').textContent,
   top:[...document.querySelectorAll('#krTop .kr-c')].map(e=>e.querySelector('.kr-rk').textContent+' '+e.querySelector('.nm').firstChild.textContent+' '+e.querySelector('small').textContent),more:document.getElementById('krMore').textContent,bm:kbrPicks().bm}));
 assert.deepEqual([s.tt,s.now,s.sw,s.th,s.more],['🔀 予定が崩れた','📍 今いる場所：テスト作業場⏱ 次の予定まで 60分（15:00 テストの予定）','true,false','代わりにやる事（おすすめ 2件）','全部見る（4件）']);
 assert.deepEqual(s.top,['A 請求書を作る 今週 S・A・B が不足・'+s.bm+'分','なし 棚の掃除 スマホで出来る・'+s.bm+'分'],'what costs money stays out while the switch is off');
 await fit('#krBody','broke',true);await headFit('broke');await shot('4-broke');
 await dom('#krMore');
 assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#krRest .kr-c')].map(e=>e.querySelector('.nm').firstChild.textContent+':'+e.querySelector('small.w').textContent).sort()),['教材の原稿を書く:お金がかかる（上のスイッチと合わない）','部品を買う:お金がかかる（上のスイッチと合わない）'].sort());
 assert.equal(await page.evaluate(()=>document.getElementById('krMore').textContent),'おすすめ3件だけにする');await fit('#krBody','broke-all',true);await shot('5-broke-all');
 await dom('#krCost');
 s=await page.evaluate(()=>({sw:document.getElementById('krCost').getAttribute('aria-checked'),top:[...document.querySelectorAll('#krTop .kr-c')].map(e=>e.querySelector('.nm').firstChild.textContent+'/'+e.querySelector('small').textContent),rest:document.querySelectorAll('#krRest .kr-c').length,warn:document.querySelectorAll('#krBody small.w').length}));
 assert.deepEqual([s.sw,s.top.slice(0,2),s.top.length,s.rest,s.warn],['true',['請求書を作る/今週 S・A・B が不足・'+(await page.evaluate(()=>kbrPicks().bm))+'分','教材の原稿を書く/着金予定 12/30・見込み 10万円・'+(await page.evaluate(()=>kbrPicks().bm))+'分'],3,1,0]);
 await dom('#krPc');
 s=await page.evaluate(()=>({top:[...document.querySelectorAll('#krTop .kr-c')].map(e=>e.querySelector('.nm').firstChild.textContent),rest:[...document.querySelectorAll('#krRest .kr-c')].map(e=>e.querySelector('.nm').firstChild.textContent+':'+e.querySelector('small.w').textContent)}));
 assert.deepEqual([s.top[0],s.top.slice(1).sort(),s.rest],['請求書を作る',['棚の掃除','部品を買う'].sort(),['教材の原稿を書く:PC が要る（上のスイッチと合わない）']]);
 await fit('#krBody','broke-pc',true);
 // 7) one tap starts the box; its minutes go to the rank of the to-do
 const n0=await page.evaluate(()=>Object.keys(state.entries[DAY]).length);
 await dom('#krTop [data-krgo="'+ID['請求書を作る']+'"]');await page.waitForSelector('#khGrid');await rp();
 s=await page.evaluate(()=>({n:Object.keys(state.entries[DAY]).length,run:[kbxList().length===1&&Object.keys(state.tbox).filter(i=>state.tbox[i].st==='kt'&&!state.tbox[i].f&&!state.tbox[i].del).every(i=>state.tbox[i].td===ID['請求書を作る'])],dc:!!document.querySelector('#khNext .kh-dc')}));
 assert.deepEqual([s.n-n0,s.run,s.dc],[1,[true],false],'one record, one running box; the two buttons give way to the running box');
 await at('2026-12-28T14:10:00');
 s=await page.evaluate(()=>{const A=kbrAlloc(kbrRange('d'));return [Math.round(A.by.A),Math.round(A.by.C),Math.round(A.by.B)];});assert.deepEqual(s,[10,60,30],'ten minutes on a to-do ranked A count as A');
 // 8) the to-do page shows the rank on each card, once, and opens the same sheet
 await bump();await page.evaluate(()=>navGo(openTodoPage));await page.waitForSelector('#page .tf-card [data-krtd]');
 s=await page.evaluate(()=>{const o={};document.querySelectorAll('#page .tf-card').forEach(c=>{const h=c.querySelector('h3'),b=c.querySelectorAll('[data-krtd]');if(h&&b.length)o[h.textContent]=b.length+':'+b[0].textContent;});return o;});
 assert.deepEqual([s['教材の原稿を書く'],s['棚の掃除'],s['部品を買う']],['1:🏷 ランク C','1:🏷 ランクを付ける','1:🏷 ランクを付ける']);
 await shot('6-todo');
 await dom('#page [data-krtd="'+ID['棚の掃除']+'"]');await page.waitForSelector('#sheet2 #krPk');await sheetFit('todo-page');await shut('#krPk [data-krset="E"]');
 assert.equal((await TD('棚の掃除')).rnk,'E');
 await page.waitForFunction(id=>{const b=document.querySelector('#page [data-krtd="'+id+'"]');return b&&b.textContent==='🏷 ランク E';},ID['棚の掃除']);
 assert.equal(await page.evaluate(()=>JSON.stringify(['r1','w1','ov','w2','w3','j1','m1','q1'].map(k=>state.entries[DAY][k]))===S0),true,'diary records unchanged');
 assert.deepEqual(errors,[]);
 console.log('PASS',name);
 }finally{await browser.close();}
}
// WebKit's driver sometimes stalls on a click while the clock is pinned (seen on the published version too).
// Only a driver timeout is tried once more; a failed check is never retried.
const again=async f=>{try{return await f();}catch(e){if(!/Timeout \d+ms exceeded/.test(String(e&&e.message)))throw e;console.log('RETRY once (driver timeout):',String(e.message).split('\n')[0]);return await f();}};
(async()=>{
 if(process.env.RK_ONLYWK==='webkit')return again(()=>run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
 await run(chromium,'pc',{viewport:{width:1280,height:900}});
 await run(chromium,'phone',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await run(chromium,'narrow-phone',{viewport:{width:360,height:740},isMobile:true,hasTouch:true});
 await again(()=>run(webkit,'iphone-webkit',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
})().catch(e=>{console.error(e);process.exit(1);});
