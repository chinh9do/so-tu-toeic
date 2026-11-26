import { loadScript } from './ui.js';
import { S, lc, wordCard, UNCATEGORIZED } from './store.js';
import { statusOf, STATUS_LABEL } from './srs.js';
import { guessAccent, normPos } from './dict.js';
import { TOEIC_TOPICS } from './data/readings.js';

async function ensureExcelJS() {
  if (!window.ExcelJS) await loadScript('vendor/exceljs.min.js');
  if (!window.ExcelJS) throw new Error('Không tải được thư viện Excel');
  return window.ExcelJS;
}

// ExcelJS ValueType: Null 0, Merge 1, Number 2, String 3, Date 4, Hyperlink 5, Formula 6, SharedString 7, RichText 8, Boolean 9, Error 10
function cellText(cell) {
  if (!cell || cell.type === 1) return '';
  const v = cell.value;
  if (v == null) return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'object') {
    if (Array.isArray(v.richText)) return v.richText.map((r) => r.text || '').join('');
    if ('text' in v) return typeof v.text === 'object' && v.text.richText ? v.text.richText.map((r) => r.text).join('') : String(v.text ?? '');
    if ('result' in v) return v.result == null ? '' : String(v.result);
    if ('error' in v) return '';
    return '';
  }
  return String(v);
}

const HEADERS = {
  topic: ['chủ đề', 'topic', 'chu de', 'bài', 'lesson topic'],
  word: ['từ', 'từ vựng', 'word', 'vocabulary', 'term', 'tu vung'],
  ipa: ['phiên âm', 'ipa', 'pronunciation', 'phien am'],
  ipaUK: ['phiên âm uk', 'ipa uk', 'uk'],
  ipaUS: ['phiên âm us', 'ipa us', 'us'],
  pos: ['loại từ', 'pos', 'part of speech', 'word type', 'type', 'loai tu'],
  defEn: ['giải nghĩa en', 'giải nghĩa', 'definition', 'nghĩa en', 'english definition', 'định nghĩa', 'nghĩa tiếng anh'],
  meaningVi: ['nghĩa vi', 'nghĩa', 'nghĩa tiếng việt', 'meaning', 'vietnamese', 'tiếng việt', 'nghia'],
  examples: ['câu ví dụ', 'ví dụ', 'example', 'examples', 'vi du'],
  own: ['câu tự đặt', 'my sentence', 'câu của tôi', 'own sentence'],
  tags: ['thẻ', 'tags', 'tag'],
  family: ['họ từ', 'word family', 'family'],
};

function detectHeader(values) {
  const map = {};
  let hits = 0;
  values.forEach((raw, i) => {
    const t = lc(raw);
    if (!t) return;
    for (const [key, names] of Object.entries(HEADERS)) {
      if (names.includes(t) && !(key in map)) { map[key] = i; hits++; break; }
    }
  });
  return hits >= 2 && 'word' in map ? map : null;
}

function lev(a, b) {
  a = a.toLowerCase(); b = b.toLowerCase();
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]; dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}
export function suggestTopic(name) {
  const n = String(name || '').trim();
  if (!n) return '';
  let best = null;
  for (const t of TOEIC_TOPICS) {
    const d = lev(n, t);
    if (d === 0) return t;
    if (d <= Math.max(1, Math.floor(t.length / 8)) && (!best || d < best.d)) best = { t, d };
  }
  return best ? best.t : '';
}

/* ---------- Parse ---------- */
// Returns {sheets:[names], sheet, words:[raw], topics:[{name, count, suggestion, dupOf}], stats, extraSheets:[{name, rows}]}
export async function parseFile(file, sheetName = null) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.json')) throw new Error('File .json là bản sao lưu — dùng “Khôi phục bản sao lưu” trong Cài đặt.');
  if (name.endsWith('.csv') || name.endsWith('.tsv') || file.type === 'text/csv') {
    const text = await file.text();
    const rows = parseCSV(text, name.endsWith('.tsv') ? '\t' : null);
    return finish(rowsToWords(rows.map((r) => r.map((v) => ({ text: v, merged: false })))), ['CSV'], 'CSV', []);
  }
  if (name.endsWith('.xls') && !name.endsWith('.xlsx')) throw new Error('File .xls (Excel cũ) chưa hỗ trợ. Mở bằng Excel rồi “Lưu thành” .xlsx.');
  const ExcelJS = await ensureExcelJS();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await file.arrayBuffer());
  const sheets = wb.worksheets.map((w) => w.name);
  if (!sheets.length) throw new Error('File không có sheet nào');
  let ws = sheetName ? wb.getWorksheet(sheetName) : null;
  if (!ws) ws = wb.worksheets.find((w) => /từ vựng|vocab|words?/i.test(w.name)) || wb.worksheets[0];
  const rows = sheetRows(ws);
  const extra = wb.worksheets.filter((w) => w !== ws).map((w) => ({ name: w.name, rows: sheetRows(w).map((r) => r.map((c) => c.text)).filter((r) => r.some((x) => x.trim())) })).filter((s) => s.rows.length);
  return finish(rowsToWords(rows), sheets, ws.name, extra);
}

function sheetRows(ws) {
  const rows = [];
  const maxCol = Math.min(ws.columnCount || 12, 30);
  ws.eachRow({ includeEmpty: true }, (row, rowNumber) => {
    const cells = [];
    for (let c = 1; c <= maxCol; c++) {
      const cell = row.getCell(c);
      cells.push({ text: cellText(cell).trim(), merged: cell.type === 1 });
    }
    rows[rowNumber - 1] = cells;
  });
  return rows.filter(Boolean);
}

function rowsToWords(rows) {
  let start = 0;
  let map = null;
  if (rows.length) {
    map = detectHeader(rows[0].map((c) => c.text));
    if (map) start = 1;
  }
  const col = map || { topic: 0, word: 1, ipa: 2, pos: 3, defEn: 4, meaningVi: 5, examples: 6, own: 7 };
  const get = (r, k) => (k in col && r[col[k]] ? r[col[k]].text : '');
  const words = [];
  let topic = '';
  let cur = null;
  for (let i = start; i < rows.length; i++) {
    const r = rows[i];
    if (!r) continue;
    const t = get(r, 'topic');
    if (t) topic = t.replace(/\s+/g, ' ').trim();
    const w = get(r, 'word');
    const lines = (s) => String(s || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
    if (w) {
      const ipa = get(r, 'ipa');
      let ipaUK = get(r, 'ipaUK'), ipaUS = get(r, 'ipaUS');
      if (ipa && !ipaUK && !ipaUS) {
        const acc = guessAccent(ipa);
        if (acc === 'us') ipaUS = ipa; else if (acc === 'uk') ipaUK = ipa; else { ipaUK = ipa; ipaUS = ipa; }
      }
      cur = {
        topic, word: w.replace(/\s+/g, ' ').trim(), ipaUK, ipaUS,
        pos: normPos(get(r, 'pos')), defEn: get(r, 'defEn'), meaningVi: get(r, 'meaningVi'),
        examples: lines(get(r, 'examples')), own: lines(get(r, 'own')),
        tags: get(r, 'tags'), family: get(r, 'family'),
      };
      words.push(cur);
    } else if (cur) {
      // continuation row (merged word cell): extra examples / own sentences
      cur.examples.push(...lines(get(r, 'examples')));
      cur.own.push(...lines(get(r, 'own')));
    }
  }
  return words;
}

function finish(words, sheets, sheet, extraSheets) {
  // merge duplicates inside the file
  const byKey = new Map();
  const out = [];
  for (const w of words) {
    const k = lc(w.word);
    if (byKey.has(k)) {
      const a = byKey.get(k);
      for (const e of w.examples) if (!a.examples.includes(e)) a.examples.push(e);
      for (const e of w.own) if (!a.own.includes(e)) a.own.push(e);
      a.meaningVi ||= w.meaningVi; a.defEn ||= w.defEn; a.pos ||= w.pos;
    } else { byKey.set(k, w); out.push(w); }
  }
  const topicNames = [];
  for (const w of out) { const t = w.topic || UNCATEGORIZED; if (!topicNames.includes(t)) topicNames.push(t); }
  const seenCanon = new Map();
  const topics = topicNames.map((name) => {
    const count = out.filter((w) => (w.topic || UNCATEGORIZED) === name).length;
    let suggestion = name === UNCATEGORIZED ? '' : suggestTopic(name);
    let dupOf = '';
    const key = lc(suggestion || name);
    if (seenCanon.has(key)) { dupOf = seenCanon.get(key); suggestion = ''; }
    else seenCanon.set(key, name);
    return { name, count, suggestion: suggestion && suggestion !== name ? suggestion : '', dupOf };
  });
  const stats = {
    total: out.length,
    noVi: out.filter((w) => !w.meaningVi).length,
    noEx: out.filter((w) => !w.examples.length).length,
    noIpa: out.filter((w) => !w.ipaUK && !w.ipaUS).length,
    existing: out.filter((w) => [...S.words.values()].some((x) => lc(x.word) === lc(w.word))).length,
  };
  return { sheets, sheet, words: out, topics, stats, extraSheets };
}

function parseCSV(text, delim) {
  text = text.replace(/^\uFEFF/, '');
  if (!delim) {
    const first = text.split('\n')[0] || '';
    delim = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : (first.includes('\t') ? '\t' : ',');
  }
  const rows = [];
  let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.map((r) => r.map((x) => x.trim()));
}

/* ---------- Export ---------- */
export async function exportWorkbook() {
  const ExcelJS = await ensureExcelJS();
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Sổ từ TOEIC';
  wb.created = new Date();
  const ws = wb.addWorksheet('Từ vựng', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = [
    { header: 'Chủ đề', width: 22 }, { header: 'Từ vựng', width: 20 }, { header: 'Phiên âm UK', width: 18 }, { header: 'Phiên âm US', width: 18 },
    { header: 'Loại từ', width: 9 }, { header: 'Giải nghĩa EN', width: 40 }, { header: 'Nghĩa VI', width: 30 }, { header: 'Câu ví dụ', width: 60 },
    { header: 'Câu tự đặt', width: 45 }, { header: 'Họ từ', width: 28 }, { header: 'Thẻ', width: 16 }, { header: 'Trạng thái', width: 12 },
    { header: 'Ôn lần tới', width: 13 }, { header: 'Số lần ôn', width: 10 },
  ];
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  head.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3443B5' } };
  const order = new Map(S.meta.topicOrder.map((t, i) => [t, i]));
  const words = [...S.words.values()].sort((a, b) => ((order.get(a.topic) ?? 999) - (order.get(b.topic) ?? 999)) || (a.seq || 0) - (b.seq || 0));
  for (const w of words) {
    const c = wordCard(w.id);
    const st = statusOf(c);
    const row = ws.addRow([
      w.topic, w.word, w.ipaUK, w.ipaUS, w.pos, w.defEn, w.meaningVi, w.examples.join('\n'), w.own.join('\n'), w.family, (w.tags || []).join(', '),
      STATUS_LABEL[st] || '', c && c.fsrs.state ? new Date(c.fsrs.due) : null, c ? c.fsrs.reps : 0,
    ]);
    row.alignment = { vertical: 'top', wrapText: true };
  }
  ws.getColumn(13).numFmt = 'dd/mm/yyyy';
  for (const n of S.notes) {
    const name = String(n.title || 'Ghi chú').replace(/[\\/*?:[\]]/g, ' ').slice(0, 31) || 'Ghi chú';
    if (wb.getWorksheet(name)) continue;
    const ns = wb.addWorksheet(name);
    for (const r of n.rows || []) ns.addRow(r);
    ns.columns.forEach((col) => { col.width = 28; });
  }
  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
