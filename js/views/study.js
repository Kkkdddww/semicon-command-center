import { store } from '../store.js';
import { esc, uid, today, toISO, addDays, startOfWeek, minutesByDate, weekMinutes, fmtMin, subjectProgress } from '../util.js';
import { icon, openForm, toast, rerender } from '../ui.js';
import { LEVELS } from '../constants.js';

let selected = null;
export const openSubject = (id) => { selected = id; };
const WEEKS = 16;

export function openLogForm(subjectId) {
  const subs = store.state.subjects;
  openForm({
    title: '학습 기록',
    desc: '공부한 시간을 남기면 주간 그래프와 잔디에 쌓여요.',
    values: { date: today(), minutes: 60, subjectId: subjectId || selected || subs[0]?.id || '' },
    fields: [
      { name: 'subjectId', label: '과목', type: 'select', options: [...subs.map((s) => [s.id, s.name]), ['', '기타']], half: true },
      { name: 'date', label: '날짜', type: 'date', half: true, required: true },
      { name: 'minutes', label: '공부 시간 (분)', type: 'number', required: true, min: 1, hint: '1시간 30분이면 90' },
      { name: 'memo', label: '무엇을 했나요', placeholder: 'DIBL 개념 정리, 예제 5문제' },
    ],
    onSubmit: (v) => {
      store.update((s) => { s.sessions.push({ id: uid(), ...v, minutes: Number(v.minutes) }); });
      toast(`${fmtMin(v.minutes)} 기록했어요`);
    },
  });
}

function subjectForm(sub) {
  const isNew = !sub;
  openForm({
    title: isNew ? '과목 추가' : '과목 수정',
    values: sub ? { name: sub.name } : {},
    fields: [
      { name: 'name', label: '과목 이름', required: true, placeholder: '반도체공학' },
      ...(isNew ? [{ name: 'chapters', label: '챕터 (선택)', type: 'textarea', rows: 5, hint: '한 줄에 하나씩 적으면 한 번에 추가돼요.', placeholder: 'Energy band\nDoping\nPN junction' }] : []),
    ],
    onSubmit: (v) => {
      store.update((s) => {
        if (isNew) {
          const id = uid();
          const chapters = (v.chapters || '').split('\n').map((t) => t.trim()).filter(Boolean).map((title) => ({ id: uid(), title, level: 0, reads: 0, note: '' }));
          s.subjects.push({ id, name: v.name, chapters });
          selected = id;
        } else s.subjects.find((x) => x.id === sub.id).name = v.name;
      });
      toast(isNew ? '과목을 추가했어요' : '저장했어요');
    },
    onDelete: isNew ? null : () => {
      store.update((s) => { s.subjects = s.subjects.filter((x) => x.id !== sub.id); });
      selected = null;
      toast('과목을 삭제했어요');
    },
    deleteLabel: '과목 삭제',
  });
}

function chapterForm(sub, ch) {
  openForm({
    title: ch.title,
    desc: '면접에서 1분 안에 설명할 수 있도록 핵심만 적어 보세요.',
    values: ch,
    fields: [
      { name: 'title', label: '챕터 이름', required: true },
      { name: 'note', label: '핵심 정리 · 1분 설명', type: 'textarea', rows: 7, placeholder: '정의 → 원인 → 영향 → 개선 방법 순서로' },
    ],
    onSubmit: (v) => { store.update(() => { ch.title = v.title; ch.note = v.note; }); toast('저장했어요'); },
    onDelete: () => { store.update(() => { sub.chapters = sub.chapters.filter((x) => x.id !== ch.id); }); toast('챕터를 삭제했어요'); },
    deleteLabel: '챕터 삭제',
  });
}

function heatmap(sessions) {
  const map = minutesByDate(sessions);
  const start = addDays(startOfWeek(new Date()), -(WEEKS - 1) * 7);
  const t = today();
  const cells = [];
  for (let i = 0; i < WEEKS * 7; i++) {
    const d = addDays(start, i);
    const iso = toISO(d);
    const m = map[iso] || 0;
    const lv = m === 0 ? 0 : m < 30 ? 1 : m < 60 ? 2 : m < 120 ? 3 : 4;
    cells.push(`<i class="l${lv} ${iso > t ? 'future' : ''}" title="${d.getMonth() + 1}/${d.getDate()} · ${fmtMin(m)}"></i>`);
  }
  return cells.join('');
}

function streak(sessions) {
  const map = minutesByDate(sessions);
  let n = 0;
  let d = new Date();
  if (!map[toISO(d)]) d = addDays(d, -1);
  while (map[toISO(d)]) { n++; d = addDays(d, -1); }
  return n;
}

export function render(s) {
  if (!s.subjects.find((x) => x.id === selected)) selected = s.subjects[0]?.id || null;
  const sub = s.subjects.find((x) => x.id === selected);
  const wm = weekMinutes(s.sessions);
  const lastWeek = weekMinutes(s.sessions, addDays(new Date(), -7));
  const diff = wm - lastWeek;
  const pr = sub ? subjectProgress(sub) : null;
  const totalReads = sub ? sub.chapters.reduce((a, c) => a + (c.reads || 0), 0) : 0;

  return `
  <header class="page-head">
    <div><h1>전공 학습</h1><p class="sub">챕터별 이해도와 회독 수를 체크하고, 공부 시간을 쌓아 가요.</p></div>
    <div class="head-actions">
      <button class="btn tertiary" data-act="addSubject">${icon('plus', 18)}과목</button>
      <button class="btn primary" data-act="log">${icon('clock', 18)}학습 기록</button>
    </div>
  </header>

  <section class="grid-21">
    <div class="card">
      <div class="card-title"><h2>학습 잔디</h2><span class="muted" style="font-size:13px;font-weight:500">최근 ${WEEKS}주</span></div>
      <div class="heatmap" role="img" aria-label="최근 ${WEEKS}주 일별 학습 시간">${heatmap(s.sessions)}</div>
      <div class="heat-legend">적음 <i style="background:var(--heat-0)"></i><i style="background:var(--heat-1)"></i><i style="background:var(--heat-2)"></i><i style="background:var(--heat-3)"></i><i style="background:var(--heat-4)"></i> 많음</div>
    </div>
    <div class="grid-2">
      <div class="kpi"><div class="label">이번 주</div><div class="value">${(wm / 60).toFixed(1)}<small>시간</small></div><div class="foot ${diff > 0 ? 'c-green' : ''}">${lastWeek || wm ? `지난주보다 ${diff >= 0 ? '+' : '−'}${fmtMin(Math.abs(diff))}` : '첫 기록을 남겨 보세요'}</div></div>
      <div class="kpi"><div class="label">연속 학습</div><div class="value">${streak(s.sessions)}<small>일</small></div><div class="foot">하루 30분이면 충분해요</div></div>
    </div>
  </section>

  <div class="subject-tabs mt-16" role="tablist" aria-label="과목">
    ${s.subjects.map((x) => { const p = subjectProgress(x); return `<button class="chip ${x.id === selected ? 'on' : ''}" role="tab" aria-selected="${x.id === selected}" data-act="pick" data-id="${x.id}">${esc(x.name)}<span class="cnt">${p.pct}%</span></button>`; }).join('')}
  </div>

  ${sub ? `
  <section class="card">
    <div class="card-title">
      <h2>${esc(sub.name)}</h2>
      <button class="icon-btn" data-act="editSubject" aria-label="과목 수정">${icon('edit', 18)}</button>
    </div>
    <div class="subj-summary"><span class="pct">${pr.pct}%</span><span class="muted">이해 ${pr.done} · 애매 ${pr.mid} · 미학습 ${pr.todo} · 총 ${totalReads}회독</span></div>
    <div class="bar ${pr.pct === 100 ? 'green' : ''}" style="margin-bottom:18px"><i style="width:${pr.pct}%"></i></div>
    <div class="legend" style="margin-bottom:8px"><span><i style="background:var(--text-4)"></i>미학습</span><span><i style="background:var(--orange)"></i>애매</span><span><i style="background:var(--green)"></i>이해</span><span class="muted">· 이해도 버튼을 눌러 바꿔요</span></div>
    <div>
      ${sub.chapters.map((c, i) => `
      <div class="chapter">
        <span class="num">${i + 1}</span>
        <div class="ttl-wrap" style="min-width:0;cursor:pointer" data-act="chapter" data-id="${c.id}" role="button" tabindex="0" aria-label="${esc(c.title)} 정리 열기">
          <span class="ttl">${esc(c.title)}</span>${c.note ? `<span class="note-prev">${icon('note', 12, 'style="display:inline;vertical-align:-1px"')} ${esc(c.note.split('\n')[0])}</span>` : ''}
        </div>
        <button class="level ${LEVELS[c.level || 0].cls}" data-act="level" data-id="${c.id}" aria-label="${esc(c.title)} 이해도: ${LEVELS[c.level || 0].label}">${LEVELS[c.level || 0].label}</button>
        <div class="stepper" role="group" aria-label="${esc(c.title)} 회독 수">
          <button data-act="read" data-id="${c.id}" data-d="-1" aria-label="회독 줄이기">${icon('minus', 14)}</button>
          <span>${c.reads || 0}회독</span>
          <button data-act="read" data-id="${c.id}" data-d="1" aria-label="회독 늘리기">${icon('plus', 14)}</button>
        </div>
      </div>`).join('') || '<p class="empty">아래에서 챕터를 추가해 보세요.</p>'}
    </div>
    <div class="add-inline">
      <input class="input" type="text" placeholder="챕터 추가 후 Enter" aria-label="새 챕터" data-enter="addChapter" data-keepfocus="chapter" maxlength="80">
    </div>
  </section>` : `<div class="empty big"><p class="em-title">과목을 추가해 보세요</p><button class="btn primary" data-act="addSubject">과목 추가</button></div>`}
  `;
}

export function mount(root) {
  root.querySelectorAll('.ttl-wrap').forEach((el) => el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); }
  }));
}

const findCh = (id) => {
  const sub = store.state.subjects.find((x) => x.id === selected);
  return { sub, ch: sub?.chapters.find((c) => c.id === id) };
};

export const actions = {
  log: () => openLogForm(selected),
  addSubject: () => subjectForm(),
  editSubject: () => subjectForm(store.state.subjects.find((x) => x.id === selected)),
  pick: (el) => { selected = el.dataset.id; rerender(); },
  level: (el) => { const { ch } = findCh(el.dataset.id); if (ch) store.update(() => { ch.level = ((ch.level || 0) + 1) % 3; }); },
  read: (el) => { const { ch } = findCh(el.dataset.id); if (ch) store.update(() => { ch.reads = Math.max(0, (ch.reads || 0) + Number(el.dataset.d)); }); },
  chapter: (el) => { const { sub, ch } = findCh(el.dataset.id); if (ch) chapterForm(sub, ch); },
  addChapter: (el) => {
    const title = el.value.trim();
    const { sub } = findCh();
    if (!title || !sub) return;
    store.update(() => { sub.chapters.push({ id: uid(), title, level: 0, reads: 0, note: '' }); });
  },
};
