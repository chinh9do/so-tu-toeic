import { S, saveWordsBulk, saveNote, lc, findWordByText, noteIdFor } from '../store.js';
import { esc, icon, $, toast } from '../ui.js';
import { topbar } from './common.js';
import { parseFile } from '../excel.js';
import { seedAvailable, importSeed } from '../seed.js';

export function render(app) {
  let file = null, parsed = null, mode = 'merge', importNotes = true;
  const names = {}; // original topic → final topic

  const draw = () => {
    const p = parsed;
    app.innerHTML = `<div class="screen no-tabbar">
      ${topbar({ title: 'Nhập từ file Excel' })}
      <main class="scroll">
        <label class="card card-link" for="file" style="cursor:pointer">
          <span class="tile-icon green">${icon('file', 22)}</span>
          <div class="grow stack" style="gap:2px">
            <span class="strong">${file ? esc(file.name) : 'Chọn file .xlsx hoặc .csv'}</span>
            <span class="tiny muted">${p ? `${p.sheets.length} sheet · đang đọc sheet “${esc(p.sheet)}”` : 'Cột: Chủ đề · Từ · Phiên âm · Loại từ · Nghĩa EN · Nghĩa VI · Ví dụ · Câu tự đặt'}</span>
          </div>
          <span class="btn plain sm">${file ? 'Đổi file' : 'Chọn'}</span>
        </label>
        ${!p ? '<button type="button" class="btn outline block" id="seed" hidden>Dùng bộ 265 từ đã chuẩn bị sẵn</button>' : ''}
        <input id="file" type="file" accept=".xlsx,.csv,.tsv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" class="sr-only">
        <div id="status"></div>
        ${p ? preview(p) : `
          <section class="card pad stack">
            <span class="sec-label">Định dạng hỗ trợ</span>
            <p class="small" style="line-height:1.6">Dùng đúng mẫu file “Vocabulary.xlsx” của bạn: mỗi từ có thể chiếm nhiều dòng (gộp ô), các dòng phụ chứa thêm câu ví dụ. App tự nhận ra hàng tiêu đề nếu có, và cũng đọc lại được file Excel do chính app xuất ra.</p>
          </section>`}
      </main>
      ${p ? `<footer class="review-foot"><button type="button" class="btn lg block" id="go">Nhập ${p.words.length} từ</button></footer>` : ''}
    </div>`;
    bind();
  };

  const preview = (p) => {
    const st = p.stats;
    const warnings = [];
    if (st.noVi) warnings.push(`${st.noVi} từ chưa có nghĩa tiếng Việt`);
    if (st.noEx) warnings.push(`${st.noEx} từ chưa có câu ví dụ`);
    if (st.noIpa) warnings.push(`${st.noIpa} từ chưa có phiên âm`);
    const dupTopics = p.topics.filter((t) => t.dupOf);
    return `
      ${p.sheets.length > 1 ? `<div class="field"><label for="sheet">Sheet chứa từ vựng</label><select id="sheet" class="select">${p.sheets.map((s) => `<option ${s === p.sheet ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>` : ''}
      <section style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
        <div class="hero" style="padding:14px;gap:2px;border-radius:16px"><span style="font-size:28px;font-weight:700">${p.words.length}</span><span class="tiny" style="opacity:.9">từ tìm thấy</span></div>
        <div class="card" style="padding:14px;display:flex;flex-direction:column;gap:2px"><span style="font-size:28px;font-weight:700">${new Set(p.topics.map((t) => finalName(t))).size}</span><span class="tiny muted">chủ đề</span></div>
      </section>
      ${st.existing ? `<p class="note blue">${st.existing} từ đã có trong sổ của bạn.</p>` : ''}
      ${warnings.length ? `<section class="note amber stack" style="font-size:13px"><b class="row">${icon('warn', 16, 2)} Cần xem lại (vẫn nhập được)</b>${warnings.map((w) => `<span>${esc(w)}</span>`).join('')}<span>Sau khi nhập, mở từ và bấm “Bổ sung phần còn thiếu” để tra tự động.</span></section>` : ''}

      <section class="stack">
        <h2 style="font-size:17px">Tên chủ đề</h2>
        <p class="tiny muted">App gợi ý sửa lỗi chính tả theo danh sách 50 chủ đề của “600 Essential Words for the TOEIC”. Sửa tên tuỳ ý trước khi nhập.</p>
        <div class="list">${p.topics.map((t, i) => `
          <div class="g-rule">
            <div class="row between"><span class="small muted">${esc(t.name)} · ${t.count} từ</span>${t.suggestion ? '<span class="badge known">Gợi ý sửa</span>' : ''}${t.dupOf ? '<span class="badge flag">Trùng tên</span>' : ''}</div>
            <input class="input" data-topic="${i}" value="${esc(finalName(t))}" aria-label="Tên chủ đề cho ${esc(t.name)}">
            ${t.dupOf ? `<span class="tiny" style="color:var(--red-ink)">Gần trùng với “${esc(t.dupOf)}”. Nếu đây là bài khác (vd: “Hiring and Training”), hãy đổi tên; nếu để giống hệt tên kia, hai nhóm sẽ được gộp.</span>` : ''}
          </div>`).join('')}</div>
      </section>

      ${st.existing ? `<fieldset class="field" style="border:0;padding:0;margin:0"><legend class="label" style="margin-bottom:8px">Nếu từ đã có trong sổ</legend>
        <div class="seg">${[['skip', 'Bỏ qua'], ['merge', 'Gộp thêm'], ['overwrite', 'Ghi đè']].map(([k, l]) => `<button type="button" data-mode="${k}" aria-pressed="${mode === k}">${l}</button>`).join('')}</div>
        <span class="tiny muted">${mode === 'merge' ? 'Gộp thêm: giữ tiến độ ôn, chỉ bổ sung nghĩa và ví dụ mới.' : mode === 'overwrite' ? 'Ghi đè: thay nội dung bằng dữ liệu trong file (vẫn giữ tiến độ ôn).' : 'Bỏ qua: không đụng tới các từ đã có.'}</span></fieldset>` : ''}

      ${p.extraSheets.length ? `<label class="card switch-row">
        <span class="stack" style="gap:2px"><span class="strong" style="font-size:15px">Lưu ${p.extraSheets.length} sheet còn lại làm ghi chú ngữ pháp</span><span class="tiny muted">${esc(p.extraSheets.map((s) => s.name).join(', '))}</span></span>
        <span class="switch"><input type="checkbox" id="notes" ${importNotes ? 'checked' : ''}><span></span></span></label>` : ''}

      <section class="stack">
        <h2 style="font-size:17px">Xem trước</h2>
        <div class="list">${p.words.slice(0, 5).map((w) => `<div class="g-rule"><span class="pat">${esc(w.word)} <span class="small muted">${esc(w.pos)}</span> <span class="ipa small muted">${esc(w.ipaUK || w.ipaUS)}</span></span><span class="small">${esc(w.meaningVi || '—')}</span><span class="ex">${w.examples.length} câu ví dụ${w.own.length ? ` · ${w.own.length} câu tự đặt` : ''}</span></div>`).join('')}</div>
      </section>`;
  };

  const finalName = (t) => (t.name in names ? names[t.name] : (t.suggestion || t.name));

  const bind = () => {
    const root = $('.screen', app);
    $('#file', root).onchange = async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      file = f;
      await load();
    };
    const sh = $('#sheet', root);
    if (sh) sh.onchange = () => load(sh.value);
    root.querySelectorAll('[data-topic]').forEach((inp) => {
      inp.oninput = () => { names[parsed.topics[+inp.dataset.topic].name] = inp.value; };
      inp.onchange = () => draw();
    });
    root.querySelectorAll('[data-mode]').forEach((b) => { b.onclick = () => { mode = b.dataset.mode; draw(); }; });
    const nt = $('#notes', root);
    if (nt) nt.onchange = () => { importNotes = nt.checked; };
    const go = $('#go', root);
    if (go) go.onclick = () => doImport(go);
    const sb = $('#seed', root);
    if (sb) {
      seedAvailable().then((ok) => { if (ok && sb.isConnected) sb.hidden = false; });
      sb.onclick = async () => {
        sb.disabled = true; sb.innerHTML = '<span class="spinner"></span> Đang nạp…';
        try { const r = await importSeed(); toast(`Đã nạp ${r.added} từ mới${r.merged ? `, cập nhật ${r.merged} từ` : ''}`); location.replace('#/words'); }
        catch (e) { toast(e.message); sb.disabled = false; sb.textContent = 'Dùng bộ từ đã chuẩn bị sẵn'; }
      };
    }
  };

  const load = async (sheetName = null) => {
    const status = $('#status', app);
    status.innerHTML = '<p class="small muted row"><span class="spinner"></span> Đang đọc file…</p>';
    try {
      parsed = await parseFile(file, sheetName);
      for (const k of Object.keys(names)) delete names[k];
      if (!parsed.words.length) {
        parsed = null; draw();
        $('#status', app).innerHTML = '<p class="note red">Không tìm thấy từ nào. Kiểm tra cột B (hoặc cột “Từ vựng”) có dữ liệu, hoặc chọn sheet khác.</p>';
        return;
      }
      draw();
    } catch (e) {
      console.error(e);
      parsed = null; draw();
      $('#status', app).innerHTML = `<p class="note red">${esc(e.message || 'Không đọc được file')}</p>`;
    }
  };

  const doImport = async (btn) => {
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Đang nhập…';
    try {
      const toSave = [];
      let skipped = 0, merged = 0, added = 0;
      const topicMap = new Map(parsed.topics.map((t) => [t.name, String(finalName(t)).trim()]));
      for (const raw of parsed.words) {
        const w = { ...raw, topic: topicMap.get(raw.topic || 'Chưa phân loại') ?? raw.topic };
        if (w.topic === 'Chưa phân loại') w.topic = '';
        const ex = findWordByText(w.word);
        if (ex) {
          if (mode === 'skip') { skipped++; continue; }
          if (mode === 'merge') {
            const m = { ...ex };
            for (const k of ['ipaUK', 'ipaUS', 'pos', 'defEn', 'meaningVi', 'family']) if (!m[k] && w[k]) m[k] = w[k];
            m.examples = [...new Set([...ex.examples, ...w.examples])];
            m.own = [...new Set([...ex.own, ...w.own])];
            if (!m.topic) m.topic = w.topic;
            toSave.push(m); merged++;
          } else { toSave.push({ ...ex, ...w, id: ex.id, seq: ex.seq, created: ex.created }); merged++; }
        } else { toSave.push(w); added++; }
      }
      // keep topic order as in the file
      for (const t of parsed.topics) { const n = topicMap.get(t.name); if (n && !S.meta.topicOrder.includes(n)) S.meta.topicOrder.push(n); }
      await saveWordsBulk(toSave);
      if (importNotes && parsed.extraSheets.length) {
        let order = S.notes.length;
        for (const s of parsed.extraSheets) {
          const existing = S.notes.find((n) => n.title === s.name && n.source === file.name);
          await saveNote({ id: existing?.id || noteIdFor(file.name, s.name), title: s.name, rows: s.rows, source: file.name, order: existing?.order ?? order++, created: Date.now() });
        }
      }
      if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
      toast(`Đã nhập ${added} từ mới${merged ? `, cập nhật ${merged}` : ''}${skipped ? `, bỏ qua ${skipped}` : ''}`);
      location.replace('#/words');
    } catch (e) {
      console.error(e);
      toast('Lỗi khi nhập: ' + e.message);
      btn.disabled = false; btn.textContent = `Nhập ${parsed.words.length} từ`;
    }
  };

  draw();
}
