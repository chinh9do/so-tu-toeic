import { S, saveNote, deleteNote, saveSettings, dueBuckets } from '../store.js';
import { esc, icon, $, shuffle, toast, confirmSheet, miniMarkdown } from '../ui.js';
import { tabbar, topbar, emptyState } from './common.js';
import { POS, SUFFIXES, POSITION_RULES, ORDER, FAMILIES, CONFUSABLES, PART5, detectSuffix, posName } from '../data/grammar.js';
import { aiReady, aiAskGrammar, aiExplainPart5 } from '../ai.js';
import { speak } from '../tts.js';

const POS_CLS = { n: 'pos-n', v: 'pos-v', adj: 'pos-adj', adv: 'pos-adv' };
const posDot = (p) => `<span class="pos-dot ${POS_CLS[p] || 'pos-x'}">${esc(p)}</span>`;

export function render(app, { sub = '' }) {
  const [page, arg] = sub.split('/');
  switch (page) {
    case '': case undefined: return hub(app);
    case 'pos': return posPage(app, arg);
    case 'suffix': return suffixPage(app);
    case 'position': return positionPage(app);
    case 'order': return orderPage(app);
    case 'family': return familyPage(app);
    case 'confuse': return confusePage(app);
    case 'notes': return notesPage(app);
    case 'note': return notePage(app, arg);
    case 'quiz': return quiz(app, arg);
    case 'ask': return askPage(app);
    default: return hub(app);
  }
}

function page(app, title, body, { tab = false } = {}) {
  app.innerHTML = `<div class="screen ${tab ? '' : 'no-tabbar'}">${topbar({ title })}<main class="scroll">${body}</main>${tab ? tabbar('grammar') : ''}</div>`;
  return $('.screen', app);
}

function hub(app) {
  const gDue = dueBuckets({ kind: 'grammar' });
  const gCount = gDue.reviews.length + gDue.fresh.length;
  app.innerHTML = `<div class="screen"><main class="scroll">
    <header class="page-head" style="align-items:center">
      <div class="stack" style="gap:2px"><h1>Ngữ pháp & từ loại</h1><span class="meta">Nhận diện từ loại, vị trí trong câu, thứ tự từ</span></div>
    </header>

    <section class="card pad stack">
      <div class="row between">
        <div class="stack" style="gap:2px"><span class="strong">Thẻ ngữ pháp hôm nay</span><span class="tiny muted">${S.settings.grammarCards ? `${gCount} thẻ đến hạn · ôn lặp lại để không quên` : 'Đang tắt — bật để ôn quy tắc theo lịch'}</span></div>
        <label class="switch"><input type="checkbox" id="gcards" ${S.settings.grammarCards ? 'checked' : ''} aria-label="Ôn thẻ ngữ pháp"><span></span></label>
      </div>
      ${S.settings.grammarCards && gCount ? `<a class="btn block" href="#/review?kind=grammar">Ôn ${gCount} thẻ ngữ pháp</a>` : ''}
    </section>

    <section class="stack">
      <div class="section-title"><h2>8 loại từ</h2></div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
        ${POS.map((p) => `<a class="card" href="#/grammar/pos/${p.key}" style="padding:14px;text-decoration:none;color:var(--ink);display:flex;flex-direction:column;gap:6px">
          <span class="pos-dot ${p.cls}" style="align-self:flex-start">${esc(p.short)}</span>
          <span class="strong">${esc(p.name)}</span><span class="tiny muted">${esc(p.en)}</span></a>`).join('')}
      </div>
    </section>

    <section class="stack">
      <div class="section-title"><h2>Tra nhanh</h2></div>
      <div class="list">
        ${link('#/grammar/suffix', 'list', 'Nhận diện qua đuôi từ', '-tion, -ive, -ly… và ngoại lệ dễ nhầm')}
        ${link('#/grammar/position', 'grammar', 'Vị trí từ loại trong câu', 'Mẹo làm TOEIC Part 5: chỗ trống cần loại từ gì')}
        ${link('#/grammar/order', 'shuffle', 'Thứ tự từ', 'Câu cơ bản, cụm danh từ, nhiều tính từ, trạng từ')}
        ${link('#/grammar/family', 'book', 'Họ từ hay gặp', 'compete – competition – competitive – competitively')}
        ${link('#/grammar/confuse', 'warn', 'Dễ nhầm', 'friendly là tính từ, approval là danh từ…')}
        ${link('#/grammar/notes', 'file', 'Ghi chú của tôi', S.notes.length ? `${S.notes.length} ghi chú` : 'Nhập từ sheet Excel hoặc tự viết')}
      </div>
    </section>

    <section class="stack">
      <div class="section-title"><h2>Luyện tập</h2></div>
      <div class="list">
        ${link('#/grammar/quiz/part5', 'cards', 'TOEIC Part 5 – chọn dạng từ', `${PART5.length} câu, có giải thích`)}
        ${link('#/grammar/quiz/pos', 'grammar', 'Đoán từ loại', 'Dùng chính các từ trong sổ của bạn')}
        ${link('#/lessons', 'list', 'Bài tập điền từ theo bài', '50 bài, mỗi bài có ô từ như sách')}
        ${link('#/toeic', 'read', 'Luyện đọc Part 6–7', 'Có giải thích và chỉ ra chỗ chứa đáp án')}
        ${link('#/grammar/ask', 'chat', 'Hỏi AI về ngữ pháp', aiReady() ? 'Đặt câu hỏi bất kỳ' : 'Cần bật AI trong Cài đặt')}
      </div>
    </section>
  </main>${tabbar('grammar')}</div>`;
  $('#gcards', app).onchange = async (e) => { await saveSettings({ grammarCards: e.target.checked }); hub(app); };
}

const link = (href, ic, t, s) => `<a class="li" href="${href}"><span class="tile-icon primary" style="width:40px;height:40px">${icon(ic, 20)}</span><div class="grow"><div class="t" style="font-size:15px">${esc(t)}</div><div class="s">${esc(s)}</div></div>${icon('chevR', 18, 2)}</a>`;

function posPage(app, key) {
  const p = POS.find((x) => x.key === key) || POS[0];
  const deck = [...S.words.values()].filter((w) => String(w.pos).split(/[,;\s]+/).includes(p.short)).slice(0, 12);
  page(app, p.name, `
    <section class="stack">
      <div class="row"><span class="pos-dot ${p.cls}">${esc(p.short)}</span><span class="muted small">${esc(p.en)}</span></div>
      <p style="font-size:16px;line-height:1.55">${esc(p.what)}</p>
    </section>
    <section class="stack"><h2 style="font-size:17px">Vị trí thường gặp</h2>
      <div class="list">${p.positions.map(([r, ex]) => `<div class="g-rule"><span class="pat">${esc(r)}</span><span class="ex">${esc(ex)}</span></div>`).join('')}</div>
    </section>
    <section class="card pad stack"><span class="sec-label">Dấu hiệu nhận biết</span><p style="line-height:1.6">${esc(p.signs)}</p>
      ${['n', 'v', 'adj', 'adv'].includes(p.short) ? '<a class="link-btn" href="#/grammar/suffix">Xem bảng đuôi từ đầy đủ</a>' : ''}</section>
    <section class="card pad stack"><span class="sec-label">Lưu ý</span>${p.notes.map((n) => `<p class="small" style="line-height:1.6">• ${esc(n)}</p>`).join('')}</section>
    ${deck.length ? `<section class="stack"><h2 style="font-size:17px">Trong sổ từ của bạn</h2><div class="pills">${deck.map((w) => `<a class="tag-chip" href="#/word/${esc(w.id)}" style="text-decoration:none;color:var(--ink)">${esc(w.word)}</a>`).join('')}</div></section>` : ''}`);
}

function suffixPage(app) {
  let filter = 'all';
  const draw = () => {
    const rows = SUFFIXES.filter((s) => filter === 'all' || s.pos === filter);
    const root = page(app, 'Nhận diện qua đuôi từ', `
      <p class="small muted" style="line-height:1.55">Đuôi từ giúp đoán nhanh từ loại khi làm TOEIC. Đây là quy tắc “thường đúng” — luôn để ý ngoại lệ.</p>
      <div class="chips">${[['all', 'Tất cả'], ['n', 'Danh từ'], ['v', 'Động từ'], ['adj', 'Tính từ'], ['adv', 'Trạng từ']].map(([k, l]) => `<button type="button" class="chip" data-f="${k}" aria-pressed="${filter === k}">${l}</button>`).join('')}</div>
      <label class="search">${icon('search', 18, 2)}<span class="sr-only">Thử một từ</span><input id="try" type="search" placeholder="Gõ một từ để đoán loại từ…" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
      <div id="try-out"></div>
      <div class="list">${rows.map((s) => `<div class="g-rule">
        <div class="row between"><span class="suf" style="font-size:16px">${esc(s.suf)}</span>${posDot(s.pos)}</div>
        <span class="small">${esc(s.m)}</span>
        <span class="ex">Ví dụ: ${esc(s.ex)}${s.root ? ` (gốc: ${esc(s.root)})` : ''}</span>
        ${s.warn ? `<span class="note amber">${esc(s.warn)}</span>` : ''}
      </div>`).join('')}</div>
      <section class="card pad stack"><span class="sec-label">Mẹo học nhanh</span>
        <p class="small" style="line-height:1.6">Danh từ: -tion, -ment, -ness, -ity<br>Động từ: -ize, -ify, -ate, -en<br>Tính từ: -ous, -able, -ful, -less, -ive, -al<br>Trạng từ: hầu hết có -ly</p></section>`);
    root.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { filter = b.dataset.f; draw(); }; });
    const inp = $('#try', root);
    inp.addEventListener('input', () => {
      const v = inp.value.trim();
      const out = $('#try-out', root);
      if (!v) { out.innerHTML = ''; return; }
      const r = detectSuffix(v);
      out.innerHTML = r
        ? `<p class="note blue" style="font-size:14px"><b>${esc(v)}</b> → thường là <b>${posName(r.pos).toLowerCase()}</b>${r.exception ? ' (trường hợp đặc biệt cần nhớ)' : r.rule ? ` vì có đuôi <b>${esc(r.rule.suf)}</b>` : ''}.</p>`
        : `<p class="note amber" style="font-size:14px">Không nhận ra đuôi đặc trưng của “${esc(v)}”. Hãy xem vị trí của từ trong câu.</p>`;
    });
  };
  draw();
}

function positionPage(app) {
  page(app, 'Vị trí từ loại trong câu', `
    <p class="small muted" style="line-height:1.55">Nhìn từ đứng trước và sau chỗ trống để biết cần loại từ gì — cách nhanh nhất làm câu hỏi từ loại TOEIC Part 5.</p>
    <div class="list">${POSITION_RULES.map((r) => `<div class="g-rule"><span class="pat">${esc(r.pat)}</span><span class="ans">→ ${esc(r.ans)}</span><span class="ex">${esc(r.ex)}</span></div>`).join('')}</div>
    <a class="btn block" href="#/grammar/quiz/part5">Luyện Part 5 ngay</a>`);
}

function table(rows, cls = '') {
  const [h, ...b] = rows;
  return `<div class="g-table-wrap"><table class="g-table ${cls}"><thead><tr>${h.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${b.map((r) => `<tr>${r.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function orderPage(app) {
  const root = page(app, 'Thứ tự từ', ORDER.map((o) => `
    <section class="stack">
      <h2 style="font-size:17px">${esc(o.title)}</h2>
      ${o.strip ? `<div class="order-strip">${o.strip.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
      ${table(o.table)}
      ${o.example ? `<div class="example"><button type="button" class="icon-btn mini" data-say="${esc(o.example.split(' → ')[0].replace(/\s*\([^)]*\)/g, '').split(' / ')[0].split(' — ')[0])}" aria-label="Nghe ví dụ">${icon('speakerSm', 16, 2)}</button><p class="small" style="line-height:1.55">${esc(o.example)}</p></div>` : ''}
      ${o.tip ? `<p class="note blue">${esc(o.tip)}</p>` : ''}
    </section>`).join(''));
  root.querySelectorAll('[data-say]').forEach((b) => { b.onclick = () => speak(b.dataset.say); });
}

function familyPage(app) {
  page(app, 'Họ từ hay gặp', `
    <p class="small muted" style="line-height:1.55">TOEIC hay cho 4 đáp án cùng một họ từ. Học theo hàng để nhớ cả bộ.</p>
    ${table([['Động từ', 'Danh từ', 'Tính từ', 'Trạng từ'], ...FAMILIES], 'compact')}`);
}

function confusePage(app) {
  page(app, 'Dễ nhầm', `<div class="list">${CONFUSABLES.map((c) => `<div class="g-rule"><span class="pat">${esc(c.title)}</span><span class="small" style="line-height:1.55">${esc(c.body)}</span><span class="ex">Ví dụ: ${esc(c.ex)}</span></div>`).join('')}</div>`);
}

/* ---------- Notes ---------- */
function notesPage(app) {
  const root = page(app, 'Ghi chú của tôi', `
    ${S.notes.length ? `<div class="list">${S.notes.map((n) => `<a class="li" href="#/grammar/note/${esc(n.id)}">${icon('file', 20)}<div class="grow"><div class="t" style="font-size:15px">${esc(n.title)}</div><div class="s">${n.rows ? n.rows.length + ' dòng' : 'Văn bản'}${n.source ? ' · ' + esc(n.source) : ''}</div></div>${icon('chevR', 18, 2)}</a>`).join('')}</div>`
      : emptyState({ title: 'Chưa có ghi chú', body: 'Khi nhập file Excel, các sheet khác (như “Loại từ”, “Thứ tự”) có thể được lưu ở đây. Bạn cũng có thể tự viết ghi chú.' })}
    <button type="button" class="btn block" id="new-note">${icon('plus', 18, 2)} Viết ghi chú mới</button>`);
  $('#new-note', root).onclick = async () => {
    const n = { id: 'n' + Date.now().toString(36), title: 'Ghi chú mới', text: '', order: S.notes.length, created: Date.now() };
    await saveNote(n);
    location.hash = '#/grammar/note/' + n.id;
  };
}

function notePage(app, id) {
  const n = S.notes.find((x) => x.id === id);
  if (!n) { page(app, 'Ghi chú', emptyState({ title: 'Không tìm thấy ghi chú' })); return; }
  const isTable = Array.isArray(n.rows);
  const root = page(app, n.title, `
    <div class="field"><label for="nt">Tiêu đề</label><input id="nt" class="input" value="${esc(n.title)}"></div>
    ${isTable ? `<div class="g-table-wrap"><table class="g-table"><tbody>${n.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
      : `<div class="field"><label for="nb">Nội dung</label><textarea id="nb" class="textarea" rows="12">${esc(n.text || '')}</textarea></div>`}
    <div class="row"><button type="button" class="btn grow" id="ns">Lưu</button><button type="button" class="btn danger" id="nd">${icon('trash', 18)} Xoá</button></div>`);
  $('#ns', root).onclick = async () => {
    n.title = $('#nt', root).value.trim() || 'Ghi chú';
    if (!isTable) n.text = $('#nb', root).value;
    await saveNote(n); toast('Đã lưu ghi chú');
  };
  $('#nd', root).onclick = async () => {
    if (!(await confirmSheet({ title: 'Xoá ghi chú này?', ok: 'Xoá', danger: true }))) return;
    await deleteNote(n.id); toast('Đã xoá'); location.replace('#/grammar/notes');
  };
}

/* ---------- Quizzes ---------- */
function quiz(app, kind) {
  if (kind === 'pos') return posQuiz(app);
  return part5(app);
}

function part5(app) {
  let qs = shuffle(PART5).slice(0, 10).map((q) => ({ ...q }));
  let i = 0, score = 0, picked = null;
  const draw = () => {
    if (i >= qs.length) {
      const root = page(app, 'TOEIC Part 5', `<div class="empty"><h2>Đúng ${score}/${qs.length}</h2><p class="small">Xem lại phần “Vị trí từ loại trong câu” nếu còn sai nhiều.</p></div>
        <button type="button" class="btn block" id="again">Làm lượt mới</button><a class="btn plain block" href="#/grammar/position">Xem mẹo vị trí từ loại</a>`);
      $('#again', root).onclick = () => { qs = shuffle(PART5).slice(0, 10); i = 0; score = 0; picked = null; draw(); };
      return;
    }
    const q = qs[i];
    const blankText = picked != null ? esc(q.o[picked]) : '&nbsp;';
    const [before, after] = q.q.split('___');
    const root = page(app, 'TOEIC Part 5', `
      <div class="row between small muted"><span>Câu ${i + 1} / ${qs.length}</span><span>Đúng ${score}</span></div>
      <section class="card pad stack-lg"><span class="sec-label">Chọn đáp án đúng</span>
        <p class="q-text">${esc(before)}<span class="blank">${blankText}</span>${esc(after || '')}</p></section>
      <div class="stack">${q.o.map((o, k) => {
        let cls = '', mk = '';
        if (picked != null) { if (k === q.a) { cls = 'right'; mk = 'Đúng'; } else if (k === picked) { cls = 'wrong'; mk = 'Bạn chọn'; } }
        return `<button type="button" class="opt ${cls}" data-k="${k}"><span>${String.fromCharCode(65 + k)}. ${esc(o)}</span><span class="mk">${mk}</span></button>`;
      }).join('')}</div>
      ${picked != null ? `<div class="note ${picked === q.a ? 'green' : 'red'}" style="font-size:14px"><b>${picked === q.a ? 'Chính xác!' : 'Chưa đúng.'}</b> ${esc(q.why)}</div>
        <button type="button" class="btn outline sm" id="ai" style="align-self:flex-start">${icon('spark', 16)} AI giải thích kỹ hơn</button><div id="ai-out" class="ai-answer"></div>
        <button type="button" class="btn lg block" id="next">${i + 1 >= qs.length ? 'Xem kết quả' : 'Câu tiếp theo'}</button>` : ''}`);
    root.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { if (picked != null) return; picked = Number(b.dataset.k); if (picked === q.a) score++; draw(); }; });
    const nx = $('#next', root); if (nx) nx.onclick = () => { i++; picked = null; draw(); $('.scroll', app).scrollTop = 0; };
    const ai = $('#ai', root);
    if (ai) ai.onclick = async () => {
      const out = $('#ai-out', root);
      if (!aiReady()) { out.innerHTML = '<p class="note amber">Bật Trợ lý AI trong Cài đặt để xem giải thích chi tiết.</p>'; return; }
      out.innerHTML = '<p class="small muted row"><span class="spinner"></span> Đang hỏi AI…</p>';
      try { out.innerHTML = miniMarkdown(await aiExplainPart5(q.q, q.o, q.o[q.a])); }
      catch (e) { out.innerHTML = `<p class="note red">${esc(e.message)}</p>`; }
    };
  };
  draw();
}

function posQuiz(app) {
  const simple = [...S.words.values()].filter((w) => ['n', 'v', 'adj', 'adv'].includes(String(w.pos).trim()) && !/\s/.test(w.word.trim()));
  const builtin = [];
  for (const s of SUFFIXES) for (const ex of s.ex.split(/[,/]/).map((x) => x.trim()).filter((x) => x && !/\s/.test(x))) builtin.push({ word: ex, pos: s.pos });
  let pool = [...simple.map((w) => ({ word: w.word, pos: w.pos.trim(), id: w.id, vi: w.meaningVi })), ...builtin];
  pool = [...new Map(pool.map((x) => [x.word.toLowerCase(), x])).values()];
  let qs = shuffle(pool).slice(0, 12), i = 0, score = 0, picked = null;
  const OPTS = [['n', 'Danh từ'], ['v', 'Động từ'], ['adj', 'Tính từ'], ['adv', 'Trạng từ']];
  const draw = () => {
    if (i >= qs.length) {
      const root = page(app, 'Đoán từ loại', `<div class="empty"><h2>Đúng ${score}/${qs.length}</h2></div><button type="button" class="btn block" id="again">Làm lượt mới</button><a class="btn plain block" href="#/grammar/suffix">Xem bảng đuôi từ</a>`);
      $('#again', root).onclick = () => { qs = shuffle(pool).slice(0, 12); i = 0; score = 0; picked = null; draw(); };
      return;
    }
    const q = qs[i];
    const hint = detectSuffix(q.word);
    const root = page(app, 'Đoán từ loại', `
      <div class="row between small muted"><span>Câu ${i + 1} / ${qs.length}</span><span>Đúng ${score}</span></div>
      <section class="card pad stack-lg center" style="align-items:center">
        <span class="sec-label">Từ này thuộc loại từ nào?</span>
        <span class="word-title">${esc(q.word)}</span>
        <button type="button" class="btn soft sm" id="say">${icon('speakerSm', 16, 2)} Nghe</button>
      </section>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">${OPTS.map(([k, l]) => {
        let cls = '';
        if (picked) { if (k === q.pos) cls = 'right'; else if (k === picked) cls = 'wrong'; }
        return `<button type="button" class="opt ${cls}" data-p="${k}" style="justify-content:center">${l}</button>`;
      }).join('')}</div>
      ${picked ? `<div class="note ${picked === q.pos ? 'green' : 'red'}" style="font-size:14px;line-height:1.55"><b>${picked === q.pos ? 'Chính xác!' : 'Chưa đúng.'}</b> “${esc(q.word)}” là <b>${posName(q.pos).toLowerCase()}</b>${q.vi ? ` (${esc(q.vi)})` : ''}.
        ${hint && hint.rule && hint.pos === q.pos ? ` Dấu hiệu: đuôi <b>${esc(hint.rule.suf)}</b>.` : hint && hint.pos !== q.pos ? ' Lưu ý: từ này không theo quy tắc đuôi thông thường — hãy nhớ riêng.' : ''}</div>
        <button type="button" class="btn lg block" id="next">${i + 1 >= qs.length ? 'Xem kết quả' : 'Câu tiếp theo'}</button>` : ''}`);
    $('#say', root).onclick = () => speak(q.word);
    root.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { if (picked) return; picked = b.dataset.p; if (picked === q.pos) score++; draw(); }; });
    const nx = $('#next', root); if (nx) nx.onclick = () => { i++; picked = null; draw(); };
  };
  draw();
}

/* ---------- Ask AI ---------- */
const qaHistory = [];
function askPage(app) {
  const root = page(app, 'Hỏi AI về ngữ pháp', `
    ${aiReady() ? '' : '<p class="note amber">Chưa bật AI. Vào <a href="#/settings">Cài đặt › Trợ lý AI</a> để nhập API key miễn phí (Google Gemini).</p>'}
    <div class="field"><label for="aq">Câu hỏi của bạn</label>
      <textarea id="aq" class="textarea" rows="3" placeholder="vd: Khi nào dùng economic, khi nào dùng economical?"></textarea></div>
    <div class="pills">${['Phân biệt -ed và -ing', 'Khi nào sau giới từ dùng V-ing?', 'Cách nhận biết danh từ đếm được', 'Phân biệt despite và although'].map((s) => `<button type="button" class="chip" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div>
    <button type="button" class="btn block" id="ask">${icon('spark', 18)} Hỏi</button>
    <div id="answers" class="stack-lg">${qaHistory.map(renderQA).join('')}</div>`);
  root.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => { $('#aq', root).value = b.dataset.s; }; });
  $('#ask', root).onclick = async () => {
    const q = $('#aq', root).value.trim();
    if (!q) { $('#aq', root).focus(); return; }
    const box = $('#answers', root);
    const holder = document.createElement('div');
    holder.innerHTML = `<section class="card pad stack"><span class="strong">${esc(q)}</span><p class="small muted row"><span class="spinner"></span> Đang trả lời…</p></section>`;
    box.prepend(holder);
    try {
      const a = await aiAskGrammar(q);
      qaHistory.unshift({ q, a });
      holder.innerHTML = renderQA({ q, a });
      $('#aq', root).value = '';
    } catch (e) { holder.innerHTML = `<p class="note red">${esc(e.message)}</p>`; }
  };
}
const renderQA = ({ q, a }) => `<section class="card pad stack"><span class="strong">${esc(q)}</span><div class="ai-answer">${miniMarkdown(a)}</div></section>`;
