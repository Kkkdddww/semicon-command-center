// 이력: 학력, 학점, 과목, 경력, 기술. 내용은 state.resume에 줄 단위 글로 저장합니다.
import { store } from '../store.js';
import { VISITOR } from '../mode.js';
import { esc } from '../util.js';
import { icon, openForm, toast } from '../ui.js';

const rows = (t) => (t || '').split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((r) => r[0]);

export const gradesOf = (s) => rows(s.resume?.grades).map(([v, label = '']) => { const [value, max = ''] = v.split('/').map((x) => x.trim()); return { value, max, label }; });
export const coursesOf = (s) => rows(s.resume?.courses).map(([name, grade = '']) => ({ name, grade }));
export const historyOf = (s) => rows(s.resume?.history).map(([period, title = '', org = '', desc = '']) => ({ period, title, org, desc }));
export const skillsOf = (s) => rows(s.resume?.skills).map(([group, items = '']) => ({ group, items: items.split(',').map((x) => x.trim()).filter(Boolean) }));

export const gradesHtml = (s) => {
  const g = gradesOf(s);
  return g.length ? `<dl class="d-nums grades">${g.map((x) => `<div><dd>${esc(x.value)}${x.max ? `<small>/ ${esc(x.max)}</small>` : ''}</dd><dt>${esc(x.label)}</dt></div>`).join('')}</dl>` : '';
};

const section = (title, body) => (body ? `<section class="d-sec"><h2>${title}</h2><div>${body}</div></section>` : '');

export function render(s) {
  const p = s.profile;
  const r = s.resume;
  const rank = (c) => ['A+', 'A0', 'A-', 'B+', 'B0', 'B-'].indexOf(c.grade.replace('−', '-'));
  const courses = coursesOf(s).sort((a, b) => (rank(a) + 99) % 99 - (rank(b) + 99) % 99);
  return `<div class="stage"><div class="stage-in">
    <header class="page-head">
      <div><h1>이력</h1><p class="sub">${esc([p.school, p.major, p.double].filter(Boolean).join(' · '))}${r?.period ? `<br>${esc(r.period)}` : ''}</p></div>
      ${VISITOR ? '' : `<div class="head-actions"><button class="btn tertiary" data-act="edit">${icon('edit', 18)}수정</button></div>`}
    </header>
    ${r ? `${gradesHtml(s)}
    ${section('경력과 활동', historyOf(s).map((x) => `<div class="tl"><span>${esc(x.period)}</span><div><b>${esc(x.title)}</b>${x.org ? `<small>${esc(x.org)}</small>` : ''}${x.desc ? `<p>${esc(x.desc)}</p>` : ''}</div></div>`).join(''))}
    ${section('주요 과목', courses.length ? `<ul class="courses">${courses.map((c) => `<li><span>${esc(c.name)}</span><b class="${/^A\+/.test(c.grade) ? 'top' : ''}">${esc(c.grade)}</b></li>`).join('')}</ul>` : '')}
    ${section('기술', skillsOf(s).map((x) => `<div class="tl"><span>${esc(x.group)}</span><div class="tags big">${x.items.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div></div>`).join(''))}`
    : '<div class="empty big"><p class="em-title">학점과 경력을 적어 보세요</p><p>학력, 과목, 활동이 이 자리에 정리돼요.</p><button class="btn primary" data-act="edit">이력 적기</button></div>'}
  </div></div>`;
}

export const actions = {
  edit: () => openForm({
    title: '이력 수정',
    desc: '한 줄에 하나씩, 칸은 | 로 나눠 적어 주세요.',
    values: store.state.resume || {},
    fields: [
      { name: 'period', label: '재학 상태', placeholder: '2023.03 – 재학 중' },
      { name: 'grades', label: '학점', type: 'textarea', rows: 4, hint: '점수 / 만점 | 설명', placeholder: '4.0 / 4.5 | 전체 평점' },
      { name: 'history', label: '경력과 활동', type: 'textarea', rows: 6, hint: '기간 | 이름 | 기관 | 설명' },
      { name: 'courses', label: '주요 과목', type: 'textarea', rows: 6, hint: '과목 | 학점' },
      { name: 'skills', label: '기술', type: 'textarea', rows: 4, hint: '분류 | 기술, 기술' },
    ],
    onSubmit: (v) => { store.update((s) => { s.resume = { ...s.resume, ...v }; }); toast('이력을 저장했어요'); },
  }),
};
