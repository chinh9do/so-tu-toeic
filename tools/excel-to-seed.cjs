// Chuyển file Excel từ vựng thành www/data/my-vocabulary.json (bộ từ nạp sẵn trong app).
// Không bắt buộc phải chạy — file JSON đã được tạo sẵn trong gói.
// Cách chạy (cần Node.js): npm install exceljs && node tools/excel-to-seed.cjs Vocabulary.xlsx
const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');

// Sửa lỗi đã kiểm tra trong file gốc
const TOPIC_FIX = {
  'Maketing': 'Marketing',
  'Warreanties': 'Warranties',
  'Promotions, Pentions, and Awards': 'Promotions, Pensions, and Awards',
  'Ordering supplies': 'Ordering Supplies',
  'Applying and interviewing': 'Hiring and Training', // nhóm này là bài 13 (conduct, hire, mentor…)
};
const WORD_FIX = {
  'lookp up to': { word: 'look up to', examples: ['Many students look up to their teachers.'] },
  'dispute + N\nagure + about': { word: 'dispute', note: 'dispute + N = argue about + N', examples: ['They always dispute who throws the trash.', 'They always argue about who takes out the trash.'] },
  'dispute + N agure + about': { word: 'dispute', note: 'dispute + N = argue about + N', examples: ['They always dispute who throws the trash.', 'They always argue about who takes out the trash.'] },
};
const TEXT_FIX = [['a guarabtee', 'a guarantee']];

function cellText(cell) {
  if (!cell || cell.type === 1) return '';
  const v = cell.value;
  if (v == null) return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'object') {
    if (Array.isArray(v.richText)) return v.richText.map((r) => r.text || '').join('');
    if ('text' in v) return String(v.text ?? '');
    if ('result' in v) return v.result == null ? '' : String(v.result);
    return '';
  }
  return String(v);
}
function guessAccent(s) {
  if (/[ɝɚ]|t̬|ɑːr|ɔːr|ɪr\b|oʊ|ɛr/.test(s)) return 'us';
  if (/[ɒ]|əʊ|ɜː|eə|ɪə|ʊə/.test(s)) return 'uk';
  return '';
}
const lines = (s) => String(s || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
const fixText = (s) => TEXT_FIX.reduce((t, [a, b]) => t.split(a).join(b), s);

(async () => {
  const file = process.argv[2] || 'Vocabulary.xlsx';
  const out = process.argv[3] || path.join(__dirname, '..', 'www', 'data', 'my-vocabulary.json');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  const ws = wb.worksheets[0];
  const words = [];
  let topic = '', cur = null, topicSeen = new Map();
  ws.eachRow({ includeEmpty: false }, (row) => {
    const t = cellText(row.getCell(1)).trim();
    if (t) {
      topic = t.replace(/\s+/g, ' ');
      // a second block with a different spelling of an earlier topic keeps its own fixed name
      topic = TOPIC_FIX[topic] || topic;
    }
    const raw = cellText(row.getCell(2)).trim();
    if (raw) {
      const fix = WORD_FIX[raw] || WORD_FIX[raw.replace(/\s+/g, ' ')] || {};
      const ipa = cellText(row.getCell(3)).trim();
      const acc = guessAccent(ipa);
      cur = {
        topic,
        word: fix.word || raw.replace(/\s+/g, ' '),
        ipaUK: acc === 'us' ? '' : ipa,
        ipaUS: acc === 'uk' ? '' : ipa,
        pos: cellText(row.getCell(4)).trim().replace(/\s*;\s*/g, ', '),
        defEn: fixText(cellText(row.getCell(5)).trim()),
        meaningVi: cellText(row.getCell(6)).trim(),
        examples: fix.examples ? fix.examples.slice() : lines(cellText(row.getCell(7))),
        own: lines(cellText(row.getCell(8))),
        note: fix.note || '',
        _fixedExamples: !!fix.examples,
      };
      words.push(cur);
      if (!topicSeen.has(topic)) topicSeen.set(topic, true);
    } else if (cur) {
      if (!cur._fixedExamples) cur.examples.push(...lines(cellText(row.getCell(7))));
      cur.own.push(...lines(cellText(row.getCell(8))));
    }
  });
  // swap the examples that were pasted under the wrong word
  const fad = words.find((w) => w.word === 'fad');
  const insp = words.find((w) => w.word === 'inspiration');
  if (fad && insp && /inspiration/i.test(fad.examples.join(' ')) && /fad/i.test(insp.examples.join(' '))) {
    [fad.examples, insp.examples] = [insp.examples, fad.examples];
  }
  for (const w of words) delete w._fixedExamples;
  const notes = wb.worksheets.slice(1).map((s) => {
    const rows = [];
    s.eachRow({ includeEmpty: false }, (row) => {
      const r = [];
      for (let c = 1; c <= Math.min(s.columnCount || 8, 12); c++) r.push(cellText(row.getCell(c)).trim());
      while (r.length && !r[r.length - 1]) r.pop();
      if (r.some(Boolean)) rows.push(r);
    });
    return { title: s.name, rows };
  }).filter((n) => n.rows.length);
  const seed = { app: 'so-tu-toeic-seed', version: 1, source: path.basename(file), created: new Date().toISOString(), topicOrder: [...topicSeen.keys()], words, notes };
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(seed));
  console.log(`Đã tạo ${out}: ${words.length} từ, ${seed.topicOrder.length} chủ đề, ${notes.length} ghi chú`);
})();
