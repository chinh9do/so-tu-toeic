import { S, topicList, findWordByText, wordCard, saveCard, saveMeta, lc, UNCATEGORIZED } from '../store.js';
import { esc, icon, $, toast, shuffle } from '../ui.js';
import { topbar, emptyState } from './common.js';
import { speak } from '../tts.js';
import { State } from '../srs.js';

let cache = null;
async function loadLessons() {
  if (cache) return cache;
  const r = await fetch('data/lesson-exercises.json');
  if (!r.ok) throw new Error('Không tải được dữ liệu bài tập');
  cache = (await r.json()).lessons;
  return cache;
}
const scoreKey = (topic) => 'lesson:' + topic;

export async function render(app, { idx }, query = {}) {
  app.innerHTML = `<div class="screen no-tabbar">${topbar({ title: 'Bài tập theo bài' })}<main class="scroll"><p class="small muted row"><span class="spinner"></span> Đang tải…</p></main></div>`;
  let lessons;
  try { lessons = await loadLessons(); }
  catch (e) { app.innerHTML = `<div class="screen no-tabbar">${topbar({ title: 'Bài tập theo bài' })}<main class="scroll">${emptyState({ title: 'Chưa tải được bài tập', body: esc(e.message) })}</main></div>`; return; }
  if (idx == null && query.topic) { const k = lessons.findIndex((l) => l.topic === query.topic); if (k >= 0) { location.replace('#/lessons/' + k); return; } }
  if (idx == null) return list(app, lessons);
  const lesson = lessons[Number(idx)];
  if (!lesson) return list(app, lessons);
  return exercise(app, lesson, Number(idx), lessons.length);
}

function list(app, lessons) {
  const scores = S.meta.scores || {};
  const deckTopics = new Set(topicList().map((t) => t.name));
  app.innerHTML = `<div class="screen no-tabbar">${topbar({ title: 'Bài tập theo bài' })}
    <main class="scroll">
      <p class="small muted" style="line-height:1.55">Mỗi bài có một ô từ (word bank) và các câu còn trống. Chọn từ đúng cho mỗi câu, rồi bấm Kiểm tra. Từ cần điền có thể phải đổi dạng (số nhiều, quá khứ…) — đáp án sẽ cho bạn thấy dạng đúng.</p>
      <div class="list">${lessons.map((l, i) => {
        const sc = scores[scoreKey(l.topic)];
        const inDeck = deckTopics.has(l.topic);
        return `<a class="li" href="#/lessons/${i}">
          <span class="num-badge ${sc && sc.best === sc.total ? 'done' : ''}">${i + 1}</span>
          <div class="grow"><div class="t" style="font-size:15px">${esc(l.topic)}</div>
          <div class="s">${l.items.length} câu${sc ? ` · tốt nhất ${sc.best}/${sc.total}` : ''}${inDeck ? '' : ' · chưa có trong sổ từ'}</div></div>
          ${icon('chevR', 18, 2)}</a>`;
      }).join('')}</div>
    </main></div>`;
}

function exercise(app, lesson, index, count) {
  const deckWords = topicList().find((t) => t.name === lesson.topic)?.words || [];
  // word bank = all words of this lesson in your deck (book style: more words than blanks)
  const bankSet = new Map();
  for (const w of deckWords) bankSet.set(lc(w.word), w.word);
  for (const it of lesson.items) if (!bankSet.has(lc(it.base))) bankSet.set(lc(it.base), it.base);
  const bank = [...bankSet.values()].sort((a, b) => a.localeCompare(b));
  let items = shuffle(lesson.items);
  let picks = items.map(() => null);
  let active = 0;
  let checked = false;
  const meaning = (base) => { const w = findWordByText(base); return w ? (w.meaningVi || w.defEn || '') : ''; };

  const draw = () => {
    const correct = checked ? items.filter((it, i) => picks[i] && lc(picks[i]) === lc(it.base)).length : 0;
    const used = new Set(picks.filter(Boolean).map(lc));
    app.innerHTML = `<div class="screen no-tabbar">
      ${topbar({ sub: `Bài ${index + 1}/${count} · ${lesson.topic}` })}
      <main class="scroll" id="ex-scroll" style="padding-top:0">
        <section class="bank" aria-label="Ô từ">
          <div class="row between"><span class="sec-label">Ô từ (${bank.length})</span>${checked ? `<span class="badge ${correct === items.length ? 'known' : 'learning'}">Đúng ${correct}/${items.length}</span>` : `<span class="tiny muted">Chọn câu, rồi chạm từ</span>`}</div>
          <div class="pills">${bank.map((b) => `<button type="button" class="chip ${used.has(lc(b)) ? 'used' : ''}" data-w="${esc(b)}" ${checked ? 'disabled' : ''}>${esc(b)}</button>`).join('')}</div>
        </section>
        <ol class="ex-list">${items.map((it, i) => {
          const [before, after] = it.s.split('___');
          const pick = picks[i];
          const ok = checked && pick && lc(pick) === lc(it.base);
          const state = !checked ? (i === active ? 'active' : '') : ok ? 'right' : 'wrong';
          return `<li class="ex-item">
            <p class="q-text" style="font-size:17px">${esc(before)}<button type="button" class="blank-btn ${state}" data-i="${i}" aria-label="Chỗ trống câu ${i + 1}${pick ? ': ' + esc(pick) : ''}">${pick ? esc(pick) : '&nbsp;'}</button>${esc(after)}</p>
            ${checked ? `<div class="note ${ok ? 'green' : 'red'}" style="font-size:13px;line-height:1.5">
              ${ok ? '<b>Đúng.</b>' : `<b>Đáp án: ${esc(it.a)}</b>${pick ? ` (bạn chọn “${esc(pick)}”)` : ' (bạn bỏ trống)'}.`}
              ${lc(it.a) !== lc(it.base) ? ` Dạng gốc: <b>${esc(it.base)}</b> → câu cần “${esc(it.a)}”.` : ''}
              ${meaning(it.base) ? ` <span class="muted">${esc(it.base)} = ${esc(meaning(it.base))}</span>` : ''}
              <button type="button" class="link-btn" data-say="${i}" style="padding:2px 0">${icon('speakerSm', 14, 2, 'style="display:inline;vertical-align:-2px"')} Nghe câu</button>
            </div>` : ''}
          </li>`;
        }).join('')}</ol>
      </main>
      <footer class="review-foot">
        ${checked
          ? `<div class="row"><button type="button" class="btn plain grow" id="again">Làm lại</button>${correct < items.length ? '<button type="button" class="btn soft grow" id="requeue">Ôn lại từ sai</button>' : ''}${index + 1 < count ? `<a class="btn grow" href="#/lessons/${index + 1}">Bài tiếp</a>` : ''}</div>`
          : `<button type="button" class="btn lg block" id="check" ${picks.some(Boolean) ? '' : 'disabled'}>Kiểm tra (${picks.filter(Boolean).length}/${items.length})</button>`}
      </footer></div>`;
    bind(correct);
  };

  const nextEmpty = (from) => {
    for (let k = 1; k <= items.length; k++) { const j = (from + k) % items.length; if (!picks[j]) return j; }
    return from;
  };

  const bind = (correct) => {
    const root = $('.screen', app);
    root.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => {
      if (checked) return;
      const i = Number(b.dataset.i);
      if (i === active && picks[i]) picks[i] = null; // tap again to clear
      active = i;
      keepScroll(draw);
    }; });
    root.querySelectorAll('[data-w]').forEach((b) => { b.onclick = () => {
      if (checked) return;
      picks[active] = b.dataset.w;
      active = nextEmpty(active);
      keepScroll(draw);
    }; });
    root.querySelectorAll('[data-say]').forEach((b) => { b.onclick = () => { const it = items[Number(b.dataset.say)]; speak(it.s.replace('___', it.a)); }; });
    const ck = $('#check', root);
    if (ck) ck.onclick = async () => {
      checked = true;
      const total = items.length;
      const c = items.filter((it, i) => picks[i] && lc(picks[i]) === lc(it.base)).length;
      const scores = { ...(S.meta.scores || {}) };
      const prev = scores[scoreKey(lesson.topic)];
      scores[scoreKey(lesson.topic)] = { best: Math.max(prev?.best || 0, c), last: c, total, ts: Date.now() };
      draw();
      $('#ex-scroll', app).scrollTop = 0;
      saveMeta({ scores }).catch(() => {});
    };
    const ag = $('#again', root);
    if (ag) ag.onclick = () => { items = shuffle(lesson.items); picks = items.map(() => null); active = 0; checked = false; draw(); };
    const rq = $('#requeue', root);
    if (rq) rq.onclick = async () => {
      let n = 0;
      for (const [i, it] of items.entries()) {
        if (picks[i] && lc(picks[i]) === lc(it.base)) continue;
        const w = findWordByText(it.base);
        const c = w && wordCard(w.id);
        if (c && c.fsrs.state !== State.New && c.fsrs.due > Date.now()) { c.fsrs.due = Date.now(); await saveCard(c); n++; }
      }
      toast(n ? `${n} từ sẽ xuất hiện trong lượt ôn tiếp theo` : 'Các từ này chưa học hoặc đã có trong lượt ôn');
      rq.disabled = true;
    };
  };
  const keepScroll = (fn) => { const sc = $('#ex-scroll', app); const top = sc ? sc.scrollTop : 0; fn(); const s2 = $('#ex-scroll', app); if (s2) s2.scrollTop = top; };
  draw();
}
