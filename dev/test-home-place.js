const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname,'..');
const source = fs.readFileSync(path.join(root,'index.html'),'utf8');
const script = fs.readFileSync(path.join(__dirname,'home-place.js'),'utf8');
function between(start,end) {
  const i=source.indexOf(start), j=source.indexOf(end,i);
  assert.ok(i>=0 && j>i,start);
  return source.slice(i,j);
}
const context = vm.createContext({});
vm.runInContext(between('function placeKey(','function placePf(')+between('function plId(','function plHas(')+
  between('function prepRtmId(','function prepFromPlace(')+script,context);
const old='旧テスト拠点', home='自宅', note=old+'に帰った', day='2026-01-01';
const entry={p:old,t:note,rt:'駅 → '+old+' → 港',acts:[{p:old,c:note,t:old}],s:'09:00',ph:['image'],ts:10};
const original={entries:{[day]:{e:entry,other:{p:old+'別館'},road:{p:old+' 周辺道路'},removed:{del:1,ts:22}}},
  plans:{[day]:{p:{pl:old,t:old}}},prep:{[day]:{to:old,vias:[old],do:old}},_cfg:{pinPlaces:[old,home]},
  plreg:{[context.plId(old)]:{p:old,g:'tk',fx:1,o:2,ts:9}},
  places:{[old]:{pf:11,ts:10},[home]:{pf:13,ts:20}},memos:{m:{pl:old,t:note}},
  bedp:{[old]:{ts:5},[home]:{del:1,ts:10}}};
const st=structuredClone(original);
context.normalizeHomePlaces(st);
assert.deepEqual(st,original);
st.homePlaceRename={from:old,ts:1};
context.normalizeHomePlaces(st);
const e=st.entries[day].e;
assert.equal(e.p,home);assert.equal(e.rt,'駅 → 自宅 → 港');assert.equal(e.acts[0].p,home);
assert.equal(e.acts[0].c,note);assert.equal(e.acts[0].t,old);assert.equal(e.t,note);
assert.deepEqual(e.ph,['image']);assert.equal(e.s,'09:00');assert.equal(e.ts,11);
assert.equal(st.entries[day].other.p,old+'別館');assert.equal(st.entries[day].road.p,home+' 周辺道路');
assert.equal(st.plans[day].p.pl,home);assert.equal(st.plans[day].p.t,old);
assert.equal(st.prep[day].vias[0],home);assert.equal(st.prep[day].do,old);
assert.equal(st.plreg[context.plId(home)].fx,1);assert.equal(st.plreg[context.plId(old)].del,1);
assert.equal(st.places[home].pf,13);assert.equal(st.bedp[home].del,1);
assert.equal(st.memos.m.t,note);assert.equal(st._cfg.pinPlaces.join(),home);
const once=JSON.stringify(st);context.normalizeHomePlaces(st);assert.equal(JSON.stringify(st),once);
st.entries[day].e={...entry,t:'新しい編集',ts:30};context.normalizeHomePlaces(st);
assert.equal(st.entries[day].e.t,'新しい編集');assert.equal(st.entries[day].e.p,home);
st.entries[day].e={p:'旧テスト　拠点',rt:'港 → 旧 テスト拠点',ts:33};
context.normalizeHomePlaces(st);
assert.equal(st.entries[day].e.p,home);assert.equal(st.entries[day].e.rt,'港 → 自宅');
st.entries[day].e={p:old+'へ',t:note,acts:[{p:'港→'+old,c:note}],ts:40};
st.entries[day].trip={p:'駅 → '+old+' → 港',ts:41};
context.normalizeHomePlaces(st);
assert.equal(st.entries[day].e.p,home);
assert.equal(st.entries[day].e.acts[0].p,'港→自宅');
assert.equal(st.entries[day].e.t,note);
assert.equal(st.entries[day].trip.p,'駅 → 自宅 → 港');
assert.ok(source.includes("if(out.homePlaceRename&&typeof normalizeHomePlaces==='function')normalizeHomePlaces(out)"));
assert.ok(source.includes("if(state.homePlaceRename&&typeof normalizeHomePlaces==='function')normalizeHomePlaces(state)"));
console.log('Home place checks passed');
