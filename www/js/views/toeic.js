import { S, saveMeta } from '../store.js';
import { esc, icon, $, miniMarkdown } from '../ui.js';
import { topbar, tabbar, emptyState } from './common.js';
import { aiReady, aiAskGrammar } from '../ai.js';

let data = null;
async function load() {
  if (data) return data;
  const r = await fetch('data/toeic-reading.json');
  if (!r.ok) throw new Error('Không tải được đề luyện Part 6–7');
  data = await r.json();
  return data;
}
const L = 'ABCD';
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export async function render(app, { sub = '' }) {
  app.innerHTML = `<div class="screen no-tabbar">${topbar({ title: 'Luyện đọc Part 6–7' })}<main class="scroll"><p class="small muted row"><span class="spinner"></span> Đang tải…</p></main></div>`;
  try { await load(); } catch (e) { app.innerHTML = `<div class="screen no-tabbar">${topbar({ title: 'Luyện đọc Part 6–7' })}<main class="scroll">${emptyState({ title: 'Chưa tải được', body: esc(e.message) })}</main></div>`; return; }
  const [kind, id] = sub.split('/');
  if (kind === 'tips') return tips(app);
  if (kind === 'p6' && id) return part6(app, data.part6.find((x) => x.id === id));
  if (kind === 'p7' && id) return part7(app, data.part7.find((x) => x.id === id));
  return hub(app);
}

function hub(app) {
  const sc = S.meta.scores || {};
  const row = (href, x, total, meta) => {
    const s = sc[x.id];
    return `<a class="li" href="${href}"><span class="tile-icon ${s ? (s.best === s.total ? 'green' : 'amber') : 'primary'}" style="width:40px;height:40px">${icon(s ? 'check' : 'read', 20)}</span>
      <div class="grow"><div class="t" style="font-size:15px">${esc(x.title)}</div><div class="s">${esc(meta)} · ${total} câu${s ? ` · tốt nhất ${s.best}/${s.total}` : ''}</div></div>${icon('chevR', 18, 2)}</a>`;
  };
  app.innerHTML = `<div class="screen">
    <main class="scroll">
      <header class="page-head" style="align-items:center"><div class="stack" style="gap:2px"><h1>Luyện đọc TOEIC</h1><span class="meta">Part 6 điền đoạn văn · Part 7 đọc hiểu</span></div></header>
      <div class="seg"><a href="#/reading">Bài đọc song ngữ</a><span aria-current="page">Part 6–7</span></div>
      <a class="card card-link" href="#/toeic/tips">
        <span class="tile-icon amber">${icon('spark', 22)}</span>
        <div class="grow stack" style="gap:2px"><span class="strong">Mẹo đọc trúng chỗ có đáp án</span><span class="tiny muted">Đọc câu hỏi trước, tìm từ khoá, nhận ra cách diễn đạt lại</span></div>${icon('chevR', 18, 2)}
      </a>
      <section class="stack"><div class="section-title"><h2>Part 6 — Điền vào đoạn văn</h2></div>
        <div class="list">${data.part6.map((p) => row('#/toeic/p6/' + p.id, p, p.questions.length, p.type)).join('')}</div></section>
      <section class="stack"><div class="section-title"><h2>Part 7 — Đọc hiểu</h2></div>
        <div class="list">${data.part7.map((p) => row('#/toeic/p7/' + p.id, p, p.questions.length, p.kind)).join('')}</div></section>
      <p class="tiny muted">Đề do app tự soạn theo đúng dạng câu hỏi TOEIC, kèm giải thích tiếng Việt và chỗ chứa đáp án trong bài.</p>
    </main>${tabbar('reading')}</div>`;
}

function tips(app) {
  app.innerHTML = `<div class="screen no-tabbar">${topbar({ title: 'Mẹo đọc Part 6–7' })}
    <main class="scroll">
      ${data.tips.map((t) => `<section class="card pad stack"><h2 style="font-size:16px">${esc(t.title)}</h2>
        ${t.items.map((x) => `<p class="small" style="line-height:1.6">• ${esc(x)}</p>`).join('')}</section>`).join('')}
      <section class="card pad stack">
        <h2 style="font-size:16px">Quy trình 4 bước cho mỗi bài Part 7</h2>
        <ol class="small" style="line-height:1.7;margin:0;padding-left:20px">
          <li><b>10 giây:</b> nhìn loại văn bản, tiêu đề, người gửi/nhận, ngày.</li>
          <li><b>Đọc câu hỏi 1</b>, gạch từ khoá (tên, số, ngày, danh từ).</li>
          <li><b>Quét bài</b> tìm từ khoá hoặc từ đồng nghĩa, đọc kỹ 1–2 câu quanh đó.</li>
          <li><b>Chọn đáp án diễn đạt lại</b> ý đó; cẩn thận đáp án lặp y nguyên từ trong bài. Rồi sang câu 2.</li>
        </ol>
      </section>
      <div class="row"><a class="btn grow" href="#/toeic/p6/${data.part6[0].id}">Thử Part 6</a><a class="btn grow" href="#/toeic/p7/${data.part7[0].id}">Thử Part 7</a></div>
    </main></div>`;
}

// shared engine for one practice set
function practice(app, set, { kindLabel, renderDocs, scoreId, nextHref }) {
  const answers = set.questions.map(() => null);
  let submitted = false, showVi = false, evidence = null;
  const t0 = Date.now();
  let timer = null;

  const draw = () => {
    const sc = $('#tp-scroll', app)?.scrollTop || 0;
    const right = submitted ? set.questions.filter((q, i) => answers[i] === q.a).length : 0;
    const qs = set.questions;
    app.innerHTML = `<div class="screen no-tabbar">
      ${topbar({ sub: `${kindLabel} · ${set.title}`, right: `<span class="small muted" id="clock" style="min-width:44px;text-align:right">${fmtTime(Math.floor((Date.now() - t0) / 1000))}</span>` })}
      <main class="scroll" id="tp-scroll" style="padding-top:6px">
        ${submitted ? `<div class="note ${right === qs.length ? 'green' : 'amber'}" style="font-size:14px"><b>Đúng ${right}/${qs.length}</b> · thời gian ${fmtTime(Math.floor((set._time || 0) / 1000))} (gợi ý: ${kindLabel === 'Part 6' ? '2 phút/đoạn' : '1 phút/câu'})</div>` : ''}
        ${renderDocs({ answers, submitted, showVi, evidence })}
        <button type="button" class="btn plain sm" id="vi" style="align-self:flex-start">${showVi ? 'Ẩn bản dịch' : 'Xem bản dịch tiếng Việt'}</button>
        <section class="stack-lg">${qs.map((q, i) => `
          <div class="card pad stack" id="q${i}">
            <div class="row between"><span class="strong">${q.n ? `Câu (${q.n})` : `Câu ${i + 1}.`} ${q.q ? esc(q.q) : ''}</span></div>
            <span class="tiny" style="color:var(--primary-muted)">${esc(q.kind || q.type || '')}</span>
            <div class="stack">${q.options.map((o, k) => {
              let cls = '';
              if (submitted) { if (k === q.a) cls = 'right'; else if (answers[i] === k) cls = 'wrong'; }
              else if (answers[i] === k) cls = 'picked';
              return `<button type="button" class="opt ${cls}" data-q="${i}" data-k="${k}" style="font-size:15px;font-weight:500"><span>${L[k]}. ${esc(o)}</span><span class="mk">${submitted && k === q.a ? 'Đúng' : submitted && answers[i] === k ? 'Bạn chọn' : ''}</span></button>`;
            }).join('')}</div>
            ${submitted ? `<div class="note ${answers[i] === q.a ? 'green' : 'red'} stack" style="font-size:13px;line-height:1.55">
              <span>${esc(q.why)}</span>
              ${q.evidence ? `<button type="button" class="link-btn" data-ev="${i}" style="align-self:flex-start;padding:2px 0">Xem chỗ có đáp án trong bài</button>` : ''}
              ${aiReady() ? `<button type="button" class="link-btn" data-ai="${i}" style="align-self:flex-start;padding:2px 0">Hỏi AI giải thích thêm</button><div class="ai-answer" id="ai${i}"></div>` : ''}
            </div>` : ''}
          </div>`).join('')}</section>
      </main>
      <footer class="review-foot">
        ${submitted ? `<div class="row"><button type="button" class="btn plain grow" id="redo">Làm lại</button>${nextHref ? `<a class="btn grow" href="${nextHref}">Bài tiếp</a>` : '<a class="btn grow" href="#/toeic">Danh sách</a>'}</div>`
          : `<button type="button" class="btn lg block" id="submit" ${answers.every((a) => a != null) ? '' : 'disabled'}>Nộp bài (${answers.filter((a) => a != null).length}/${qs.length})</button>`}
      </footer></div>`;
    $('#tp-scroll', app).scrollTop = sc;
    bind();
  };

  const bind = () => {
    const root = $('.screen', app);
    root.querySelectorAll('[data-q]').forEach((b) => { b.onclick = () => { if (submitted) return; answers[Number(b.dataset.q)] = Number(b.dataset.k); draw(); }; });
    root.querySelectorAll('[data-goto]').forEach((b) => { b.onclick = () => { const el = $('#q' + b.dataset.goto, root); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }; });
    $('#vi', root).onclick = () => { showVi = !showVi; draw(); };
    root.querySelectorAll('[data-ev]').forEach((b) => { b.onclick = () => {
      evidence = set.questions[Number(b.dataset.ev)].evidence; draw();
      const m = root.ownerDocument.querySelector('mark.evi');
      m?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }; });
    root.querySelectorAll('[data-ai]').forEach((b) => { b.onclick = async () => {
      const i = Number(b.dataset.ai); const q = set.questions[i]; const out = $('#ai' + i, root);
      out.innerHTML = '<p class="small muted row"><span class="spinner"></span> Đang hỏi AI…</p>';
      const passage = set.text || set.docs.map((d) => d.body).join('\n\n');
      try { out.innerHTML = miniMarkdown(await aiAskGrammar(`Đoạn văn TOEIC: """${passage.slice(0, 2500)}"""\nCâu hỏi: ${q.q || 'chỗ trống (' + q.n + ')'}\nLựa chọn: ${q.options.join(' / ')}\nĐáp án đúng: ${q.options[q.a]}.\nGiải thích vì sao đúng, chỉ ra câu chứa thông tin và mẹo nhận biết.`)); }
      catch (e) { out.innerHTML = `<p class="note red">${esc(e.message)}</p>`; }
    }; });
    const sb = $('#submit', root);
    if (sb) sb.onclick = () => {
      submitted = true; set._time = Date.now() - t0;
      clearInterval(timer);
      const right = set.questions.filter((q, i) => answers[i] === q.a).length;
      const scores = { ...(S.meta.scores || {}) };
      const prev = scores[scoreId];
      scores[scoreId] = { best: Math.max(prev?.best || 0, right), last: right, total: set.questions.length, ts: Date.now() };
      saveMeta({ scores }).catch(() => {});
      draw(); $('#tp-scroll', app).scrollTop = 0;
    };
    const rd = $('#redo', root);
    if (rd) rd.onclick = () => { answers.fill(null); submitted = false; evidence = null; showVi = false; draw(); $('#tp-scroll', app).scrollTop = 0; };
  };

  timer = setInterval(() => { const c = $('#clock', app); if (c && !submitted) c.textContent = fmtTime(Math.floor((Date.now() - t0) / 1000)); }, 1000);
  draw();
  return () => clearInterval(timer);
}

function part6(app, set) {
  if (!set) return hub(app);
  const i = data.part6.indexOf(set);
  return practice(app, set, {
    kindLabel: 'Part 6', scoreId: set.id, nextHref: data.part6[i + 1] ? '#/toeic/p6/' + data.part6[i + 1].id : null,
    renderDocs: ({ answers, submitted, showVi }) => {
      const parts = esc(set.text).split(/\{\{(\d)\}\}/);
      let html = '';
      for (let k = 0; k < parts.length; k++) {
        if (k % 2 === 0) { html += parts[k]; continue; }
        const n = Number(parts[k]);
        const qi = set.questions.findIndex((q) => q.n === n);
        const q = set.questions[qi];
        const a = answers[qi];
        const txt = a != null ? esc(q.options[a]) : '&nbsp;';
        const cls = submitted ? (a === q.a ? 'right' : 'wrong') : a != null ? 'filled' : '';
        html += `<button type="button" class="blank-btn ${cls}" data-goto="${qi}"><span class="tiny">(${n})</span> ${txt}</button>`;
      }
      return `<section class="card pad doc"><span class="tiny muted">${esc(set.type)}</span><div class="doc-body">${html}</div></section>
        ${showVi ? `<section class="card pad doc-vi"><span class="tiny muted">Bản dịch</span><div class="doc-body vi">${esc(set.vi)}</div></section>` : ''}`;
    },
  });
}

function part7(app, set) {
  if (!set) return hub(app);
  const i = data.part7.indexOf(set);
  return practice(app, set, {
    kindLabel: 'Part 7', scoreId: set.id, nextHref: data.part7[i + 1] ? '#/toeic/p7/' + data.part7[i + 1].id : null,
    renderDocs: ({ showVi, evidence }) => set.docs.map((d, k) => {
      let body = esc(d.body);
      if (evidence) { const e = esc(evidence); body = body.replace(e, `<mark class="evi">${e}</mark>`); }
      return `<section class="card pad doc">
        <div class="row between"><span class="badge new">${esc(d.label)}</span>${set.docs.length > 1 ? `<span class="tiny muted">Văn bản ${k + 1}/${set.docs.length}</span>` : ''}</div>
        <div class="strong small">${esc(d.heading)}</div>
        <div class="doc-body">${body}</div>
        ${showVi ? `<div class="doc-body vi">${esc(set.vi[k] || '')}</div>` : ''}
      </section>`;
    }).join(''),
  });
}
