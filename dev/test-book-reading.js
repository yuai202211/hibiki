'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const src=fs.readFileSync(path.join(__dirname,'book-reading.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'book-notes.js'),'utf8');
let clock=new Date('2026-11-28T08:00:00'),enabled=true,renderCount=0,sleep=null,wakeCalls=0,sleepCalls=0,wakeDays={};
class Clock extends Date{constructor(...xs){super(...(xs.length?xs:[clock.getTime()]));}static now(){return clock.getTime();}}
const fmt=n=>[n.getFullYear(),String(n.getMonth()+1).padStart(2,'0'),String(n.getDate()).padStart(2,'0')].join('-');
const addDays=(d,n)=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return fmt(x);};
const elements=new Map();const ctx={Date:Clock,srNorm:s=>String(s||'').normalize('NFKC').toLowerCase(),sleepSessions:()=>wakeDays,state:{rlog:{old:{d:'2026-11-27',s:'12:00',e:'12:10',m:10,t:'Existing routine',r:'old',ts:1}},entries:{keep:{note:'Existing diary'}},prep:{keep:{to:'Existing plan'}}},fmt,pad:n=>String(n).padStart(2,'0'),todayStr:()=>fmt(clock),bizDay:()=>clock.getHours()<5?addDays(fmt(clock),-1):fmt(clock),addDays,
topView:'diary',ui:{tab:'di',date:'2026-11-28'},esc:s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
$:id=>elements.get(id)||null,document:{hidden:false,addEventListener(){}},setInterval(){},mutate:fn=>{fn();renderCount++;},render(){renderCount++;},toast(){},ntfKick(){},fpBusy:()=>false,
ntfCfg:()=>({on:{book:enabled?1:0}}),alarmCfg:()=>({wake:'08:00',bed:'01:00'}),ntfAt:(d,t)=>new Clock(d+'T'+t+':00'),hmMin:t=>Number(t.slice(0,2))*60+Number(t.slice(3)),
openSleep:()=>sleep,quickSleepStart:()=>{sleepCalls++;sleep={};},quickWake:()=>{wakeCalls++;sleep=null;},
openSub:html=>{ctx.modal=html;for(const id of ['brGateRead','brGateSkip','brReflection','brReviewLater','brReviewForm'])elements.set(id,{});},closeSub:()=>{ctx.modal='';}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'diary-search.js'),'utf8'),ctx);vm.runInContext(src,ctx);const run=s=>vm.runInContext(s,ctx);const advance=m=>clock=new Date(clock.getTime()+m*60000);
// The launch day starts with bedtime only. No invented completion for morning slots.
const initialLogs=JSON.parse(JSON.stringify(ctx.state.rlog));clock=new Date('2026-11-27T22:00:00');ctx.ui.date='2026-11-27';
assert.match(run('brCardHtml()'),/0 \/ 1 回/);assert(!run('brCardHtml()').includes('data-br-start="wake"'));assert(!run('brCardHtml()').includes('data-br-start="before"'));assert.equal(run("brStart('wake')"),false);assert.equal(run("brStart('before')"),false);
ctx.count=0;run("brGate('before',()=>count++)");assert.equal(ctx.count,1);ctx.rows=[];run("brNotifications((...a)=>rows.push(a),'2026-11-27','2026-11-28')");assert(!ctx.rows.some(x=>x[0]==='book-wake|2026-11-27'));assert(ctx.rows.some(x=>x[0]==='book-bed|2026-11-27'));
clock=new Date('2026-11-28T00:00:00');ctx.ui.date='2026-11-28';assert.match(run('brCardHtml()'),/0 \/ 1 回/);run("brStart('bed')");ctx.firstId=run('brActive().id');advance(10);run('brStop(firstId,true)');assert.equal(run("brSaveReview(firstId,'Remember one concrete step toward the dream',true)"),'');assert.match(run('brCardHtml()'),/1 \/ 1 回/);
clock=new Date('2026-11-28T07:00:00');assert.match(run('brCardHtml()'),/1 \/ 1 回/,'even after 05:00, the night stays in the initial day');wakeDays={'2026-11-28':[{e:'06:50'}]};assert.match(run('brCardHtml()'),/0 \/ 3 回/);ctx.state.rlog=initialLogs;clock=new Date('2026-11-28T08:00:00');
const original=JSON.stringify({entries:ctx.state.entries,prep:ctx.state.prep,old:ctx.state.rlog.old});
assert.equal(run("brStart('wake')"),true);let id=run('brActive().id');assert.equal(run("brStart('before')"),false);assert.equal(run('brLogs().length'),1);
ctx.id=id;assert.equal(run('brStop(id,true)'),false,'early completion is blocked');
advance(10);assert.equal(run("brDone(brDay(),'wake')"),false,'timer alone is not completion');assert.equal(run("brTotal(brDay(),'wake')"),600000);
const persisted=JSON.parse(JSON.stringify(ctx.state.rlog));ctx.state.rlog=persisted;assert.equal(run('brActive().id'),id);ctx.id=id;run('brStop(id,true)');assert.equal(run("brDone(brDay(),'wake')"),false,'review is required');assert.equal(run('brStop(id,true)'),false);assert.equal(run('brLogs().length'),1);assert.equal(ctx.state.rlog[id].m,10);
assert.match(run("brSaveReview(id,'',true)"),/具体的/);assert.match(run("brSaveReview(id,'全部読みました',true)"),/具体的/);assert.match(run("brSaveReview(id,'Take one step toward my goal',false)"),/確認/);assert.equal(run("brSaveReview(id,'Take one step toward my goal',true)"),'');assert.equal(run("brDone(brDay(),'wake')"),true);
advance(1);run("brStart('before')");id=run('brActive().id');ctx.id=id;advance(3);run('brStop(id,false)');advance(20);run("brStart('before')");ctx.id=run('brActive().id');advance(7);run('brStop(id,true)');advance(2);assert.equal(run("brTotal(brDay(),'before')"),600000,'pause and reflection input are excluded');run("brSaveReview(id,'Choose the first action from the annual goal',true)");assert.equal(run("brDone(brDay(),'before')"),true);
ctx.count=0;run("brGate('before',()=>count++)");assert.equal(ctx.count,1,'finished slot does not block the first action');run("brGate('bed',()=>count++)");assert.equal(ctx.count,1);assert.match(ctx.modal,/手帳を10分/);elements.get('brGateSkip').onclick();assert.equal(ctx.count,2);
clock=new Date('2026-11-28T23:56:00');run("brStart('bed')");ctx.id=run('brActive().id');advance(10);run('brStop(id,true)');run("brSaveReview(id,'Keep tomorrow focused on one small action',true)");assert.equal(ctx.state.rlog[ctx.id].d,'2026-11-28');assert.equal(ctx.state.rlog[ctx.id].e,'00:06');assert.equal(run('brDay()'),'2026-11-28');assert.equal(run("BR_SLOTS.filter(s=>brDone(brDay(),s[0])).length"),3);assert.equal(run('brLogs().reduce((n,x)=>n+x.m,0)'),30);
assert.equal(JSON.stringify({entries:ctx.state.entries,prep:ctx.state.prep,old:ctx.state.rlog.old}),original,'unrelated data remains byte-for-byte');
ctx.snap=JSON.stringify(ctx.state.rlog[ctx.id]);assert.equal(run("brSaveEdit(id,snap,'2026-11-28','2026-11-28T23:56','2026-11-29T00:05',false)"),'');assert.equal(run("brDone(brDay(),'bed')"),false);assert.match(run("brSaveEdit(id,snap,'2026-11-28','2026-11-28T23:56','2026-11-29T00:05',true)"),/更新/);
ctx.snap=JSON.stringify(ctx.state.rlog[ctx.id]);assert.match(run("brSaveEdit(id,snap,'2026-11-28','2026-11-29T01:00','',true)"),/確認/);assert.match(run("brSaveEdit(id,snap,'2026-11-28','2026-11-28T23:56','',true)"),/終了日時/);
clock=new Date('2026-11-29T04:30:00');assert.equal(run('brDay()'),'2026-11-28');wakeDays['2026-11-29']=[{e:'04:20'}];assert.equal(run('brDay()'),'2026-11-29');assert.equal(run("BR_SLOTS.filter(s=>brDone(brDay(),s[0])).length"),0);ctx.ui.date='2026-11-29';assert.match(run('brCardHtml()'),/0 \/ 3 回/);
ctx.rows=[];run("brNotifications((...a)=>rows.push(a),'2026-11-29','2026-11-30')");assert(ctx.rows.some(x=>x[0]==='book-bed|2026-11-28'));enabled=false;ctx.rows=[];run("brNotifications((...a)=>rows.push(a),'2026-11-29','2026-11-30')");assert.equal(ctx.rows.length,0);enabled=true;
run("brStart('wake')");ctx.rows=[];run("brNotifications((...a)=>rows.push(a),'2026-11-29','2026-11-30')");assert.equal(ctx.rows.filter(x=>x[0].startsWith('book-timer|')).length,1);ctx.id=run('brActive().id');advance(10);run('brStop(id,true)');run("brSaveReview(id,'Keep the long term dream in mind today',true)");ctx.rows=[];run("brNotifications((...a)=>rows.push(a),'2026-11-29','2026-11-30')");assert(!ctx.rows.some(x=>x[0].startsWith('book-timer|')));assert(!ctx.rows.some(x=>x[0]==='book-wake|2026-11-29'));
sleep={};run('quickWake()');assert.equal(wakeCalls,1);run('quickSleepStart()');assert.equal(sleepCalls,0);elements.get('brGateSkip').onclick();assert.equal(sleepCalls,1);
// Editing keeps sub-minute timestamps; the phrase never enters saved state.
ctx.id=run("brLogs(brDay(),'wake')[0].id");ctx.snap=JSON.stringify(ctx.state.rlog[ctx.id]);ctx.savedStart=ctx.state.rlog[ctx.id].brStart;ctx.savedEnd=ctx.state.rlog[ctx.id].brEnd;
assert.equal(run("brSaveEdit(id,snap,brDay(),brStamp(savedStart),brStamp(savedEnd),true)"),'');assert.equal(ctx.state.rlog[ctx.id].brStart,ctx.savedStart);assert.equal(ctx.state.rlog[ctx.id].brEnd,ctx.savedEnd);assert.equal(ctx.state.rlog[ctx.id].brReflection,undefined);assert.equal(ctx.state.rlog[ctx.id].brReviewed,1);assert.equal(ctx.state.rlog[ctx.id].brNote,'Keep the long term dream in mind today');assert(JSON.stringify(ctx.state).includes('Take one step toward my goal'));assert.equal(ctx.state.rlog[ctx.id].t,'');
assert(!src.includes('brForgetLegacy'));assert(src.includes('ひと言を保存して読了にする'));
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');assert(!html.includes('brCardHtml()+fpCardHtml()+html'));assert(html.includes('pane.innerHTML=fpCardHtml()+brDiaryHtml()+html'));assert(html.includes('if(!bnInDiary(x)||x.d!==ui.date||!x.s)continue;'));assert(html.includes("brGate('before',()=>"));assert(html.includes("'rtn','rlog'"));assert(html.includes('return (state.rlog[lid].brNoteOnly||state.rlog[lid].brReset)?bnEdit(lid):brEdit(lid);'));
// Exercise the shipped cloud serialization and non-destructive merge, not a copy of them.
const grab=re=>{const m=html.match(re);assert(m);return m[0];},m0=html.indexOf('function mergeStates('),m1=html.indexOf('\n}\n',m0)+3,c0=html.indexOf('function clItems('),c1=html.indexOf('const clKey=');
const code='const DEF_DREAM={name:"",due:"",ts:0};\n'+grab(/^const emptyState=.*$/m)+'\n'+['CL_ID','CL_DAY','CL_DAY2','CL_SKIP'].map(n=>grab(new RegExp('^const '+n+'=.*$','m'))).join('\n')+'\n'+html.slice(c0,c1)+html.slice(m0,m1)+'\n({clItems,clRowsToState,mergeStates,emptyState})';
const cloud=vm.runInNewContext(code,{}),plain=x=>JSON.parse(JSON.stringify(x));
const items=cloud.clItems({rlog:ctx.state.rlog}),restored=cloud.mergeStates(cloud.emptyState(),cloud.clRowsToState(items));assert.deepEqual(plain(restored.rlog),plain(ctx.state.rlog));
const latest=plain(ctx.state.rlog[ctx.id]);latest.ts+=1000;latest.del=1;const merged=cloud.mergeStates(restored,cloud.clRowsToState(cloud.clItems({rlog:{[ctx.id]:latest}})));assert.equal(merged.rlog[ctx.id].del,1);assert.deepEqual(plain(merged.rlog.old),plain(ctx.state.rlog.old));
console.log('PASS: 3 x 10 minutes, explicit completion, pause/resume, reload persistence, duplicate prevention, midnight/late-night and actual wake boundary, corrections/conflicts, existing data, reminder opt-out/cancellation, wake/first-action/sleep hooks.');

// Comments are independent from elapsed time and completion, editable and searchable.
ctx.id=run("brLogs(brDay(),'wake')[0].id");ctx.snap=JSON.stringify(ctx.state.rlog[ctx.id]);const elapsedBefore=run("brTotal(brDay(),'wake')"),doneBefore=run("brDone(brDay(),'wake')");assert.equal(run("bnSave(id,snap,'Saved courage for tomorrow')"),'');assert.equal(run("brTotal(brDay(),'wake')"),elapsedBefore);assert.equal(run("brDone(brDay(),'wake')"),doneBefore);assert.match(run("bnSave(id,snap,'Stale edit')"),/更新/);
assert.equal(run("bnCreate('bed','')"),false);const freeId=run("bnCreate('bed','A small step can change tomorrow')");assert(freeId);assert.equal(run("brTotal(brDay(),'bed')"),0);assert.equal(run("brDone(brDay(),'bed')"),false);assert.equal(run('brActive()'),null);assert.equal(ctx.state.rlog[freeId].m,0);assert.equal(ctx.state.rlog[freeId].brDone,0);
assert.equal(run("bnList({q:'change tomorrow'}).length"),1);assert.equal(run("bnList({q:'NO MATCH'}).length"),0);assert.equal(run("bnList({from:'2099-01-01'}).length"),0);ctx.state.rlog[freeId].brStar=1;assert.equal(run('bnList({star:true}).length'),1);assert(run('bnMeetingText(bnList({star:true}))').includes('A small step can change tomorrow'));
ctx.freeId=freeId;assert(!run('bnCard({id:freeId,d:todayStr(),brSlot:"bed",brNote:"<script>alert(1)</script>"},false)').includes('<script>'));
assert.equal(run("brResetSlot(brDay(),'wake')"),true);assert.equal(run("brTotal(brDay(),'wake')"),0);assert.equal(run("brDone(brDay(),'wake')"),false);assert(run("bnList({q:'Saved courage'}).length")===1,'reset preserves saved reflection');assert.equal(run("brResetSlot(brDay(),'wake')"),false,'repeat reset is harmless');
run("brStart('wake')");ctx.runningId=run('brActive().id');advance(1);assert.equal(run("brResetSlot(brDay(),'wake')"),true);assert.equal(run('brActive()'),null);assert.equal(run("brTotal(brDay(),'wake')"),0);
const beforeEntries=JSON.stringify(ctx.state.entries),beforeRlog=JSON.stringify(ctx.state.rlog);run('bnSearchEntries()');assert.equal(JSON.stringify(ctx.state.entries),beforeEntries);assert.equal(JSON.stringify(ctx.state.rlog),beforeRlog);
const searchCode=html.slice(html.indexOf('let SRQ='),html.indexOf('function openSearchPage()'));ctx.kindOf=()=>null;ctx.durMin=(a,b)=>{const n=t=>Number(t.slice(0,2))*60+Number(t.slice(3));return n(b)-n(a);};vm.runInContext(searchCode,ctx);run("SRQ.q='change tomorrow';SRQ.ty=['booknote']");assert.equal(run('srRun().length'),1);assert.equal(run('srRun()[0].dm'),0);assert(run('srCard(srRun()[0])').includes('data-bn-edit'));run("SRQ.ty=['move']");assert.equal(run('srRun().length'),0);run("SRQ.ty=[];SRQ.per='pick';SRQ.d1='2099-01-01'");assert.equal(run('srRun().length'),0);
const finalRoundtrip=cloud.mergeStates(cloud.emptyState(),cloud.clRowsToState(cloud.clItems({rlog:ctx.state.rlog})));assert.deepEqual(plain(finalRoundtrip.rlog),plain(ctx.state.rlog));
console.log('PASS: persisted/edited/anytime notes, favorites, date/keyword/global search, escaping, meeting selection, reset preserves text and clears time, cloud roundtrip.');

/* Two devices use the actual book editor, row serializer and local/cloud merge. */
const phoneBefore=plain(ctx.state.rlog[freeId]);
const oldClock=clock;
clock=new Date(phoneBefore.ts-2000);
assert.equal(run("bnSave(freeId,JSON.stringify(state.rlog[freeId]),'Edited after receiving on PC')"),'');
const pcEdit=plain(ctx.state.rlog[freeId]);
assert(pcEdit.ts>phoneBefore.ts);
const bookState=(row,extra={})=>cloud.clRowsToState(cloud.clItems({rlog:{[freeId]:row,...extra}}));
const other={extra:{...phoneBefore,brNote:'Independent entry'}};
for(const [a,b] of [[bookState(phoneBefore,other),bookState(pcEdit)],[bookState(pcEdit),bookState(phoneBefore,other)]]){
 const synced=cloud.mergeStates(a,b);
 assert.equal(synced.rlog[freeId].brNote,pcEdit.brNote);
 assert.equal(synced.rlog.extra.brNote,'Independent entry');
}
const competing={...pcEdit,brNote:'Concurrent edit at the same millisecond'};
const left=bookState(pcEdit),right=bookState(competing);
assert.deepEqual(plain(cloud.mergeStates(left,right).rlog),plain(cloud.mergeStates(right,left).rlog));
const removed={...pcEdit,del:1};
assert.equal(cloud.mergeStates(bookState(removed),left).rlog[freeId].del,1);
assert.equal(cloud.mergeStates(left,bookState(removed)).rlog[freeId].del,1);
clock=oldClock;
console.log('PASS: latest book edit survives older delivery in either direction, equal times converge, independent entries and deletes survive.');
