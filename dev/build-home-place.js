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
  replace("en.p===p||String(en.rt||'').indexOf(p)>=0","srPlaceMatches(en.p,p)||srPlaceMatches(en.rt,p)||String(en.rt||'').includes(p)||(en.acts||[]).some(a=>a&&srPlaceMatches(a.p,p))");
  replace(anchor,anchor+'<script src="./dev/diary-search.js?v=c50.52"></script>');
  replace(html.match(/function srNorm\(s\)\{[^\r\n]*?;\}/)[0], '');
  replace("const z=[en.p,en.rt,en.t]","const z=[en.p,en.rt,en.t].concat(Array.isArray(en.rtc)?en.rtc:[])");
  replace("const ty=en.brNoteId?'booknote':en.mv?'move':en.k==='incar'?'incar':'stay';if(SRQ.ty.indexOf(ty)<0)continue;","if(!srTypeMatches(en,SRQ.ty))continue;");
  replace("const rt=srRecText(en);if(!toks.every(t=>rt.indexOf(t)>=0))","const rt=srRecText(en),places=srPlaceForms(en.p).concat(srPlaceForms(en.rt));if(!srTextMatch(toks,rt,places))");
  replace("return toks.every(t=>x.indexOf(t)>=0);","return srTextMatch(toks,x,places.concat(srPlaceForms(a.p)));");
  replace("tm=setTimeout(()=>{SRQ.q=q.value;SRQ.lim=60;","SRQ.q=q.value;tm=setTimeout(()=>{if(!q.isConnected)return;SRQ.lim=60;");
  return html;
};
