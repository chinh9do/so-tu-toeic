import { S } from '../store.js';
import { esc, icon, $, toast, confirmSheet } from '../ui.js';
import { topbar } from './common.js';
import * as sync from '../sync.js';
import { importSeed } from '../seed.js';

const STATE_TEXT = {
  off: ['Chưa khởi động', 'off'],
  unconfigured: ['Chưa cấu hình Firebase', 'off'],
  signedout: ['Chưa đăng nhập', 'off'],
  syncing: ['Đang đồng bộ…', 'learning'],
  synced: ['Đã đồng bộ', 'known'],
  offline: ['Đang offline — sẽ tự đồng bộ khi có mạng', 'learning'],
  error: ['Có lỗi', 'flag'],
};

export function render(app) {
  let busy = false;
  const draw = () => {
    // keep what the user already typed when the status changes underneath
    const keep = {};
    for (const id of ['em', 'pw', 'cfg']) { const el = app.querySelector('#' + id); if (el) keep[id] = el.value; }
    const st = sync.status;
    const cfg = sync.activeConfig();
    const [label, cls] = STATE_TEXT[st.state] || STATE_TEXT.off;
    const signedIn = !!sync.currentUser();
    app.innerHTML = `<div class="screen no-tabbar">
      ${topbar({ title: 'Đồng bộ đám mây' })}
      <main class="scroll">
        <section class="card pad stack">
          <div class="row between"><span class="strong">Trạng thái</span><span class="badge ${cls}">${esc(label)}</span></div>
          ${st.email ? `<span class="small">Tài khoản: <b>${esc(st.email)}</b></span>` : ''}
          ${signedIn ? `<span class="small muted">${st.pending ? `${st.pending} thay đổi đang chờ gửi lên` : 'Không còn thay đổi chờ gửi'}${st.lastSync ? ' · lần cuối ' + new Date(st.lastSync).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : ''}</span>` : ''}
          ${st.error ? `<p class="note red">${esc(st.error)}</p>` : ''}
          <p class="tiny muted" style="line-height:1.55">Đăng nhập cùng một tài khoản trên iPhone, máy tính và Android để dùng chung sổ từ và tiến độ ôn. Vẫn học được khi mất mạng — có mạng lại app tự gửi lên.</p>
        </section>

        ${!cfg ? configForm() : ''}

        ${cfg && !signedIn ? `
        <section class="card pad stack-lg">
          <h2 style="font-size:17px">Đăng nhập</h2>
          <div class="field"><label for="em">Email</label><input id="em" class="input" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" inputmode="email"></div>
          <div class="field"><label for="pw">Mật khẩu (ít nhất 6 ký tự)</label><input id="pw" class="input" type="password" autocomplete="current-password"></div>
          <button type="button" class="btn lg block" id="signin">Đăng nhập</button>
          <div class="row"><button type="button" class="btn plain grow" id="signup">Tạo tài khoản</button><button type="button" class="btn plain grow" id="forgot">Quên mật khẩu</button></div>
          <p class="tiny muted" style="line-height:1.55">Lần đầu: bấm “Tạo tài khoản” trên MỘT máy. Các máy khác dùng “Đăng nhập” với cùng email và mật khẩu. Dữ liệu đang có trên máy sẽ được gộp vào tài khoản.</p>
        </section>` : ''}

        ${signedIn ? `
        <div class="row"><button type="button" class="btn grow" id="now">Đồng bộ ngay</button><button type="button" class="btn plain grow" id="out">Đăng xuất</button></div>
        ${S.words.size === 0 ? `<section class="card pad stack"><span class="strong">Tài khoản chưa có từ nào</span><p class="small muted">Nạp bộ 265 từ đã chuẩn bị từ file Excel của bạn, hoặc nhập file Excel khác.</p>
          <button type="button" class="btn block" id="seed">Nạp bộ từ có sẵn</button><a class="btn plain block" href="#/import">Nhập file Excel</a></section>` : ''}` : ''}

        ${cfg ? `<section class="card pad stack">
          <span class="sec-label">Project Firebase</span>
          <span class="small">${esc(cfg.projectId)} <span class="muted">· ${cfg.source === 'file' ? 'lấy từ file firebase-config.js' : 'dán trong app (chỉ máy này)'}</span></span>
          ${cfg.source === 'app' ? '<button type="button" class="btn plain sm" id="clearcfg" style="align-self:flex-start">Xoá cấu hình trên máy này</button>' : ''}
        </section>` : ''}
      </main></div>`;
    for (const [id, v] of Object.entries(keep)) { const el = app.querySelector('#' + id); if (el) el.value = v; }
    bind();
  };

  const configForm = () => `
    <section class="card pad stack-lg">
      <h2 style="font-size:17px">Kết nối Firebase</h2>
      <p class="small" style="line-height:1.6">Làm theo <b>Phần A</b> trong file hướng dẫn để tạo project Firebase miễn phí. Ở bước cuối, Firebase hiện một khối chữ bắt đầu bằng <b>const firebaseConfig = {</b>. Sao chép <b>cả khối</b> đó và dán vào ô dưới.</p>
      <div class="field"><label for="cfg">Cấu hình Firebase</label>
        <textarea id="cfg" class="textarea" rows="7" placeholder="const firebaseConfig = {&#10;  apiKey: &quot;AIza…&quot;,&#10;  authDomain: &quot;…&quot;,&#10;  projectId: &quot;…&quot;,&#10;  …&#10;};" autocapitalize="none" spellcheck="false"></textarea></div>
      <button type="button" class="btn block" id="savecfg">Lưu và kết nối</button>
      <p class="tiny muted" style="line-height:1.55">Mẹo: sửa file <b>www/js/firebase-config.js</b> trên GitHub (Phần C) thì mọi máy tự có cấu hình, không cần dán từng máy.</p>
    </section>`;

  const bind = () => {
    const root = $('.screen', app);
    const savecfg = $('#savecfg', root);
    if (savecfg) savecfg.onclick = async () => {
      try {
        const cfg = sync.parseConfigSnippet($('#cfg', root).value);
        await sync.saveAppConfig(cfg);
        toast('Đã lưu cấu hình — đang kết nối…');
        setTimeout(() => location.reload(), 600);
      } catch (e) { toast(e.message, { duration: 5000 }); }
    };
    const act = (id, fn) => { const b = $(id, root); if (b) b.onclick = async () => {
      if (busy) return;
      busy = true; const old = b.innerHTML; b.disabled = true; b.innerHTML = '<span class="spinner"></span>';
      try { await fn(); } catch (e) { console.error(e); toast(sync.explain(e), { duration: 6000 }); }
      finally { busy = false; if (b.isConnected) { b.disabled = false; b.innerHTML = old; } }
    }; };
    const creds = () => {
      const em = $('#em', root).value.trim(), pw = $('#pw', root).value;
      if (!em || !pw) throw new Error('Nhập email và mật khẩu');
      return [em, pw];
    };
    act('#signin', async () => { const [e, p] = creds(); await sync.signIn(e, p); toast('Đã đăng nhập — đang đồng bộ'); });
    act('#signup', async () => {
      const [e, p] = creds();
      const ok = await confirmSheet({ title: 'Tạo tài khoản mới?', body: `Tài khoản <b>${esc(e)}</b> sẽ dùng chung cho mọi thiết bị của bạn. Nhớ mật khẩu này để đăng nhập trên máy khác.`, ok: 'Tạo tài khoản' });
      if (!ok) return;
      await sync.signUp(e, p); toast('Đã tạo tài khoản — đang đồng bộ');
    });
    act('#forgot', async () => {
      const em = $('#em', root).value.trim();
      if (!em) { toast('Nhập email trước'); return; }
      await sync.resetPassword(em); toast('Đã gửi email đặt lại mật khẩu (kiểm tra cả thư rác)', { duration: 6000 });
    });
    act('#now', async () => { await sync.syncNow(); toast(sync.status.state === 'synced' ? 'Đã đồng bộ' : (sync.status.error || 'Đang chờ mạng')); });
    act('#out', async () => {
      const ok = await confirmSheet({ title: 'Đăng xuất?', body: 'Dữ liệu trên máy này vẫn giữ nguyên, chỉ ngừng đồng bộ. Đăng nhập lại sẽ gộp với dữ liệu trên mạng.', ok: 'Đăng xuất' });
      if (ok) { await sync.signOutSync(); toast('Đã đăng xuất'); }
    });
    act('#seed', async () => { const r = await importSeed(); toast(`Đã nạp ${r.added} từ`); location.hash = '#/words'; });
    act('#clearcfg', async () => {
      if (sync.currentUser()) await sync.signOutSync();
      await sync.saveAppConfig(null); toast('Đã xoá cấu hình'); setTimeout(() => location.reload(), 500);
    });
  };

  const off = sync.onStatus(() => { if (!busy && !document.activeElement?.matches('input,textarea')) draw(); });
  draw();
  return off;
}
