import { store } from '../store.js';
import { VISITOR } from '../mode.js';
import { esc } from '../util.js';
import { icon, rerender } from '../ui.js';
import { getPack, packActions, packEmpty } from '../pack.js';
import { addFiles, badge, downloadFile, dropZone, editFile, fillImages, fmtSize, KIND_LABEL, showFile, sortFiles, uploadButton } from '../files.js';

const MAX_HITS = 40;
let docId = null;
let page = 0;
let query = '';
let view = 'mine';
let kind = '전체';

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function mark(text) {
  if (query.length < 2) return esc(text);
  return text.split(new RegExp(`(${escRe(query)})`, 'gi')).map((t, i) => (i % 2 ? `<mark>${esc(t)}</mark>` : esc(t))).join('');
}

function results() {
  const q = query.toLowerCase();
  const hits = [];
  let total = 0;
  for (const d of getPack().docs) {
    d.pages.forEach((t, i) => {
      const at = t.toLowerCase().indexOf(q);
      if (at < 0) return;
      total++;
      if (hits.length < MAX_HITS) hits.push({ d, i, snip: t.slice(Math.max(0, at - 40), at + 110).replace(/\n/g, ' ').replace(/[.·…]{3,}/g, ' … ') });
    });
  }
  if (!total) return '<div class="empty big"><p class="em-title">검색 결과가 없어요</p><p>더 짧은 단어로 검색해 보세요.</p></div>';
  return `<div class="card"><div class="card-title"><h2>${total}쪽에서 찾았어요</h2>${total > MAX_HITS ? `<span class="muted" style="font-size:13px">앞 ${MAX_HITS}개만 표시</span>` : ''}</div>
    <div class="list">${hits.map((h) => `<button class="qrow" data-act="open" data-doc="${esc(h.d.id)}" data-page="${h.i}">
      <span class="grow"><b>${esc(h.d.title)}</b> <span class="muted">${h.i + 1}쪽</span><br><span class="snip-line">${mark(h.snip)}</span></span></button>`).join('')}</div></div>`;
}

function shelf(s) {
  const p = getPack();
  const groups = [...new Set((p.links || []).map((l) => l.group))];
  return `<div class="cards">${p.docs.map((d) => {
    const at = s.reading[d.id];
    return `<button class="xcard" data-act="open" data-doc="${esc(d.id)}" data-page="${at || 0}">
      <h3>${esc(d.title)}</h3><p class="snip">${esc(d.desc)}</p>
      <div class="foot"><span class="period">${d.pages.length}쪽</span>${at ? `<span class="pill blue">${at + 1}쪽부터 이어 읽기</span>` : ''}</div></button>`;
  }).join('')}</div>
  ${groups.map((g) => `<section class="card mt-16"><div class="card-title"><h2>${esc(g)}</h2></div><div class="links">
    ${p.links.filter((l) => l.group === g && /^https:\/\//.test(l.url)).map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${icon('link', 16)}<span>${esc(l.title)}</span></a>`).join('')}
  </div></section>`).join('')}`;
}

const content = (s) => (query.length >= 2 ? results() : shelf(s));

function reader(doc) {
  const active = doc.toc.reduce((acc, t, i) => (t.page <= page ? i : acc), -1);
  const nav = `<div class="pager">
      <button class="btn tertiary sm" data-act="turn" data-d="-1" ${page === 0 ? 'disabled' : ''}>이전</button>
      <label><span class="sr-only">쪽 번호</span><input class="input" type="number" min="1" max="${doc.pages.length}" value="${page + 1}" data-change="jump"> / ${doc.pages.length}</label>
      <button class="btn tertiary sm" data-act="turn" data-d="1" ${page === doc.pages.length - 1 ? 'disabled' : ''}>다음</button>
    </div>`;
  return `
  <header class="page-head">
    <div><button class="btn ghost sm" data-act="close" style="margin-left:-12px">← 자료실</button><h1>${esc(doc.title)}</h1><p class="sub">글자만 옮긴 화면이에요. 그림과 표는 원본 PDF에서 확인해 주세요.</p></div>
    ${nav}
  </header>
  <section class="reader">
    ${doc.toc.length ? `<nav class="card toc" aria-label="목차">${doc.toc.map((t, i) => `<button class="${i === active ? 'on' : ''}" data-act="goto" data-page="${t.page}"><span>${esc(t.title)}</span><span class="muted">${t.page + 1}</span></button>`).join('')}</nav>` : ''}
    <article class="card page-text">${doc.pages[page] ? mark(doc.pages[page]) : '<p class="empty">이 쪽에는 옮길 글자가 없어요. 원본 PDF를 확인해 주세요.</p>'}</article>
  </section>`;
}

const openedFile = () => {
  const id = new URLSearchParams(location.hash.split('?')[1] || '').get('file');
  return id && store.state.files.find((f) => f.id === id);
};

const head = () => `<header class="page-head">
    <div><h1>자료실</h1><p class="sub">${view === 'mine' ? '코드, 보고서, 이미지를 원본 그대로 보관해요.' : '전자책과 링크를 한곳에서 찾아봐요.'}${VISITOR ? '' : ' 이 브라우저에만 저장돼요.'}</p></div>
    ${view === 'mine' ? `<div class="head-actions">${uploadButton()}</div>` : ''}
  </header>
  ${VISITOR ? '' : `<div class="seg" role="group" aria-label="자료 종류">
    <button class="${view === 'mine' ? 'on' : ''}" aria-pressed="${view === 'mine'}" data-act="view" data-v="mine">내 자료</button>
    <button class="${view === 'ref' ? 'on' : ''}" aria-pressed="${view === 'ref'}" data-act="view" data-v="ref">참고 자료</button>
  </div>`}`;

function mine(s) {
  const kinds = ['전체', ...new Set(sortFiles(s.files).map((f) => KIND_LABEL[f.kind]))];
  if (!kinds.includes(kind)) kind = '전체';
  const list = sortFiles(s.files).filter((f) => kind === '전체' || KIND_LABEL[f.kind] === kind);
  const groups = [...s.projects.map((p) => [p.id, p.title]), [null, '프로젝트에 연결하지 않은 자료']]
    .map(([id, title]) => ({ id, title, files: list.filter((f) => (f.projectId || null) === id) })).filter((g) => g.files.length);
  return `<div id="archive">${head()}
    ${s.files.length ? `<div class="chips" style="margin-bottom:28px" role="group" aria-label="파일 형식">${kinds.map((k) => `<button class="chip ${k === kind ? 'on' : ''}" aria-pressed="${k === kind}" data-act="kind" data-v="${k}">${k}</button>`).join('')}</div>
    ${groups.map((g) => `<section class="fgroup"><h2>${g.id ? `<a href="#/projects?id=${encodeURIComponent(g.id)}">${esc(g.title)}${icon('chevR', 18)}</a>` : g.title}</h2><div class="fgrid">
      ${g.files.map((f) => `<a class="fcard" href="#/library?file=${encodeURIComponent(f.id)}">
        <div class="fcard-thumb ${f.kind}">${f.kind === 'image' ? `<img alt="" data-file="${esc(f.id)}" loading="lazy">` : badge(f)}</div>
        <b>${esc(f.name)}</b><span>${esc(f.note || KIND_LABEL[f.kind])} · ${fmtSize(f.size)}</span></a>`).join('')}
    </div></section>`).join('')}`
    : `<div class="dropbox"><p class="em-title">보관할 파일을 여기에 끌어다 놓으세요</p><p>코드, 노트북, PDF, 이미지는 앱 안에서 바로 열려요.</p>${uploadButton('secondary')}</div>`}
    <div class="dropveil" aria-hidden="true">놓으면 자료실에 보관돼요</div></div>`;
}

function fileView(f, s) {
  const p = s.projects.find((x) => x.id === f.projectId);
  return `<header class="page-head">
    <div class="fv-title"><a class="btn ghost sm" href="#/library" style="margin-left:-12px">← 자료실</a><h1>${esc(f.name)}</h1><p class="sub">${esc([f.note || KIND_LABEL[f.kind], fmtSize(f.size)].join(' · '))}${p ? ` · <a href="#/projects?id=${encodeURIComponent(p.id)}">${esc(p.title)}</a>` : ''}</p></div>
    <div class="head-actions">${VISITOR ? '' : `<button class="btn tertiary" data-act="editFile">${icon('edit', 18)}정보 수정</button>`}<button class="btn tertiary" data-act="download">${icon('download', 18)}내려받기</button></div>
  </header><div class="view solo" id="viewer"></div>`;
}

export function mount(root) {
  fillImages(root);
  const f = openedFile();
  if (f) showFile(root.querySelector('#viewer'), f);
  else dropZone(root.querySelector('#archive'), (l) => addFiles(l));
}

export function render(s) {
  const p = getPack();
  const doc = p?.docs.find((d) => d.id === docId);
  const f = openedFile();
  if (f) return fileView(f, s);
  if (doc) return reader(doc);
  if (view === 'mine') return mine(s);
  return `${head()}
  ${p ? `<div class="filters"><label class="search">${icon('search', 18)}<span class="sr-only">자료 검색</span><input type="search" placeholder="모든 자료에서 검색 (예: DIBL, MR-MUF)" value="${esc(query)}" data-input="search"></label></div>
  <div id="lib">${content(s)}</div>` : packEmpty()}`;
}

function show(id, n) {
  const doc = getPack().docs.find((d) => d.id === id);
  if (!doc) return;
  docId = id;
  page = Math.min(Math.max(0, n || 0), doc.pages.length - 1);
  store.quiet((s) => { s.reading[id] = page; });
  rerender();
  window.scrollTo(0, 0);
}

export const actions = {
  ...packActions,
  view: (el) => { view = el.dataset.v; rerender(); },
  kind: (el) => { kind = el.dataset.v; rerender(); },
  upload: (el) => addFiles([...el.files]),
  editFile: () => editFile(openedFile()),
  download: () => downloadFile(openedFile()),
  open: (el) => show(el.dataset.doc, Number(el.dataset.page)),
  goto: (el) => show(docId, Number(el.dataset.page)),
  turn: (el) => show(docId, page + Number(el.dataset.d)),
  jump: (el) => show(docId, Number(el.value) - 1),
  close: () => { docId = null; rerender(); window.scrollTo(0, 0); },
  search: (el) => { query = el.value.trim(); document.getElementById('lib').innerHTML = content(store.state); },
};
