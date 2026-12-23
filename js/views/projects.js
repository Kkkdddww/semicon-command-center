import { store } from '../store.js';
import { VISITOR } from '../mode.js';
import { esc, uid } from '../util.js';
import { icon, openForm, toast, go, rerender } from '../ui.js';
import { PROJECT_TYPES, PROJECT_STATUS } from '../constants.js';
import { openExpForm } from './experiences.js';
import { cover, COVERS } from '../covers.js';
import { addFiles, badge, downloadFile, dropZone, editFile, fillImages, fmtSize, KIND_LABEL, showFile, sortFiles, uploadButton } from '../files.js';

let tab = '전체';
let fileId = null;

export const currentId = () => new URLSearchParams(location.hash.split('?')[1] || '').get('id');
export const openProject = (id) => go(`projects?id=${encodeURIComponent(id)}`);
const filesOf = (s, id) => sortFiles(s.files.filter((f) => f.projectId === id));

export const parseMetrics = (t) => (t || '').split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((x) => x[0]).map(([value, label = '']) => ({ value, label }));
const steps = (t) => (t || '').split('\n').map((l) => l.replace(/^\s*(\d+[).]|[-•])\s*/, '').trim()).filter(Boolean);
// 수상작, 결과 숫자가 있는 프로젝트를 먼저 보여 줍니다.
export const order = (s) => s.projects.slice().sort((a, b) => !!b.award - !!a.award || !!b.metrics - !!a.metrics || PROJECT_STATUS.indexOf(b.status) - PROJECT_STATUS.indexOf(a.status) || (b.createdAt || '').localeCompare(a.createdAt || ''));
const meta = (p) => [p.org, p.type, p.period].filter(Boolean).join(' · ');

export function openProjectForm(pj) {
  const isNew = !pj;
  const images = isNew ? [] : store.state.files.filter((f) => f.projectId === pj.id && f.kind === 'image');
  openForm({
    title: isNew ? '새 프로젝트' : '프로젝트 수정',
    desc: isNew ? '이름만 적고 시작해도 돼요. 코드와 자료는 저장한 뒤 상세 페이지에서 첨부해요.' : '',
    values: pj || { type: '전공 수업', status: '진행', cover: 'auto' },
    fields: [
      { name: 'title', label: '프로젝트 이름', required: true, placeholder: 'MOSFET 소자 TCAD 시뮬레이션' },
      { name: 'summary', label: '한 줄 소개', type: 'textarea', rows: 2, placeholder: '무엇을 만들어 어떤 결과를 냈나요?' },
      { name: 'type', label: '유형', type: 'select', options: PROJECT_TYPES, half: true },
      { name: 'status', label: '상태', type: 'select', options: PROJECT_STATUS, half: true },
      { name: 'org', label: '소속 · 팀', half: true, placeholder: '연구실, 팀 이름' },
      { name: 'period', label: '기간', half: true, placeholder: '2025.09 – 2025.12' },
      { name: 'award', label: '수상', half: true, placeholder: '없으면 비워 두세요' },
      { name: 'role', label: '내 역할', half: true, placeholder: '팀장 · 공정 담당' },
      { name: 'metrics', label: '대표 숫자', type: 'textarea', rows: 3, hint: '한 줄에 하나씩, 숫자 | 설명 형식으로 적어 주세요.', placeholder: '0.12V | Vt 감소량' },
      { name: 'goal', label: '목표 · 배경', type: 'textarea', rows: 2, placeholder: '채널 길이에 따른 Vt roll-off를 확인한다' },
      { name: 'process', label: '진행 과정', type: 'textarea', rows: 5, hint: '한 줄이 한 단계로 표시돼요.' },
      { name: 'result', label: '결과', type: 'textarea', rows: 3, placeholder: 'Lg 100nm → 30nm에서 Vt 0.12V 감소 확인' },
      { name: 'learnings', label: '배운 점 · 남은 과제', type: 'textarea', rows: 2 },
      { name: 'tools', label: '사용 툴 · 장비', type: 'tags', placeholder: 'Silvaco, Python, SEM, Ellipsometer' },
      { name: 'tags', label: '공정 · 기술 키워드', type: 'tags', placeholder: 'SCE, DIBL, Photo' },
      { name: 'cover', label: '커버', type: 'select', options: [...COVERS, ...images.map((f) => [`file:${f.id}`, `이미지: ${f.name}`])], half: true },
      { name: 'link', label: '외부 링크', type: 'url', half: true, placeholder: 'https://', validate: (v) => (v && !/^https?:\/\//.test(v) ? 'http:// 또는 https://로 시작하는 주소를 입력해 주세요.' : '') },
      { name: 'memo', label: '나만 보는 메모', type: 'textarea', rows: 2, placeholder: '상세 페이지에는 보이지 않아요' },
    ],
    onSubmit: (v) => {
      const id = pj?.id || uid();
      store.update((s) => {
        if (isNew) s.projects.push({ id, createdAt: new Date().toISOString(), linked: false, ...v });
        else Object.assign(s.projects.find((p) => p.id === id), v);
      });
      toast('저장했어요');
      if (isNew) openProject(id);
    },
    onDelete: isNew ? null : () => {
      // 첨부 파일은 지우지 않고 자료실에 남깁니다.
      store.update((s) => {
        s.projects = s.projects.filter((p) => p.id !== pj.id);
        s.files.forEach((f) => { if (f.projectId === pj.id) f.projectId = null; });
      });
      toast('삭제했어요. 첨부 파일은 자료실에 남아 있어요');
      go('projects');
    },
  });
}

// 홈과 목록에서 함께 쓰는 큰 프로젝트 장면
export function showcase(p, s, big) {
  const m = parseMetrics(p.metrics).slice(0, 3);
  const n = s.files.filter((f) => f.projectId === p.id).length;
  return `<a class="show ${big ? 'big' : ''}" href="#/projects?id=${encodeURIComponent(p.id)}">
    <div class="show-art">${cover(p)}</div>
    <div class="show-copy">
      ${p.award ? `<p class="award">${icon('star', 16)}${esc(p.award)}</p>` : `<p class="show-meta">${esc(meta(p))}</p>`}
      <h2>${esc(p.title)}</h2>
      ${p.summary || p.goal ? `<p class="show-sum">${esc(p.summary || p.goal)}</p>` : ''}
      ${m.length ? `<dl class="show-nums">${m.map((x) => `<div><dd>${esc(x.value)}</dd><dt>${esc(x.label)}</dt></div>`).join('')}</dl>` : ''}
      <span class="show-go">자세히 보기${n ? ` · 자료 ${n}개` : ''}${icon('arrow', 18)}</span>
    </div>
  </a>`;
}

function list(s) {
  const all = order(s);
  const shown = tab === '전체' ? all : all.filter((p) => p.type === tab);
  const types = ['전체', ...new Set(all.map((p) => p.type).filter(Boolean))];
  return `<div class="stage"><div class="stage-in">
    <header class="page-head">
      <div><h1>프로젝트</h1><p class="sub">만들고 연구한 것들의 기록이에요.</p></div>
      ${VISITOR ? '' : `<div class="head-actions"><button class="btn primary" data-act="add">${icon('plus', 18)}새 프로젝트</button></div>`}
    </header>
    ${types.length > 2 ? `<div class="chips" style="margin-bottom:24px" role="group" aria-label="유형">${types.map((t) => `<button class="chip ${tab === t ? 'on' : ''}" aria-pressed="${tab === t}" data-act="tab" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
    ${shown.length ? `<div class="shows">${shown.map((p) => showcase(p, s)).join('')}</div>`
    : `<div class="empty big"><p class="em-title">첫 프로젝트를 올려 보세요</p><p>공정 실습, 소자 시뮬레이션, 연구, 공모전 모두 좋아요.</p><button class="btn primary" data-act="add">새 프로젝트</button></div>`}
  </div></div>`;
}

function detail(p, s) {
  const files = filesOf(s, p.id);
  const figures = files.filter((f) => f.kind === 'image');
  if (!files.some((f) => f.id === fileId)) fileId = files[0]?.id || null;
  const cur = files.find((f) => f.id === fileId);
  const m = parseMetrics(p.metrics);
  const st = steps(p.process);
  const all = order(s);
  const next = all.length > 1 ? all[(all.indexOf(p) + 1) % all.length] : null;
  const block = (title, body) => (body ? `<section class="d-sec"><h2>${title}</h2><div>${body}</div></section>` : '');

  return `<article class="stage" id="detail">
    <header class="d-hero">
      <div class="d-art">${cover(p)}</div>
      <div class="d-top"><a class="btn tertiary sm" href="#/projects">← 프로젝트</a>
        <div class="head-actions">${/^https?:\/\//.test(p.link || '') ? `<a class="btn tertiary sm" href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">${icon('link', 16)}${esc(new URL(p.link).hostname.replace(/^www\./, ''))}</a>` : ''}${VISITOR ? '' : `<button class="btn tertiary sm" data-act="edit">${icon('edit', 16)}수정</button>${uploadButton('tertiary sm')}`}</div></div>
      <div class="d-copy">
        ${p.award ? `<p class="award">${icon('star', 18)}${esc(p.award)}</p>` : ''}
        <h1>${esc(p.title)}</h1>
        ${p.summary ? `<p class="d-sum">${esc(p.summary)}</p>` : ''}
        <p class="d-meta">${esc([meta(p), p.role, p.status === '완료' || /중$/.test(p.period || '') || p.period?.includes(p.status) ? '' : p.status].filter(Boolean).join(' · '))}</p>
      </div>
    </header>
    <div class="stage-in">
      ${m.length ? `<dl class="d-nums">${m.map((x) => `<div><dd>${esc(x.value)}</dd><dt>${esc(x.label)}</dt></div>`).join('')}</dl>` : ''}
      ${block('배경', p.goal ? `<p class="d-lead">${esc(p.goal)}</p>` : '')}
      ${block('과정', st.length ? `<ol class="d-steps">${st.map((x) => { const [h, ...r] = x.split(': '); return r.length ? `<li><b>${esc(h)}</b><p>${esc(r.join(': '))}</p></li>` : `<li><p class="solo">${esc(x)}</p></li>`; }).join('')}</ol>` : '')}
      ${block('결과', p.result ? `<p class="d-lead">${esc(p.result)}</p>` : '')}
      ${figures.length ? `<div class="d-figs">${figures.map((f) => `<figure><button data-act="file" data-id="${esc(f.id)}" data-jump="1" aria-label="${esc(f.note || f.name)} 크게 보기"><img alt="${esc(f.note || f.name)}" data-file="${esc(f.id)}" loading="lazy"></button><figcaption>${esc(f.note || f.name)}</figcaption></figure>`).join('')}</div>` : ''}
      ${VISITOR && !files.length ? '' : `<section class="d-files" id="files">
        <div class="d-files-head"><h2>코드와 자료</h2>${files.length ? uploadButton('tertiary sm', '파일 추가') : ''}</div>
        ${files.length ? `<div class="studio">
          <nav class="tree" aria-label="첨부 파일">${files.map((f) => `<button class="${f.id === fileId ? 'on' : ''}" aria-current="${f.id === fileId}" data-act="file" data-id="${esc(f.id)}">${badge(f)}<span><b>${esc(f.name)}</b><small>${KIND_LABEL[f.kind]} · ${fmtSize(f.size)}</small></span></button>`).join('')}</nav>
          <div class="pane">
            <div class="pane-head"><div><b>${esc(cur.name)}</b>${cur.note ? `<span>${esc(cur.note)}</span>` : ''}</div>
              ${VISITOR ? '' : `<button class="icon-btn" data-act="editFile" aria-label="자료 정보 수정">${icon('edit', 18)}</button>`}
              <button class="icon-btn" data-act="download" aria-label="내려받기">${icon('download', 18)}</button></div>
            <div class="view" id="viewer"></div>
          </div></div>`
        : `<div class="dropbox"><p class="em-title">코드, 노트북, PDF, 이미지를 여기에 끌어다 놓으세요</p><p>첨부한 자료는 이 자리에서 바로 열려요. 이 브라우저에만 저장돼요.</p>${uploadButton('secondary')}</div>`}
      </section>`}
      ${block('배운 점', p.learnings ? `<p class="d-lead sm">${esc(p.learnings)}</p>` : '')}
      ${block('기술', [...(p.tools || []), ...(p.tags || [])].length ? `<div class="tags big">${[...(p.tools || []), ...(p.tags || [])].map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : '')}
      ${VISITOR ? '' : `<div class="d-actions">
        ${p.linked ? `<button class="btn tertiary" data-act="goExp">${icon('check', 18)}경험 카드 보기</button>` : `<button class="btn tertiary" data-act="toExp">${icon('cards', 18)}경험 카드로 만들기</button>`}
      </div>`}
      ${next ? `<a class="d-next" href="#/projects?id=${encodeURIComponent(next.id)}"><span>다음 프로젝트</span><b>${esc(next.title)}${icon('arrow', 28)}</b></a>` : ''}
    </div>
    <div class="dropveil" aria-hidden="true">놓으면 이 프로젝트에 첨부돼요</div>
  </article>`;
}

const find = () => store.state.projects.find((p) => p.id === currentId());

export function render(s) {
  const p = find();
  return p ? detail(p, s) : list(s);
}

export function mount(root) {
  fillImages(root);
  const p = find();
  if (!p) return;
  dropZone(root.querySelector('#detail'), (f) => upload(f));
  showFile(root.querySelector('#viewer'), store.state.files.find((f) => f.id === fileId));
}

async function upload(list) {
  const added = await addFiles(list, currentId());
  if (added[0]) { fileId = added[0].id; rerender(); document.getElementById('files')?.scrollIntoView({ block: 'start' }); }
}

export const actions = {
  add: () => openProjectForm(),
  tab: (el) => { tab = el.dataset.v; rerender(); },
  edit: () => openProjectForm(find()),
  upload: (el) => upload([...el.files]),
  // 스크롤 위치를 지키려고 화면 전체를 다시 그리지 않고 뷰어만 바꿉니다.
  file: (el) => {
    fileId = el.dataset.id;
    const f = store.state.files.find((x) => x.id === fileId);
    document.querySelectorAll('.tree button').forEach((b) => { const on = b.dataset.id === fileId; b.classList.toggle('on', on); b.setAttribute('aria-current', on); });
    document.querySelector('.pane-head > div').innerHTML = `<b>${esc(f.name)}</b>${f.note ? `<span>${esc(f.note)}</span>` : ''}`;
    showFile(document.getElementById('viewer'), f);
    if (el.dataset.jump) document.getElementById('files').scrollIntoView({ behavior: 'smooth' });
  },
  editFile: () => editFile(store.state.files.find((f) => f.id === fileId)),
  download: () => downloadFile(store.state.files.find((f) => f.id === fileId)),
  goExp: () => go('exp'),
  toExp: () => {
    const p = find();
    go('exp');
    openExpForm(null, {
      projectId: p.id, title: p.title, period: p.period, priority: '3',
      situation: [p.org, p.type, p.role && `역할: ${p.role}`, p.goal].filter(Boolean).join(' · '),
      whatIDid: p.process || '', result: p.result || '', next: p.learnings || '',
      tags: [...(p.tags || []), ...(p.tools || [])], competencies: [],
    });
  },
};
