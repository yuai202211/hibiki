'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const at=s=>Date.parse(s+'+09:00');
const goal={day:'2030-01-01',wake:'08:00',nights:7};
const ctx={goal,window:{addEventListener(){}},document:{addEventListener(){}},openSleep:()=>null,sleepSessions:()=>({})};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'night-goal.js'),'utf8'),ctx);
const notice=(s,g=goal)=>ctx.nightNotice(g,at(s));
assert.equal(notice('2029-12-31T23:59'),null);
for(let day=1;day<=7;day++){
 const d='2030-01-0'+day;
 assert.equal(notice(d+'T00:29'),null);
 assert.equal(notice(d+'T00:30').book,true);
 assert.equal(notice(d+'T00:59').book,true);
 assert.equal(notice(d+'T01:00').reopen,true);
 assert.equal(notice(d+'T07:59').reopen,true);
 assert.equal(notice(d+'T08:00'),null);
}
assert.equal(notice('2030-01-08T01:30'),null);
const one={day:goal.day,wake:goal.wake};
assert(notice('2029-12-31T22:00',one));
assert.equal(notice('2030-01-02T01:00',one),null);
const now=at('2030-01-01T04:00');
assert.equal(ctx.nightSlept(goal,now),false);
ctx.openSleep=()=>({});assert(ctx.nightSlept(goal,now));
ctx.openSleep=()=>null;
ctx.sleepSessions=()=>({'2030-01-01':[{e:'03:59'}]});assert(ctx.nightSlept(goal,now));
assert.equal(ctx.nightSlept(goal,at('2030-01-02T01:00')),false);
console.log('PASS: all seven JST nights, year boundary, read and bedtime phases, sleep and wake, automatic expiry, legacy single night.');

// Exercise the generated diary, rule and alert functions using synthetic records.
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
function extract(start,end){
 const from=html.indexOf(start),to=html.indexOf(end,from);
 assert(from>=0&&to>from,start);
 return html.slice(from,to);
}
const day='2030-01-01';
const hmMin=s=>Number(s.slice(0,2))*60+Number(s.slice(3));
let minute;
class Clock extends Date {
 constructor(){super(2030,0,1,0,minute);}
}
const diary=vm.createContext({
 Date:Clock,hmMin,state:{entries:{},alarm:{bed:'02:00',wake:'09:00'}},
 todayStr:()=>day,nowHM:()=>'09:00',openSleep:()=>null,sleepSessions:()=>({}),
 semeMudaDay:()=>({seme:0}),ckGoalExtra:()=>({}),durText:m=>m+'分',esc:String
});
vm.runInContext([
 extract('let SLEEP_BED=', 'function alarmSummary('),
 extract('const SLEEP_MAX8=', 'function sleepColor('),
 extract('function rulesDay(', 'function ruleChipsHtml('),
 extract('function sleepBedPill(', 'function slpBarInner('),
 extract('function sleepBarInfo(', 'function sleepBarDismissed(')
].join('\n'),diary);
for(const [start,delay,alert] of [['01:59',0,'あと1分'],['02:00',0,'目標時刻です'],['02:01',1,'すぎた']]){
 minute=hmMin(start);
 const by={[day]:[{date:day,s:start,e:'09:00',min:540-minute}]};
 const sleep=diary.sleepDay(day,by);
 assert.equal(sleep.lateMinutes,delay);
 assert.equal(sleep.flags.includes('🦉 夜更かし'),delay>0);
 assert.equal(sleep.flags.includes('😵 寝不足'),minute>120);
 assert.equal(diary.rulesDay(day,by).find(r=>r.id==='bed').s,delay?'ng':'ok');
 assert.ok(diary.sleepBarInfo().txt.includes(alert));
 assert.ok(diary.sleepBedPill().includes(delay?'過ぎた':alert));
 const dated=notice(day+'T'+start,{day,wake:'09:00',nights:7});
 assert.equal(dated.cls,delay?'night-goal over':'night-goal warn');
 console.log(start,delay?'late':'on time',delay+' min');
}
assert.equal(diary.sleepDay(day,{[day]:[{date:'2029-12-31',s:'23:45',e:'07:00',min:435}]}).lateMinutes,0);
assert.equal(diary.sleepDay(day,{}),null);
assert.ok(html.includes('mdLate+=sd.lateMinutes;'));
assert.ok(!html.includes('1時に寝る'));
