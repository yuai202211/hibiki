'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const day = '2026-01-05';
const query = 'テスト・施設 北口';
const entries = {
  [day]: {
    normal: {p: query},
    variant: {p: 'てすと施設　北 口'},
    mixed: {mv: 1, mt: 'sm', rt: '駅 → テスト施設 北口'},
    pureMove: {mv: 1, rt: '駅 → テスト施設 北口'},
    row: {acts: [{p: 'テスト施設 北 口', m: 10}]},
    routeComment: {mv: 1, rtc: ['入口で待機', query]},
    otherBranch: {p: 'テスト施設 西口'},
    deleted: {p: query, del: 1}
  },
  '2026-01-04': {older: {p: query}}
};
const ctx = vm.createContext({todayStr: () => day, bnSearchEntries: () => entries, kindOf: () => null});
vm.runInContext(fs.readFileSync(path.join(__dirname, 'diary-search.js'), 'utf8'), ctx);
vm.runInContext(html.slice(html.indexOf('let SRQ='), html.indexOf('function srCard(')), ctx);
function find(filters) {
  ctx.filters = Object.assign({q: query, per: 'pick', d1: day, ty: [], pl: []}, filters);
  return Array.from(vm.runInContext('Object.assign(SRQ,filters);srRun()', ctx));
}
const keys = filters => find(filters).map(r => r.k).sort();
assert.deepEqual(keys({ty:['stay']}), ['mixed','normal','row','variant']);
assert.deepEqual(keys({ty:['move']}), ['mixed','pureMove','routeComment']);
assert.deepEqual(keys({ty:['stay','move']}), ['mixed','normal','pureMove','routeComment','row','variant']);
assert.deepEqual(keys({q:'',pl:[query]}), ['mixed','normal','pureMove','row','variant']);
assert(keys({per:'all'}).includes('older'));
assert.equal(find({}).find(r => r.k === 'row').dm, 10);
assert.deepEqual(keys({q:'施設駅'}), []);
console.log('Diary search regression checks passed');
