import { S, saveWord, wordCard, saveCard, deleteWord, topicList, UNCATEGORIZED } from '../store.js';
import { esc, icon, $, toast, confirmSheet, fmtInterval, fmtDate, miniMarkdown } from '../ui.js';
import { topbar, statusBadge, emptyState } from './common.js';
import { speak, speakWord } from '../tts.js';
import { retrievability, resetCard, statusOf } from '../srs.js';
import { detectSuffix, posName } from '../data/grammar.js';
import { aiReady, aiWordInfo, aiCheckSentence, quickMeaningVi } from '../ai.js';
import { lookupDictionary } from '../dict.js';

export function highlight(sentence, word) {
  const base = String(word || '').replace(/\(.*?\)/g, '').split('+')[0].trim();
  const safe = esc(sentence);
  if (!base) return safe;
  const parts = base.split(/\s+/).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const first = parts[0].length > 4 ? parts[0].slice(0, -1) : parts[0];
  parts[0] = first + '[a-z]*';
  try {
    const re = new RegExp('\\b(' + parts.join('\\s+') + ')', 'gi');
    return safe.replace(re, '<mark>$1</mark>');
  } catch { return safe; }
}

export function render(app, { id }) {
  const w = S.words.get(id);
  if (!w) {
    app.innerHTML = `<div class="screen no-tabbar">${topbar({ title: 'Chi tiết từ' })}<main class="scroll">${emptyState({ title: 'Không tìm thấy từ này', body: 'Có thể từ đã bị xoá.', actions: '<a class="btn" href="#/words">Về sổ từ</a>' })}</main></div>`;
    return;
  }
  const t = topicList().find((x) => x.name === (w.topic || UNCATEGORIZED));
  const idx = t ? t.words.findIndex((x) => x.id === w.id) + 1 : 0;
  let aiBox = '';

  const draw = () => {
    const card = wordCard(w.id);
    const st = statusOf(card);
    const R = card ? retrievability(card) : null;
    const hint = detectSuffix(w.word);
    const accent = S.settings.accent;
    const prons = [['uk', 'UK', w.ipaUK], ['us', 'US', w.ipaUS]];
    const missing = !w.ipaUK || !w.ipaUS || !w.meaningVi || !w.defEn || !w.examples.length;
    app.innerHTML = `
    <div class="screen no-tabbar">
      ${topbar({ sub: `${w.topic || UNCATEGORIZED}${idx ? ' · ' + idx + '/' + t.words.length : ''}`, right: `
        <div class="row" style="gap:0">
          <button type="button" class="icon-btn" id="flag" aria-pressed="${w.flagged}" aria-label="${w.flagged ? 'Bỏ gắn cờ' : 'Gắn cờ từ khó'}" style="color:${w.flagged ? 'var(--red)' : 'inherit'}">${icon('flag', 20, w.flagged ? 2.4 : 1.8)}</button>
          <a class="icon-btn" href="#/edit/${esc(w.id)}" aria-label="Sửa từ">${icon('edit', 20)}</a>
        </div>` })}
      <main class="scroll">
        <section class="stack-lg">
          <div class="row wrap" style="gap:10px;align-items:baseline">
            <h1 class="word-title">${esc(w.word)}</h1>
            ${w.pos ? `<span class="small muted" style="font-style:italic">${esc(w.pos)}</span>` : ''}
            ${statusBadge(st)}
          </div>
          <div class="stack">
            ${prons.map(([k, label, ipa]) => `
              <button type="button" class="pron ${accent === k ? 'on' : ''}" data-pron="${k}">
                <span class="tag">${label}</span>
                <span class="ipa">${esc(ipa || '—')}</span>
                <span style="color:var(--primary)">${icon('speaker', 22, 1.9)}</span>
              </button>`).join('')}
            <span class="tiny muted">Chạm để nghe · giọng mặc định khi ôn: ${accent === 'us' ? 'Anh-Mỹ' : 'Anh-Anh'} (đổi trong Cài đặt)</span>
          </div>
        </section>

        <section class="card pad stack">
          <span class="sec-label">Nghĩa</span>
          ${w.defEn ? `<p style="font-size:16px;line-height:1.5">${esc(w.defEn)}</p>` : ''}
          ${w.meaningVi ? `<p style="font-size:16px;line-height:1.5;color:var(--primary);font-weight:600">${esc(w.meaningVi)}</p>` : '<p class="small muted">Chưa có nghĩa tiếng Việt.</p>'}
          ${w.note ? `<p class="small muted">${esc(w.note)}</p>` : ''}
          ${missing ? `<button type="button" class="btn outline sm" id="fill" style="align-self:flex-start">${icon('search', 16, 2)} Bổ sung phần còn thiếu</button>` : ''}
        </section>

        <section class="card pad stack-lg">
          <span class="sec-label">Ví dụ</span>
          ${w.examples.length ? w.examples.map((ex, i) => `
            <div class="example">
              <button type="button" class="icon-btn mini" data-ex="${i}" aria-label="Nghe câu ví dụ ${i + 1}">${icon('speakerSm', 16, 2)}</button>
              <p>${highlight(ex, w.word)}</p>
            </div>`).join('') : '<p class="small muted">Chưa có câu ví dụ.</p>'}
          <div class="stack" style="border-top:1px dashed var(--line);padding-top:12px">
            <label for="own" class="small strong">Câu tự đặt của bạn</label>
            ${w.own.map((s, i) => `
              <div class="example">
                <button type="button" class="icon-btn mini" data-own-say="${i}" aria-label="Nghe câu ${i + 1}">${icon('speakerSm', 16, 2)}</button>
                <p>${highlight(s, w.word)}</p>
                <button type="button" class="icon-btn" data-own-check="${i}" aria-label="Nhờ AI chấm câu này" title="AI chấm câu">${icon('check', 18, 2)}</button>
                <button type="button" class="icon-btn" data-own-del="${i}" aria-label="Xoá câu này">${icon('trash', 18)}</button>
              </div>`).join('')}
            <textarea id="own" class="textarea" rows="2" placeholder="Viết một câu dùng “${esc(w.word)}”…" style="min-height:64px"></textarea>
            <div class="row">
              <button type="button" class="btn plain sm grow" id="own-add">Lưu câu</button>
              <button type="button" class="btn soft sm grow" id="own-ai">${icon('check', 16, 2)} AI chấm rồi lưu</button>
            </div>
            <div id="own-result"></div>
          </div>
        </section>

        ${hint || w.family ? `
        <section class="card pad stack">
          <span class="sec-label">Từ loại & họ từ</span>
          ${hint ? `<p class="small" style="line-height:1.55">${hint.exception
            ? `<b>${esc(w.word)}</b> là trường hợp đặc biệt: thường dùng như <b>${posName(hint.pos).toLowerCase()}</b> dù đuôi dễ gây nhầm.`
            : `Đuôi <span class="suf">${esc(hint.rule.suf)}</span> thường là <b>${posName(hint.pos).toLowerCase()}</b> (${esc(hint.rule.m)}).`}
            <a href="#/grammar/suffix">Xem bảng đuôi từ</a></p>` : ''}
          ${w.family ? `<div class="pills">${w.family.split(/[,;]+/).map((f) => f.trim()).filter(Boolean).map((f) => `<span class="tag-chip">${esc(f)}</span>`).join('')}</div>` : ''}
        </section>` : ''}

        <section class="card pad stack">
          <div class="row between"><span class="sec-label">Trợ lý AI</span>${aiReady() ? '' : '<a class="link-btn" href="#/settings">Bật AI</a>'}</div>
          <button type="button" class="btn outline" id="ai-explain">${icon('spark', 18)} Giải thích thêm & ví dụ mới</button>
          <div id="ai-box" class="ai-answer">${aiBox}</div>
        </section>

        ${card ? `
        <section class="kv-grid">
          <div><div class="n">${card.fsrs.state === 0 ? 'Chưa học' : fmtInterval(Math.max(0, card.fsrs.due - Date.now()))}</div><div class="l">${card.fsrs.state === 0 ? 'Trạng thái' : 'Ôn lại sau'}</div></div>
          <div><div class="n">${R == null ? '—' : Math.round(R * 100) + '%'}</div><div class="l">Khả năng nhớ</div></div>
          <div><div class="n">${card.fsrs.reps} lần</div><div class="l">Đã ôn${card.fsrs.lapses ? ` · quên ${card.fsrs.lapses}` : ''}</div></div>
        </section>` : ''}

        <a class="btn outline block" href="https://dictionary.cambridge.org/dictionary/english/${encodeURIComponent(w.word.toLowerCase().replace(/\s+/g, '-'))}" target="_blank" rel="noopener">Xem trên Cambridge Dictionary ${icon('ext', 16, 2)}</a>
        <div class="list">
          <button type="button" class="li" id="suspend">${icon('pin', 20)}<span class="grow">${card?.suspended ? 'Đưa lại vào lịch ôn' : 'Tạm ẩn khỏi lịch ôn'}</span></button>
          <button type="button" class="li" id="reset">${icon('undo', 20)}<span class="grow">Học lại từ đầu</span></button>
          <button type="button" class="li" id="del" style="color:var(--red-ink)">${icon('trash', 20)}<span class="grow">Xoá từ này</span></button>
        </div>
      </main>
    </div>`;
    bind();
  };

  const bind = () => {
    const root = $('.screen', app);
    root.addEventListener('click', async (e) => {
      const p = e.target.closest('[data-pron]');
      if (p) { speakWord(w, p.dataset.pron); return; }
      const ex = e.target.closest('[data-ex]');
      if (ex) { speak(w.examples[+ex.dataset.ex]); return; }
      const os = e.target.closest('[data-own-say]');
      if (os) { speak(w.own[+os.dataset.ownSay]); return; }
      const od = e.target.closest('[data-own-del]');
      if (od) { w.own.splice(+od.dataset.ownDel, 1); await saveWord(w); draw(); return; }
      const oc = e.target.closest('[data-own-check]');
      if (oc) { await checkSentence(w.own[+oc.dataset.ownCheck], +oc.dataset.ownCheck); }
    });
    $('#flag', root).onclick = async () => { w.flagged = !w.flagged; await saveWord(w); toast(w.flagged ? 'Đã gắn cờ từ khó' : 'Đã bỏ gắn cờ'); draw(); };
    $('#own-add', root).onclick = async () => {
      const v = $('#own', root).value.trim();
      if (!v) { $('#own', root).focus(); return; }
      w.own.push(v); await saveWord(w); toast('Đã lưu câu'); draw();
    };
    $('#own-ai', root).onclick = async () => {
      const v = $('#own', root).value.trim();
      if (!v) { $('#own', root).focus(); return; }
      await checkSentence(v, -1);
    };
    $('#ai-explain', root).onclick = explain;
    const fill = $('#fill', root);
    if (fill) fill.onclick = () => fillMissing(fill);
    $('#suspend', root).onclick = async () => {
      const c = wordCard(w.id); if (!c) return;
      c.suspended = !c.suspended; await saveCard(c);
      toast(c.suspended ? 'Từ này sẽ không xuất hiện khi ôn' : 'Đã đưa lại vào lịch ôn'); draw();
    };
    $('#reset', root).onclick = async () => {
      const ok = await confirmSheet({ title: 'Học lại từ đầu?', body: 'Tiến độ ôn của từ này sẽ về 0 và từ sẽ quay lại nhóm “Mới”.', ok: 'Học lại' });
      if (!ok) return;
      const c = wordCard(w.id); if (!c) return;
      await saveCard(resetCard(c)); toast('Đã đặt lại tiến độ'); draw();
    };
    $('#del', root).onclick = async () => {
      const ok = await confirmSheet({ title: `Xoá “${w.word}”?`, body: 'Từ và tiến độ ôn của nó sẽ bị xoá khỏi máy. Không thể hoàn tác.', ok: 'Xoá', danger: true });
      if (!ok) return;
      await deleteWord(w.id); toast('Đã xoá từ'); location.replace('#/words');
    };
  };

  const checkSentence = async (sentence, index) => {
    const box = $('#own-result', app);
    if (!aiReady()) { box.innerHTML = '<p class="note amber">Cần bật Trợ lý AI trong Cài đặt để chấm câu. Bạn vẫn có thể bấm “Lưu câu”.</p>'; return; }
    box.innerHTML = '<p class="small muted row"><span class="spinner"></span> AI đang chấm câu…</p>';
    try {
      const r = await aiCheckSentence(w.word, sentence);
      const fixed = String(r.corrected || '').trim();
      box.innerHTML = `<div class="note ${r.ok ? 'green' : 'amber'} stack" style="font-size:14px">
        <b>${r.ok ? 'Câu ổn rồi!' : 'Cần sửa một chút'}</b>
        ${fixed && fixed !== sentence ? `<span>Gợi ý: <b>${esc(fixed)}</b></span>` : ''}
        <span>${esc(r.explain || '')}</span>
        <div class="row wrap">${index < 0 ? `<button type="button" class="btn sm" data-save="orig">Lưu câu của tôi</button>` : ''}
        ${fixed && fixed !== sentence ? `<button type="button" class="btn soft sm" data-save="fixed">${index < 0 ? 'Lưu câu đã sửa' : 'Thay bằng câu đã sửa'}</button>` : ''}</div>
      </div>`;
      box.querySelectorAll('[data-save]').forEach((b) => { b.onclick = async () => {
        const text = b.dataset.save === 'fixed' ? fixed : sentence;
        if (index >= 0) w.own[index] = text; else w.own.push(text);
        await saveWord(w); toast('Đã lưu câu'); draw();
      }; });
    } catch (e) { box.innerHTML = `<p class="note red">${esc(e.message)}</p>`; }
  };

  const explain = async () => {
    const box = $('#ai-box', app);
    if (!aiReady()) { box.innerHTML = '<p class="note amber">Chưa bật AI. Vào Cài đặt › Trợ lý AI để nhập API key miễn phí (Google Gemini).</p>'; return; }
    box.innerHTML = '<p class="small muted row"><span class="spinner"></span> Đang hỏi AI…</p>';
    try {
      const r = await aiWordInfo(w.word, w.examples[0] || '');
      const exs = (r.examples || []).filter(Boolean);
      aiBox = `<div class="stack">
        ${r.meaningVi ? `<p><b>Nghĩa:</b> ${esc(r.meaningVi)}</p>` : ''}
        ${r.tip ? `<p>${esc(r.tip)}</p>` : ''}
        ${r.family ? `<p><b>Họ từ:</b> ${esc(r.family)}</p>` : ''}
        ${exs.map((x, i) => `<div class="example"><p>${highlight(x, w.word)}</p><button type="button" class="btn soft sm" data-add-ex="${i}">Thêm</button></div>`).join('')}
      </div>`;
      box.innerHTML = aiBox;
      box.querySelectorAll('[data-add-ex]').forEach((b) => { b.onclick = async () => {
        const x = exs[+b.dataset.addEx];
        if (!w.examples.includes(x)) w.examples.push(x);
        if (!w.family && r.family) w.family = r.family;
        await saveWord(w); toast('Đã thêm câu ví dụ'); b.disabled = true; b.textContent = 'Đã thêm';
      }; });
    } catch (e) { box.innerHTML = `<p class="note red">${esc(e.message)}</p>`; }
  };

  const fillMissing = async (btn) => {
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Đang tra…';
    let changed = 0;
    try {
      let d = null;
      try { d = await lookupDictionary(w.word); } catch (e) { if (!aiReady()) throw e; }
      if (d) {
        for (const k of ['ipaUK', 'ipaUS', 'audioUK', 'audioUS', 'defEn', 'pos']) if (!w[k] && d[k]) { w[k] = d[k]; changed++; }
        if (!w.examples.length && d.examples.length) { w.examples = d.examples.slice(0, 2); changed++; }
      }
      if (aiReady() && (!w.meaningVi || !w.ipaUK || !w.ipaUS || !w.examples.length)) {
        const r = await aiWordInfo(w.word, w.examples[0] || '');
        for (const k of ['meaningVi', 'ipaUK', 'ipaUS', 'defEn', 'pos', 'family']) if (!w[k] && r[k]) { w[k] = String(r[k]); changed++; }
        if (!w.examples.length && Array.isArray(r.examples)) { w.examples = r.examples.filter(Boolean).slice(0, 2); changed++; }
      } else if (!w.meaningVi) {
        const vi = await quickMeaningVi(w.word).catch(() => '');
        if (vi) { w.meaningVi = vi; changed++; }
      }
      if (changed) { await saveWord(w); toast(`Đã bổ sung ${changed} mục — kiểm tra lại nhé`); }
      else toast('Không tìm thấy thêm thông tin cho từ này');
      draw();
    } catch (e) {
      toast(e.message || 'Không tra được');
      btn.disabled = false; btn.innerHTML = `${icon('search', 16, 2)} Bổ sung phần còn thiếu`;
    }
  };

  draw();
}
