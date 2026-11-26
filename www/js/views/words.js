import { S, topicList, wordStatus, counts, renameTopic, lc } from '../store.js';
import { esc, icon, $, $$, debounce, promptSheet, toast } from '../ui.js';
import { tabbar, wordRow, emptyState } from './common.js';
import { speakWord } from '../tts.js';
import { importSeed, seedAvailable, PACK2 } from '../seed.js';

// UI state survives navigation to a word and back
const ui = { q: '', filter: 'all', open: null, scroll: 0 };

const FILTERS = [
  ['all', 'Tất cả', (c) => c.total],
  ['new', 'Mới', (c) => c.new],
  ['learning', 'Đang học', (c) => c.learning],
  ['known', 'Đã thuộc', (c) => c.known],
  ['flag', 'Gắn cờ', (c) => c.flagged],
  ['off', 'Tạm ẩn', (c) => c.off],
];

function match(w, q) {
  if (!q) return true;
  return lc(w.word).includes(q) || lc(w.meaningVi).includes(q) || lc(w.defEn).includes(q) || w.examples.some((e) => lc(e).includes(q)) || lc(w.topic).includes(q);
}
function passFilter(w) {
  if (ui.filter === 'all') return true;
  if (ui.filter === 'flag') return w.flagged;
  return wordStatus(w) === ui.filter;
}

export function render(app) {
  const topics = topicList();
  if (ui.open === null) ui.open = new Set(topics.length ? [topics[0].name] : []);
  app.innerHTML = `
  <div class="screen">
    <main class="scroll" id="words-scroll">
      <header class="page-head" style="align-items:center">
        <div class="stack" style="gap:2px">
          <h1>Sổ từ vựng</h1>
          <span class="meta">${S.words.size} từ · ${topics.length} chủ đề</span>
        </div>
        <div class="row">
          <a class="icon-btn boxed" href="#/import" aria-label="Nhập từ Excel">${icon('upload', 20)}</a>
          <a class="icon-btn primary" href="#/edit" aria-label="Thêm từ">${icon('plus', 20, 2.2)}</a>
        </div>
      </header>
      <label class="search">${icon('search', 18, 2)}<span class="sr-only">Tìm từ</span>
        <input type="search" id="q" placeholder="Tìm từ, nghĩa hoặc câu ví dụ…" value="${esc(ui.q)}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search">
      </label>
      <section class="card card-link" id="pack2" hidden style="cursor:default">
        <span class="tile-icon green">${icon('book', 22)}</span>
        <div class="grow stack" style="gap:2px"><span class="strong">Bộ từ mới: 28 chủ đề, 336 từ</span><span class="tiny muted">Investments → Pharmacy · phiên âm UK/US, nghĩa, ví dụ, mẹo</span></div>
        <button type="button" class="btn sm" id="pack2-add">Thêm</button>
      </section>
      <div class="chips" id="filters"></div>
      <div id="list" class="stack-lg"></div>
    </main>
    ${tabbar('words')}
  </div>`;

  const scroller = $('#words-scroll', app);
  const drawFilters = () => {
    const c = counts();
    $('#filters', app).innerHTML = FILTERS.filter(([k, , f]) => k === 'all' || f(c) > 0 || ui.filter === k)
      .map(([k, label, f]) => `<button type="button" class="chip" data-filter="${k}" aria-pressed="${ui.filter === k}">${label} ${f(c)}</button>`).join('');
  };

  const draw = () => {
    const q = lc(ui.q);
    const list = $('#list', app);
    if (!S.words.size) {
      list.innerHTML = emptyState({ title: 'Sổ từ đang trống', body: 'Nhập file Excel hoặc thêm từ mới để bắt đầu.', actions: '<div class="row"><a class="btn" href="#/import">Nhập Excel</a><a class="btn plain" href="#/edit">Thêm từ</a></div>' });
      return;
    }
    if (q || ui.filter !== 'all') {
      const items = [...S.words.values()].filter((w) => match(w, q) && passFilter(w)).sort((a, b) => a.word.localeCompare(b.word));
      list.innerHTML = items.length
        ? `<div class="tiny muted">${items.length} kết quả</div><div class="list">${items.slice(0, 300).map((w) => wordRow(w, { showTopic: true })).join('')}</div>`
        : emptyState({ title: 'Không tìm thấy', body: q ? `Chưa có từ nào khớp “${esc(ui.q)}”.` : 'Không có từ nào ở trạng thái này.', actions: q ? `<a class="btn" href="#/edit?w=${encodeURIComponent(ui.q.trim())}">Thêm “${esc(ui.q.trim())}”</a>` : '' });
      return;
    }
    list.innerHTML = topicList().map((t, i) => {
      const known = t.words.filter((w) => wordStatus(w) === 'known').length;
      const open = ui.open.has(t.name);
      return `<section class="list">
        <div class="li-head">
          <button type="button" class="grow" data-toggle="${esc(t.name)}" aria-expanded="${open}" style="border:0;background:none;text-align:left;padding:4px 0;display:flex;align-items:center;gap:8px;min-height:44px">
            <span class="stack" style="gap:2px"><span class="strong" style="font-size:15px">${i + 1} · ${esc(t.name)}</span><span class="tiny muted">${t.words.length} từ · ${known} đã thuộc</span></span>
          </button>
          <button type="button" class="icon-btn" data-rename="${esc(t.name)}" aria-label="Đổi tên chủ đề ${esc(t.name)}">${icon('edit', 18)}</button>
          <a class="btn soft sm" href="#/review?topic=${encodeURIComponent(t.name)}">Ôn chủ đề</a>
          <button type="button" class="icon-btn" data-toggle="${esc(t.name)}" aria-label="${open ? 'Thu gọn' : 'Mở rộng'}">${icon(open ? 'chevU' : 'chevD', 18, 2)}</button>
        </div>
        ${open ? `<a class="li" href="#/lessons?topic=${encodeURIComponent(t.name)}" style="min-height:48px;color:var(--primary);font-weight:600;font-size:14px">${icon('list', 18)}<span class="grow">Bài tập điền từ của bài này</span>${icon('chevR', 16, 2)}</a>` + t.words.map((w) => wordRow(w)).join('') : ''}
      </section>`;
    }).join('');
  };

  drawFilters();
  draw();
  requestAnimationFrame(() => { scroller.scrollTop = ui.scroll; });
  scroller.addEventListener('scroll', () => { ui.scroll = scroller.scrollTop; }, { passive: true });

  const p2 = $('#pack2', app);
  if (!S.meta.pack2Imported && S.words.size) seedAvailable(PACK2).then((ok) => { if (ok && p2.isConnected) p2.hidden = false; });
  $('#pack2-add', app).onclick = async (e) => {
    const b = e.currentTarget; b.disabled = true; b.innerHTML = '<span class="spinner"></span>';
    try { const r = await importSeed(PACK2); toast(`Đã thêm ${r.added} từ mới`); render(app); }
    catch (err) { toast(err.message); b.disabled = false; b.textContent = 'Thêm'; }
  };
  $('#q', app).addEventListener('input', debounce((e) => { ui.q = e.target.value; draw(); }, 150));
  $('#q', app).addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });

  $('.screen', app).addEventListener('click', async (e) => {
    const f = e.target.closest('[data-filter]');
    if (f) { ui.filter = f.dataset.filter; drawFilters(); draw(); return; }
    const say = e.target.closest('[data-say]');
    if (say) { e.stopPropagation(); speakWord(S.words.get(say.dataset.say)); return; }
    const tg = e.target.closest('[data-toggle]');
    if (tg) { const n = tg.dataset.toggle; ui.open.has(n) ? ui.open.delete(n) : ui.open.add(n); draw(); return; }
    const rn = e.target.closest('[data-rename]');
    if (rn) {
      const old = rn.dataset.rename;
      const name = await promptSheet({ title: 'Đổi tên chủ đề', label: 'Tên mới', value: old });
      if (name && name !== old) {
        await renameTopic(old, name);
        if (ui.open.has(old)) { ui.open.delete(old); ui.open.add(name); }
        toast(`Đã đổi tên thành “${name}”`);
        draw();
      }
      return;
    }
    const open = e.target.closest('[data-open]');
    if (open) location.hash = '#/word/' + open.dataset.open;
  });
}
