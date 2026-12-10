function srNorm(value) {
  return String(value || '').normalize('NFKC').toLowerCase()
    .replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
}

// Match spelling variants inside one place name, keeping route stops separate.
function srPlaceKey(name) {
  return srNorm(name).replace(/[\s・･·]+/g, '');
}

function srPlaceForms(place) {
  return String(place || '').split('→').map(srPlaceKey).filter(Boolean);
}

function srPlaceMatches(place, selected) {
  if (!place || !selected) return false;
  return srPlaceKey(place) === srPlaceKey(selected) ||
    srPlaceForms(place).includes(srPlaceKey(selected));
}

function srTextMatch(tokens, text, places) {
  return tokens.every(token => {
    if (text.includes(token)) return true;
    const key = srPlaceKey(token);
    return key && places.some(place => place.includes(key));
  });
}

function srTypeMatches(entry, selected) {
  if (entry.brNoteId) return selected.includes('booknote');
  const legacy = entry.mv ? 'move' : entry.k === 'incar' ? 'incar' : 'stay';
  const flags = typeof entry.mt === 'string' ? entry.mt : '';
  const types = {stay: 's', move: 'm', incar: 'c'};
  return selected.includes(legacy) || selected.some(type => types[type] && flags.includes(types[type]));
}

