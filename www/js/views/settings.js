import { S, todayGoal, saveSettings, saveMeta, backupObject, restoreBackup, wipeAll, syncGrammarCards } from '../store.js';
import { esc, icon, $, toast, confirmSheet, sheet, fmtDate } from '../ui.js';
import { topbar } from './common.js';
import { listVoices, speak, ttsAvailable, onVoicesChanged } from '../tts.js';
import { PRESETS, testAI, listGeminiModels } from '../ai.js';
import { isNative, isIOS, isStandalone, prepareFile, scheduleReminder } from '../native.js';
import { exportWorkbook } from '../excel.js';
import { grammarCards } from '../data/grammar.js';
import { APP_VERSION } from '../main.js';

export function render(app) {
  const st = S.settings;
  const voices = { uk: listVoices('uk'), us: listVoices('us') };
  const acc = st.accent;
  const vlist = voices[acc];
  const savedVoice = acc === 'us' ? st.voiceUS : st.voiceUK;
  const preset = st.aiProvider === 'gemini' ? 'gemini' : st.aiProvider === 'openai' ? (st.aiBaseUrl.includes('groq') ? 'groq' : st.aiBaseUrl.includes('openrouter') ? 'openrouter' : 'custom') : 'none';

  app.innerHTML = `<div class="screen no-tabbar">
    ${topbar({ title: 'Cài đặt' })}
    <main class="scroll">
      ${!isNative && isIOS && !isStandalone() ? `<section class="note blue stack" style="font-size:13px"><b>Cài app lên iPhone</b><span>Trong Safari, bấm nút Chia sẻ › “Thêm vào MH chính”. Mở app từ biểu tượng đó để dữ liệu ổn định và dùng được offline.</span></section>` : ''}

      <a class="card card-link" href="#/sync">
        <span class="tile-icon primary">${icon('cloud', 22)}</span>
        <div class="grow stack" style="gap:2px"><span class="strong">Đồng bộ đám mây (Firebase)</span><span class="tiny muted">Dùng chung dữ liệu giữa iPhone, máy tính và Android</span></div>
        ${icon('chevR', 18, 2)}
      </a>

      <section class="stack">
        <h2 class="sec-label">Giọng đọc</h2>
        <div class="card pad stack-lg">
          <div class="seg">
            <button type="button" data-accent="uk" aria-pressed="${acc === 'uk'}">Anh-Anh (UK)</button>
            <button type="button" data-accent="us" aria-pressed="${acc === 'us'}">Anh-Mỹ (US)</button>
          </div>
          ${isNative ? '<p class="tiny muted">Trên Android, giọng đọc dùng bộ chuyển văn bản thành giọng nói của máy (Cài đặt Android › Ngôn ngữ › Đầu ra chuyển văn bản thành giọng nói).</p>' : `
          <div class="field"><label for="voice">Giọng máy (${acc === 'us' ? 'en-US' : 'en-GB'})</label>
            <select id="voice" class="select">${vlist.length ? `<option value="">Tự chọn giọng tốt nhất</option>${vlist.map((v) => `<option value="${esc(v.voiceURI)}" ${v.voiceURI === savedVoice ? 'selected' : ''}>${esc(v.name)}${v.localService ? '' : ' (online)'}</option>`).join('')}` : '<option value="">Không tìm thấy giọng — dùng mặc định</option>'}</select>
            ${isIOS ? '<span class="tiny muted">Muốn giọng hay hơn: Cài đặt iPhone › Trợ năng › Nội dung được đọc › Giọng nói › Tiếng Anh, tải giọng “Nâng cao” (vd: Daniel cho UK, Samantha/Ava cho US).</span>' : ''}
          </div>`}
          <div class="field">
            <div class="row between"><label for="rate">Tốc độ đọc</label><span class="small muted" id="rate-v">${Number(st.rate).toFixed(1)}×</span></div>
            <input id="rate" type="range" min="0.5" max="1.4" step="0.1" value="${st.rate}">
          </div>
          <button type="button" class="btn plain sm" id="test-voice" style="align-self:flex-start">${icon('speakerSm', 16, 2)} Nghe thử</button>
          ${!ttsAvailable() ? '<p class="note red">Thiết bị này không hỗ trợ đọc văn bản.</p>' : ''}
        </div>
        <div class="list">
          ${toggle('autoSpeak', 'Tự đọc từ khi hiện thẻ', 'Thẻ Anh→Việt và Nghe tự phát âm')}
          ${toggle('realAudio', 'Ưu tiên giọng thu âm thật', 'Dùng file âm thanh từ từ điển khi có mạng')}
        </div>
      </section>

      <section class="stack">
        <h2 class="sec-label">Mục tiêu ngày & chuỗi</h2>
        <div class="list">
          <div class="switch-row"><span class="stack" style="gap:2px"><label for="n-dailyGoal">Số thẻ mỗi ngày để giữ chuỗi</label><span class="tiny muted">Ôn đủ số thẻ này là tính 1 ngày, dù còn thẻ đến hạn</span></span>
            <input id="n-dailyGoal" data-num="dailyGoal" class="input" type="number" inputmode="numeric" min="10" max="200" value="${st.dailyGoal}" style="width:90px;text-align:center"></div>
          <div class="pills" style="padding:4px 16px 12px">${[20, 30, 40, 50].map((n) => `<button type="button" class="chip" data-goal="${n}" aria-pressed="${Number(st.dailyGoal) === n}">${n} thẻ</button>`).join('')}</div>
          ${toggle('streakFreeze', 'Cho phép nghỉ 1 ngày mỗi tuần', 'Bỏ lỡ 1 ngày trong 7 ngày vẫn giữ chuỗi')}
        </div>
      </section>

      <section class="stack">
        <h2 class="sec-label">Ôn tập (lặp lại ngắt quãng)</h2>
        <div class="list">
          ${number('newPerDay', 'Từ mới mỗi ngày', 0, 100)}
          ${number('maxReviews', 'Giới hạn thẻ ôn mỗi ngày', 10, 999)}
          ${number('grammarNewPerDay', 'Thẻ ngữ pháp mới mỗi ngày', 0, 20)}
          <div class="switch-row"><span class="stack" style="gap:2px"><label for="retention">Mục tiêu ghi nhớ</label><span class="tiny muted">Cao hơn = ôn dày hơn, nhớ chắc hơn</span></span>
            <select id="retention" class="select" style="width:110px">${[0.8, 0.85, 0.9, 0.95].map((r) => `<option value="${r}" ${Number(st.retention) === r ? 'selected' : ''}>${Math.round(r * 100)}%</option>`).join('')}</select></div>
          ${toggle('grammarCards', 'Ôn thẻ ngữ pháp & từ loại', 'Trộn thẻ quy tắc vào phiên ôn hằng ngày')}
        </div>
      </section>

      <section class="stack">
        <h2 class="sec-label">Nhắc học</h2>
        <div class="card pad stack">
          ${isNative ? `
            <label class="row between"><span>Nhắc mỗi ngày</span><span class="switch"><input type="checkbox" id="remind" ${st.remindOn ? 'checked' : ''}><span></span></span></label>
            <div class="row between"><label for="remind-time">Giờ nhắc</label><input id="remind-time" type="time" class="input" value="${esc(st.remindTime)}" style="width:130px"></div>`
          : `<p class="small" style="line-height:1.6">Ứng dụng web trên iPhone không tự hẹn giờ thông báo được. Cách miễn phí, chắc chắn nhất:</p>
            <ol class="small" style="line-height:1.7;margin:0;padding-left:20px">
              <li>Mở app <b>Phím tắt</b> › <b>Tự động hoá</b> › <b>+</b> › <b>Thời gian trong ngày</b>, chọn giờ (vd 20:30), Hằng ngày, “Chạy ngay”.</li>
              <li>Thêm tác vụ <b>Mở URL</b> và dán địa chỉ: <span class="strong" style="overflow-wrap:anywhere">${esc(location.origin + location.pathname)}#/review</span></li>
              <li>Hoặc thêm tác vụ <b>Hiển thị thông báo</b> “Đến giờ ôn từ vựng”.</li>
            </ol>
            <button type="button" class="btn plain sm" id="copy-url" style="align-self:flex-start">Sao chép địa chỉ ôn tập</button>`}
        </div>
      </section>

      <section class="stack">
        <h2 class="sec-label">Trợ lý AI (khi có mạng)</h2>
        <div class="card pad stack-lg">
          <div class="field"><label for="ai-preset">Dịch vụ</label>
            <select id="ai-preset" class="select">
              <option value="none" ${preset === 'none' ? 'selected' : ''}>Không dùng AI (dịch máy MyMemory)</option>
              ${Object.entries(PRESETS).map(([k, p]) => `<option value="${k}" ${preset === k ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
              <option value="custom" ${preset === 'custom' ? 'selected' : ''}>Khác (OpenAI-compatible)</option>
            </select></div>
          <div id="ai-fields" class="stack-lg" ${preset === 'none' ? 'hidden' : ''}>
            <div class="field"><label for="ai-key">API key</label><input id="ai-key" class="input" type="password" value="${esc(st.aiKey)}" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Dán API key vào đây"></div>
            <div class="field" id="ai-base-f" ${preset === 'custom' ? '' : 'hidden'}><label for="ai-base">Base URL</label><input id="ai-base" class="input" value="${esc(st.aiBaseUrl)}" autocapitalize="none" spellcheck="false" placeholder="https://…/v1"></div>
            <div class="field"><label for="ai-model">Model</label>
              <div class="row"><input id="ai-model" class="input grow" value="${esc(st.aiModel)}" autocapitalize="none" spellcheck="false" style="min-width:0">
              <button type="button" class="btn plain sm" id="ai-models" ${preset === 'gemini' ? '' : 'hidden'} style="min-height:48px">Chọn…</button></div>
              <span class="tiny muted" id="ai-model-hint" ${preset === 'gemini' ? '' : 'hidden'}>Nếu model đang quá tải, app tự thử lại rồi chuyển sang gemini-flash-lite-latest.</span></div>
            <div class="row"><button type="button" class="btn grow" id="ai-save">Lưu</button><button type="button" class="btn plain grow" id="ai-test">Kiểm tra</button></div>
            <div id="ai-msg"></div>
            <button type="button" class="link-btn" id="ai-help" style="align-self:flex-start">Cách lấy API key miễn phí</button>
          </div>
          <p class="tiny muted">API key chỉ lưu trên máy này và không nằm trong file sao lưu. AI dùng để: tra nghĩa tiếng Việt, dịch bài đọc, chấm câu tự đặt, phân tích câu, hỏi ngữ pháp.</p>
          <div class="field" id="mm-f" ${preset === 'none' ? '' : 'hidden'}><label for="mm-email">Email cho MyMemory (tuỳ chọn, tăng hạn mức dịch miễn phí)</label><input id="mm-email" class="input" type="email" value="${esc(st.mmEmail)}" autocomplete="email"></div>
        </div>
      </section>

      <section class="stack">
        <h2 class="sec-label">Dữ liệu trên máy</h2>
        <div class="list">
          <a class="li" href="#/import">${icon('upload', 20)}<span class="grow">Nhập từ Excel</span>${icon('chevR', 18, 2)}</a>
          <button type="button" class="li" id="export">${icon('download', 20)}<span class="grow">Xuất ra Excel (.xlsx)</span></button>
          <button type="button" class="li" id="backup">${icon('save', 20)}<span class="grow stack" style="gap:2px">Sao lưu đầy đủ (kèm tiến độ ôn)<span class="tiny muted">${S.meta.lastBackup ? 'Lần cuối: ' + fmtDate(S.meta.lastBackup) : 'Chưa sao lưu lần nào'}</span></span></button>
          <label class="li" for="restore" style="cursor:pointer">${icon('undo', 20)}<span class="grow stack" style="gap:2px">Khôi phục bản sao lưu<span class="tiny muted">Dùng để chuyển dữ liệu iPhone ↔ Android</span></span></label>
          <button type="button" class="li" id="wipe" style="color:var(--red-ink)">${icon('trash', 20)}<span class="grow">Xoá toàn bộ dữ liệu</span></button>
        </div>
        <input id="restore" type="file" accept=".json,application/json" class="sr-only">
        <p class="tiny muted" id="storage-info">${S.words.size} từ · ${S.logs.length} lượt ôn đã ghi</p>
      </section>
      <p class="tiny muted center">Sổ từ TOEIC ${APP_VERSION} · dữ liệu chỉ lưu trên thiết bị của bạn</p>
    </main></div>`;

  const root = $('.screen', app);

  if (navigator.storage?.estimate) navigator.storage.estimate().then((e) => {
    const el = $('#storage-info', root);
    if (el && e.usage != null) el.textContent += ` · đang dùng ${(e.usage / 1048576).toFixed(1)} MB`;
  }).catch(() => {});

  root.querySelectorAll('[data-accent]').forEach((b) => { b.onclick = async () => { await saveSettings({ accent: b.dataset.accent }); render(app); }; });
  const voiceSel = $('#voice', root);
  if (voiceSel) voiceSel.onchange = () => saveSettings(acc === 'us' ? { voiceUS: voiceSel.value } : { voiceUK: voiceSel.value });
  const rate = $('#rate', root);
  rate.oninput = () => { $('#rate-v', root).textContent = Number(rate.value).toFixed(1) + '×'; };
  rate.onchange = () => saveSettings({ rate: Number(rate.value) });
  $('#test-voice', root).onclick = () => speak('The two parties agreed to abide by the decision.', { rate: Number(rate.value) });
  root.querySelectorAll('[data-toggle]').forEach((inp) => {
    inp.onchange = async () => {
      await saveSettings({ [inp.dataset.toggle]: inp.checked });
      if (inp.dataset.toggle === 'grammarCards' && inp.checked) await syncGrammarCards(grammarCards());
    };
  });
  root.querySelectorAll('[data-num]').forEach((inp) => {
    inp.onchange = () => {
      const v = Math.max(+inp.min, Math.min(+inp.max, Math.round(Number(inp.value) || 0)));
      inp.value = v; saveSettings({ [inp.dataset.num]: v });
    };
  });
  root.querySelectorAll('[data-goal]').forEach((b) => { b.onclick = async () => {
    const v = Number(b.dataset.goal);
    const before = todayGoal();
    await saveSettings({ dailyGoal: v });
    $('#n-dailyGoal', root).value = v;
    root.querySelectorAll('[data-goal]').forEach((x) => x.setAttribute('aria-pressed', String(Number(x.dataset.goal) === v)));
    toast(before.met && v > before.goal ? `Mục tiêu ${v} thẻ/ngày áp dụng từ ngày mai (hôm nay bạn đã đạt rồi)` : `Mục tiêu mới: ${v} thẻ/ngày`, { duration: 4000 });
  }; });
  $('#n-dailyGoal', root).addEventListener('change', (e) => {
    const v = Number(e.target.value);
    root.querySelectorAll('[data-goal]').forEach((x) => x.setAttribute('aria-pressed', String(Number(x.dataset.goal) === v)));
  });
  $('#retention', root).onchange = (e) => saveSettings({ retention: Number(e.target.value) });

  // reminders
  const rem = $('#remind', root);
  if (rem) {
    const apply = async () => {
      const on = rem.checked, time = $('#remind-time', root).value || '20:30';
      await saveSettings({ remindOn: on, remindTime: time });
      const r = await scheduleReminder(on, time);
      if (!r.ok && on) { toast(r.reason === 'denied' ? 'Bạn chưa cho phép thông báo' : 'Không đặt được nhắc: ' + r.reason); rem.checked = false; await saveSettings({ remindOn: false }); }
      else toast(on ? `Sẽ nhắc lúc ${time} mỗi ngày` : 'Đã tắt nhắc học');
    };
    rem.onchange = apply;
    $('#remind-time', root).onchange = () => { if (rem.checked) apply(); else saveSettings({ remindTime: $('#remind-time', root).value }); };
  }
  const cu = $('#copy-url', root);
  if (cu) cu.onclick = async () => {
    const url = location.origin + location.pathname + '#/review';
    try { await navigator.clipboard.writeText(url); toast('Đã sao chép địa chỉ'); } catch { toast(url, { duration: 6000 }); }
  };

  // AI
  const presetSel = $('#ai-preset', root);
  presetSel.onchange = () => {
    const v = presetSel.value;
    $('#ai-fields', root).hidden = v === 'none';
    $('#mm-f', root).hidden = v !== 'none';
    $('#ai-base-f', root).hidden = v !== 'custom';
    $('#ai-models', root).hidden = v !== 'gemini';
    $('#ai-model-hint', root).hidden = v !== 'gemini';
    if (PRESETS[v]) { $('#ai-model', root).value = PRESETS[v].model; if (PRESETS[v].baseUrl) $('#ai-base', root).value = PRESETS[v].baseUrl; }
    if (v === 'none') saveSettings({ aiProvider: 'none' }).then(() => toast('Đã tắt AI'));
  };
  const saveAI = async () => {
    const v = presetSel.value;
    const patch = {
      aiProvider: v === 'none' ? 'none' : v === 'gemini' ? 'gemini' : 'openai',
      aiKey: $('#ai-key', root).value.trim(),
      aiModel: $('#ai-model', root).value.trim() || PRESETS[v]?.model || '',
      aiBaseUrl: v === 'custom' ? $('#ai-base', root).value.trim() : (PRESETS[v]?.baseUrl || ''),
    };
    await saveSettings(patch);
    return patch;
  };
  $('#ai-save', root).onclick = async () => { await saveAI(); toast('Đã lưu cài đặt AI'); };
  $('#ai-test', root).onclick = async () => {
    const msg = $('#ai-msg', root);
    await saveAI();
    msg.innerHTML = '<p class="small muted row"><span class="spinner"></span> Đang kiểm tra…</p>';
    try {
      const { text, model } = await testAI();
      const chosen = $('#ai-model', root).value.trim();
      const switched = model && model !== chosen;
      msg.innerHTML = `<div class="note green stack" style="font-size:13px"><span>Kết nối thành công${model ? ` với <b>${esc(model)}</b>` : ''}. AI trả lời: “${esc(text.slice(0, 40))}”</span>
        ${switched ? `<span>Model “${esc(chosen)}” đang quá tải nên app đã tự chuyển sang model trên. Không cần làm gì thêm — hoặc bấm để dùng luôn model này.</span><button type="button" class="btn sm" id="use-model" style="align-self:flex-start">Dùng ${esc(model)}</button>` : ''}</div>`;
      const um = $('#use-model', root);
      if (um) um.onclick = async () => { $('#ai-model', root).value = model; await saveAI(); toast('Đã đổi model'); um.remove(); };
    } catch (e) {
      msg.innerHTML = `<p class="note red">${esc(e.message)}</p>${/quá tải/.test(e.message) && presetSel.value === 'gemini' ? '<p class="tiny muted" style="margin-top:6px">Đây là lỗi tạm thời phía Google (nhiều người dùng cùng lúc), API key của bạn vẫn đúng. Thử lại sau vài phút, hoặc bấm “Chọn…” để đổi model khác.</p>' : ''}`;
    }
  };
  $('#ai-models', root).onclick = async (e) => {
    const b = e.currentTarget;
    await saveAI();
    if (!S.settings.aiKey) { toast('Dán API key trước'); return; }
    b.disabled = true; b.innerHTML = '<span class="spinner"></span>';
    try {
      const models = await listGeminiModels();
      if (!models.length) { toast('Không thấy model nào dùng được với key này'); return; }
      const cur = $('#ai-model', root).value.trim();
      const s = sheet(`<h2>Chọn model Gemini</h2>
        <p class="tiny muted" style="line-height:1.55">Nên dùng loại có chữ <b>flash</b> (nhanh, hạn mức miễn phí cao). Bản <b>-latest</b> luôn trỏ tới phiên bản mới nhất. <b>lite</b> nhẹ hơn, ít bị quá tải hơn.</p>
        <div class="list">${models.map((m) => `<button type="button" class="li" data-m="${esc(m.id)}"><div class="grow"><div class="t" style="font-size:15px">${esc(m.id)}</div>${m.label ? `<div class="s">${esc(m.label)}</div>` : ''}</div>${m.id === cur ? '<span class="badge known">Đang dùng</span>' : ''}</button>`).join('')}</div>`, { label: 'Chọn model' });
      s.el.querySelectorAll('[data-m]').forEach((x) => { x.onclick = async () => { $('#ai-model', root).value = x.dataset.m; await saveAI(); s.close(); toast('Đã chọn ' + x.dataset.m + ' — bấm Kiểm tra'); }; });
    } catch (err) { toast(err.message, { duration: 5000 }); }
    finally { b.disabled = false; b.textContent = 'Chọn…'; }
  };
  $('#ai-help', root).onclick = () => sheet(`
    <h2>Lấy API key miễn phí</h2>
    <p class="small strong">Google Gemini (khuyên dùng — tiếng Việt tốt)</p>
    <ol class="small" style="line-height:1.7;margin:0;padding-left:20px">
      <li>Vào <b>aistudio.google.com</b>, đăng nhập tài khoản Google.</li>
      <li>Bấm <b>Get API key</b> › <b>Create API key</b>, sao chép key.</li>
      <li>Dán vào ô API key ở trên, giữ model <b>gemini-flash-latest</b>, bấm Kiểm tra.</li>
    </ol>
    <p class="tiny muted" style="line-height:1.55">Gói miễn phí có giới hạn số yêu cầu mỗi phút/ngày — đủ cho học cá nhân. Ở gói miễn phí, Google có thể dùng nội dung gửi lên để cải thiện sản phẩm, nên đừng gửi thông tin riêng tư.</p>
    <p class="small strong">Groq / OpenRouter (dự phòng)</p>
    <p class="tiny muted" style="line-height:1.55">Groq: console.groq.com › API Keys. OpenRouter: openrouter.ai › Keys, chọn model có đuôi “:free”. Danh sách model miễn phí thay đổi theo thời gian — nếu báo lỗi model, đổi tên model trong ô Model.</p>
    <button type="button" class="btn block" data-close>Đã hiểu</button>`, { label: 'Lấy API key' });
  const mm = $('#mm-email', root);
  mm.onchange = () => saveSettings({ mmEmail: mm.value.trim() });

  // data
  $('#export', root).onclick = async (e) => {
    const b = e.currentTarget;
    if (!S.words.size) { toast('Sổ từ đang trống'); return; }
    b.disabled = true;
    try {
      const blob = await exportWorkbook();
      await offerFile(blob, `so-tu-toeic-${stamp()}.xlsx`, 'File Excel đã sẵn sàng');
    } catch (err) { toast('Không xuất được: ' + err.message); }
    finally { b.disabled = false; }
  };
  $('#backup', root).onclick = async () => {
    const blob = new Blob([JSON.stringify(backupObject())], { type: 'application/json' });
    const ok = await offerFile(blob, `so-tu-toeic-backup-${stamp()}.json`, 'Bản sao lưu đã sẵn sàng');
    if (ok) { await saveMeta({ lastBackup: Date.now() }); }
  };
  $('#restore', root).onchange = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const obj = JSON.parse(await f.text());
      const n = Array.isArray(obj.words) ? obj.words.length : 0;
      const ok = await confirmSheet({ title: 'Khôi phục bản sao lưu?', body: `File có ${n} từ${obj.exportedAt ? ', tạo lúc ' + esc(new Date(obj.exportedAt).toLocaleString('vi-VN')) : ''}. Toàn bộ dữ liệu hiện tại trên máy sẽ được thay bằng bản này.`, ok: 'Khôi phục', danger: true });
      if (!ok) return;
      await restoreBackup(obj);
      await syncGrammarCards(grammarCards());
      toast(`Đã khôi phục ${n} từ`);
      location.hash = '#/home';
    } catch (err) { toast(err.message || 'File không hợp lệ'); }
  };
  // iOS delivers the voice list a moment after load: refresh the picker when it arrives
  const off = !isNative && !vlist.length ? onVoicesChanged(() => {
    const sel = $('#voice', root);
    if (!sel || !root.isConnected) return;
    const list = listVoices(acc);
    if (list.length) sel.innerHTML = `<option value="">Tự chọn giọng tốt nhất</option>${list.map((v) => `<option value="${esc(v.voiceURI)}" ${v.voiceURI === savedVoice ? 'selected' : ''}>${esc(v.name)}${v.localService ? '' : ' (online)'}</option>`).join('')}`;
  }) : null;

  $('#wipe', root).onclick = async () => {
    const ok = await confirmSheet({ title: 'Xoá toàn bộ dữ liệu?', body: 'Tất cả từ vựng, tiến độ ôn, bài đọc và cài đặt trên máy này sẽ bị xoá vĩnh viễn. Nếu đang đồng bộ, máy này sẽ đăng xuất; dữ liệu trên đám mây vẫn còn và tải lại được khi đăng nhập.', ok: 'Xoá hết', danger: true });
    if (!ok) return;
    try { const sm = await import('../sync.js'); if (sm.currentUser()) await sm.signOutSync(); } catch {}
    await wipeAll();
    await syncGrammarCards(grammarCards());
    toast('Đã xoá toàn bộ dữ liệu');
    location.hash = '#/home';
  };
  return () => off?.();
}

function toggle(key, label, sub) {
  return `<label class="switch-row"><span class="stack" style="gap:2px"><span>${esc(label)}</span><span class="tiny muted">${esc(sub)}</span></span>
    <span class="switch"><input type="checkbox" data-toggle="${key}" ${S.settings[key] ? 'checked' : ''}><span></span></span></label>`;
}
function number(key, label, min, max) {
  return `<div class="switch-row"><label for="n-${key}">${esc(label)}</label><input id="n-${key}" data-num="${key}" class="input" type="number" inputmode="numeric" min="${min}" max="${max}" value="${S.settings[key]}" style="width:90px;text-align:center"></div>`;
}
function stamp() { const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; }

// Two-step: prepare the file, then let the user tap to share/save (iOS needs a fresh tap for the share sheet)
function offerFile(blob, filename, title) {
  return new Promise(async (resolve) => {
    let go;
    try { go = await prepareFile(blob, filename); } catch (e) { toast(e.message); resolve(false); return; }
    const s = sheet(`<h2>${esc(title)}</h2>
      <p class="small muted" style="line-height:1.55">${esc(filename)} · ${(blob.size / 1024).toFixed(0)} KB<br>${isIOS ? 'Bấm nút dưới rồi chọn “Lưu vào Tệp” (hoặc gửi qua Zalo, Mail, Drive…).' : 'Bấm nút dưới để lưu hoặc chia sẻ file.'}</p>
      <button type="button" class="btn lg block" id="share-go">${icon('download', 18, 2)} Lưu / chia sẻ file</button>
      <button type="button" class="btn plain block" data-close>Để sau</button>`, { label: title, onClose: (v) => resolve(v === true) });
    $('#share-go', s.el).onclick = async () => {
      try { const r = await go(); if (r !== 'cancel') { toast(r === 'downloaded' ? 'Đã tải file xuống' : 'Đã mở bảng chia sẻ'); s.close(true); } }
      catch (e) { toast(e.message || 'Không lưu được file'); }
    };
  });
}
