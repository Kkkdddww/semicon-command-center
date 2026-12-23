import { store } from '../store.js';
import { esc, uid } from '../util.js';
import { icon, openForm, toast, rerender } from '../ui.js';
import { COMPETENCIES, PRIORITIES } from '../constants.js';

let query = '';
let comp = '전체';

export function openExpForm(exp, preset) {
  const isNew = !exp || !exp.id;
  openForm({
    title: isNew ? '경험 카드 만들기' : '경험 카드',
    desc: '상황 → 문제 → 해결책을 찾은 방법 → 내가 한 일 → 결과 순서로 적으면 자소서·면접에 바로 쓸 수 있어요.',
    values: exp || preset || { priority: '3' },
    fields: [
      { name: 'title', label: '경험 제목', required: true, placeholder: 'Wet etch 불량 원인 분석 및 패턴 재설계' },
      { name: 'period', label: '기간', half: true, placeholder: '2025.03 – 2025.06' },
      { name: 'priority', label: '우선순위', type: 'select', options: PRIORITIES, half: true },
      { name: 'situation', label: '상황 · 배경', type: 'textarea', rows: 2, placeholder: '어떤 수업/프로젝트에서, 어떤 목표였나요?' },
      { name: 'problem', label: '문제', type: 'textarea', rows: 2, placeholder: '측정한 면저항이 목표치의 3배로 나왔다' },
      { name: 'howToFind', label: '해결책을 찾은 방법', type: 'textarea', rows: 2, hint: '현직자가 가장 궁금해하는 부분이에요.', placeholder: '공정 단계별 현미경 관찰 → 식각 후 불량 확인 → 등방성 식각 특성 조사' },
      { name: 'whatIDid', label: '내가 한 일', type: 'textarea', rows: 3, placeholder: '패턴 도형과 선폭을 재설계하고 팀 내 공정 조건을 통일했다' },
      { name: 'result', label: '결과 · 수치', type: 'textarea', rows: 2, hint: '가능하면 숫자로 적어 주세요. 예: 오차 30% → 5%', placeholder: '' },
      { name: 'next', label: '이어지는 다음 경험', type: 'textarea', rows: 2, placeholder: '데이터로 문제를 푸는 경험을 더 하고 싶어 Python 분석을 시작했다' },
      { name: 'competencies', label: '드러나는 역량', type: 'chips', options: COMPETENCIES },
      { name: 'tags', label: '공정 · 기술 키워드', type: 'tags', placeholder: 'Photo, Wet etch, 면저항, CD' },
    ],
    onSubmit: (v) => {
      store.update((s) => {
        if (isNew) s.experiences.push({ id: uid(), createdAt: new Date().toISOString(), projectId: preset?.projectId || null, ...v });
        else Object.assign(s.experiences.find((x) => x.id === exp.id), v);
        if (isNew && preset?.projectId) {
          const pj = s.projects.find((p) => p.id === preset.projectId);
          if (pj) pj.linked = true;
        }
      });
      toast(isNew ? '경험 카드를 만들었어요' : '저장했어요');
    },
    onDelete: isNew ? null : () => {
      store.update((s) => {
        s.experiences = s.experiences.filter((x) => x.id !== exp.id);
        if (exp.projectId && !s.experiences.some((x) => x.projectId === exp.projectId)) {
          const pj = s.projects.find((p) => p.id === exp.projectId);
          if (pj) pj.linked = false;
        }
      });
      toast('삭제했어요');
    },
  });
}

function match(e) {
  if (comp !== '전체' && !(e.competencies || []).includes(comp)) return false;
  if (!query) return true;
  const hay = [e.title, e.situation, e.problem, e.howToFind, e.whatIDid, e.result, ...(e.tags || [])].join(' ').toLowerCase();
  return hay.includes(query.toLowerCase());
}

function gridHtml(s) {
  const list = s.experiences.filter(match).sort((a, b) => (a.priority || '9').localeCompare(b.priority || '9'));
  if (!s.experiences.length) {
    return `<div class="empty big"><p class="em-title">첫 경험 카드를 만들어 보세요</p><p>전공 실습, 프로젝트, 아르바이트, 동아리 모두 좋아요.<br>프로젝트 메뉴에서 기록한 내용을 경험 카드로 바꿀 수도 있어요.</p><button class="btn primary" data-act="add">경험 카드 만들기</button></div>`;
  }
  if (!list.length) return '<div class="empty big"><p class="em-title">조건에 맞는 카드가 없어요</p><p>검색어나 역량 필터를 바꿔 보세요.</p></div>';
  return `<div class="cards">${list.map((e) => `
    <button class="xcard" data-act="edit" data-id="${e.id}">
      <div class="head">
        ${e.priority === '1' ? `<span class="star">${icon('star', 14)}필살기</span>` : `<span class="pill">${esc(e.priority || '-')}순위</span>`}
        <span class="period">${esc(e.period || '')}</span>
      </div>
      <h3>${esc(e.title)}</h3>
      <p class="snip">${esc(e.problem || e.situation || '아직 내용을 적지 않았어요.')}</p>
      ${e.result ? `<p class="snip" style="color:var(--blue);font-weight:500">${esc(e.result)}</p>` : ''}
      <div class="tags">${(e.competencies || []).map((c) => `<span class="pill blue">${esc(c)}</span>`).join('')}${(e.tags || []).slice(0, 4).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
    </button>`).join('')}</div>`;
}

export function render(s) {
  const count = (c) => (c === '전체' ? s.experiences.length : s.experiences.filter((e) => (e.competencies || []).includes(c)).length);
  return `
  <header class="page-head">
    <div><h1>경험 뱅크</h1><p class="sub">모든 자소서와 면접 답변은 여기 있는 카드에서 시작돼요.</p></div>
    <div class="head-actions"><button class="btn primary" data-act="add">${icon('plus', 18)}경험 카드</button></div>
  </header>
  <div class="filters">
    <label class="search">${icon('search', 18)}<span class="sr-only">경험 검색</span><input type="search" placeholder="제목, 내용, 키워드 검색" value="${esc(query)}" data-input="search"></label>
    <div class="chips" role="group" aria-label="역량 필터">
      ${['전체', ...COMPETENCIES].map((c) => `<button class="chip ${comp === c ? 'on' : ''}" aria-pressed="${comp === c}" data-act="comp" data-v="${c}">${c}<span class="cnt">${count(c)}</span></button>`).join('')}
    </div>
  </div>
  <div id="exp-grid">${gridHtml(s)}</div>`;
}

export const actions = {
  add: () => openExpForm(),
  edit: (el) => openExpForm(store.state.experiences.find((x) => x.id === el.dataset.id)),
  comp: (el) => { comp = el.dataset.v; rerender(); },
  search: (el) => {
    query = el.value.trim();
    document.getElementById('exp-grid').innerHTML = gridHtml(store.state);
  },
};
