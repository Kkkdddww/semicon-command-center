import { store } from './store.js';
import { VISITOR } from './mode.js';
import { esc } from './util.js';
import { icon } from './ui.js';
import * as home from './views/home.js';
import * as apps from './views/applications.js';
import * as exp from './views/experiences.js';
import * as study from './views/study.js';
import * as projects from './views/projects.js';
import * as interview from './views/interview.js';
import * as about from './views/about.js';
import * as blog from './views/blog.js';
import * as library from './views/library.js';
import * as settings from './views/settings.js';
import { initPack } from './pack.js';
import { initPortfolio } from './portfolio.js';

const ROUTES = {
  home: { label: '홈', short: '홈', icon: 'home', view: home },
  projects: { label: '프로젝트', short: '프로젝트', icon: 'flask', view: projects },
  blog: { label: '전공 블로그', short: '블로그', icon: 'book', view: blog },
  about: { label: '이력', short: '이력', icon: 'note', view: about },
  library: { label: '자료실', short: '자료', icon: 'folder', view: library },
  settings: { label: '설정', short: '설정', icon: 'settings', view: settings },
  // 메뉴에는 보이지 않고 설정 화면에서만 들어가는 화면
  exp: { label: '경험 뱅크', view: exp, hidden: true },
  apps: { label: '지원 현황', view: apps, hidden: true },
  interview: { label: '면접 트레이너', view: interview, hidden: true },
  study: { label: '전공 학습', view: study, hidden: true },
};
// 방문자에게는 보여 주는 화면만 남깁니다.
if (VISITOR) for (const k of ['settings', 'exp', 'apps', 'interview', 'study']) delete ROUTES[k];

const main = document.getElementById('main');
const sidebar = document.getElementById('sidebar');
const tabbar = document.getElementById('tabbar');

const current = () => {
  const k = location.hash.replace(/^#\/?/, '').split('?')[0] || 'home';
  return ROUTES[k] ? k : 'home';
};

function renderChrome(k) {
  const s = store.state;
  const p = s.profile;
  const navLinks = (short) => Object.entries(ROUTES).filter(([, r]) => !r.hidden).map(([key, r]) =>
    `<a href="#/${key}" class="${key === k ? 'on' : ''}" ${key === k ? 'aria-current="page"' : ''}>${icon(r.icon, short ? 22 : 20)}<span>${short ? r.short : r.label}</span></a>`).join('');

  sidebar.innerHTML = `
    <div class="brand"><span class="brand-mark">${icon('chip', 18)}</span>포트폴리오</div>
    <nav class="nav" aria-label="주요 메뉴">${navLinks(false)}</nav>
    <div class="profile-mini">
      <div class="name">${esc(p.name)}</div>
      <div class="meta">${esc(p.school)} ${esc(p.major)}<br>${esc(p.double)}</div>
      <div class="targets">${(p.targets || []).map((t) => `<span class="pill blue">${esc(t)}</span>`).join('')}</div>
    </div>`;
  tabbar.innerHTML = navLinks(true);
}

function render() {
  const k = current();
  const route = ROUTES[k];
  renderChrome(k);
  document.body.dataset.route = k;
  main.innerHTML = route.view.render(store.state);
  route.view.mount?.(main);
  document.title = k === 'home' ? `${store.state.profile.name} 포트폴리오` : `${main.querySelector('h1')?.textContent || route.label} · ${store.state.profile.name} 포트폴리오`;
}

function dispatch(type, e) {
  const el = e.target.closest(`[data-${type}]`);
  if (!el || !main.contains(el)) return;
  const name = el.dataset[type];
  const view = ROUTES[current()].view;
  const fn = view.actions?.[name];
  if (fn) fn(el, e);
}

main.addEventListener('click', (e) => dispatch('act', e));
main.addEventListener('change', (e) => dispatch('change', e));
main.addEventListener('input', (e) => dispatch('input', e));
main.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing) dispatch('enter', e);
});

window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
});

window.addEventListener('scc:render', render);

store.subscribe(() => {
  const active = document.activeElement;
  const keep = active && main.contains(active) && active.dataset.keepfocus;
  render();
  if (keep) main.querySelector(`[data-keepfocus="${keep}"]`)?.focus();
});

async function start() {
  if (VISITOR) {
    try {
      const res = await fetch('public/site.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(res.status);
      store.replace(await res.json());
    } catch (e) {
      console.warn(e);
      main.innerHTML = '<div class="empty big"><p class="em-title">내용을 불러오지 못했어요</p><p>잠시 뒤 새로고침해 주세요.</p></div>';
      return;
    }
  } else {
    render();
    initPack();
    initPortfolio();
  }
  blog.initBlog();
}
start();
