import { S, saveReading, deleteReading, saveMeta, saveWord, findWordByText, lc, topicList, UNCATEGORIZED } from '../store.js';
import { esc, icon, $, sheet, toast, confirmSheet, miniMarkdown } from '../ui.js';
import { tabbar, topbar, emptyState } from './common.js';
import { BUILTIN_READINGS } from '../data/readings.js';
import { speak, speakWord, stop as stopSpeech } from '../tts.js';
import { lookupDictionary, lemmaCandidates } from '../dict.js';
import { aiReady, aiWordInfo, aiExplainSentence, translateParagraphs, quickMeaningVi } from '../ai.js';

const allReadings = () => [...BUILTIN_READINGS, ...S.readings];
const findReading = (id) => allReadings().find((r) => r.id === id);
let viewMode = 'both';

/* ---------- List ---------- */
const PACK_URL = 'data/readings-pack-1.json';
let listFilter = 'all';

// Nhập gói bài đọc (.json). Bài trùng id được cập nhật, không bị nhân đôi.
export async function importReadingPack(obj) {
  const list = Array.isArray(obj) ? obj : obj && Array.isArray(obj.readings) ? obj.readings : null;
  if (!list) throw new Error('File không phải gói bài đọc của Sổ từ TOEIC');
  let added = 0, updated = 0;
  for (const raw of list) {
    const paras = (raw.paras || []).map((p) => ({ en: String(p.en || '').trim(), vi: String(p.vi || '').trim() })).filter((p) => p.en);
    if (!raw.title || !paras.length) continue;
    const id = String(raw.id || 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
    const exists = S.readings.find((r) => r.id === id);
    await saveReading({ id, title: String(raw.title).trim(), topic: String(raw.topic || '').trim(), level: String(raw.level || ''), format: String(raw.format || ''), pack: raw.pack || obj.id || '', paras, created: exists?.created || Date.now() });
    exists ? updated++ : added++;
  }
  if (!added && !updated) throw new Error('Không có bài đọc hợp lệ trong file');
  return { added, updated };
}

export function renderList(app) {
  const items = allReadings();
  const done = new Set(S.meta.readDone);
  const shown = items.filter((r) => listFilter === 'all' || (listFilter === 'done') === done.has(r.id));
  const label = (r) => String(r.id).startsWith('b-') ? '' : r.pack ? 'Gói bài đọc' : 'Bài của bạn';
  app.innerHTML = `<div class="screen"><main class="scroll">
    <header class="page-head" style="align-items:center">
      <div class="stack" style="gap:2px"><h1>Bài đọc song ngữ</h1><span class="meta">${items.length} bài · ${items.filter((r) => done.has(r.id)).length} đã đọc</span></div>
      <div class="row">
        <label class="icon-btn boxed" for="pack-file" aria-label="Nhập gói bài đọc (.json)" style="cursor:pointer">${icon('upload', 20)}</label>
        <a class="icon-btn primary" href="#/reading/new" aria-label="Thêm bài đọc">${icon('plus', 20, 2.2)}</a>
      </div>
    </header>
    <div class="seg"><span aria-current="page">Bài đọc song ngữ</span><a href="#/toeic">Part 6–7</a></div>
    <input id="pack-file" type="file" accept=".json,application/json" class="sr-only">
    <section class="card card-link" id="pack-card" hidden style="cursor:default">
      <span class="tile-icon primary">${icon('read', 22)}</span>
      <div class="grow stack" style="gap:2px"><span class="strong" id="pack-name">Gói bài đọc có sẵn</span><span class="tiny muted" id="pack-sub"></span></div>
      <button type="button" class="btn sm" id="pack-add">Thêm</button>
    </section>
    <div class="chips">${[['all', 'Tất cả'], ['todo', 'Chưa đọc'], ['done', 'Đã đọc']].map(([k, l]) => `<button type="button" class="chip" data-f="${k}" aria-pressed="${listFilter === k}">${l}</button>`).join('')}</div>
    ${shown.length ? `<div class="list">${shown.map((r) => `
      <a class="li" href="#/reading/${esc(r.id)}">
        <span class="tile-icon ${done.has(r.id) ? 'green' : 'amber'}" style="width:40px;height:40px">${icon(done.has(r.id) ? 'check' : 'read', 20)}</span>
        <div class="grow"><div class="t" style="font-size:15px">${esc(r.title)}</div><div class="s">${esc([r.topic, r.format, r.level, label(r)].filter(Boolean).join(' · '))}</div></div>
        ${icon('chevR', 18, 2)}
      </a>`).join('')}</div>` : emptyState({ title: listFilter === 'done' ? 'Chưa đọc xong bài nào' : 'Bạn đã đọc hết rồi!', body: listFilter === 'done' ? 'Mở một bài và bấm “Đánh dấu đã đọc” ở cuối bài.' : 'Thêm bài mới bằng nút + hoặc nhập gói bài đọc.' })}
    <p class="tiny muted">Mẹo: dán bài báo, email hay đề TOEIC vào “Thêm bài đọc” — app tách đoạn và dịch song ngữ (cần mạng). Nút tải lên nhập gói bài đọc dạng .json.</p>
  </main>${tabbar('reading')}</div>`;

  const root = $('.screen', app);
  root.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { listFilter = b.dataset.f; renderList(app); }; });
  $('#pack-file', root).onchange = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const r = await importReadingPack(JSON.parse(await f.text()));
      toast(r.added ? `Đã thêm ${r.added} bài đọc${r.updated ? `, cập nhật ${r.updated} bài` : ''}` : `Các bài này đã có — đã cập nhật ${r.updated} bài`);
      renderList(app);
    } catch (err) { toast(err instanceof SyntaxError ? 'File .json bị lỗi định dạng' : err.message, { duration: 5000 }); }
  };
  // Gói bài đọc kèm theo app: hiện nút “Thêm” nếu còn bài chưa có
  fetch(PACK_URL).then((res) => (res.ok ? res.json() : null)).then((pack) => {
    if (!pack || !root.isConnected) return;
    const have = new Set(S.readings.map((r) => r.id));
    const missing = pack.readings.filter((r) => !have.has(r.id));
    if (!missing.length) return;
    $('#pack-name', root).textContent = pack.name || 'Gói bài đọc có sẵn';
    $('#pack-sub', root).textContent = `${missing.length} bài mới · song ngữ, dùng từ vựng trong sổ của bạn`;
    $('#pack-card', root).hidden = false;
    $('#pack-add', root).onclick = async (e) => {
      const b = e.currentTarget; b.disabled = true; b.innerHTML = '<span class="spinner"></span>';
      try { const r = await importReadingPack(pack); toast(`Đã thêm ${r.added} bài đọc`); renderList(app); }
      catch (err) { toast(err.message); b.disabled = false; b.textContent = 'Thêm'; }
    };
  }).catch(() => {});
}

/* ---------- Tokenizing ---------- */
function deckIndex() {
  const single = new Map();
  const phrases = [];
  for (const w of S.words.values()) {
    const base = lc(w.word.replace(/\(.*?\)/g, '').split('+')[0]);
    if (!base) continue;
    if (base.includes(' ')) phrases.push({ parts: base.split(' '), w });
    else single.set(base, w);
  }
  phrases.sort((a, b) => b.parts.length - a.parts.length);
  return { single, phrases };
}
function matchSingle(idx, token) {
  for (const c of lemmaCandidates(token)) { const w = idx.single.get(c); if (w) return w; }
  return null;
}
function renderTokens(text, idx) {
  const toks = text.match(/[A-Za-z][A-Za-z’'-]*|[^A-Za-z]+/g) || [];
  let html = '';
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (!/^[A-Za-z]/.test(t)) { html += esc(t); continue; }
    // phrase match (words separated by single spaces)
    let matched = null;
    for (const p of idx.phrases) {
      const span = [];
      let j = i, ok = true;
      for (let k = 0; k < p.parts.length; k++) {
        if (k > 0) { if (toks[j] !== ' ') { ok = false; break; } j++; }
        const tk = toks[j];
        if (!tk || !lemmaCandidates(tk).includes(p.parts[k])) { ok = false; break; }
        span.push(tk); j++;
      }
      if (ok) { matched = { w: p.w, end: j }; break; }
    }
    if (matched) {
      html += `<span class="tk known" data-tk="${esc(toks.slice(i, matched.end).join(''))}" data-wid="${esc(matched.w.id)}">${esc(toks.slice(i, matched.end).join(''))}</span>`;
      i = matched.end - 1;
      continue;
    }
    const w = matchSingle(idx, t);
    html += `<span class="tk${w ? ' known' : ''}" data-tk="${esc(t)}"${w ? ` data-wid="${esc(w.id)}"` : ''}>${esc(t)}</span>`;
  }
  return html;
}
function sentenceAround(text, token) {
  const sentences = text.match(/[^.!?]+[.!?]*/g) || [text];
  return (sentences.find((s) => s.includes(token)) || text).trim();
}

/* ---------- Reader ---------- */
export function renderReader(app, { id }) {
  const r = findReading(id);
  if (!r) { app.innerHTML = `<div class="screen no-tabbar">${topbar({ title: 'Bài đọc' })}<main class="scroll">${emptyState({ title: 'Không tìm thấy bài đọc' })}</main></div>`; return; }
  const own = !String(r.id).startsWith('b-');
  const draw = () => {
    const idx = deckIndex();
    const missingVi = r.paras.some((p) => !p.vi);
    app.innerHTML = `<div class="screen paper no-tabbar">
      ${topbar({ sub: [r.topic, r.format, r.level].filter(Boolean).join(' · '), right: `<button type="button" class="btn soft sm" id="listen" style="min-height:40px">${icon('play', 14)} Nghe ${S.settings.accent === 'us' ? 'US' : 'UK'}</button>` })}
      <div style="padding:0 16px 8px;flex-shrink:0"><div class="seg">
        <button type="button" data-v="both" aria-pressed="${viewMode === 'both'}">Song ngữ</button>
        <button type="button" data-v="en" aria-pressed="${viewMode === 'en'}">Chỉ tiếng Anh</button>
        <button type="button" data-v="vi" aria-pressed="${viewMode === 'vi'}">Chỉ tiếng Việt</button>
      </div></div>
      <main class="scroll reader" style="padding-top:12px">
        <h1>${esc(r.title)}</h1>
        ${missingVi && viewMode !== 'en' ? `<div class="note amber stack">Bài này chưa có bản dịch đầy đủ.<button type="button" class="btn sm" id="translate" style="align-self:flex-start">${icon('spark', 16)} Dịch tự động</button></div>` : ''}
        ${r.paras.map((p, i) => `<div class="para">
          ${viewMode !== 'vi' ? `<p class="en">${renderTokens(p.en, idx)}</p>` : ''}
          ${viewMode !== 'en' && p.vi ? `<p class="vi">${esc(p.vi)}</p>` : ''}
          <div class="row" style="gap:4px">
            <button type="button" class="icon-btn mini" data-say-para="${i}" aria-label="Nghe đoạn ${i + 1}">${icon('speakerSm', 16, 2)}</button>
            <button type="button" class="btn plain sm" data-explain="${i}" style="min-height:36px">${icon('spark', 14)} Phân tích câu</button>
          </div>
        </div>`).join('')}
        <div class="legend"><span><i style="background:var(--primary-soft);border-bottom:2px solid var(--primary)"></i>Từ có trong sổ</span><span>Chạm vào từ bất kỳ để tra nghĩa</span></div>
        <button type="button" class="btn ${S.meta.readDone.includes(r.id) ? 'plain' : ''} block" id="done">${S.meta.readDone.includes(r.id) ? 'Đã đọc xong' : 'Đánh dấu đã đọc'}</button>
        ${own ? `<div class="row"><a class="btn plain grow" href="#/reading/${esc(r.id)}/edit">${icon('edit', 16)} Sửa bài</a><button type="button" class="btn danger" id="del">${icon('trash', 16)} Xoá</button></div>` : ''}
      </main></div>`;
    bind(idx);
  };

  const bind = (idx) => {
    const root = $('.screen', app);
    root.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { viewMode = b.dataset.v; draw(); }; });
    $('#listen', root).onclick = () => speak(r.paras.map((p) => p.en).join(' '));
    root.querySelectorAll('[data-say-para]').forEach((b) => { b.onclick = () => speak(r.paras[+b.dataset.sayPara].en); });
    root.querySelectorAll('[data-explain]').forEach((b) => { b.onclick = () => explainPara(r.paras[+b.dataset.explain].en); });
    $('#done', root).onclick = async () => {
      const set = new Set(S.meta.readDone);
      set.has(r.id) ? set.delete(r.id) : set.add(r.id);
      await saveMeta({ readDone: [...set] }); draw();
    };
    const del = $('#del', root);
    if (del) del.onclick = async () => {
      if (!(await confirmSheet({ title: 'Xoá bài đọc này?', ok: 'Xoá', danger: true }))) return;
      await deleteReading(r.id); toast('Đã xoá bài đọc'); location.replace('#/reading');
    };
    const tr = $('#translate', root);
    if (tr) tr.onclick = async () => {
      tr.disabled = true; tr.innerHTML = '<span class="spinner"></span> Đang dịch…';
      try {
        const vi = await translateParagraphs(r.paras.map((p) => p.en));
        r.paras.forEach((p, i) => { if (!p.vi) p.vi = vi[i]; });
        if (own) await saveReading(r);
        toast('Đã dịch xong'); draw();
      } catch (e) { toast(e.message); tr.disabled = false; tr.innerHTML = `${icon('spark', 16)} Dịch tự động`; }
    };
    root.querySelectorAll('.tk').forEach((el) => { el.onclick = () => openWord(el, r); });
  };

  const explainPara = (text) => {
    const s = sheet(`<h2>Phân tích câu</h2><p class="small muted" style="line-height:1.55">${esc(text)}</p><div id="exp" class="ai-answer"><p class="small muted row"><span class="spinner"></span> Đang hỏi AI…</p></div>`, { label: 'Phân tích câu' });
    const box = $('#exp', s.el);
    if (!aiReady()) { box.innerHTML = '<p class="note amber">Bật Trợ lý AI trong Cài đặt để phân tích câu (dịch, cấu trúc, từ loại).</p>'; return; }
    aiExplainSentence(text).then((a) => { box.innerHTML = miniMarkdown(a); }).catch((e) => { box.innerHTML = `<p class="note red">${esc(e.message)}</p>`; });
  };

  draw();
  return () => stopSpeech();
}

function openWord(el, reading) {
  const token = el.dataset.tk;
  document.querySelectorAll('.tk.sel').forEach((x) => x.classList.remove('sel'));
  el.classList.add('sel');
  const para = el.closest('.para')?.querySelector('.en')?.textContent || '';
  const sentence = sentenceAround(para, token);
  const known = el.dataset.wid ? S.words.get(el.dataset.wid) : null;
  if (known) {
    const s = sheet(`
      <div class="row between" style="align-items:flex-start">
        <div class="stack" style="gap:4px"><span style="font-size:24px;font-weight:700">${esc(known.word)} ${known.pos ? `<i class="small muted">${esc(known.pos)}</i>` : ''}</span>
        <span class="ipa muted">${esc([known.ipaUK && 'UK ' + known.ipaUK, known.ipaUS && known.ipaUS !== known.ipaUK && 'US ' + known.ipaUS].filter(Boolean).join(' · '))}</span></div>
        <button type="button" class="icon-btn boxed" data-close aria-label="Đóng">${icon('close', 18, 2)}</button>
      </div>
      <p style="font-size:15px;line-height:1.5"><b style="color:var(--primary)">${esc(known.meaningVi || '')}</b>${known.defEn ? ' — ' + esc(known.defEn) : ''}</p>
      <span class="note green">Đã có trong sổ từ</span>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
        <button type="button" class="btn outline" id="say">${icon('speakerSm', 18, 2)} Nghe</button>
        <a class="btn" href="#/word/${esc(known.id)}">Mở chi tiết</a>
      </div>
      <button type="button" class="btn plain sm" id="addex">Lưu câu này làm ví dụ</button>`, { label: known.word, onClose: () => el.classList.remove('sel') });
    $('#say', s.el).onclick = () => speakWord(known);
    $('#addex', s.el).onclick = async (e) => {
      if (!known.examples.includes(sentence)) { known.examples.push(sentence); await saveWord(known); }
      e.target.disabled = true; e.target.textContent = 'Đã lưu câu ví dụ';
    };
    return;
  }
  const cands = lemmaCandidates(token);
  const s = sheet(`
    <div class="row between" style="align-items:flex-start">
      <div class="stack" style="gap:4px"><span style="font-size:24px;font-weight:700" id="lw">${esc(cands[0] || token)}</span><span class="ipa muted" id="lipa"></span></div>
      <button type="button" class="icon-btn boxed" data-close aria-label="Đóng">${icon('close', 18, 2)}</button>
    </div>
    <div id="lbody" class="stack"><p class="small muted row"><span class="spinner"></span> Đang tra nghĩa…</p></div>
    <span class="note amber" style="align-self:flex-start">Chưa có trong sổ từ · câu trong bài sẽ được lưu làm ví dụ</span>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
      <button type="button" class="btn outline" id="say">${icon('speakerSm', 18, 2)} Nghe</button>
      <button type="button" class="btn" id="add">+ Thêm vào sổ</button>
    </div>`, { label: 'Tra từ', onClose: () => el.classList.remove('sel') });
  const info = { word: cands[0] || token.toLowerCase(), examples: [sentence], topic: reading.topic && topicList().some((t) => t.name === reading.topic) ? reading.topic : '' };
  $('#say', s.el).onclick = () => (info.audioUK || info.audioUS ? speakWord(info) : speak(info.word));
  $('#add', s.el).onclick = async () => {
    const dup = findWordByText(info.word);
    if (dup) { location.hash = '#/word/' + dup.id; return; }
    const w = await saveWord(info);
    toast(`Đã thêm “${w.word}” vào sổ`, { action: 'Mở', onAction: () => { location.hash = '#/word/' + w.id; } });
    s.close();
    el.classList.add('known'); el.dataset.wid = w.id;
  };
  (async () => {
    const body = $('#lbody', s.el);
    let d = null;
    for (const c of cands.slice(0, 4)) {
      try { d = await lookupDictionary(c); } catch (e) { body.innerHTML = `<p class="note red">${esc(e.message)}</p>`; break; }
      if (d) break;
    }
    if (d) {
      Object.assign(info, { word: d.word, ipaUK: d.ipaUK, ipaUS: d.ipaUS, audioUK: d.audioUK, audioUS: d.audioUS, pos: d.pos, defEn: d.defEn });
      $('#lw', s.el).textContent = d.word;
      $('#lipa', s.el).textContent = [d.ipaUK && 'UK ' + d.ipaUK, d.ipaUS && d.ipaUS !== d.ipaUK && 'US ' + d.ipaUS].filter(Boolean).join(' · ');
    }
    const html = [];
    if (d?.defEn) html.push(`<p style="font-size:15px;line-height:1.5">${d.pos ? `<i class="muted">${esc(d.pos)}</i> ` : ''}${esc(d.defEn)}</p>`);
    try {
      if (aiReady()) {
        const r = await aiWordInfo(info.word, sentence);
        info.meaningVi = r.meaningVi || ''; info.ipaUK ||= r.ipaUK; info.ipaUS ||= r.ipaUS; info.pos ||= r.pos; info.defEn ||= r.defEn; info.family = r.family || '';
        html.unshift(`<p style="font-size:16px"><b style="color:var(--primary)">${esc(info.meaningVi)}</b> <span class="tiny muted">(nghĩa trong câu này)</span></p>`);
        if (!$('#lipa', s.el).textContent) $('#lipa', s.el).textContent = [info.ipaUK, info.ipaUS].filter(Boolean)[0] || '';
      } else if (navigator.onLine) {
        const vi = await quickMeaningVi(info.word).catch(() => '');
        if (vi) { info.meaningVi = vi; html.unshift(`<p style="font-size:16px"><b style="color:var(--primary)">${esc(vi)}</b> <span class="tiny muted">(dịch máy)</span></p>`); }
      }
    } catch (e) { html.push(`<p class="note red">${esc(e.message)}</p>`); }
    if (!html.length) html.push(`<p class="small muted">${navigator.onLine ? 'Không tìm thấy nghĩa. Bạn vẫn có thể thêm từ và tự điền nghĩa sau.' : 'Đang offline — thêm từ vào sổ và tra nghĩa sau.'}</p>`);
    if (body.isConnected) body.innerHTML = html.join('');
  })();
}

/* ---------- Add / edit reading ---------- */
export function renderEdit(app, { id }) {
  const existing = id ? S.readings.find((r) => r.id === id) : null;
  const topics = topicList().map((t) => t.name).filter((t) => t !== UNCATEGORIZED);
  app.innerHTML = `<div class="screen no-tabbar">
    ${topbar({ close: true, title: existing ? 'Sửa bài đọc' : 'Thêm bài đọc' })}
    <main class="scroll">
      <div class="field"><label for="r-title">Tiêu đề</label><input id="r-title" class="input" value="${esc(existing?.title || '')}" placeholder="vd: Email from the HR department"></div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
        <div class="field"><label for="r-topic">Chủ đề</label><input id="r-topic" class="input" list="r-topics" value="${esc(existing?.topic || '')}"><datalist id="r-topics">${topics.map((t) => `<option value="${esc(t)}"></option>`).join('')}</datalist></div>
        <div class="field"><label for="r-level">Trình độ</label><select id="r-level" class="select">${['A2', 'B1', 'B1+', 'B2', 'C1'].map((l) => `<option ${existing?.level === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      </div>
      <div class="field"><label for="r-en">Nội dung tiếng Anh (mỗi đoạn cách nhau một dòng trống)</label>
        <textarea id="r-en" class="textarea" rows="10">${esc(existing ? existing.paras.map((p) => p.en).join('\n\n') : '')}</textarea></div>
      <div class="field"><label for="r-vi">Bản dịch tiếng Việt (tuỳ chọn, cùng số đoạn)</label>
        <textarea id="r-vi" class="textarea" rows="8" placeholder="Để trống nếu muốn dịch tự động">${esc(existing ? existing.paras.map((p) => p.vi || '').join('\n\n') : '')}</textarea></div>
      <p class="tiny muted">${aiReady() ? 'Dịch tự động bằng Trợ lý AI đã bật.' : 'Chưa bật AI: dịch tự động sẽ dùng dịch máy miễn phí (MyMemory, giới hạn mỗi ngày).'}</p>
      <div class="row"><button type="button" class="btn plain grow" id="r-tr">${icon('spark', 16)} Dịch tự động</button><button type="button" class="btn grow" id="r-save">Lưu bài đọc</button></div>
    </main></div>`;
  const root = $('.screen', app);
  const split = (t) => t.replace(/\r/g, '').split(/\n\s*\n/).map((x) => x.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
  $('#r-tr', root).onclick = async (e) => {
    const en = split($('#r-en', root).value);
    if (!en.length) { toast('Dán nội dung tiếng Anh trước'); return; }
    const b = e.currentTarget; b.disabled = true; b.innerHTML = '<span class="spinner"></span> Đang dịch…';
    try { const vi = await translateParagraphs(en); $('#r-vi', root).value = vi.join('\n\n'); toast('Đã dịch — kiểm tra lại trước khi lưu'); }
    catch (err) { toast(err.message); }
    finally { b.disabled = false; b.innerHTML = `${icon('spark', 16)} Dịch tự động`; }
  };
  $('#r-save', root).onclick = async () => {
    const en = split($('#r-en', root).value);
    const vi = split($('#r-vi', root).value);
    if (!en.length) { toast('Bài đọc cần có nội dung tiếng Anh'); return; }
    if (vi.length && vi.length !== en.length) toast(`Bản dịch có ${vi.length} đoạn, bản gốc có ${en.length} đoạn — app sẽ ghép theo thứ tự`);
    const r = {
      id: existing?.id || 'r' + Date.now().toString(36),
      title: $('#r-title', root).value.trim() || en[0].split(/\s+/).slice(0, 6).join(' ') + '…',
      topic: $('#r-topic', root).value.trim(), level: $('#r-level', root).value,
      paras: en.map((t, i) => ({ en: t, vi: vi[i] || '' })), created: existing?.created || Date.now(), format: existing?.format || '', pack: existing?.pack || '',
    };
    await saveReading(r);
    toast('Đã lưu bài đọc');
    location.replace('#/reading/' + r.id);
  };
}
