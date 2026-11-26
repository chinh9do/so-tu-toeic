// Spaced repetition (FSRS via ts-fsrs). Cards are stored as plain objects with ms timestamps.
const F = globalThis.FSRS;
export const Rating = { Again: 1, Hard: 2, Good: 3, Easy: 4 };
export const State = { New: 0, Learning: 1, Review: 2, Relearning: 3 };
let scheduler = null;

export function initScheduler(retention = 0.9) {
  const r = Math.min(0.97, Math.max(0.7, Number(retention) || 0.9));
  scheduler = F.fsrs(F.generatorParameters({ request_retention: r, enable_fuzz: true, maximum_interval: 3650 }));
}

const DATE_KEYS = ['due', 'last_review'];
function toFsrs(card) {
  const c = {};
  for (const [k, v] of Object.entries(card.fsrs)) c[k] = DATE_KEYS.includes(k) && v != null ? new Date(v) : v;
  return c;
}
function fromFsrs(fc) {
  const o = {};
  for (const [k, v] of Object.entries(fc)) o[k] = v instanceof Date ? v.getTime() : v;
  return o;
}

export function newCard(id, kind, refId, now = Date.now()) {
  return { id, kind, refId, added: now, suspended: false, fsrs: fromFsrs(F.createEmptyCard(new Date(now))) };
}
export const due = (card) => card.fsrs.due;
export const isNew = (card) => card.fsrs.state === State.New;

export function preview(card, now = Date.now()) {
  if (!scheduler) initScheduler();
  const res = scheduler.repeat(toFsrs(card), new Date(now));
  const out = {};
  for (const r of [1, 2, 3, 4]) out[r] = fromFsrs(res[r].card);
  return out;
}

export function rate(card, rating, now = Date.now()) {
  if (!scheduler) initScheduler();
  const res = scheduler.next(toFsrs(card), new Date(now), rating);
  return { ...card, fsrs: fromFsrs(res.card) };
}

export function resetCard(card, now = Date.now()) {
  return { ...card, fsrs: fromFsrs(F.createEmptyCard(new Date(now))) };
}

export function retrievability(card, now = Date.now()) {
  if (isNew(card)) return null;
  try {
    if (!scheduler) initScheduler();
    const r = Number(scheduler.retrievability(toFsrs(card), new Date(now)));
    return Number.isFinite(r) ? r : null;
  } catch { return null; }
}

// Vietnamese status buckets used across the app
export function statusOf(card) {
  if (!card) return 'none';
  if (card.suspended) return 'off';
  const s = card.fsrs.state;
  if (s === State.New) return 'new';
  if (s === State.Review && (card.fsrs.scheduled_days || 0) >= 21) return 'known';
  return 'learning';
}
export const STATUS_LABEL = { new: 'Mới', learning: 'Đang học', known: 'Đã thuộc', off: 'Tạm ẩn', none: 'Chưa ôn' };
