import { store } from '../store.js';
import { VISITOR } from '../mode.js';
import { esc } from '../util.js';
import { icon, go } from '../ui.js';
import { mountWafer } from '../wafer.js';
import { fillImages } from '../files.js';
import { openProject, openProjectForm, order, showcase } from './projects.js';
import { openPost, postCard, postsOf } from './blog.js';
import { coursesOf, gradesHtml, gradesOf, historyOf, skillsOf } from './about.js';

// 프로젝트에서 쓴 기술은 그 프로젝트로, 이력에만 있는 기술은 이력으로 연결합니다.
const skills = (s) => {
  const m = new Map();
  s.projects.forEach((p) => [...(p.tools || []), ...(p.tags || [])].forEach((t) => m.set(t, [...(m.get(t) || []), p])));
  skillsOf(s).forEach((g) => g.items.forEach((t) => m.has(t) || m.set(t, [])));
  return [...m].sort((a, b) => b[1].length - a[1].length);
};

// 웨이퍼의 다이 한 칸이 내가 남긴 기록 하나입니다. 가운데부터 프로젝트, 자료, 이력, 경험, 과목, 기술, 블로그 글 순서로 채웁니다.
function getDies(s) {
  const title = (id) => s.projects.find((p) => p.id === id)?.title;
  return [
    ...s.projects.map((p) => ({ title: p.title, group: '프로젝트', status: p.type || p.status, level: 2, open: () => openProject(p.id) })),
    ...s.files.map((f) => ({ title: f.name, group: '자료', status: title(f.projectId) || '자료실', level: 2, open: () => go(`library?file=${encodeURIComponent(f.id)}`) })),
    ...historyOf(s).map((h) => ({ title: h.title, group: '이력', status: h.period, level: 2, open: () => go('about') })),
    ...s.experiences.map((e) => ({ title: e.title, group: '경험 카드', status: e.period || '경험 뱅크', level: 2, open: () => go('exp') })),
    ...coursesOf(s).map((c) => ({ title: c.name, group: '과목', status: c.grade, level: 1, open: () => go('about') })),
    ...skills(s).map(([t, ps]) => ({ title: t, group: '기술', status: ps[0]?.title || '이력', level: 1, open: () => (ps[0] ? openProject(ps[0].id) : go('about')) })),
    ...postsOf(s).map((p) => ({ title: p.title, group: '블로그', status: p.series, level: 1, open: () => openPost(p.id) })),
  ];
}

export function render(s) {
  const p = s.profile;
  const featured = order(s).slice(0, 4);
  const sk = skills(s);
  const gpa = gradesOf(s)[0];
  const posts = postsOf(s);
  // 내가 쓴 글과 발행한 글을 먼저, 모자라면 그림이 있는 연재 글로 채웁니다.
  const picks = [...posts.filter((p) => p.own || p.status === '발행'), ...posts.filter((p) => !p.own && p.status !== '발행' && p.fig && !(p.overlap >= 0.1)).reverse()].slice(0, 3);

  return `
  <section class="hero" id="hero">
    <div class="wafer-tip" hidden></div>
    <div class="hero-copy">
      <h1>${esc(p.headline || p.name).replace(/\n/g, '<br>')}</h1>
      <p class="hero-who">${p.headline ? `<b>${esc(p.name)}</b>` : ''}${esc([p.major, p.double].filter(Boolean).join(' · '))}<br>${esc(p.school)}</p>
      <div class="head-actions">
        ${VISITOR ? `<a class="btn primary" href="#/projects">${icon('flask', 18)}프로젝트</a>` : `<button class="btn primary" data-act="add">${icon('plus', 18)}새 프로젝트</button>`}
        <a class="btn tertiary" href="#/library">${icon('folder', 18)}자료실</a>
      </div>
    </div>
    <dl class="hero-stats">
      <div class="lead"><dt>프로젝트</dt><dd>${s.projects.length}</dd></div>
      ${gpa ? `<div><dt>${esc(gpa.label)}</dt><dd>${esc(gpa.value)}<small>/ ${esc(gpa.max)}</small></dd></div>` : ''}
      <div><dt>수상</dt><dd>${s.projects.filter((x) => x.award).length}</dd></div>
      <div><dt>보관한 자료</dt><dd>${s.files.length}</dd></div>
    </dl>
  </section>

  <div class="stage"><div class="stage-in">
    ${featured.length ? `<div class="shows">${featured.map((x) => showcase(x, s)).join('')}</div>`
    : `<div class="empty big"><p class="em-title">첫 프로젝트를 올려 보세요</p><p>코드와 자료를 첨부하면 이 자리에 크게 전시돼요.</p><button class="btn primary" data-act="add">새 프로젝트</button></div>`}
    ${picks.length ? `<section class="home-blog"><div class="d-files-head"><h2>전공 블로그</h2><a class="show-go" href="#/blog">글 ${posts.length}편 모두 보기${icon('arrow', 18)}</a></div><div class="posts">${picks.map(postCard).join('')}</div></section>` : ''}
    ${gpa ? `<section class="d-sec"><h2>학업</h2><div>${gradesHtml(s)}<a class="show-go" href="#/about">이력 전체 보기${icon('arrow', 18)}</a></div></section>` : ''}
    ${sk.length ? `<section class="d-sec"><h2>기술</h2><div class="skill-cloud">${sk.map(([t, ps]) => `<a href="#/${ps[0] ? `projects?id=${encodeURIComponent(ps[0].id)}` : 'about'}" title="${esc(ps.map((x) => x.title).join(', '))}">${esc(t)}</a>`).join('')}</div></section>` : ''}
  </div></div>`;
}

export function mount(root) {
  const dies = getDies(store.state);
  mountWafer(root.querySelector('#hero'), dies, `포트폴리오 웨이퍼: 기록 ${dies.length}개`, { onPick: (d) => d.open() }, 200);
  fillImages(root);
}

export const actions = { add: () => openProjectForm() };
