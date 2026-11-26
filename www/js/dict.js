// Free Dictionary API (https://dictionaryapi.dev) — no key, CORS enabled.
const POS_MAP = { noun: 'n', verb: 'v', adjective: 'adj', adverb: 'adv', pronoun: 'pron', preposition: 'prep', conjunction: 'conj', interjection: 'interj', determiner: 'det', exclamation: 'interj' };

async function fetchJSON(url, ms = 12000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    let r;
    try { r = await fetch(url, { signal: ctrl.signal }); }
    catch (e) { throw new Error(e.name === 'AbortError' ? 'Từ điển phản hồi quá lâu, thử lại sau' : 'Không kết nối được từ điển — kiểm tra mạng'); }
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('Từ điển trả về lỗi ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

export async function lookupDictionary(word) {
  word = String(word || '').trim();
  if (!word) return null;
  if (!navigator.onLine) throw new Error('Đang offline — không tra được từ điển');
  const data = await fetchJSON('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(word.toLowerCase()));
  if (!Array.isArray(data) || !data.length) return null;
  const out = { word: data[0].word || word, ipaUK: '', ipaUS: '', audioUK: '', audioUS: '', pos: '', defEn: '', examples: [] };
  let generic = '';
  for (const entry of data) {
    if (!generic && entry.phonetic) generic = entry.phonetic;
    for (const p of entry.phonetics || []) {
      const audio = p.audio || '';
      if (/-uk\.mp3$/i.test(audio)) { out.audioUK ||= audio; if (p.text) out.ipaUK ||= p.text; }
      else if (/-us\.mp3$/i.test(audio)) { out.audioUS ||= audio; if (p.text) out.ipaUS ||= p.text; }
      else if (p.text && !generic) generic = p.text;
    }
  }
  if (generic) {
    const acc = guessAccent(generic);
    if (acc === 'us') out.ipaUS ||= generic;
    else if (acc === 'uk') out.ipaUK ||= generic;
    else { out.ipaUK ||= generic; out.ipaUS ||= generic; }
  }
  const posSet = [];
  for (const entry of data) {
    for (const m of entry.meanings || []) {
      const pos = POS_MAP[m.partOfSpeech] || m.partOfSpeech;
      if (pos && !posSet.includes(pos)) posSet.push(pos);
      for (const d of m.definitions || []) {
        if (!out.defEn && d.definition) out.defEn = d.definition;
        if (d.example && out.examples.length < 3) out.examples.push(d.example.replace(/^./, (c) => c.toUpperCase()));
      }
    }
  }
  out.pos = posSet.slice(0, 2).join(', ');
  return out;
}

// Decide whether an IPA string looks British or American
export function guessAccent(ipa) {
  const s = String(ipa || '');
  if (/[ɝɚ]|t̬|ɑːr|ɔːr|ɪr\b|oʊ|ɛr/.test(s)) return 'us';
  if (/[ɒ]|əʊ|ɜː|eə|ɪə|ʊə/.test(s)) return 'uk';
  return '';
}

// Candidate base forms for an inflected token (disputes → dispute, studied → study…)
export function lemmaCandidates(token) {
  const t = String(token || '').toLowerCase().replace(/[’']s$/, '').replace(/[^a-z-]/g, '');
  if (!t) return [];
  const c = [t];
  const add = (x) => { if (x && x.length > 1 && !c.includes(x)) c.push(x); };
  if (t.endsWith('ies')) add(t.slice(0, -3) + 'y');
  if (t.endsWith('es')) add(t.slice(0, -2));
  if (t.endsWith('s') && !t.endsWith('ss')) add(t.slice(0, -1));
  if (t.endsWith('ied')) add(t.slice(0, -3) + 'y');
  if (t.endsWith('ed')) { add(t.slice(0, -2)); add(t.slice(0, -1)); if (/(.)\1ed$/.test(t)) add(t.slice(0, -3)); }
  if (t.endsWith('ing')) { add(t.slice(0, -3)); add(t.slice(0, -3) + 'e'); if (/(.)\1ing$/.test(t)) add(t.slice(0, -4)); }
  if (t.endsWith('ly')) { add(t.slice(0, -2)); if (t.endsWith('ily')) add(t.slice(0, -3) + 'y'); }
  if (t.endsWith('er')) add(t.slice(0, -2));
  if (t.endsWith('est')) add(t.slice(0, -3));
  return c;
}

export function normPos(p) {
  const s = String(p || '').toLowerCase().trim();
  if (!s) return '';
  return s.split(/[;,/]+/).map((x) => x.trim()).filter(Boolean).map((x) => POS_MAP[x] || x.replace(/\.$/, '')).join(', ');
}
