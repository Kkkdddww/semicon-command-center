import { store } from '../store.js';
import { esc, uid, dday, ddayLabel, ddayTone, fmtDate } from '../util.js';
import { icon, openForm, toast, rerender } from '../ui.js';
import { STAGES, COMPANIES, companyLogo } from '../constants.js';

let filter = '전체';

export function openAppForm(app, presetStage) {
  const isNew = !app;
  openForm({
    title: isNew ? '지원 추가' : '지원 수정',
    desc: isNew ? '공고 하나를 카드 하나로 관리해요.' : '',
    values: app || { company: '삼성전자', stage: presetStage || '관심' },
    fields: [
      { name: 'company', label: '회사', type: 'select', options: COMPANIES, half: true },
      { name: 'stage', label: '진행 단계', type: 'select', options: STAGES, half: true },
      { name: 'job', label: '직무', required: true, placeholder: '공정기술' },
      { name: 'division', label: '사업부 · 조직', half: true, placeholder: '메모리사업부' },
      { name: 'site', label: '근무지', half: true, placeholder: '청주' },
      { name: 'round', label: '채용 시즌', half: true, placeholder: '2027 상반기' },
      { name: 'deadline', label: '다음 마감일', type: 'date', half: true, hint: '서류 마감, 인적성, 면접 날짜 등' },
      { name: 'link', label: '공고 링크', type: 'url', placeholder: 'https://', validate: (v) => (v && !/^https?:\/\//.test(v) ? 'http:// 또는 https://로 시작하는 주소를 입력해 주세요.' : '') },
      { name: 'memo', label: '메모', type: 'textarea', placeholder: 'JD 핵심 키워드, 자소서 문항, 준비할 것' },
    ],
    onSubmit: (v) => {
      store.update((s) => {
        if (isNew) s.applications.push({ id: uid(), createdAt: new Date().toISOString(), ...v });
        else Object.assign(s.applications.find((a) => a.id === app.id), v);
      });
      toast(isNew ? '지원을 추가했어요' : '저장했어요');
    },
    onDelete: isNew ? null : () => {
      store.update((s) => { s.applications = s.applications.filter((a) => a.id !== app.id); });
      toast('삭제했어요');
    },
  });
}

function cardHtml(a) {
  const lg = companyLogo(a.company);
  const n = dday(a.deadline);
  return `<article class="kcard" draggable="true" data-id="${a.id}" data-act="edit" tabindex="0" aria-label="${esc(`${a.company} ${a.job}, ${a.stage}`)}">
    <div class="top"><span class="pill ${lg.cls === 'samsung' ? 'blue' : lg.cls === 'sk' ? 'orange' : ''}">${esc(a.company)}</span>${a.deadline ? `<span class="pill ${ddayTone(n)}">${ddayLabel(n)}</span>` : ''}</div>
    <div class="job">${esc(a.job)}</div>
    <div class="meta">${esc([a.division, a.site].filter(Boolean).join(' · ') || '조직 미입력')}</div>
    ${a.deadline ? `<div class="meta">${icon('calendar', 13, 'style="display:inline;vertical-align:-2px"')} ${fmtDate(a.deadline)}</div>` : ''}
  </article>`;
}

export function render(s) {
  const list = filter === '전체' ? s.applications : s.applications.filter((a) => a.company === filter);
  const count = (c) => (c === '전체' ? s.applications.length : s.applications.filter((a) => a.company === c).length);
  return `
  <header class="page-head">
    <div><h1>지원 현황</h1><p class="sub">카드를 끌어서 단계를 옮길 수 있어요.</p></div>
    <div class="head-actions"><button class="btn primary" data-act="add">${icon('plus', 18)}지원 추가</button></div>
  </header>
  <div class="toolbar">
    <div class="chips" role="group" aria-label="회사 필터">
      ${['전체', ...COMPANIES].map((c) => `<button class="chip ${filter === c ? 'on' : ''}" aria-pressed="${filter === c}" data-act="filter" data-v="${c}">${c}<span class="cnt">${count(c)}</span></button>`).join('')}
    </div>
  </div>
  ${s.applications.length ? '' : `<div class="empty big" style="margin-bottom:16px"><p class="em-title">첫 공고를 등록해 보세요</p><p>삼성전자 DS, SK하이닉스 공고가 뜨면 바로 카드로 만들어 마감을 놓치지 마세요.</p><button class="btn primary" data-act="add">지원 추가</button></div>`}
  <div class="board">
    ${STAGES.map((st) => {
      const items = list.filter((a) => a.stage === st).sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'));
      return `<section class="column" data-stage="${st}" aria-label="${st}">
        <div class="col-head">${st}<span class="cnt">${items.length}</span><button class="icon-btn" data-act="addTo" data-stage="${st}" aria-label="${st}에 추가">${icon('plus', 16)}</button></div>
        ${items.map(cardHtml).join('') || '<div class="col-empty">여기로 끌어 놓기</div>'}
      </section>`;
    }).join('')}
  </div>`;
}

export function mount(root) {
  let dragId = null;
  root.querySelectorAll('.kcard').forEach((c) => {
    c.addEventListener('dragstart', (e) => { dragId = c.dataset.id; c.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId); });
    c.addEventListener('dragend', () => { c.classList.remove('dragging'); root.querySelectorAll('.column.over').forEach((x) => x.classList.remove('over')); });
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); } });
  });
  root.querySelectorAll('.column').forEach((col) => {
    col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('over'); });
    col.addEventListener('dragleave', (e) => { if (!col.contains(e.relatedTarget)) col.classList.remove('over'); });
    col.addEventListener('drop', (e) => {
      e.preventDefault();
      const id = dragId || e.dataTransfer.getData('text/plain');
      const stage = col.dataset.stage;
      const app = store.state.applications.find((a) => a.id === id);
      if (app && app.stage !== stage) {
        store.update(() => { app.stage = stage; });
        toast(`${stage}(으)로 옮겼어요`);
      } else col.classList.remove('over');
    });
  });
}

export const actions = {
  add: () => openAppForm(),
  addTo: (el) => openAppForm(null, el.dataset.stage),
  filter: (el) => { filter = el.dataset.v; rerender(); },
  edit: (el) => openAppForm(store.state.applications.find((a) => a.id === el.dataset.id)),
};
