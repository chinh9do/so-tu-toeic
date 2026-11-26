import { esc, icon } from '../ui.js';
import { wordStatus } from '../store.js';
import { STATUS_LABEL } from '../srs.js';

const TABS = [
  ['home', '#/home', 'home', 'Trang chủ'],
  ['words', '#/words', 'book', 'Sổ từ'],
  ['review', '#/review', 'cards', 'Ôn tập'],
  ['reading', '#/reading', 'read', 'Bài đọc'],
  ['grammar', '#/grammar', 'grammar', 'Ngữ pháp'],
];

export function tabbar(active) {
  return `<nav class="tabbar" aria-label="Điều hướng chính">${TABS.map(([k, href, ic, label]) =>
    `<a href="${href}" ${k === active ? 'aria-current="page"' : ''}>${icon(ic, 24, k === active ? 1.9 : 1.8)}${label}</a>`).join('')}</nav>`;
}

// back: true → history back button; string → explicit href
export function topbar({ back = true, close = false, title = '', sub = '', right = '' } = {}) {
  const left = back
    ? `<button type="button" class="icon-btn" data-back aria-label="${close ? 'Đóng' : 'Quay lại'}">${icon(close ? 'close' : 'chevL', 22, 2)}</button>`
    : '<span class="spacer"></span>';
  const mid = title ? `<h1 class="title">${esc(title)}</h1>` : `<span class="sub">${esc(sub)}</span>`;
  return `<header class="topbar">${left}${mid}${right || '<span class="spacer"></span>'}</header>`;
}

export function statusBadge(status) {
  return `<span class="badge ${status}">${STATUS_LABEL[status] || ''}</span>`;
}

export function wordRow(w, { showTopic = false } = {}) {
  const st = wordStatus(w);
  return `<div class="li" data-open="${esc(w.id)}" role="button" tabindex="0">
    <div class="grow">
      <div class="t">${esc(w.word)} ${w.pos ? `<span class="pos">${esc(w.pos)}</span>` : ''}</div>
      <div class="s">${esc(w.meaningVi || w.defEn || '—')}${showTopic && w.topic ? ' · ' + esc(w.topic) : ''}</div>
    </div>
    ${w.flagged ? '<span class="badge flag">Cờ</span>' : ''}
    ${statusBadge(st)}
    <button type="button" class="icon-btn ghost-soft" data-say="${esc(w.id)}" aria-label="Phát âm ${esc(w.word)}">${icon('speaker', 18, 1.9)}</button>
  </div>`;
}

export function emptyState({ title, body = '', actions = '' }) {
  return `<div class="empty"><h2>${esc(title)}</h2>${body ? `<p class="small">${body}</p>` : ''}${actions}</div>`;
}
