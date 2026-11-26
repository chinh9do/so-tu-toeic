import { S, wordCard, saveCard, UNCATEGORIZED } from '../store.js';
import { esc, icon, $, shuffle, toast } from '../ui.js';
import { State } from '../srs.js';
import { speak, speakWord } from '../tts.js';

const MODES = [
  ['cloze', 'Điền từ'],
  ['listen', 'Nghe & gõ'],
  ['meaning', 'Ghép nghĩa'],
];
const ROUND = 10;
let lastMode = 'cloze';

const baseOf = (word) => String(word).replace(/\(.*?\)/g, '').split('+')[0].trim();
const norm = (s) => String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/[^a-z' -]/g, '').replace(/\s+/g, ' ').trim();

function clozeFor(w) {
  const base = baseOf(w.word);
  if (!base) return null;
  const parts = base.split(/\s+/).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  parts[0] = (parts[0].length > 4 ? parts[0].slice(0, -1) : parts[0]) + '[a-z]*';
  const re = new RegExp('\\b' + parts.join('\\s+') + '\\b', 'i');
  for (const ex of shuffle([...w.examples, ...w.own])) {
    const m = ex.match(re);
    if (m) return { before: ex.slice(0, m.index), after: ex.slice(m.index + m[0].length), form: m[0] };
  }
  return null;
}

export function render(app, _p, query) {
  let mode = MODES.some((m) => m[0] === query.mode) ? query.mode : lastMode;
  const topic = query.topic || null;

  const all = [...S.words.values()].filter((w) => !topic || (w.topic || UNCATEGORIZED) === topic);
  const studied = all.filter((w) => { const c = wordCard(w.id); return c && c.fsrs.state !== State.New; });
  const pool = studied.length >= 4 ? studied : all;

  let qs = [], i = 0, score = 0, wrong = [], answered = null, typed = '';

  function build() {
    const cand = shuffle(pool);
    qs = [];
    for (const w of cand) {
      if (qs.length >= ROUND) break;
      if (mode === 'cloze') { const c = clozeFor(w); if (c) qs.push({ w, c }); }
      else if (mode === 'meaning') { if (w.meaningVi) qs.push({ w }); }
      else qs.push({ w });
    }
    for (const q of qs) {
      if (mode === 'listen') continue;
      const samePos = shuffle(pool.filter((x) => x.id !== q.w.id && x.pos && x.pos === q.w.pos && (mode !== 'meaning' || x.meaningVi)));
      const others = shuffle(pool.filter((x) => x.id !== q.w.id && !samePos.includes(x) && (mode !== 'meaning' || x.meaningVi)));
      const picks = [...samePos, ...others].filter((x, k, arr) => arr.findIndex((y) => (mode === 'meaning' ? y.meaningVi : baseOf(y.word)) === (mode === 'meaning' ? x.meaningVi : baseOf(x.word))) === k).slice(0, 3);
      q.opts = shuffle([q.w, ...picks]);
    }
    i = 0; score = 0; wrong = []; answered = null; typed = '';
  }

  const header = () => `
    <header class="topbar" style="flex-direction:column;align-items:stretch;gap:10px;padding-bottom:4px">
      <div class="row">
        <a class="icon-btn" href="#/home" aria-label="Thoát">${icon('close', 22, 2)}</a>
        <div class="seg grow"><a href="#/review">Thẻ nhớ</a><span aria-current="page">Luyện tập</span></div>
        <span class="spacer"></span>
      </div>
      <div class="chips" style="margin:0 -12px;padding:0 12px">
        ${MODES.map(([k, l]) => `<button type="button" class="chip" data-mode="${k}" aria-pressed="${k === mode}">${l}</button>`).join('')}
        <a class="chip" href="#/lessons">Bài tập theo bài</a>
        <a class="chip" href="#/grammar/quiz/part5">TOEIC Part 5</a>
        <a class="chip" href="#/toeic">Part 6–7</a>
        <a class="chip" href="#/grammar/quiz/pos">Đoán từ loại</a>
      </div>
    </header>`;

  function draw() {
    if (!S.words.size) {
      app.innerHTML = `<div class="screen no-tabbar">${header()}<main class="scroll"><div class="empty"><h2>Chưa có từ để luyện</h2><p class="small">Thêm hoặc nhập từ vào sổ trước nhé.</p><a class="btn" href="#/import">Nhập Excel</a></div></main></div>`;
      bindHeader(); return;
    }
    if (!qs.length) {
      app.innerHTML = `<div class="screen no-tabbar">${header()}<main class="scroll"><div class="empty"><h2>Chưa đủ dữ liệu cho dạng này</h2><p class="small">${mode === 'cloze' ? 'Dạng điền từ cần câu ví dụ có chứa từ. Hãy thêm câu ví dụ cho các từ trong sổ.' : mode === 'meaning' ? 'Dạng ghép nghĩa cần nghĩa tiếng Việt của từ.' : 'Hãy thêm từ vào sổ.'}</p></div></main></div>`;
      bindHeader(); return;
    }
    if (i >= qs.length) return drawEnd();
    const q = qs[i];
    let body = '';
    if (mode === 'cloze') {
      const filled = answered ? esc(answered.form) : '';
      body = `<section class="card pad stack-lg">
        <span class="sec-label">Chọn từ đúng điền vào chỗ trống</span>
        <p class="q-text">${esc(q.c.before)}<span class="blank">${filled || '&nbsp;'}</span>${esc(q.c.after)}</p>
        <div class="row wrap">
          <button type="button" class="btn soft sm" id="hear">${icon('speakerSm', 16, 2)} Nghe câu</button>
          ${q.w.meaningVi ? `<span class="small muted">Gợi ý: “${esc(q.w.meaningVi)}”${q.w.pos ? ' (' + esc(q.w.pos) + ')' : ''}</span>` : ''}
        </div>
      </section>
      <div class="stack">${q.opts.map((o, k) => optBtn(o.word, k, o.id === q.w.id)).join('')}</div>`;
    } else if (mode === 'meaning') {
      body = `<section class="card pad stack-lg center" style="align-items:center">
        <span class="sec-label">Chọn nghĩa đúng</span>
        <span class="word-title">${esc(q.w.word)}</span>
        <button type="button" class="btn soft sm" id="hear">${icon('speakerSm', 16, 2)} Nghe</button>
      </section>
      <div class="stack">${q.opts.map((o, k) => optBtn(o.meaningVi, k, o.id === q.w.id)).join('')}</div>`;
    } else {
      const ok = answered && answered.ok;
      body = `<section class="card pad stack-lg" style="align-items:center;text-align:center">
        <span class="sec-label">Nghe rồi gõ lại từ</span>
        <button type="button" class="tile-icon primary" id="hear" aria-label="Nghe lại" style="width:88px;height:88px;border-radius:50%;border:0">${icon('speaker', 40)}</button>
        <div class="row"><button type="button" class="btn plain sm" id="slow">Nghe chậm</button>${q.w.meaningVi ? `<span class="small muted">Nghĩa: ${esc(q.w.meaningVi)}</span>` : ''}</div>
      </section>
      <div class="field"><label for="typed">Từ bạn nghe được</label>
        <input id="typed" class="input strong" value="${esc(typed)}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" ${answered ? 'readonly' : ''}></div>
      ${answered ? `<div class="note ${ok ? 'green' : 'red'}" style="font-size:15px"><b>${ok ? 'Chính xác!' : 'Chưa đúng.'}</b> ${esc(q.w.word)} <span class="ipa">${esc(q.w.ipaUK || q.w.ipaUS || '')}</span></div>` : ''}`;
    }
    const fb = answered && mode !== 'listen'
      ? `<div class="note ${answered.ok ? 'green' : 'red'}" style="font-size:14px"><b>${answered.ok ? 'Chính xác!' : 'Chưa đúng.'}</b> ${esc(q.w.word)} – ${esc(q.w.meaningVi || q.w.defEn || '')}</div>` : '';
    app.innerHTML = `<div class="screen no-tabbar">${header()}
      <main class="scroll" style="padding-top:8px">
        <div class="row between small muted"><span>Câu ${i + 1} / ${qs.length}</span><span>Đúng ${score} · Sai ${wrong.length}</span></div>
        ${body}${fb}
      </main>
      <footer class="review-foot">
        ${mode === 'listen' && !answered
          ? `<button type="button" class="btn lg block" id="check">Kiểm tra</button>`
          : `<button type="button" class="btn lg block" id="next" ${answered ? '' : 'disabled'}>${answered ? (i + 1 >= qs.length ? 'Xem kết quả' : 'Câu tiếp theo') : 'Chọn một đáp án'}</button>`}
      </footer></div>`;
    bind(q);
  }

  function optBtn(text, k, right) {
    let cls = '', mk = '';
    if (answered) {
      if (right) { cls = 'right'; mk = 'Đúng'; }
      else if (answered.pick === k) { cls = 'wrong'; mk = 'Bạn chọn'; }
    }
    return `<button type="button" class="opt ${cls}" data-opt="${k}" ${answered ? 'aria-disabled="true"' : ''}><span>${esc(text)}</span><span class="mk">${mk}</span></button>`;
  }

  function finishAnswer(q, ok, extra = {}) {
    answered = { ok, ...extra, form: q.c ? q.c.form : '' };
    if (ok) score++; else wrong.push(q.w);
    draw();
  }

  function bind(q) {
    bindHeader();
    const root = $('.screen', app);
    root.querySelectorAll('[data-opt]').forEach((b) => {
      b.onclick = () => {
        if (answered) return;
        const k = Number(b.dataset.opt);
        finishAnswer(q, q.opts[k].id === q.w.id, { pick: k });
      };
    });
    const hear = $('#hear', root);
    if (hear) hear.onclick = () => (mode === 'cloze' ? speak(q.c.before + q.c.form + q.c.after) : speakWord(q.w));
    const slow = $('#slow', root);
    if (slow) slow.onclick = () => speak(q.w.word, { rate: 0.6 });
    const inp = $('#typed', root);
    if (inp && !answered) {
      inp.addEventListener('input', () => { typed = inp.value; });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#check', root)?.click(); } });
    }
    const check = $('#check', root);
    if (check) check.onclick = () => {
      typed = inp.value;
      if (!typed.trim()) { inp.focus(); return; }
      finishAnswer(q, norm(typed) === norm(baseOf(q.w.word)) || norm(typed) === norm(q.w.word));
    };
    const next = $('#next', root);
    if (next) next.onclick = () => {
      if (!answered) return;
      i++; answered = null; typed = '';
      draw();
      // auto-play the next listening question (inside this tap → allowed on iOS)
      if (mode === 'listen' && qs[i]) speakWord(qs[i].w);
    };
  }

  function bindHeader() {
    const root = $('.screen', app);
    root.querySelectorAll('[data-mode]').forEach((b) => { b.onclick = () => {
      mode = b.dataset.mode; lastMode = mode; build(); draw();
      if (mode === 'listen' && qs[0]) speakWord(qs[0].w);
    }; });
  }

  function drawEnd() {
    const uniq = [...new Map(wrong.map((w) => [w.id, w])).values()];
    app.innerHTML = `<div class="screen no-tabbar">${header()}
      <main class="scroll">
        <div class="empty"><span class="tile-icon ${score >= qs.length * 0.7 ? 'green' : 'amber'}" style="width:72px;height:72px;border-radius:50%">${icon('check', 36, 2.2)}</span>
          <h2>Đúng ${score}/${qs.length}</h2>
          <p class="small">${uniq.length ? 'Những từ cần xem lại:' : 'Tuyệt vời, không sai câu nào!'}</p></div>
        ${uniq.length ? `<div class="list">${uniq.map((w) => `<a class="li" href="#/word/${esc(w.id)}"><div class="grow"><div class="t">${esc(w.word)}</div><div class="s">${esc(w.meaningVi || w.defEn)}</div></div>${icon('chevR', 18, 2)}</a>`).join('')}</div>` : ''}
      </main>
      <footer class="review-foot">
        ${uniq.length ? '<button type="button" class="btn block" id="requeue">Đưa các từ sai vào ôn lại ngay</button>' : ''}
        <button type="button" class="btn plain block" id="again">Làm lượt mới</button>
      </footer></div>`;
    bindHeader();
    $('#again', app).onclick = () => { build(); draw(); if (mode === 'listen' && qs[0]) speakWord(qs[0].w); };
    const rq = $('#requeue', app);
    if (rq) rq.onclick = async () => {
      let n = 0;
      for (const w of uniq) {
        const c = wordCard(w.id);
        if (c && c.fsrs.state !== State.New && c.fsrs.due > Date.now()) { c.fsrs.due = Date.now(); await saveCard(c); n++; }
      }
      toast(n ? `${n} từ sẽ xuất hiện trong lượt ôn tiếp theo` : 'Các từ này đã có trong lượt ôn');
      rq.disabled = true;
    };
  }

  build();
  draw();
}
