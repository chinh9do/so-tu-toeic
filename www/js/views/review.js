import { S, dueBuckets, saveCard, addLog, removeLog, saveMeta, UNCATEGORIZED } from '../store.js';
import { esc, icon, $, fmtInterval, toast } from '../ui.js';
import { preview, rate, State } from '../srs.js';
import { speakWord, stop as stopSpeech } from '../tts.js';
import { grammarCards } from '../data/grammar.js';
import { highlight } from './detail.js';

const MODES = ['Anh → Việt', 'Việt → Anh', 'Nghe'];

export function render(app, _params, query) {
  const kind = ['word', 'grammar'].includes(query.kind) ? query.kind : 'all';
  const topic = query.topic || null;
  const extra = Math.max(0, Math.min(50, Number(query.extra) || 0));
  const gmap = new Map(grammarCards().map((g) => [g.id, g]));

  const b = dueBuckets({ kind, topic, extraNew: extra });
  // interleave: 3 reviews then 1 new
  const queue = [];
  const rev = b.reviews.slice(), fr = b.fresh.slice();
  while (rev.length || fr.length) {
    for (let i = 0; i < 3 && rev.length; i++) queue.push(rev.shift());
    if (fr.length) queue.push(fr.shift());
  }
  const sess = { queue, pos: 0, flipped: false, mode: S.meta.reviewMode ?? 0, done: 0, good: 0, undo: null, newIntro: b.fresh.length };

  const titleBits = topic ? `Chủ đề: ${topic}` : kind === 'grammar' ? 'Thẻ ngữ pháp' : kind === 'word' ? 'Chỉ từ vựng' : '';

  const shell = (inner, foot = '') => `
    <div class="screen">
      <header class="topbar" style="flex-direction:column;align-items:stretch;gap:10px;padding-bottom:4px">
        <div class="row">
          <a class="icon-btn" href="#/home" aria-label="Thoát phiên ôn">${icon('close', 22, 2)}</a>
          <div class="seg grow">
            <span aria-current="page">Thẻ nhớ</span>
            <a href="#/practice">Luyện tập</a>
          </div>
          <button type="button" class="btn plain sm" id="mode" style="min-height:44px">${MODES[sess.mode]}</button>
        </div>
        <div class="row" style="gap:10px">
          <div class="progress lg grow"><span style="width:${sess.queue.length ? Math.round((sess.pos / sess.queue.length) * 100) : 100}%"></span></div>
          <span class="small strong">${Math.min(sess.pos + 1, sess.queue.length)} / ${sess.queue.length}</span>
          <button type="button" class="icon-btn" id="undo" aria-label="Hoàn tác lần chấm trước" ${sess.undo ? '' : 'hidden'}>${icon('undo', 20)}</button>
        </div>
        <div class="row wrap tiny muted" style="gap:12px">
          <span><b style="color:var(--primary)">${countLeft('new')}</b> mới</span>
          <span><b style="color:var(--amber-ink)">${countLeft('rev')}</b> ôn lại</span>
          ${titleBits ? `<span>${esc(titleBits)}</span>` : ''}
        </div>
      </header>
      <main class="review-main">${inner}</main>
      <footer class="review-foot">${foot}</footer>
    </div>`;

  function countLeft(type) {
    let n = 0;
    for (let i = sess.pos; i < sess.queue.length; i++) {
      const isNew = sess.queue[i].fsrs.state === State.New;
      if ((type === 'new') === isNew) n++;
    }
    return n;
  }

  function cardFace(card) {
    if (card.kind === 'grammar') {
      const g = gmap.get(card.refId);
      if (!g) return '<p>Thẻ ngữ pháp không còn tồn tại.</p>';
      return `<span class="kicker">NGỮ PHÁP · TỪ LOẠI</span>
        <div class="gback" style="font-size:19px;font-weight:600;text-align:center">${esc(g.front)}</div>
        ${sess.flipped ? `<span class="div"></span><div class="gback">${esc(g.back)}</div>` : '<span class="small muted" style="margin-top:10px">Nhớ lại câu trả lời rồi chạm để lật</span>'}`;
    }
    const w = S.words.get(card.refId);
    if (!w) return '<p>Từ này đã bị xoá.</p>';
    const ipa = (S.settings.accent === 'us' ? w.ipaUS || w.ipaUK : w.ipaUK || w.ipaUS) || '';
    const vi = w.meaningVi || w.defEn || '(chưa có nghĩa)';
    const ex = w.examples[0] || w.own[0] || '';
    let front = '';
    if (sess.mode === 0) front = `${w.pos ? `<span class="kicker">${esc(w.pos)}</span>` : ''}<span class="w">${esc(w.word)}</span>${ipa ? `<span class="ipa muted" style="font-size:18px">${esc(ipa)}</span>` : ''}`;
    else if (sess.mode === 1) front = `<span class="kicker">TỪ TIẾNG ANH LÀ GÌ?</span><span style="font-size:26px;font-weight:700;line-height:1.3">${esc(vi)}</span>${w.pos ? `<span class="small muted">(${esc(w.pos)})</span>` : ''}`;
    else front = `<span class="tile-icon primary" style="width:88px;height:88px;border-radius:50%">${icon('speaker', 40)}</span><span class="small muted">Nghe và nhớ lại từ + nghĩa</span>`;
    let back = '';
    if (sess.flipped) {
      back = `<span class="div"></span>
        ${sess.mode !== 0 ? `<span style="font-size:30px;font-weight:700">${esc(w.word)}</span>${ipa ? `<span class="ipa muted">${esc(ipa)}</span>` : ''}` : ''}
        ${sess.mode !== 1 ? `<span class="vi">${esc(vi)}</span>` : ''}
        ${w.defEn && w.defEn !== vi ? `<span class="small muted">${esc(w.defEn)}</span>` : ''}
        ${ex ? `<span class="ex">${highlight(ex, w.word)}</span>` : ''}`;
    }
    return `${front}${back}${sess.flipped ? '' : '<span class="small muted" style="margin-top:10px">Chạm vào thẻ để lật</span>'}`;
  }

  function draw() {
    stopSpeech();
    if (sess.pos >= sess.queue.length) return drawDone();
    const card = sess.queue[sess.pos];
    const isWord = card.kind === 'word';
    let foot;
    if (!sess.flipped) {
      foot = `${isWord ? `<button type="button" class="btn plain block" id="say">${icon('speaker', 18)} Nghe</button>` : ''}<button type="button" class="btn lg block" id="show">Hiện đáp án</button>`;
    } else {
      const p = preview(card);
      const now = Date.now();
      const lbl = (r) => fmtInterval(p[r].due - now);
      foot = `<div class="rate-grid">
        <button type="button" class="rate again" data-rate="1"><b>Lại</b><span>${lbl(1)}</span></button>
        <button type="button" class="rate hard" data-rate="2"><b>Khó</b><span>${lbl(2)}</span></button>
        <button type="button" class="rate good" data-rate="3"><b>Nhớ</b><span>${lbl(3)}</span></button>
        <button type="button" class="rate easy" data-rate="4"><b>Dễ</b><span>${lbl(4)}</span></button>
      </div>${isWord ? `<button type="button" class="btn plain sm" id="say">${icon('speaker', 16)} Nghe lại</button>` : ''}`;
    }
    app.innerHTML = shell(`<button type="button" class="flashcard" id="card" aria-label="${sess.flipped ? 'Thẻ đã lật' : 'Lật thẻ'}">${cardFace(card)}</button>`, foot);
    bind(card);
  }

  function drawDone() {
    const more = dueBuckets({ kind, topic, extraNew: extra + 10 });
    const canMore = (kind !== 'grammar') && more.freshWordsAvailable > 0;
    const pct = sess.done ? Math.round((sess.good / sess.done) * 100) : 0;
    const q = (o) => '#/review?' + new URLSearchParams({ ...(kind !== 'all' ? { kind } : {}), ...(topic ? { topic } : {}), ...o }).toString();
    app.innerHTML = shell(`
      <div class="empty" style="flex:1;justify-content:center">
        <span class="tile-icon green" style="width:72px;height:72px;border-radius:50%">${icon('check', 36, 2.2)}</span>
        <h2>${sess.done ? 'Xong phiên ôn!' : 'Không còn thẻ đến hạn'}</h2>
        <p class="small">${sess.done ? `Bạn đã ôn ${sess.done} thẻ, nhớ tốt ${pct}%.` : topic ? `Chủ đề “${esc(topic)}” chưa có thẻ cần ôn lúc này.` : 'Quay lại sau để ôn tiếp, hoặc học thêm từ mới.'}</p>
      </div>`, `
      ${canMore ? `<a class="btn lg block" href="${q({ extra: String(extra + 10), t: String(Date.now()) })}">Học thêm 10 từ mới</a>` : ''}
      <a class="btn plain block" href="#/practice${topic ? '?topic=' + encodeURIComponent(topic) : ''}">Luyện tập trắc nghiệm</a>
      <a class="btn plain block" href="#/home">Về trang chủ</a>`);
    const u = $('#undo', app); if (u) u.onclick = doUndo;
    $('#mode', app).onclick = () => { sess.mode = (sess.mode + 1) % 3; saveMeta({ reviewMode: sess.mode }); drawDone(); };
  }

  function speakIfNeeded(card, phase) {
    if (card.kind !== 'word' || !S.settings.autoSpeak) return;
    const w = S.words.get(card.refId);
    if (!w) return;
    if ((phase === 'show' && (sess.mode === 0 || sess.mode === 2)) || (phase === 'flip' && sess.mode === 1)) speakWord(w);
  }

  function flip(card) {
    sess.flipped = true;
    draw();
    speakIfNeeded(card, 'flip');
  }

  async function doRate(card, r) {
    const now = Date.now();
    const next = rate(card, r, now);
    const wasNew = card.fsrs.state === State.New;
    sess.done++;
    if (r >= 3) sess.good++;
    // learning card due again soon → put it back at the end of this session
    if (next.fsrs.due - now < 30 * 60000) sess.queue.push(next);
    sess.pos++;
    sess.flipped = false;
    const prevUndo = { before: card, pos: sess.pos - 1, requeued: next.fsrs.due - now < 30 * 60000, good: r >= 3 };
    sess.undo = prevUndo;
    draw();
    const nextCard = sess.queue[sess.pos];
    if (nextCard) speakIfNeeded(nextCard, 'show');
    try {
      await saveCard(next);
      const log = await addLog({ cardId: card.id, kind: card.kind, rating: r, ts: now, wasNew, state: next.fsrs.state });
      prevUndo.logId = log.id;
    } catch (e) { toast('Không lưu được tiến độ: ' + e.message); }
  }

  async function doUndo() {
    const u = sess.undo;
    if (!u) return;
    sess.undo = null;
    if (u.requeued) sess.queue.pop();
    sess.queue[u.pos] = u.before;
    sess.pos = u.pos;
    sess.done--; if (u.good) sess.good--;
    sess.flipped = false;
    draw();
    try {
      await saveCard(u.before);
      if (u.logId != null) await removeLog(u.logId);
      toast('Đã hoàn tác');
    } catch (e) { toast(e.message); }
  }

  function bind(card) {
    $('#card', app).onclick = () => { if (!sess.flipped) flip(card); };
    const show = $('#show', app); if (show) show.onclick = () => flip(card);
    const say = $('#say', app); if (say) say.onclick = () => speakWord(S.words.get(card.refId));
    app.querySelectorAll('[data-rate]').forEach((btn) => { btn.onclick = () => doRate(card, Number(btn.dataset.rate)); });
    $('#mode', app).onclick = () => { sess.mode = (sess.mode + 1) % 3; sess.flipped = false; saveMeta({ reviewMode: sess.mode }); draw(); speakIfNeeded(card, 'show'); };
    const u = $('#undo', app); if (u) u.onclick = doUndo;
  }

  const onKey = (e) => {
    if (e.target.closest?.('button,a,input,textarea,select')) return;
    const card = sess.queue[sess.pos];
    if (!card) return;
    if ((e.key === ' ' || e.key === 'Enter') && !sess.flipped) { e.preventDefault(); flip(card); }
    else if (sess.flipped && ['1', '2', '3', '4'].includes(e.key)) doRate(card, Number(e.key));
  };
  document.addEventListener('keydown', onKey);

  draw();
  // On a phone, the first card can't auto-speak (no tap yet); later cards do.
  return () => document.removeEventListener('keydown', onKey);
}
