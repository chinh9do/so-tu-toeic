// Nạp bộ từ đã chuẩn bị sẵn từ file Excel của bạn (www/data/my-vocabulary.json)
import { S, saveWordsBulk, saveNote, saveMeta, findWordByText, noteIdFor } from './store.js';

export const SEED1 = 'data/my-vocabulary.json';
export const PACK2 = 'data/vocab-pack-2.json';

export async function seedAvailable(url = SEED1) {
  try { const r = await fetch(url); return r.ok; } catch { return false; }
}

export async function importSeed(url = SEED1) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw new Error('Không tìm thấy bộ từ có sẵn (data/my-vocabulary.json)');
  const seed = await r.json();
  if (seed.app !== 'so-tu-toeic-seed' || !Array.isArray(seed.words)) throw new Error('File bộ từ có sẵn không đúng định dạng');
  for (const t of seed.topicOrder || []) if (!S.meta.topicOrder.includes(t)) S.meta.topicOrder.push(t);
  const toSave = [];
  let added = 0, merged = 0;
  for (const w of seed.words) {
    const ex = findWordByText(w.word);
    if (ex) {
      const m = { ...ex };
      for (const k of ['ipaUK', 'ipaUS', 'pos', 'defEn', 'meaningVi', 'note']) if (!m[k] && w[k]) m[k] = w[k];
      m.examples = [...new Set([...ex.examples, ...(w.examples || [])])];
      m.own = [...new Set([...ex.own, ...(w.own || [])])];
      toSave.push(m); merged++;
    } else { toSave.push(w); added++; }
  }
  await saveWordsBulk(toSave);
  let order = S.notes.length;
  for (const n of seed.notes || []) {
    const existing = S.notes.find((x) => x.title === n.title && x.source === seed.source);
    await saveNote({ id: existing?.id || noteIdFor(seed.source, n.title), title: n.title, rows: n.rows, source: seed.source, order: existing?.order ?? order++, created: Date.now() });
  }
  await saveMeta(seed.id === 'pack2' ? { pack2Imported: true } : { seedImported: true });
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  return { added, merged, notes: (seed.notes || []).length };
}
