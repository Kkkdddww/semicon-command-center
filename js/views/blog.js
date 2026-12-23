// 전공 블로그. 교재에서 나눈 연재 글(내 PC는 private/blog, 배포본은 public/blog)과 직접 쓴 글(state.blog.own)을 함께 보여 줍니다.
import { store } from '../store.js';
import { VISITOR } from '../mode.js';
import { esc, uid, today, fmtDate } from '../util.js';
import { icon, openForm, toast, go, rerender } from '../ui.js';

const STATUS = ['초안', '다듬는 중', '발행'];
const MINE = '내가 쓴 글';
const DIR = VISITOR ? 'public/blog/' : 'private/blog/';
const EXT = VISITOR ? 'webp' : 'png';
let book = [];
let series = '전체';
let query = '';

export async function initBlog() {
  try {
    const res = await fetch(`${DIR}index.json`, { cache: 'no-cache' });
    if (!res.ok) return;
    book = (await res.json()).posts;
    rerender();
  } catch { /* 연재 글 폴더가 없으면 직접 쓴 글만 보여 줍니다 */ }
}

export const postsOf = (s) => [
  ...s.blog.own.map((p) => ({ ...p, own: true, series: p.series || MINE })).reverse(),
  ...book.map((p) => ({ status: '초안', ...p, ...s.blog.meta[p.id] })),
];
export const openPost = (id) => go(`blog?post=${encodeURIComponent(id)}`);
const link = (p) => `#/blog?post=${encodeURIComponent(p.id)}`;
const currentId = () => new URLSearchParams(location.hash.split('?')[1] || '').get('post');
// 유료 전자책과 문장이 많이 겹치는 글은 그대로 공개하면 안 되므로 표시합니다.
const risky = (p) => p.overlap >= 0.1;

const thumb = (p) => (p.fig ? `<img src="${DIR}fig-${esc(p.fig)}.${EXT}" alt="" loading="lazy">` : `<span>${esc(p.own ? p.title.slice(0, 1) : p.no)}</span>`);

export const postCard = (p) => `<a class="post" href="${link(p)}">
    <div class="post-thumb ${p.fig ? '' : 'plain'}">${thumb(p)}</div>
    <p class="post-kick">${esc(p.series)}${p.own ? '' : ` · ${esc(p.no)}`}</p>
    <h3>${esc(p.title)}</h3>
    <p class="post-lead">${esc(p.lead || '')}</p>
    ${VISITOR || p.status === '초안' ? '' : `<span class="pill ${p.status === '발행' ? 'green' : 'blue'}">${esc(p.status)}</span>`}
  </a>`;

function resultsHtml(s) {
  const q = query.toLowerCase();
  const all = postsOf(s);
  const list = all.filter((p) => (series === '전체' || p.series === series) && (!q || [p.title, p.lead, p.series, p.text, p.body].join(' ').toLowerCase().includes(q)));
  if (!all.length) return '<div class="empty big"><p class="em-title">첫 글을 써 보세요</p><p>공부하며 정리한 내용을 글로 남겨요.</p><button class="btn primary" data-act="write">글쓰기</button></div>';
  if (!list.length) return '<div class="empty big"><p class="em-title">찾는 글이 없어요</p><p>다른 검색어나 연재를 골라 보세요.</p></div>';
  const groups = [...new Set(list.map((p) => p.series))];
  return groups.map((g) => { const ps = list.filter((p) => p.series === g); return `<section class="post-group"><h2>${esc(g)}<small>${ps.length}</small></h2><div class="posts">${ps.map(postCard).join('')}</div></section>`; }).join('');
}

function listView(s) {
  const all = postsOf(s);
  const names = ['전체', ...new Set(all.map((p) => p.series))];
  if (!names.includes(series)) series = '전체';
  const done = all.filter((p) => p.status === '발행').length;
  return `<div class="blog">
    <header class="blog-head">
      <div><h1>전공 블로그</h1><p>Band diagram 한 장에서 FinFET과 메모리까지, 반도체 소자를 차근차근 풀어 써요.</p>
      <p class="blog-count">글 ${all.length}편${VISITOR ? '' : ` · 발행 ${done}편`}</p></div>
      ${VISITOR ? '' : `<button class="btn primary" data-act="write">${icon('edit', 18)}글쓰기</button>`}
    </header>
    ${all.length ? `<div class="filters">
      <label class="search">${icon('search', 18)}<span class="sr-only">글 검색</span><input type="search" placeholder="제목과 본문 검색" value="${esc(query)}" data-input="search"></label>
      <div class="chips" role="group" aria-label="연재">${names.map((n) => `<button class="chip ${n === series ? 'on' : ''}" aria-pressed="${n === series}" data-act="series" data-v="${esc(n)}">${esc(n)}</button>`).join('')}</div>
    </div>` : ''}
    <div id="post-list">${resultsHtml(s)}</div></div>`;
}

const inline = (t) => esc(t)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
  .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

// 제목(#), 목록(-, 1.), 인용(>), 코드(```)만 지원하는 작은 마크다운
export function markdown(src) {
  const out = [];
  let list = null; let para = []; let code = null;
  const flush = () => { if (para.length) out.push(`<p>${para.map(inline).join('<br>')}</p>`); para = []; if (list) out.push(`<${list.tag}>${list.items.map((x) => `<li>${inline(x)}</li>`).join('')}</${list.tag}>`); list = null; };
  for (const l of (src || '').split('\n')) {
    if (/^```/.test(l)) { if (code) { out.push(`<pre>${esc(code.join('\n'))}</pre>`); code = null; } else { flush(); code = []; } continue; }
    if (code) { code.push(l); continue; }
    const h = l.match(/^(#{1,3})\s+(.+)/); const li = l.match(/^\s*(?:([-*])|\d+\.)\s+(.+)/); const q = l.match(/^>\s?(.*)/);
    if (h) { flush(); out.push(`<h${h[1].length + 1}>${inline(h[2])}</h${h[1].length + 1}>`); }
    else if (li) { const tag = li[1] ? 'ul' : 'ol'; if (list?.tag !== tag) { flush(); list = { tag, items: [] }; } list.items.push(li[2]); }
    else if (q) { flush(); out.push(`<blockquote>${inline(q[1])}</blockquote>`); }
    else if (!l.trim()) flush();
    else { if (list) flush(); para.push(l); }
  }
  if (code) out.push(`<pre>${esc(code.join('\n'))}</pre>`);
  flush();
  return out.join('');
}

function postView(p, s) {
  const same = postsOf(s).filter((x) => !!x.own === !!p.own);
  const i = same.findIndex((x) => x.id === p.id);
  const nav = (x, label, cls) => (x ? `<a class="${cls}" href="${link(x)}"><span>${label}</span><b>${esc(x.title)}</b></a>` : '<span></span>');
  return `<article class="blog reading">
    <div class="read-top"><a class="btn ghost sm" href="#/blog">← 블로그</a>${VISITOR ? '' : `<button class="btn tertiary sm" data-act="manage">${icon('edit', 16)}${p.own ? '글 수정' : '글 관리'}</button>`}</div>
    <header class="read-head">
      <p class="post-kick">${esc(p.series)}${p.own ? '' : ` · ${esc(p.no)}`}</p>
      <h1>${esc(p.title)}</h1>
      ${p.lead ? `<p class="read-lead">${esc(p.lead)}</p>` : ''}
      <p class="read-meta">${esc(s.profile.name)}${p.publishedAt ? ` · ${fmtDate(p.publishedAt)}` : ''}${VISITOR ? '' : ` · ${esc(p.status)}`}${/^https?:\/\//.test(p.url || '') ? ` · <a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">발행한 글 보기</a>` : ''}</p>
    </header>
    ${risky(p) ? `<p class="read-warn"><b>공개하기 전에 고쳐 쓰세요.</b> 문장의 ${Math.round(p.overlap * 100)}%가 가지고 있는 유료 전자책과 똑같아요.</p>` : ''}
    ${p.body ? `<div class="md">${markdown(p.body)}</div>` : ''}
    ${p.pages ? `<div class="paper" id="paper">${p.pages.map((n, k) => `<img src="${DIR}${n}.${EXT}" alt="${esc(p.title)} 본문 ${k + 1}/${p.pages.length}" loading="${k < 2 ? 'eager' : 'lazy'}">`).join('')}</div>
    <button class="btn secondary zoom-btn" data-act="zoom" aria-pressed="false">${icon('search', 18)}<span>크게 보기</span></button>` : ''}
    <nav class="read-nav" aria-label="이전 글과 다음 글">${nav(same[i - 1], '이전 글', 'prev')}${nav(same[i + 1], '다음 글', 'next')}</nav>
  </article>`;
}

const find = () => { const id = currentId(); return id && postsOf(store.state).find((p) => p.id === id); };

export function render(s) {
  const p = find();
  return p ? postView(p, s) : listView(s);
}

const statusFields = [
  { name: 'status', label: '상태', type: 'select', options: STATUS, half: true },
  { name: 'url', label: '발행한 주소', type: 'url', half: true, placeholder: 'https://', validate: (v) => (v && !/^https?:\/\//.test(v) ? 'http:// 또는 https://로 시작하는 주소를 입력해 주세요.' : '') },
];
const published = (v, old) => (v.status === '발행' ? old?.publishedAt || today() : '');

function openWrite(p) {
  openForm({
    title: p ? '글 수정' : '글쓰기',
    values: p || { status: '초안' },
    fields: [
      { name: 'title', label: '제목', required: true, placeholder: 'DIBL을 band diagram으로 이해하기' },
      { name: 'lead', label: '한 줄 소개' },
      { name: 'body', label: '본문', type: 'textarea', rows: 14, hint: '## 제목, - 목록, **굵게**, `코드`, > 인용을 쓸 수 있어요.' },
      { name: 'series', label: '분류', placeholder: MINE },
      ...statusFields,
    ],
    onSubmit: (v) => {
      const id = p?.id || uid();
      store.update((s) => {
        const old = s.blog.own.find((x) => x.id === id);
        const next = { ...v, publishedAt: published(v, old) };
        if (old) Object.assign(old, next); else s.blog.own.push({ id, createdAt: today(), ...next });
      });
      toast('저장했어요');
      if (!p) openPost(id);
    },
    onDelete: p ? () => { store.update((s) => { s.blog.own = s.blog.own.filter((x) => x.id !== p.id); }); toast('글을 지웠어요'); go('blog'); } : null,
  });
}

function openManage(p) {
  openForm({
    title: '글 관리',
    desc: risky(p) ? '유료 전자책과 겹치는 문장이 많아요. 내 말로 고쳐 쓴 뒤 발행해 주세요.' : '',
    values: p,
    fields: [
      { name: 'title', label: '제목', required: true },
      { name: 'lead', label: '한 줄 소개' },
      { name: 'body', label: '본문 앞에 덧붙일 글', type: 'textarea', rows: 7, hint: '이 글을 쓴 이유나 내 생각을 적어요. 교재 본문 위에 보여요.' },
      ...statusFields,
    ],
    onSubmit: (v) => { store.update((s) => { s.blog.meta[p.id] = { ...v, publishedAt: published(v, p) }; }); toast('저장했어요'); },
  });
}

export const actions = {
  write: () => openWrite(),
  manage: () => { const p = find(); if (p.own) openWrite(store.state.blog.own.find((x) => x.id === p.id)); else openManage(p); },
  series: (el) => { series = el.dataset.v; rerender(); },
  search: (el) => { query = el.value.trim(); document.getElementById('post-list').innerHTML = resultsHtml(store.state); },
  zoom: (el) => {
    const on = document.getElementById('paper').classList.toggle('zoomed');
    el.setAttribute('aria-pressed', on);
    el.querySelector('span').textContent = on ? '화면에 맞추기' : '크게 보기';
  },
};
