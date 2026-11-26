// Shared UI helpers
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const P = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/><path d="M9 8h6"/>',
  cards: '<rect x="3" y="7" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
  read: '<path d="M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2z"/><path d="M22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z"/>',
  grammar: '<path d="M4 20 9.5 5h1L16 20"/><path d="M6.2 15h7.6"/><path d="M17 9h4M19 7v4"/>',
  settings: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  speaker: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  speakerSm: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  upload: '<path d="M12 15V4M7 9l5-5 5 5"/><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
  flame: '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z"/>',
  chevR: '<path d="m9 6 6 6-6 6"/>',
  chevL: '<path d="m15 6-6 6 6 6"/>',
  chevD: '<path d="m6 9 6 6 6-6"/>',
  chevU: '<path d="m6 15 6-6 6 6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  warn: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.01"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  play: '<path d="M7 5v14l12-7z" fill="currentColor" stroke="none"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  spark: '<path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z"/><path d="M19 3v4M17 5h4"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  save: '<path d="M4 7h16v13H4z"/><path d="M8 7V4h8v3M9 13h6"/>',
  pin: '<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v8"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  shuffle: '<path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4"/><path d="m18 4 3 3-3 3M18 14l3 3-3 3"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 9.2 4.5 4.5 0 0 0 7 18z"/>',
};
export function icon(name, size = 20, sw = 1.8, extra = '') {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${P[name] || ''}</svg>`;
}

/* ---------- Toast ---------- */
let toastTimer = null;
export function toast(msg, opts = {}) {
  const root = document.getElementById('overlay-root');
  root.querySelector('.toast')?.remove();
  clearTimeout(toastTimer);
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span>${esc(msg)}</span>${opts.action ? `<button type="button">${esc(opts.action)}</button>` : ''}`;
  if (opts.action) el.querySelector('button').onclick = (e) => { e.stopPropagation(); el.remove(); opts.onAction?.(); };
  el.addEventListener('click', () => el.remove());
  root.appendChild(el);
  toastTimer = setTimeout(() => el.remove(), opts.duration || (opts.action ? 6000 : 2600));
}

/* ---------- Bottom sheet ---------- */
let openSheetCount = 0;
export function sheet(innerHtml, { onClose, label = 'Hộp thoại' } = {}) {
  const root = document.getElementById('overlay-root');
  const bd = document.createElement('div');
  bd.className = 'backdrop';
  const sh = document.createElement('section');
  sh.className = 'sheet';
  sh.setAttribute('role', 'dialog');
  sh.setAttribute('aria-modal', 'true');
  sh.setAttribute('aria-label', label);
  sh.innerHTML = `<span class="grab" aria-hidden="true"></span>${innerHtml}`;
  root.append(bd, sh);
  openSheetCount++;
  let closed = false;
  const close = (val) => {
    if (closed) return;
    closed = true;
    openSheetCount--;
    bd.remove(); sh.remove();
    window.removeEventListener('hashchange', onHash);
    document.removeEventListener('keydown', onKey);
    onClose?.(val);
  };
  const onHash = () => close();
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  window.addEventListener('hashchange', onHash);
  document.addEventListener('keydown', onKey);
  bd.addEventListener('click', () => close());
  sh.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });
  // simple swipe-down to close
  let startY = null;
  sh.addEventListener('touchstart', (e) => { if (sh.scrollTop <= 0) startY = e.touches[0].clientY; }, { passive: true });
  sh.addEventListener('touchend', (e) => { if (startY != null && e.changedTouches[0].clientY - startY > 90) close(); startY = null; }, { passive: true });
  return { el: sh, close };
}
export function closeAllSheets() {
  const root = document.getElementById('overlay-root');
  root.querySelectorAll('.sheet,.backdrop').forEach((n) => n.remove());
  openSheetCount = 0;
}
export const hasOpenSheet = () => openSheetCount > 0;

export function confirmSheet({ title, body = '', ok = 'Đồng ý', cancel = 'Huỷ', danger = false }) {
  return new Promise((resolve) => {
    const s = sheet(`
      <h2>${esc(title)}</h2>
      ${body ? `<p class="small muted" style="line-height:1.55">${body}</p>` : ''}
      <div class="row" style="gap:10px;margin-top:4px">
        <button type="button" class="btn plain grow" data-act="no">${esc(cancel)}</button>
        <button type="button" class="btn ${danger ? 'danger' : ''} grow" data-act="yes">${esc(ok)}</button>
      </div>`, { onClose: (v) => resolve(v === true), label: title });
    s.el.querySelector('[data-act=yes]').onclick = () => s.close(true);
    s.el.querySelector('[data-act=no]').onclick = () => s.close(false);
  });
}

export function promptSheet({ title, label, value = '', ok = 'Lưu', placeholder = '' }) {
  return new Promise((resolve) => {
    const s = sheet(`
      <h2>${esc(title)}</h2>
      <div class="field"><label for="prompt-in">${esc(label)}</label>
      <input id="prompt-in" class="input" value="${esc(value)}" placeholder="${esc(placeholder)}" autocomplete="off"></div>
      <div class="row" style="gap:10px">
        <button type="button" class="btn plain grow" data-close>Huỷ</button>
        <button type="button" class="btn grow" data-act="ok">${esc(ok)}</button>
      </div>`, { onClose: (v) => resolve(typeof v === 'string' ? v : null), label: title });
    const inp = s.el.querySelector('input');
    const done = () => s.close(inp.value.trim());
    s.el.querySelector('[data-act=ok]').onclick = done;
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(); });
  });
}

/* ---------- Formatting ---------- */
export const DAY = 86400000;
export function dayKey(ts = Date.now()) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function startOfDay(ts = Date.now()) { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
export function fmtDate(ts) {
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}
export function fmtWeekday(ts = Date.now()) {
  const names = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const d = new Date(ts);
  return `${names[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}`;
}
export function fmtInterval(ms) {
  const m = Math.round(ms / 60000);
  if (m < 1) return '< 1 phút';
  if (m < 60) return `${m} phút`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} giờ`;
  const d = Math.round(h / 24);
  if (d < 31) return `${d} ngày`;
  const mo = Math.round(d / 30);
  if (mo < 12) return `${mo} tháng`;
  return `${(d / 365).toFixed(1).replace('.0', '')} năm`;
}
export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function seededPick(arr, seed) {
  if (!arr.length) return null;
  let h = 2166136261;
  for (const c of String(seed)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return arr[Math.abs(h) % arr.length];
}
export function debounce(fn, ms = 200) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

/* Tiny safe markdown for AI answers: paragraphs, bullet lists, **bold** */
export function miniMarkdown(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  let html = '', inList = false;
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<i>$2</i>').replace(/`([^`]+)`/g, '<b>$1</b>');
  for (let raw of lines) {
    const line = raw.trim();
    const m = line.match(/^([-*•]|\d+[.)])\s+(.*)$/);
    if (m) {
      if (!inList) { html += '<ul>'; inList = true; }
      html += `<li>${inline(m[2])}</li>`;
      continue;
    }
    if (inList) { html += '</ul>'; inList = false; }
    if (!line) continue;
    const h = line.match(/^#{1,4}\s+(.*)$/);
    html += h ? `<p><b>${inline(h[1])}</b></p>` : `<p>${inline(line)}</p>`;
  }
  if (inList) html += '</ul>';
  return html;
}

export function goBack(fallback = '#/home') {
  const stack = window.__navStack || [];
  if (stack.length > 1) history.back();
  else location.replace(fallback);
}

export function loadScript(src) {
  return new Promise((res, rej) => {
    if (document.querySelector(`script[data-src="${src}"]`)) return res();
    const s = document.createElement('script');
    s.src = src; s.dataset.src = src;
    s.onload = () => res(); s.onerror = () => rej(new Error('Không tải được ' + src));
    document.head.appendChild(s);
  });
}
