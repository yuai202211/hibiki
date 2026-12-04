module.exports = function buildHomePlace(html) {
  function replace(before, after) {
    if (!html.includes(before) || html.indexOf(before) !== html.lastIndexOf(before)) {
      throw new Error('Home place build anchor changed: ' + before);
    }
    html = html.replace(before, () => after);
  }
  const anchor = '<script src="./dev/todo-carry.js?v=c50.42"></script>';
  replace(anchor, anchor + '<script src="./dev/home-place.js?v=c50.48"></script>');
  replace('plnMvDedup(out);',"plnMvDedup(out); if(out.homePlaceRename&&typeof normalizeHomePlaces==='function')normalizeHomePlaces(out);");
  const mutation = /snapshotDaily\(\);\s*fn\(\);/.exec(html);
  if (!mutation) throw new Error('Missing mutate entry point');
  replace(mutation[0],mutation[0]+" if(state.homePlaceRename&&typeof normalizeHomePlaces==='function')normalizeHomePlaces(state);");
  replace('const k=strHash(placeKey(nm));if(want.indexOf(k)',"const k=strHash(placeKey(nm==='自宅'&&state.homePlaceRename?state.homePlaceRename.from:nm));if(want.indexOf(k)");
  replace('const z=[a.t,a.c,a.dx,a.bz]','const z=[a.t,a.c,a.dx,a.bz,a.p]');
  replace("en.p===p||String(en.rt||'').indexOf(p)>=0","srPlaceMatches(en.p,p)||String(en.rt||'').indexOf(p)>=0||(en.acts||[]).some(a=>a&&srPlaceMatches(a.p,p))");
  replace("function srRowMin(","function srPlaceMatches(value,p){return value===p||(typeof value==='string'&&value.includes('→')&&value.split('→').some(stop=>stop.trim()===p));}\nfunction srRowMin(");
  return html;
};
