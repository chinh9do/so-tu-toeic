import { S, counts, streak, bestStreak, todayGoal, last7Days, dueBuckets, topicList, wordStatus, saveSettings } from '../store.js';
import { esc, icon, fmtWeekday, dayKey, seededPick } from '../ui.js';
import { tabbar } from './common.js';
import { BUILTIN_READINGS } from '../data/readings.js';
import { SUFFIXES, CONFUSABLES, posName } from '../data/grammar.js';
import { seedAvailable, importSeed } from '../seed.js';
import * as sync from '../sync.js';
import { toast, $ } from '../ui.js';

export function render(app) {
  const c = counts();
  const st = streak();
  const best = bestStreak();
  const g = todayGoal();
  const b = dueBuckets();
  const goalPct = Math.min(100, Math.round((g.done / Math.max(1, g.goal)) * 100));
  // nhiều thẻ tồn: gợi ý giảm từ mới thay vì để thẻ tồn chồng chất
  const backlog = b.reviewsTotal > Math.max(2 * g.goal, 60) && S.settings.newPerDay > 5;
  const freshWords = b.fresh.filter((x) => x.kind === 'word').length;
  const freshGrammar = b.fresh.filter((x) => x.kind === 'grammar').length;
  const total = b.reviews.length + b.fresh.length;
  const minutes = Math.max(1, Math.round(b.reviews.length * 0.25 + b.fresh.length * 0.5));
  const days = last7Days();
  const maxN = Math.max(1, ...days.map((d) => d.n));
  const learnedPct = c.total ? Math.round((c.known / c.total) * 100) : 0;
  const learningPct = c.total ? Math.round((c.learning / c.total) * 100) : 0;

  const topics = topicList().map((t) => {
    const known = t.words.filter((w) => wordStatus(w) === 'known').length;
    const started = t.words.filter((w) => wordStatus(w) !== 'new').length;
    return { ...t, known, started };
  });
  const inProgress = topics.filter((t) => t.started > 0 && t.known < t.words.length);
  const shown = [...inProgress, ...topics.filter((t) => !inProgress.includes(t))].slice(0, 3);

  const readings = [...BUILTIN_READINGS, ...S.readings];
  const unread = readings.filter((r) => !S.meta.readDone.includes(r.id));
  const reading = seededPick(unread.length ? unread : readings, dayKey());
  const deckSet = new Set([...S.words.values()].map((w) => w.word.toLowerCase()));
  const readingHits = reading ? countDeckWords(reading, deckSet) : 0;

  const tipPool = [
    ...SUFFIXES.map((s) => ({ title: `Đuôi ${s.suf} → ${posName(s.pos)}`, body: `${s.m}. Ví dụ: ${s.ex}.`, href: '#/grammar/suffix' })),
    ...CONFUSABLES.map((x) => ({ title: x.title, body: x.body, href: '#/grammar/confuse' })),
  ];
  const tip = seededPick(tipPool, dayKey() + 'tip');

  const empty = S.words.size === 0;

  app.innerHTML = `
  <div class="screen">
    <main class="scroll">
      <header class="page-head">
        <div class="stack" style="gap:2px">
          <span class="meta">${esc(fmtWeekday())}</span>
          <h1 style="font-size:24px;white-space:nowrap">${empty ? 'Chào bạn' : g.met ? 'Giỏi lắm hôm nay!' : 'Hôm nay ôn gì?'}</h1>
        </div>
        <div class="row" style="gap:6px">
          <span class="streak ${st.today ? '' : 'off'}" title="Chuỗi ${st.days} ngày · kỷ lục ${best} ngày${st.today ? '' : ' · hôm nay chưa đạt mục tiêu'}" aria-label="Chuỗi ${st.days} ngày học${st.today ? '' : ', hôm nay chưa đạt mục tiêu'}">${icon('flame', 16, 1.9)} ${st.days}</span>
          <a class="icon-btn boxed" href="#/sync" aria-label="Đồng bộ đám mây" id="cloud">${icon('cloud', 20)}</a>
          <a class="icon-btn boxed" href="#/settings" aria-label="Cài đặt">${icon('settings', 20)}</a>
        </div>
      </header>

      ${empty ? `
      <section class="card pad stack-lg">
        <h2 style="font-size:18px">Bắt đầu sổ từ của bạn</h2>
        <p class="small muted">Nạp bộ từ đã chuẩn bị từ file Excel của bạn, nhập file khác, hoặc đăng nhập để lấy dữ liệu từ máy đã học.</p>
        <button type="button" class="btn block" id="seed" hidden>${icon('download', 18, 2)} Nạp bộ từ có sẵn của bạn</button>
        <a class="btn plain block" href="#/import">${icon('upload', 18, 2)} Nhập từ file Excel</a>
        <a class="btn plain block" href="#/sync">${icon('cloud', 18)} Đăng nhập để lấy dữ liệu từ máy khác</a>
        <a class="btn plain block" href="#/edit">${icon('plus', 18, 2)} Thêm từ đầu tiên</a>
      </section>` : `
      <section class="hero">
        <div class="row between" style="align-items:flex-end">
          <div class="stack" style="gap:4px">
            <span class="small" style="opacity:.88">${g.met ? 'Đã giữ chuỗi hôm nay' : 'Mục tiêu hôm nay'}</span>
            <span class="big">${g.done}<small> / ${g.goal} thẻ</small></span>
          </div>
          <span class="small" style="opacity:.88;text-align:right">${g.met ? `${icon('check', 16, 2.4, 'style="display:inline;vertical-align:-3px"')} Chuỗi ${st.days} ngày` : `Còn ${g.left} thẻ<br>≈ ${Math.max(1, Math.round(g.left * 0.3))} phút`}</span>
        </div>
        <div class="goalbar" role="progressbar" aria-valuemin="0" aria-valuemax="${g.goal}" aria-valuenow="${Math.min(g.done, g.goal)}" aria-label="Tiến độ mục tiêu ngày"><span style="width:${goalPct}%"></span></div>
        <div class="row wrap" style="gap:8px">
          <span class="pill">${b.reviewsTotal} đến hạn</span>
          <span class="pill">${freshWords} từ mới</span>
          ${freshGrammar ? `<span class="pill">${freshGrammar} ngữ pháp</span>` : ''}
          ${c.flagged ? `<span class="pill">${c.flagged} gắn cờ</span>` : ''}
        </div>
        ${!g.met && total ? `<a class="btn amber lg block" href="#/review">Ôn để giữ chuỗi ${icon('chevR', 18, 2)}</a>`
          : !g.met ? `<a class="btn amber lg block" href="#/review?extra=${Math.min(50, Math.max(10, g.left))}">Học thêm ${Math.min(50, Math.max(10, g.left))} từ mới ${icon('chevR', 18, 2)}</a>`
          : total ? `<a class="btn hero-ghost lg block" href="#/review">Ôn thêm (còn ${total} thẻ) ${icon('chevR', 18, 2)}</a>`
          : `<a class="btn hero-ghost lg block" href="#/practice">Luyện tập thêm ${icon('chevR', 18, 2)}</a>`}
      </section>

      ${backlog ? `
      <section class="card pad stack" style="border-color:var(--amber-line)">
        <span class="strong">Thẻ tồn đang nhiều (${b.reviewsTotal} thẻ đến hạn)</span>
        <p class="small" style="line-height:1.55">Đạt ${g.goal} thẻ là đủ giữ chuỗi. Nhưng thẻ để lâu sẽ khó nhớ hơn, và mỗi từ mới hôm nay sinh thêm thẻ ôn những ngày sau. Tạm giảm từ mới vài ngày, đến khi thẻ tồn dưới ${Math.max(2 * g.goal, 60)}, là cách nhanh nhất để nhẹ lại.</p>
        <button type="button" class="btn soft" id="cut-new">Giảm từ mới còn 5/ngày (đang ${S.settings.newPerDay})</button>
      </section>` : ''}

      <section class="card pad stack-lg">
        <div class="stat-grid">
          <div><div class="n">${c.known}</div><div class="l">Đã thuộc</div></div>
          <div><div class="n">${c.learning}</div><div class="l">Đang học</div></div>
          <div><div class="n">${c.new}</div><div class="l">Chưa học</div></div>
        </div>
        <div class="stackbar" role="img" aria-label="${learnedPct}% đã thuộc, ${learningPct}% đang học">
          <span style="width:${learnedPct}%;background:var(--green)"></span><span style="width:${learningPct}%;background:var(--amber)"></span>
        </div>
        <div class="stack">
          <span class="tiny muted">7 ngày qua · cột đậm = đạt mục tiêu</span>
          <div class="bars">
            ${days.map((d) => `<div class="col" title="${d.n} thẻ${d.met ? ' · đạt mục tiêu' : ''}"><div class="bar ${d.met ? 'met' : ''} ${d.today ? 'today' : ''}" style="height:${Math.max(6, Math.round((d.n / maxN) * 52))}px"></div><span class="d ${d.today ? 'today' : ''}">${d.label}</span></div>`).join('')}
          </div>
          <span class="tiny muted">Chuỗi hiện tại ${st.days} ngày · kỷ lục ${best} ngày${st.frozen.length ? ` · đã dùng ngày nghỉ ${st.frozen.map((k) => k.slice(8) + '/' + k.slice(5, 7)).join(', ')}` : ''}</span>
        </div>
      </section>

      <section class="stack">
        <div class="section-title"><h2>Lộ trình theo chủ đề</h2><a class="link-btn" href="#/words">${topics.length} chủ đề</a></div>
        <div class="list">
          ${shown.map((t, i) => {
            const pct = t.words.length ? Math.round((t.known / t.words.length) * 100) : 0;
            const done = t.known === t.words.length && t.words.length > 0;
            return `<a class="li" href="#/review?topic=${encodeURIComponent(t.name)}">
              <span class="num-badge ${done ? 'done' : ''}">${topics.indexOf(t) + 1}</span>
              <div class="grow stack" style="gap:6px">
                <div class="row between small"><span class="strong" style="font-size:14px">${esc(t.name)}</span><span class="muted">${t.known}/${t.words.length}</span></div>
                <div class="progress ${done ? 'green' : ''}"><span style="width:${pct}%"></span></div>
              </div>
            </a>`;
          }).join('')}
        </div>
      </section>`}

      ${reading ? `
      <a class="card card-link" href="#/reading/${esc(reading.id)}">
        <span class="tile-icon amber">${icon('read', 22)}</span>
        <div class="grow stack" style="gap:2px">
          <span class="tiny muted">Bài đọc song ngữ hôm nay</span>
          <span class="strong" style="font-size:15px">${esc(reading.title)}</span>
          <span class="tiny muted">${esc(reading.level || '')} · ${esc(reading.topic || '')}${readingHits ? ` · ${readingHits} từ trong sổ` : ''}</span>
        </div>
        ${icon('chevR', 18, 2)}
      </a>` : ''}

      <a class="card card-link" href="#/toeic">
        <span class="tile-icon green">${icon('read', 22)}</span>
        <div class="grow stack" style="gap:2px"><span class="tiny muted">Luyện đọc TOEIC</span><span class="strong" style="font-size:15px">Part 6–7 có giải thích từng câu</span><span class="tiny muted">Kèm mẹo tìm đúng chỗ chứa đáp án</span></div>
        ${icon('chevR', 18, 2)}
      </a>

      ${tip ? `
      <a class="card card-link" href="${tip.href}">
        <span class="tile-icon primary">${icon('grammar', 22)}</span>
        <div class="grow stack" style="gap:2px">
          <span class="tiny muted">Mẹo từ loại hôm nay</span>
          <span class="strong" style="font-size:15px">${esc(tip.title)}</span>
          <span class="tiny muted">${esc(tip.body)}</span>
        </div>
      </a>` : ''}
    </main>
    ${tabbar('home')}
  </div>`;

  // cloud status colour on the header button
  const cloud = $('#cloud', app);
  const paint = () => {
    const st = sync.status.state;
    cloud.style.color = st === 'synced' ? 'var(--green)' : st === 'error' ? 'var(--red)' : st === 'syncing' || st === 'offline' ? 'var(--amber-line)' : 'var(--muted)';
    cloud.title = { synced: 'Đã đồng bộ', error: 'Lỗi đồng bộ', syncing: 'Đang đồng bộ', offline: 'Đang offline' }[st] || 'Đồng bộ đám mây';
  };
  paint();
  const off = sync.onStatus(() => { if (cloud.isConnected) paint(); });

  const cut = $('#cut-new', app);
  if (cut) cut.onclick = async () => { await saveSettings({ newPerDay: 5 }); toast('Đã giảm còn 5 từ mới/ngày — đổi lại trong Cài đặt khi thẻ tồn đã vơi'); render(app); };

  const seedBtn = $('#seed', app);
  if (seedBtn) {
    seedAvailable().then((ok) => { if (ok && seedBtn.isConnected) seedBtn.hidden = false; });
    seedBtn.onclick = async () => {
      seedBtn.disabled = true; seedBtn.innerHTML = '<span class="spinner"></span> Đang nạp…';
      try { const r = await importSeed(); toast(`Đã nạp ${r.added} từ và ${r.notes} ghi chú`); location.hash = '#/words'; }
      catch (e) { toast(e.message); seedBtn.disabled = false; seedBtn.textContent = 'Nạp bộ từ có sẵn của bạn'; }
    };
  }
  return off;
}

function countDeckWords(reading, deckSet) {
  const text = reading.paras.map((p) => p.en).join(' ').toLowerCase();
  let n = 0;
  for (const w of deckSet) {
    const base = w.replace(/\(.*?\)/g, '').split('+')[0].trim();
    if (base.length > 2 && new RegExp('\\b' + base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(text)) n++;
  }
  return n;
}
