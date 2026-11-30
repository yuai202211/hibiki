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
