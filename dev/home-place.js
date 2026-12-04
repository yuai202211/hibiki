/* The previous name comes from the owner's synced preference. Only structured
   place fields participate. Free text, photos, record IDs and times stay intact. */
function normalizeHomePlaces(st) {
  const old = st.homePlaceRename && st.homePlaceRename.from;
  const home = '自宅';
  if (typeof old !== 'string' || !old || old === home) return;
  const letters = Array.from(old.replace(/\s/g,''));
  if (!letters.length) return;
  const escaped = letters.map(letter => letter.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  const alias = new RegExp('^' + escaped.join('\\s*') + '((?:\\s*前)?\\s*(?:周辺道路|路駐|付近))?$');

  function name(value) {
    if (typeof value !== 'string' || !value.includes(letters[0])) return value;
    const match = alias.exec(value.trim());
    return match ? home + (match[1] || '') : value;
  }
  function route(value) {
    if (typeof value !== 'string' || !value.includes(letters[0])) return value;
    return value.split('→').map(part => {
      const renamed = name(part);
      return renamed === part ? part : part.replace(part.trim(), renamed);
    }).join('→');
  }
  const next = row => (Number(row.ts) || 0) + 1;
  function renameRow(map, id, fields) {
    const row = map[id];
    if (!row || row.del) return;
    let copy;
    for (const field of fields) {
      const original = row[field];
      if (!original) continue;
      let value = original;
      if (field === 'acts' && Array.isArray(original)) {
        if (original.some(a => a && name(a.p) !== a.p)) {
          value = original.map(a => a && name(a.p) !== a.p ? {...a, p:name(a.p)} : a);
        }
      } else if (Array.isArray(original)) {
        if (original.some(p => name(p) !== p)) {
          value = original.map(name);
          if (field === 'pinPlaces') value = [...new Set(value)];
        }
      } else value = field === 'rt' ? route(original) : name(original);
      if (value !== original) {
        if (!copy) copy = {...row, ts:next(row)};
        copy[field] = value;
      }
    }
    if (copy) map[id] = copy;
  }
  function rekey(map, oldId, newId, row) {
    const previous = map[oldId];
    const target = map[newId];
    if (!target || (previous.ts || 0) > (target.ts || 0)) {
      map[newId] = {...row, ts:next(previous)};
    }
    map[oldId] = {del:1, ts:next(previous)};
  }
  for (const day in st.entries) {
    const records = st.entries[day];
    for (const id in records) renameRow(records, id, ['p','rt','acts']);
  }
  for (const day in st.plans) {
    const plans = st.plans[day];
    for (const id in plans) renameRow(plans, id, ['pl']);
  }
  for (const id in st.memos) renameRow(st.memos, id, ['pl']);
  for (const coll of ['prep','dep','rtm']) {
    const map = st[coll];
    for (const id in map) {
      const original = map[id];
      renameRow(map, id, ['from','to','to0','vias']);
      if (coll === 'rtm' && original !== map[id]) {
        const row = map[id], key = prepRtmId(row.from,row.to,row.tr,row.band);
        if (key !== id) { map[id] = original; rekey(map,id,key,row); }
      }
    }
  }
  for (const coll of ['places','arp','bedp','plreg']) {
    const map = st[coll];
    for (const id in map) {
      const row = map[id];
      if (!row || row.del) continue;
      const registered = coll === 'plreg', before = registered ? row.p : id;
      const after = name(before);
      if (after === before && !(registered && before === home && id === plId(old))) continue;
      const key = registered ? plId(after) : after;
      if (key === id) renameRow(map,id,['p']);
      else rekey(map,id,key,registered ? {...row,p:after} : row);
    }
  }
  renameRow(st,'_cfg',['pinPlaces']);
}
