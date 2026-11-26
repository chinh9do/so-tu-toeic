import { S, saveWord, findWordByText, topicList, UNCATEGORIZED } from '../store.js';
import { esc, icon, $, toast, goBack } from '../ui.js';
import { topbar } from './common.js';
import { lookupDictionary } from '../dict.js';
import { aiReady, aiWordInfo, quickMeaningVi } from '../ai.js';
import { speak } from '../tts.js';

const POS_OPTS = ['n', 'v', 'adj', 'adv', 'prep', 'conj', 'phrase'];

export function render(app, { id }, query) {
  const existing = id ? S.words.get(id) : null;
  const w = existing ? structuredClone(existing) : {
    word: query.w || '', ipaUK: '', ipaUS: '', pos: '', defEn: '', meaningVi: '', examples: query.ex ? [query.ex] : [], own: [],
    topic: query.topic || S.meta.lastTopic || (topicList()[0]?.name !== UNCATEGORIZED ? topicList()[0]?.name : '') || '', tags: [], family: '',
  };
  const topics = topicList().map((t) => t.name).filter((t) => t !== UNCATEGORIZED);
  const posSet = new Set(String(w.pos || '').split(/[,;\s]+/).filter(Boolean));

  app.innerHTML = `
  <div class="screen no-tabbar">
    ${topbar({ close: true, title: existing ? 'Sửa từ' : 'Thêm từ mới', right: '<button type="button" class="btn sm" id="save" style="min-width:64px">Lưu</button>' })}
    <main class="scroll">
      <div class="field">
        <label for="f-word">Từ / cụm từ</label>
        <div class="row">
          <input id="f-word" class="input strong grow" value="${esc(w.word)}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" placeholder="vd: negotiate">
          <button type="button" class="btn dark" id="lookup" style="min-height:52px">${icon('search', 16, 2)} Tra từ</button>
        </div>
        <div id="lookup-msg"></div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
        <div class="field"><label for="f-uk">Phiên âm UK</label>
          <div class="row"><input id="f-uk" class="input ipa" value="${esc(w.ipaUK)}" autocomplete="off" spellcheck="false" style="min-width:0"><button type="button" class="icon-btn mini" data-say="uk" aria-label="Nghe giọng UK">${icon('speakerSm', 16, 2)}</button></div></div>
        <div class="field"><label for="f-us">Phiên âm US</label>
          <div class="row"><input id="f-us" class="input ipa" value="${esc(w.ipaUS)}" autocomplete="off" spellcheck="false" style="min-width:0"><button type="button" class="icon-btn mini" data-say="us" aria-label="Nghe giọng US">${icon('speakerSm', 16, 2)}</button></div></div>
      </div>
      <fieldset class="field" style="border:0;padding:0;margin:0">
        <legend class="label" style="margin-bottom:6px">Loại từ</legend>
        <div class="pills" id="pos">${POS_OPTS.map((p) => `<button type="button" class="chip primary-on" data-pos="${p}" aria-pressed="${posSet.has(p)}">${p === 'phrase' ? 'cụm từ' : p}</button>`).join('')}</div>
      </fieldset>
      <div class="field"><label for="f-vi">Nghĩa tiếng Việt</label><input id="f-vi" class="input" value="${esc(w.meaningVi)}" autocomplete="off"></div>
      <div class="field"><label for="f-en">Giải nghĩa tiếng Anh</label><textarea id="f-en" class="textarea" rows="2">${esc(w.defEn)}</textarea></div>
      <div class="field"><label for="f-ex">Câu ví dụ (mỗi dòng một câu)</label><textarea id="f-ex" class="textarea" rows="3">${esc(w.examples.join('\n'))}</textarea></div>
      <div class="field"><label for="f-own">Câu tự đặt (mỗi dòng một câu)</label><textarea id="f-own" class="textarea" rows="2">${esc(w.own.join('\n'))}</textarea></div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
        <div class="field"><label for="f-topic">Chủ đề</label>
          <input id="f-topic" class="input" list="topics" value="${esc(w.topic)}" autocomplete="off" placeholder="Chọn hoặc gõ mới">
          <datalist id="topics">${topics.map((t) => `<option value="${esc(t)}"></option>`).join('')}</datalist></div>
        <div class="field"><label for="f-tags">Thẻ</label><input id="f-tags" class="input" value="${esc((w.tags || []).join(', '))}" placeholder="vd: Part 5, sai nhiều" autocomplete="off"></div>
      </div>
      <div class="field"><label for="f-fam">Họ từ</label><input id="f-fam" class="input" value="${esc(w.family)}" placeholder="vd: negotiation (n), negotiable (adj)" autocomplete="off"></div>
      <div class="field"><label for="f-note">Ghi chú</label><input id="f-note" class="input" value="${esc(w.note || '')}" autocomplete="off"></div>
      <button type="button" class="btn block lg" id="save2">${existing ? 'Lưu thay đổi' : 'Lưu từ vào sổ'}</button>
    </main>
  </div>`;

  const root = $('.screen', app);
  const f = (sel) => $(sel, root);
  root.querySelectorAll('[data-pos]').forEach((b) => { b.onclick = () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); }; });
  root.querySelectorAll('[data-say]').forEach((b) => { b.onclick = () => speak(f('#f-word').value, { accent: b.dataset.say }); });

  const setIfEmpty = (sel, val) => { const el = f(sel); if (el && !el.value.trim() && val) { el.value = val; return 1; } return 0; };
  const audio = { uk: '', us: '' }; // filled by dictionary lookups in this session

  const doLookup = async () => {
    const word = f('#f-word').value.trim();
    const msg = f('#lookup-msg');
    if (!word) { f('#f-word').focus(); return; }
    const dup = findWordByText(word);
    if (dup && dup.id !== id) {
      msg.innerHTML = `<p class="note amber">“${esc(dup.word)}” đã có trong sổ. <a href="#/word/${esc(dup.id)}">Mở từ này</a></p>`;
    }
    const btn = f('#lookup');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
    let filled = 0;
    const notes = [];
    try {
      const d = await lookupDictionary(word).catch((e) => { notes.push(e.message); return null; });
      if (d) {
        filled += setIfEmpty('#f-uk', d.ipaUK) + setIfEmpty('#f-us', d.ipaUS) + setIfEmpty('#f-en', d.defEn) + setIfEmpty('#f-ex', d.examples.slice(0, 2).join('\n'));
        audio.uk ||= d.audioUK; audio.us ||= d.audioUS;
        if (d.pos) markPos(d.pos);
      }
      if (aiReady()) {
        const r = await aiWordInfo(word).catch((e) => { notes.push(e.message); return null; });
        if (r) {
          filled += setIfEmpty('#f-vi', r.meaningVi) + setIfEmpty('#f-uk', r.ipaUK) + setIfEmpty('#f-us', r.ipaUS) + setIfEmpty('#f-en', r.defEn)
            + setIfEmpty('#f-ex', (r.examples || []).join('\n')) + setIfEmpty('#f-fam', r.family);
          if (r.pos) markPos(r.pos);
        }
      } else if (!f('#f-vi').value.trim()) {
        const vi = await quickMeaningVi(word).catch(() => '');
        filled += setIfEmpty('#f-vi', vi);
      }
      const html = filled
        ? `<p class="note green">Đã tự điền ${filled} mục — bạn kiểm tra và sửa lại nếu cần.</p>`
        : `<p class="note amber">${d === null && !notes.length ? 'Từ điển không có từ này. ' : ''}${notes.length ? esc(notes[0]) : 'Không có thêm thông tin để điền.'}</p>`;
      msg.insertAdjacentHTML('beforeend', html);
    } finally {
      btn.disabled = false; btn.innerHTML = `${icon('search', 16, 2)} Tra từ`;
    }
  };
  const markPos = (pos) => {
    const anySel = root.querySelector('[data-pos][aria-pressed="true"]');
    if (anySel) return;
    String(pos).split(/[,;\s]+/).forEach((p) => {
      const b = root.querySelector(`[data-pos="${p === 'phrase' ? 'phrase' : p}"]`);
      if (b) b.setAttribute('aria-pressed', 'true');
    });
  };

  f('#lookup').onclick = () => { f('#lookup-msg').innerHTML = ''; doLookup(); };
  f('#f-word').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); f('#lookup').click(); } });

  const save = async () => {
    const word = f('#f-word').value.trim();
    if (!word) { toast('Nhập từ trước khi lưu'); f('#f-word').focus(); return; }
    const dup = findWordByText(word);
    if (dup && dup.id !== id) { toast(`“${dup.word}” đã có trong sổ`, { action: 'Mở', onAction: () => { location.hash = '#/word/' + dup.id; } }); return; }
    const pos = [...root.querySelectorAll('[data-pos][aria-pressed="true"]')].map((b) => b.dataset.pos).join(', ');
    const data = {
      ...(existing || {}),
      word,
      ipaUK: f('#f-uk').value, ipaUS: f('#f-us').value,
      audioUK: audio.uk || (existing && existing.word === word ? existing.audioUK : ''),
      audioUS: audio.us || (existing && existing.word === word ? existing.audioUS : ''),
      pos, meaningVi: f('#f-vi').value, defEn: f('#f-en').value,
      examples: f('#f-ex').value, own: f('#f-own').value,
      topic: f('#f-topic').value, tags: f('#f-tags').value, family: f('#f-fam').value, note: f('#f-note').value,
    };
    S.meta.lastTopic = String(data.topic || '').trim();
    const saved = await saveWord(data);
    toast(existing ? 'Đã lưu thay đổi' : `Đã thêm “${saved.word}” vào sổ`);
    if (existing) goBack('#/word/' + saved.id);
    else location.replace('#/word/' + saved.id);
  };
  f('#save').onclick = save;
  f('#save2').onclick = save;
  if (!existing && !w.word) setTimeout(() => f('#f-word').focus(), 300);
}
