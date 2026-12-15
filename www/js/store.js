import * as db from './db.js';
import * as srs from './srs.js';
import { startOfDay, dayKey, DAY } from './ui.js';

export const DEFAULTS = {
  accent: 'uk',            // 'uk' | 'us'
  voiceUK: '',
  voiceUS: '',
  rate: 0.9,
  autoSpeak: true,
  realAudio: true,         // prefer recorded audio from the dictionary when online
  dailyGoal: 30,           // số thẻ cần ôn mỗi ngày để giữ chuỗi
  streakFreeze: true,      // cho phép nghỉ 1 ngày mỗi 7 ngày mà không mất chuỗi
  newPerDay: 15,
  maxReviews: 150,
  retention: 0.9,
  grammarCards: true,
  grammarNewPerDay: 3,
  remindOn: false,
  remindTime: '20:30',
  aiProvider: 'none',      // 'none' | 'gemini' | 'openai'
  aiKey: '',
  aiModel: 'gemini-flash-latest',
  aiBaseUrl: '',
  mmEmail: '',
};

export const S = {
  words: new Map(),
  cards: new Map(),
  logs: [],
  readings: [],
  notes: [],
  settings: { ...DEFAULTS },
  meta: metaDefaults(),
  local: localDefaults(), // device-only state (sync config/progress) — never synced or backed up
};
function localDefaults() { return { fbConfig: null, syncedUid: null, lastSrv: {}, outbox: {} }; }

// Sync hook: sync.js sets this to receive "record changed" notifications. key = 'col/id'
export const hooks = { change: null, all: null };
const dirty = (...keys) => { if (hooks.change) for (const k of keys) hooks.change(k); };
export const dayOfTs = (ts) => dayKey(ts);
function metaDefaults() { return { topicOrder: [], readDone: [], pins: [], lastBackup: null, seq: 0 }; }

export const UNCATEGORIZED = 'Chưa phân loại';

export async function loadAll() {
  const [words, cards, logs, readings, notes, kv] = await Promise.all(
    ['words', 'cards', 'logs', 'readings', 'notes', 'kv'].map((s) => db.getAll(s)));
  S.words = new Map(words.map((w) => [w.id, w]));
  S.cards = new Map(cards.map((c) => [c.id, c]));
  S.logs = logs.sort((a, b) => a.ts - b.ts);
  S.readings = readings.sort((a, b) => (a.created || 0) - (b.created || 0));
  S.notes = notes.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const kvMap = Object.fromEntries(kv.map((k) => [k.key, k.value]));
  S.settings = { ...DEFAULTS, ...(kvMap.settings || {}) };
  S.meta = { ...metaDefaults(), ...(kvMap.meta || {}) };
  S.local = { ...localDefaults(), ...(kvMap.local || {}) };
  srs.initScheduler(S.settings.retention);
  // Mục tiêu ngày chỉ áp dụng từ hôm bật tính năng; những ngày trước đó vẫn tính theo quy tắc cũ (có ôn là được)
  if (!Array.isArray(S.meta.goalHistory) || !S.meta.goalHistory.length) {
    S.meta.goalHistory = [{ from: dayKey(), goal: S.settings.dailyGoal }];
    await db.put('kv', { key: 'meta', value: S.meta });
  }
}

// Settings that follow the user across devices (AI key, voices, reminders stay on each device)
export const SYNCED_SETTINGS = ['accent', 'rate', 'autoSpeak', 'realAudio', 'newPerDay', 'maxReviews', 'retention', 'grammarCards', 'grammarNewPerDay', 'dailyGoal', 'streakFreeze'];
export const GOAL_MIN = 10, GOAL_MAX = 200;

export async function saveSettings(patch, { fromSync = false } = {}) {
  const goalBefore = 'dailyGoal' in patch && !fromSync ? { goal: S.settings.dailyGoal, met: todayGoal().met } : null;
  Object.assign(S.settings, patch);
  await db.put('kv', { key: 'settings', value: S.settings });
  if ('retention' in patch) srs.initScheduler(S.settings.retention);
  if (goalBefore) {
    // ghi lại mục tiêu theo ngày để đổi mục tiêu không làm sai các ngày đã qua.
    // Nâng mục tiêu khi hôm nay đã đạt → áp dụng từ ngày mai, không làm mất ngày hôm nay.
    const today = dayKey();
    const from = goalBefore.met && S.settings.dailyGoal > goalBefore.goal ? dayKey(startOfDay() + DAY + 3600e3) : today;
    const h = (S.meta.goalHistory || []).filter((e) => e.from < today);
    if (from !== today) h.push({ from: today, goal: goalForDay(today) ?? goalBefore.goal });
    h.push({ from, goal: S.settings.dailyGoal });
    S.meta.goalHistory = h.sort((a, b) => (a.from < b.from ? -1 : 1));
  }
  if (!fromSync && Object.keys(patch).some((k) => SYNCED_SETTINGS.includes(k))) { S.meta.updated = Date.now(); await db.put('kv', { key: 'meta', value: S.meta }); dirty('state/meta'); }
}
export async function saveMeta(patch, { fromSync = false } = {}) {
  Object.assign(S.meta, patch);
  if (!fromSync) S.meta.updated = Date.now();
  await db.put('kv', { key: 'meta', value: S.meta });
  if (!fromSync) dirty('state/meta');
}
export async function saveLocal(patch) {
  Object.assign(S.local, patch);
  await db.put('kv', { key: 'local', value: S.local });
}

// Stable id for a note imported from a given file/sheet (so re-imports on other devices don't duplicate)
export function noteIdFor(source, title) {
  let h = 2166136261;
  for (const c of String(source) + '|' + String(title)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return 'n' + (h >>> 0).toString(36);
}
export function uid(prefix = '') {
  const r = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
  return prefix + r.replace(/-/g, '').slice(0, 16);
}

export const lc = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

export function cleanWord(w) {
  const arr = (v) => (Array.isArray(v) ? v : String(v || '').split('\n')).map((x) => String(x).trim()).filter(Boolean);
  return {
    id: w.id || uid('w'),
    word: String(w.word || '').trim().replace(/\s+/g, ' '),
    ipaUK: String(w.ipaUK || '').trim(),
    ipaUS: String(w.ipaUS || '').trim(),
    audioUK: w.audioUK || '',
    audioUS: w.audioUS || '',
    pos: String(w.pos || '').trim(),
    defEn: String(w.defEn || '').trim(),
    meaningVi: String(w.meaningVi || '').trim(),
    examples: arr(w.examples),
    own: arr(w.own),
    topic: String(w.topic || '').trim(),
    tags: Array.isArray(w.tags) ? w.tags : String(w.tags || '').split(',').map((t) => t.trim()).filter(Boolean),
    family: String(w.family || '').trim(),
    note: String(w.note || '').trim(),
    flagged: !!w.flagged,
    created: w.created || Date.now(),
    seq: w.seq ?? 0,
    updated: Date.now(),
  };
}

export function findWordByText(text) {
  const t = lc(text);
  for (const w of S.words.values()) if (lc(w.word) === t) return w;
  return null;
}

export const wordCardId = (wordId) => 'w:' + wordId;
export const wordCard = (wordId) => S.cards.get(wordCardId(wordId));

function nextSeq() { S.meta.seq = (S.meta.seq || 0) + 1; return S.meta.seq; }

function ensureTopic(topic) {
  if (!topic) return false;
  if (!S.meta.topicOrder.includes(topic)) { S.meta.topicOrder.push(topic); return true; }
  return false;
}

export async function saveWord(input, { schedule = true } = {}) {
  const w = cleanWord(input);
  if (!input.seq) w.seq = nextSeq();
  const ops = [{ store: 'words', op: 'put', value: w }];
  let card = wordCard(w.id);
  const hadCard = !!card;
  if (!card && schedule) {
    card = srs.newCard(wordCardId(w.id), 'word', w.id);
    card.updated = Date.now();
    ops.push({ store: 'cards', op: 'put', value: card });
  }
  const newTopic = ensureTopic(w.topic);
  if (newTopic) S.meta.updated = Date.now();
  ops.push({ store: 'kv', op: 'put', value: { key: 'meta', value: S.meta } });
  await db.batch(ops);
  S.words.set(w.id, w);
  if (card) S.cards.set(card.id, card);
  dirty('words/' + w.id, ...(card && !hadCard ? ['cards/' + card.id] : []), ...(newTopic ? ['state/meta'] : []));
  return w;
}

// Bulk save (import). words: cleaned word objects; one transaction.
export async function saveWordsBulk(words, { schedule = true } = {}) {
  const ops = [];
  for (const raw of words) {
    const w = cleanWord(raw);
    if (!raw.seq) w.seq = nextSeq();
    ops.push({ store: 'words', op: 'put', value: w });
    S.words.set(w.id, w);
    if (schedule && !wordCard(w.id)) {
      const c = srs.newCard(wordCardId(w.id), 'word', w.id);
      c.updated = Date.now();
      ops.push({ store: 'cards', op: 'put', value: c });
      S.cards.set(c.id, c);
    }
    ensureTopic(w.topic);
  }
  S.meta.updated = Date.now();
  ops.push({ store: 'kv', op: 'put', value: { key: 'meta', value: S.meta } });
  await db.batch(ops);
  dirty(...ops.filter((o) => o.store === 'words' || o.store === 'cards').map((o) => o.store + '/' + o.value.id), 'state/meta');
}

export async function deleteWord(id) {
  await db.batch([{ store: 'words', op: 'delete', key: id }, { store: 'cards', op: 'delete', key: wordCardId(id) }]);
  S.words.delete(id);
  S.cards.delete(wordCardId(id));
  dirty('words/' + id, 'cards/' + wordCardId(id));
}

export async function saveCard(card) {
  card.updated = Date.now();
  await db.put('cards', card);
  S.cards.set(card.id, card);
  dirty('cards/' + card.id);
}

export async function addLog(entry) {
  entry.id = uid('l');
  await db.put('logs', entry);
  S.logs.push(entry);
  dirty('logday/' + dayKey(entry.ts));
  return entry;
}
export async function removeLog(id) {
  const l = S.logs.find((x) => x.id === id);
  await db.del('logs', id);
  S.logs = S.logs.filter((x) => x.id !== id);
  if (l) dirty('logdel/' + dayKey(l.ts) + '/' + id);
}

/* ---------- Topics ---------- */
export function topicList() {
  const counts = new Map();
  for (const w of S.words.values()) {
    const t = w.topic || UNCATEGORIZED;
    if (!counts.has(t)) counts.set(t, []);
    counts.get(t).push(w);
  }
  const order = S.meta.topicOrder.filter((t) => counts.has(t));
  for (const t of counts.keys()) if (!order.includes(t)) order.push(t);
  return order.map((name) => ({ name, words: counts.get(name).sort((a, b) => (a.seq || 0) - (b.seq || 0)) }));
}

export async function renameTopic(oldName, newName) {
  newName = newName.trim();
  if (!newName || newName === oldName) return;
  const ops = [];
  for (const w of S.words.values()) {
    if ((w.topic || UNCATEGORIZED) === oldName) {
      w.topic = newName === UNCATEGORIZED ? '' : newName;
      ops.push({ store: 'words', op: 'put', value: w });
    }
  }
  const order = S.meta.topicOrder.slice();
  const i = order.indexOf(oldName);
  const j = order.indexOf(newName);
  if (i >= 0 && j < 0) order[i] = newName;
  else if (i >= 0) order.splice(i, 1);
  S.meta.topicOrder = order;
  S.meta.updated = Date.now();
  for (const o of ops) o.value.updated = Date.now();
  ops.push({ store: 'kv', op: 'put', value: { key: 'meta', value: S.meta } });
  await db.batch(ops);
  dirty(...ops.filter((o) => o.store === 'words').map((o) => 'words/' + o.value.id), 'state/meta');
}

/* ---------- Stats ---------- */
export function wordStatus(w) { return srs.statusOf(wordCard(w.id)); }

export function counts() {
  const c = { total: 0, new: 0, learning: 0, known: 0, off: 0, none: 0, flagged: 0 };
  for (const w of S.words.values()) {
    c.total++;
    c[wordStatus(w)]++;
    if (w.flagged) c.flagged++;
  }
  return c;
}

export function logsSince(ts) { return S.logs.filter((l) => l.ts >= ts); }

export function newIntroducedToday(kind) {
  const t0 = startOfDay();
  return S.logs.filter((l) => l.ts >= t0 && l.wasNew && l.kind === kind).length;
}
export function reviewsDoneToday() {
  const t0 = startOfDay();
  return S.logs.filter((l) => l.ts >= t0 && !l.wasNew).length;
}

/* ---------- Mục tiêu ngày & chuỗi ngày ---------- */
// Số thẻ KHÁC NHAU đã chấm trong mỗi ngày (chấm lại cùng một thẻ không tính thêm)
function cardsByDay() {
  const m = new Map();
  for (const l of S.logs) {
    const k = dayKey(l.ts);
    if (!m.has(k)) m.set(k, new Set());
    m.get(k).add(l.cardId);
  }
  return m;
}
// Lượt ôn sớm nhất (S.logs không phải lúc nào cũng xếp theo thời gian)
function firstLogTs() {
  let min = Date.now();
  for (const l of S.logs) if (l.ts < min) min = l.ts;
  return min;
}
// Mục tiêu áp dụng cho một ngày (null = ngày trước khi có tính năng mục tiêu)
export function goalForDay(day) {
  let g = null;
  for (const e of S.meta.goalHistory || []) if (e.from <= day) g = e.goal;
  return g;
}
function dayMet(day, byDay) {
  const n = byDay.get(day)?.size || 0;
  if (!n) return false;
  const g = goalForDay(day);
  if (g == null) return true;
  return n >= g || (S.meta.clearedDays || []).includes(day);
}

export function todayGoal() {
  const byDay = cardsByDay();
  const today = dayKey();
  const done = byDay.get(today)?.size || 0;
  const goal = goalForDay(today) ?? S.settings.dailyGoal;
  return { done, goal, met: dayMet(today, byDay), left: Math.max(0, goal - done) };
}

// Đánh dấu hôm nay đã ôn hết mọi thẻ có thể ôn (không đủ thẻ để đạt mục tiêu)
export async function markTodayCleared() {
  const today = dayKey();
  if ((S.meta.clearedDays || []).includes(today)) return;
  await saveMeta({ clearedDays: [...(S.meta.clearedDays || []), today].sort().slice(-60) });
}

// Chuỗi ngày đạt mục tiêu. Hôm nay chưa đạt thì chuỗi vẫn tính đến hôm qua.
// Ngày nghỉ (streakFreeze): bỏ lỡ 1 ngày mà ngày trước đó có đạt, tối đa 1 lần trong 7 ngày.
export function streak() {
  const byDay = cardsByDay();
  const met = (t) => dayMet(dayKey(t), byDay);
  const freeze = !!S.settings.streakFreeze;
  const todayMet = met(Date.now());
  let n = 0, t = startOfDay(), step = 0, lastFreeze = -Infinity;
  const frozen = [];
  if (!todayMet) t -= DAY;
  const earliest = startOfDay(firstLogTs());
  while (t >= earliest) {
    if (met(t)) n++;
    else if (freeze && step - lastFreeze >= 7 && t - DAY >= earliest && met(t - DAY)) { frozen.push(dayKey(t)); lastFreeze = step; }
    else break;
    t -= DAY; step++;
  }
  return { days: n, today: todayMet, frozen };
}

export function bestStreak() {
  if (!S.logs.length) return 0;
  const byDay = cardsByDay();
  const end = startOfDay();
  let best = 0, run = 0, i = 0, lastFreeze = -Infinity;
  for (let t = startOfDay(firstLogTs()); t <= end; t += DAY, i++) {
    if (dayMet(dayKey(t), byDay)) { run++; best = Math.max(best, run); }
    else if (t === end) { /* hôm nay chưa xong — chưa tính là bỏ lỡ */ }
    else if (S.settings.streakFreeze && run > 0 && i - lastFreeze >= 7 && dayMet(dayKey(t + DAY), byDay)) lastFreeze = i;
    else run = 0;
  }
  return Math.max(best, streak().days);
}

export function last7Days() {
  const byDay = cardsByDay();
  const out = [];
  const names = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  for (let i = 6; i >= 0; i--) {
    const t = startOfDay(Date.now() - i * DAY);
    const k = dayKey(t);
    out.push({ label: i === 0 ? 'Nay' : names[new Date(t).getDay()], n: byDay.get(k)?.size || 0, met: dayMet(k, byDay), today: i === 0 });
  }
  return out;
}

/* ---------- Due computation ---------- */
// Returns {reviews:[card], fresh:[card]} (fresh = new cards allowed today)
export function dueBuckets({ kind = 'all', topic = null, extraNew = 0, now = Date.now() } = {}) {
  const reviews = [];
  const freshWords = [];
  const freshGrammar = [];
  for (const c of S.cards.values()) {
    if (c.suspended) continue;
    if (kind !== 'all' && c.kind !== kind) continue;
    if (c.kind === 'grammar' && !S.settings.grammarCards) continue;
    if (c.kind === 'word') {
      const w = S.words.get(c.refId);
      if (!w) continue;
      if (topic && (w.topic || UNCATEGORIZED) !== topic) continue;
    } else if (topic) continue;
    if (c.fsrs.state === srs.State.New) (c.kind === 'word' ? freshWords : freshGrammar).push(c);
    else if (c.fsrs.due <= now) reviews.push(c);
  }
  reviews.sort((a, b) => a.fsrs.due - b.fsrs.due);
  const order = new Map(topicList().map((t, i) => [t.name, i]));
  freshWords.sort((a, b) => {
    const wa = S.words.get(a.refId), wb = S.words.get(b.refId);
    const ta = order.get(wa.topic || UNCATEGORIZED) ?? 999, tb = order.get(wb.topic || UNCATEGORIZED) ?? 999;
    return ta - tb || (wa.seq || 0) - (wb.seq || 0);
  });
  freshGrammar.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.added - b.added);
  const wordLeft = Math.max(0, S.settings.newPerDay - newIntroducedToday('word')) + extraNew;
  const gLeft = Math.max(0, S.settings.grammarNewPerDay - newIntroducedToday('grammar'));
  const maxRev = Math.max(0, S.settings.maxReviews - reviewsDoneToday());
  return {
    reviews: reviews.slice(0, maxRev),
    reviewsTotal: reviews.length,
    fresh: [...freshWords.slice(0, wordLeft), ...freshGrammar.slice(0, gLeft)],
    freshWordsAvailable: freshWords.length,
  };
}

/* ---------- Grammar cards ---------- */
export async function syncGrammarCards(defs) {
  const ops = [];
  defs.forEach((d, i) => {
    const id = 'g:' + d.id;
    const existing = S.cards.get(id);
    if (!existing) {
      const c = srs.newCard(id, 'grammar', d.id);
      c.order = i;
      ops.push({ store: 'cards', op: 'put', value: c });
      S.cards.set(id, c);
    } else if (existing.order !== i) {
      existing.order = i;
      ops.push({ store: 'cards', op: 'put', value: existing });
    }
  });
  if (ops.length) await db.batch(ops);
}

/* ---------- Readings & notes ---------- */
export async function saveReading(r) {
  r.updated = Date.now();
  await db.put('readings', r);
  dirty('readings/' + r.id);
  const i = S.readings.findIndex((x) => x.id === r.id);
  if (i >= 0) S.readings[i] = r; else S.readings.push(r);
}
export async function deleteReading(id) {
  await db.del('readings', id);
  S.readings = S.readings.filter((r) => r.id !== id);
  dirty('readings/' + id);
}
export async function saveNote(n) {
  n.updated = Date.now();
  await db.put('notes', n);
  dirty('notes/' + n.id);
  const i = S.notes.findIndex((x) => x.id === n.id);
  if (i >= 0) S.notes[i] = n; else S.notes.push(n);
}
export async function deleteNote(id) {
  await db.del('notes', id);
  S.notes = S.notes.filter((n) => n.id !== id);
  dirty('notes/' + id);
}

/* ---------- Backup ---------- */
export function backupObject() {
  const { aiKey, ...safeSettings } = S.settings;
  return {
    app: 'so-tu-toeic', version: 1, exportedAt: new Date().toISOString(),
    words: [...S.words.values()], cards: [...S.cards.values()], logs: S.logs,
    readings: S.readings, notes: S.notes, settings: safeSettings, meta: S.meta,
  };
}

export async function restoreBackup(obj) {
  if (!obj || obj.app !== 'so-tu-toeic' || !Array.isArray(obj.words)) throw new Error('File sao lưu không đúng định dạng của Sổ từ TOEIC');
  const now = Date.now();
  const stamp = (x) => ({ ...x, updated: now });
  const ops = ['words', 'cards', 'logs', 'readings', 'notes'].map((s) => ({ store: s, op: 'clear' }));
  for (const w of obj.words) ops.push({ store: 'words', op: 'put', value: stamp(w) });
  for (const c of obj.cards || []) ops.push({ store: 'cards', op: 'put', value: stamp(c) });
  for (const l of obj.logs || []) ops.push({ store: 'logs', op: 'put', value: { ...l, id: typeof l.id === 'string' ? l.id : 'r' + l.id + '-' + now.toString(36) } });
  for (const r of obj.readings || []) ops.push({ store: 'readings', op: 'put', value: stamp(r) });
  for (const n of obj.notes || []) ops.push({ store: 'notes', op: 'put', value: stamp(n) });
  const settings = { ...DEFAULTS, ...(obj.settings || {}), aiKey: S.settings.aiKey };
  ops.push({ store: 'kv', op: 'put', value: { key: 'settings', value: settings } });
  ops.push({ store: 'kv', op: 'put', value: { key: 'meta', value: { ...metaDefaults(), ...(obj.meta || {}), updated: now } } });
  await db.batch(ops);
  await loadAll();
  hooks.all?.();
}

export async function wipeAll() {
  const keepLocal = { ...S.local, syncedUid: null, lastSrv: {}, outbox: {} };
  await db.batch([...['words', 'cards', 'logs', 'readings', 'notes', 'kv'].map((s) => ({ store: s, op: 'clear' })),
    { store: 'kv', op: 'put', value: { key: 'local', value: keepLocal } }]);
  await loadAll();
}
