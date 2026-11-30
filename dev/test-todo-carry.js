'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const flow = fs.readFileSync(path.join(__dirname, 'todo-flow.js'), 'utf8');
const single = fs.readFileSync(path.join(__dirname, 'todo-single.js'), 'utf8');
const carry = fs.readFileSync(path.join(__dirname, 'todo-carry.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const htmlLines = html.split(/\r?\n/);
const from = '2026-11-28';
const to = '2026-11-29';
const clone = value => JSON.parse(JSON.stringify(value));

function line(prefix) {
  const found = htmlLines.find(s => s.startsWith(prefix));
  assert.ok(found, 'Expected application definition: ' + prefix);
  return found;
}

// Use the same date, linked-completion, serialization and merge rules as the shipped app.
const mergeStart = html.indexOf('function mergeStates(');
const cloudStart = html.indexOf('function clItems(');
const cloudEnd = html.indexOf('const clKey=', cloudStart);
assert.ok(mergeStart >= 0 && cloudStart >= 0 && cloudEnd > cloudStart);
const cloud = vm.runInNewContext([
  ...['DEF_DREAM', 'emptyState', 'CL_ID', 'CL_DAY', 'CL_DAY2', 'CL_SKIP'].map(n => line('const ' + n + '=')),
  html.slice(mergeStart, html.indexOf('\n}\n', mergeStart) + 3),
  html.slice(cloudStart, cloudEnd),
  '({clItems, clRowsToState, mergeStates})'
].join('\n'));

function session(state, render = false) {
  const clock = { day: from, writes: 0 };
  const context = vm.createContext({
    state, localSaveFail: false, todayStr: () => clock.day, toast() {}, $: () => null, saveLocal() {},
    mutate(fn) { fn(); clock.writes++; }
  });
  vm.runInContext([
    ...['pad', 'fmt', 'parseD', 'addDays', 'esc', 'tdHib'].map(n => line('const ' + n + '=')),
    ...['tdAll', 'tdRowOf', 'tdDone', 'tdPinnedOn'].map(n => line('function ' + n + '(')), flow, carry, single
  ].join('\n'), context);
  // Headless confirmation uses the real request and commit functions; no personal storage or networking.
  if (!render) context.tfRender = () => {};
  return { app: context, clock, run: code => vm.runInContext(code, context) };
}

function task(title, date, rank, extras = {}) {
  return { t: title, c: '本文\n' + title, d: date, tfRank: rank, ts0: 100, ts: 101, ...extras };
}
function todayFixture() {
  const todos = {};
  for (let i = 0; i < 10; i++) {
    todos['item-' + i] = task('合成項目 ' + i, from, i, i % 2 ? {} : { done: 1, dn: from });
  }
  // Exercises rank order independently from both object insertion order and item ID.
  todos['item-9'].tfRank = -1;
  Object.assign(todos['item-5'], { tfMemo: 'raw', tfSource: '・合成の原文\n表示本文と異なる', fl: { urgent: 1 } });
  Object.assign(todos['item-3'], { d: '2026-09-30', sd: from, s: '23:45', e: '00:15' });
  todos.marker = { d: from, tfDay: from, tfDivider: 1, tfRank: 4.5, ts: 90 };
  todos.nextLast = task('合成項目 5', to, 30);
  todos.nextFirst = task('翌日の先頭', to, 10);
  return {
    todos, entries: {},
    memos: { raw: { t: '取り込み時の原文', tfApplied: 1, tfDay: from, tfIds: ['item-5'], ts: 99 } },
    prep: { [from]: { dos: ['別の予定'], ts: 80 } }
  };
}
const ids = rows => Array.from(rows, row => row.id);
const pending = ['item-9', 'item-1', 'item-3', 'marker', 'item-5', 'item-7'];

{
  const state = todayFixture();
  const before = clone(state);
  const { app, clock, run } = session(state);
  const preview = app.tfCarryPreview(from);
  assert.equal(preview.day, from);
  assert.equal(preview.to, to);
  assert.deepEqual(ids(preview.rows), pending);
  assert.deepEqual(ids(preview.skipped), []);
  assert.equal(app.tfCarryOpen(from), true);
  assert.deepEqual(state, before, 'Opening confirmation is read-only');
  clock.day = '2026-11-30';
  assert.equal(app.tfCarryCommit(), true);
  assert.equal(clock.writes, 1, 'Commit changes are saved together');
  assert.deepEqual(Object.keys(state.todos).sort(), Object.keys(before.todos).sort());
  const ordered = app.tfRows().filter(x => app.tfDate(x) === to).sort(app.tfOrder);
  assert.deepEqual(ids(ordered), ['nextFirst', 'nextLast', ...pending]);
  for (const [id, original] of Object.entries(before.todos)) {
    const row = state.todos[id];
    if (!pending.includes(id)) {
      assert.deepEqual(clone(row), original, 'Existing or completed item changed: ' + id);
      continue;
    }
    assert.ok(row.ts > original.ts);
    assert.equal(app.tfDate(row), to);
    assert.equal(row.d, original.d, 'Creation day changed: ' + id);
    for (const [key, value] of Object.entries(original)) {
      if (!['tfRank', 'sd', 'tfDay', 'ts'].includes(key)) assert.deepEqual(clone(row[key]), value, id + '/' + key);
    }
  }
  assert.equal(state.todos['item-3'].sd, to);
  assert.deepEqual(state.memos, before.memos);
  assert.deepEqual(state.prep, before.prep);
  const committed = clone(state);
  assert.equal(app.tfCarryCommit(), false);
  assert.deepEqual(clone(state), committed, 'A double click must be inert');
  assert.equal(clock.writes, 1);
  run(`TF.search=true;TF.status='open';TF.from='${from}';TF.to='${from}';TF.q=''`);
  assert.deepEqual(ids(app.tfRows().filter(app.tfMatch)), []);
  run("TF.status='done'");
  assert.equal(app.tfRows().filter(app.tfMatch).length, 5);
  run(`TF.status='open';TF.from='${to}';TF.to='${to}';TF.q='表示本文と異なる'`);
  assert.deepEqual(ids(app.tfRows().filter(app.tfMatch)), ['item-5']);
  const restored = cloud.mergeStates(before, cloud.clRowsToState(cloud.clItems(state)));
  assert.deepEqual(clone(restored.todos), committed.todos);
  assert.deepEqual(clone(restored.memos), before.memos);
}

// A concurrent device may change the list while its old confirmation is still visible.
for (const change of [
  todos => { todos['item-3'].done = 1; },
  todos => { todos['item-1'].tfRank = 99; },
  todos => { todos.extra = task('別端末の追加', from, 6); }
]) {
  const state = todayFixture();
  const { app, clock } = session(state);
  assert.equal(app.tfCarryOpen(from), true);
  const changed = clone(state);
  change(changed.todos);
  app.saveLocal = () => { change(state.todos); }; // Another tab's change is merged at commit time.
  assert.equal(app.tfCarryCommit(), false);
  assert.deepEqual(clone(state), changed, 'Stale confirmation must preserve the concurrent revision');
  assert.equal(app.tfCarryCommit(), false, 'A stale dialog cannot authorize a second click');
  assert.equal(clock.writes, 0);
}

{
  const state = todayFixture();
  state.todos.existingMarker = { d: to, tfDay: to, tfRank: 20, tfDivider: 1, ts: 88 };
  const { app } = session(state);
  assert.equal(app.tfCarryOpen(from), true);
  assert.equal(app.tfCarryCommit(), true);
  const ordered = app.tfRows().filter(x => app.tfDate(x) === to).sort(app.tfOrder);
  assert.deepEqual(ids(ordered), ['nextFirst', 'existingMarker', 'nextLast', ...pending.filter(id => id !== 'marker')]);
}

{
  const state = todayFixture();
  state.todos.nextFirst.pin = to;
  state.todos.nextLast.pin = to;
  state.todos['item-1'].pin = from;
  state.todos['item-5'].pin = from;
  const { app } = session(state);
  assert.equal(app.tfCarryOpen(from), true);
  assert.equal(app.tfCarryCommit(), true);
  assert.equal(state.todos['item-1'].pin, to);
  assert.equal(state.todos['item-5'].pin, undefined);
  assert.equal(app.tdPinnedOn(to).length, 3);
}

function scheduledEntry(id) {
  return { p: '', t: '', ph: [], s: '09:00', e: '10:00', tdo: 1, ts: 150,
    acts: [{ td: id, t: '予定', c: '活動本文', s: '09:00', e: '10:00', m: 60 }] };
}
{
  const state = { todos: {}, memos: {}, entries: { [from]: {}, [to]: {} } };
  for (const [i, id] of ['simple', 'mixed', 'withPhoto', 'keyConflict', 'linkedDone', 'inProgress', 'activityMetadata', 'held', 'hibernating', 'deleted'].entries()) {
    state.todos[id] = task(id, from, i, { sd: from, s: '09:00', e: '10:00' });
    state.entries[from][id] = scheduledEntry(id);
  }
  state.entries[from].mixed.acts.push({ t: '別の実活動', s: '09:15', e: '09:30' });
  state.entries[from].withPhoto.ph = ['synthetic-photo'];
  state.entries[to].keyConflict = { p: '合成の滞在', t: '既存記録', ts: 75 };
  state.entries[from].linkedDone.acts[0].st = 'done';
  state.entries[from].inProgress.acts[0].st = 'wip';
  state.entries[from].activityMetadata.acts[0].due = from;
  state.todos.held.quit = 1;
  state.todos.hibernating.fl = { hib: 1 };
  state.todos.deleted.del = 1;
  const before = clone(state);
  const { app } = session(state);
  const preview = app.tfCarryPreview(from);
  assert.deepEqual(ids(preview.rows), ['simple']);
  assert.deepEqual(ids(preview.skipped).sort(), ['activityMetadata', 'inProgress', 'keyConflict', 'mixed', 'withPhoto']);
  assert.equal(app.tfCarryOpen(from), true);
  assert.equal(app.tfCarryCommit(), true);
  for (const id of Object.keys(before.todos).filter(id => id !== 'simple')) {
    assert.deepEqual(clone(state.todos[id]), before.todos[id]);
    assert.deepEqual(clone(state.entries[from][id]), before.entries[from][id]);
  }
  assert.deepEqual(clone(state.entries[to].keyConflict), before.entries[to].keyConflict);
  assert.deepEqual(Object.keys(state.entries[to]).sort(), ['keyConflict', 'simple']);
  assert.equal(state.entries[from].simple.del, 1);
  assert.ok(state.entries[from].simple.ts > before.entries[from].simple.ts);
  const moved = clone(state.entries[to].simple);
  assert.deepEqual({ ...moved, ts: 150 }, before.entries[from].simple);
  assert.equal(app.tdRowOf('simple').d, to);
  const restored = cloud.mergeStates(before, cloud.clRowsToState(cloud.clItems(state)));
  assert.deepEqual(clone(restored.entries), clone(state.entries), 'An older device must not resurrect a moved schedule');
  assert.deepEqual(clone(restored.todos), clone(state.todos));
}

// Exercise the rendered controls and their delegated click handlers, including saving a failed write.
{
  const state = todayFixture();
  delete state.todos.nextFirst;
  delete state.todos.nextLast;
  const before = clone(state);
  const { app, clock } = session(state, true);
  const root = { querySelectorAll: () => [] };
  const body = { scrollTop: 0 };
  const page = {
    innerHTML: '', classList: { add() {} }, querySelectorAll: () => [],
    querySelector: s => ({ '.tf-root': root, '.page-body': body }[s] || null)
  };
  const fields = { page, pgBk: {}, tfFrom: {}, tfTo: {}, tfQ: {}, tfStatus: {}, tfMessage: {} };
  Object.assign(app, {
    $: id => fields[id] || null, closePage() {}, plnSectionHtml: () => '', clearTimeout() {}
  });
  const click = dataset => root.onclick({ target: { closest: () => ({
    dataset, hasAttribute: a => a === 'data-day' && Object.hasOwn(dataset, 'day')
  }) } });
  const offer = 'data-carry-day="' + from + '"';
  app.tfRender(true);
  assert.ok(page.innerHTML.includes(offer));
  click({ carryDay: from });
  assert.ok(page.innerHTML.includes(from + ' の未完了5件'));
  assert.ok(page.innerHTML.includes(to));
  assert.ok(page.innerHTML.includes('data-action="carryYes"'));
  click({ action: 'carryNo' });
  assert.deepEqual(state, before);
  clock.day = to;
  app.tfRender(true);
  assert.ok(page.innerHTML.includes('あと 5件'));
  assert.ok(page.innerHTML.includes('前日までの未完了 · 5件'));
  const yesterdayButton = page.innerHTML.indexOf(offer + '>昨日の未完了を今日へ');
  assert.ok(yesterdayButton >= 0 && yesterdayButton < page.innerHTML.indexOf('id="tfPaper"'));
  click({ carryDay: from });
  assert.ok(page.innerHTML.includes(from + ' の未完了5件'));
  assert.ok(page.innerHTML.includes('合成項目 9'));
  click({ action: 'carryNo' });
  assert.deepEqual(state, before);
  click({ action: 'search' });
  assert.ok(!page.innerHTML.includes('data-carry-day'), 'Unbounded search cannot offer bulk carry');
  click({ day: '-1' });
  assert.equal(fields.tfFrom.value, from);
  assert.equal(fields.tfTo.value, from);
  fields.tfStatus.value = 'all';
  fields.tfQ.value = '';
  click({ action: 'find' });
  assert.ok(page.innerHTML.includes(offer), 'Yesterday remains selectable after midnight');
  for (const [status, keyword, end] of [['open', '合成', from], ['done', '', from], ['open', '', to]]) {
    fields.tfStatus.value = status;
    fields.tfQ.value = keyword;
    fields.tfTo.value = end;
    click({ action: 'find' });
    assert.ok(!page.innerHTML.includes('data-carry-day'), 'A partial date or keyword result cannot carry the whole day');
  }
  fields.tfStatus.value = 'open';
  fields.tfTo.value = from;
  click({ action: 'find' });
  assert.ok(page.innerHTML.includes(offer));
  click({ carryDay: from });
  app.localSaveFail = true;
  click({ action: 'carryYes' });
  assert.equal(clock.writes, 0, 'A failed preflight save must leave all tasks where they were');
  assert.deepEqual(clone(state), before);
  app.localSaveFail = false;
  const saveChange = app.mutate;
  app.mutate = fn => { saveChange(fn); app.localSaveFail = true; };
  click({ action: 'carryYes' });
  const moved = clone(state);
  assert.ok(page.innerHTML.includes('data-action="retryCarrySave"'));
  assert.equal(clock.writes, 1);
  let retries = 0;
  app.saveLocal = () => { retries++; app.localSaveFail = retries === 1; };
  click({ action: 'retryCarrySave' });
  assert.ok(page.innerHTML.includes('data-action="retryCarrySave"'));
  click({ action: 'retryCarrySave' });
  assert.ok(!page.innerHTML.includes('data-action="retryCarrySave"'));
  assert.equal(retries, 2);
  assert.equal(clock.writes, 1, 'Retry saves the same batch without moving or ranking it again');
  assert.deepEqual(clone(state), moved);
}

console.log('PASS: manual next-day carry, original wording and order, retained completions, date boundaries, stale confirmations, schedules and cloud merge.');
