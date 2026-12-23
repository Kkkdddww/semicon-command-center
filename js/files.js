// 첨부 파일: 정보는 store.files에, 내용(Blob)은 이 브라우저의 IndexedDB에 둡니다.
import { store } from './store.js';
import { VISITOR } from './mode.js';
import { esc, uid } from './util.js';
import { icon, openForm, toast } from './ui.js';

const DB = 'scc-files';
const STORE = 'blobs';

function idb(mode, run) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(STORE, mode);
      const req = run(tx.objectStore(STORE));
      tx.oncomplete = () => { db.close(); resolve(req?.result); };
      tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

// 배포된 사이트에서는 public/files/에서 읽습니다.
async function publicBlob(id) {
  const f = store.state.files.find((x) => x.id === id);
  const res = f && await fetch(`public/${f.path}`);
  return res?.ok ? res.blob() : null;
}
export const getBlob = (id) => (VISITOR ? publicBlob(id) : idb('readonly', (s) => s.get(id)));
export const putBlob = (id, blob) => idb('readwrite', (s) => s.put(blob, id));
export const clearBlobs = () => idb('readwrite', (s) => s.clear());

const LANG = { py: 'python', m: 'matlab', js: 'js', mjs: 'js', ts: 'js', c: 'c', h: 'c', cpp: 'c', java: 'c', v: 'verilog', sv: 'verilog', sp: 'text', r: 'python', json: 'js', txt: 'text', csv: 'text', md: 'text', log: 'text', dat: 'text', yaml: 'python', yml: 'python', sh: 'python' };
const ext = (name) => (name.split('.').pop() || '').toLowerCase();

export function kindOf(name) {
  const e = ext(name);
  if (e === 'ipynb') return 'notebook';
  if (e === 'pdf') return 'pdf';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'].includes(e)) return 'image';
  if (LANG[e]) return ['txt', 'csv', 'md', 'log', 'dat'].includes(e) ? 'text' : 'code';
  return 'other';
}
export const KIND_LABEL = { code: '코드', notebook: '노트북', pdf: 'PDF', image: '이미지', text: '텍스트', other: '기타' };
const KIND_ORDER = ['pdf', 'notebook', 'code', 'text', 'image', 'other'];
export const sortFiles = (list) => [...list].sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || (a.addedAt || '').localeCompare(b.addedAt || ''));

export const fmtSize = (n) => (n < 1024 ? `${n}B` : n < 1048576 ? `${Math.round(n / 1024)}KB` : `${(n / 1048576).toFixed(1)}MB`);
export const badge = (f) => `<span class="fbadge ${f.kind}">${esc(ext(f.name).slice(0, 5).toUpperCase() || 'FILE')}</span>`;

export async function addFiles(fileList, projectId = null) {
  const added = [];
  for (const file of fileList) {
    const id = uid();
    try {
      await putBlob(id, file);
      added.push({ id, name: file.name, size: file.size, kind: kindOf(file.name), note: '', projectId, addedAt: new Date().toISOString() });
    } catch (e) {
      console.warn('첨부 저장 실패', e);
      toast(`${file.name}을(를) 저장하지 못했어요. 저장 공간을 확인해 주세요`);
    }
  }
  if (!added.length) return [];
  navigator.storage?.persist?.().catch(() => {});
  store.update((s) => { s.files.push(...added); });
  toast(`${added.length}개 파일을 첨부했어요`);
  return added;
}

export async function removeFile(id) {
  await idb('readwrite', (s) => s.delete(id));
  store.update((s) => { s.files = s.files.filter((f) => f.id !== id); });
}

export function editFile(f) {
  openForm({
    title: '자료 정보',
    values: { ...f, projectId: f.projectId || '' },
    fields: [
      { name: 'name', label: '파일 이름', required: true },
      { name: 'note', label: '설명', type: 'textarea', rows: 2, placeholder: '이 자료가 무엇을 보여 주나요?' },
      { name: 'projectId', label: '연결한 프로젝트', type: 'select', options: [['', '연결 안 함'], ...store.state.projects.map((p) => [p.id, p.title])] },
    ],
    onSubmit: (v) => {
      store.update((s) => { Object.assign(s.files.find((x) => x.id === f.id), v, { projectId: v.projectId || null, kind: kindOf(v.name) }); });
      toast('저장했어요');
    },
    onDelete: () => removeFile(f.id).then(() => toast('삭제했어요')),
    deleteLabel: '파일 삭제',
  });
}

export async function downloadFile(f) {
  const blob = await getBlob(f.id);
  if (!blob) { toast(VISITOR ? '파일을 불러오지 못했어요' : '이 브라우저에 파일 내용이 없어요'); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = f.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function dropZone(el, onFiles) {
  if (!el || VISITOR) return;
  let depth = 0;
  const has = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  el.addEventListener('dragenter', (e) => { if (has(e)) { depth++; el.classList.add('dropping'); } });
  el.addEventListener('dragleave', (e) => { if (has(e) && --depth <= 0) { depth = 0; el.classList.remove('dropping'); } });
  el.addEventListener('dragover', (e) => { if (has(e)) e.preventDefault(); });
  el.addEventListener('drop', (e) => {
    if (!has(e)) return;
    e.preventDefault();
    depth = 0;
    el.classList.remove('dropping');
    onFiles([...e.dataTransfer.files]);
  });
}

export const uploadButton = (cls = 'primary', label = '파일 첨부') =>
  VISITOR ? '' : `<label class="btn ${cls}">${icon('upload', 18)}${label}<input type="file" multiple data-change="upload" class="sr-only"></label>`;

/* ---------- 이미지 채우기 ---------- */
const urls = new Map();
export async function blobUrl(id) {
  if (urls.has(id)) return urls.get(id);
  const b = await getBlob(id);
  if (!b) return null;
  const f = store.state.files.find((x) => x.id === id);
  const typed = f && ext(f.name) === 'svg' ? new Blob([b], { type: 'image/svg+xml' }) : b;
  const u = URL.createObjectURL(typed);
  urls.set(id, u);
  return u;
}
export function fillImages(root) {
  root.querySelectorAll('img[data-file]').forEach(async (img) => {
    const u = await blobUrl(img.dataset.file).catch(() => null);
    if (u) img.src = u; else img.closest('figure, .fcard-thumb')?.classList.add('missing');
  });
}

/* ---------- 코드 색칠 ---------- */
const KW = {
  python: 'and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield|None|True|False|self',
  matlab: 'arguments|break|case|catch|classdef|continue|else|elseif|end|for|function|global|if|import|methods|otherwise|parfor|persistent|properties|return|switch|try|while|true|false',
  js: 'async|await|break|case|catch|class|const|continue|default|delete|else|export|extends|finally|for|from|function|if|import|in|instanceof|let|new|null|of|return|switch|this|throw|true|false|try|typeof|undefined|var|while',
  c: 'auto|bool|break|case|char|class|const|continue|default|do|double|else|enum|extern|float|for|if|include|int|long|namespace|new|private|public|return|short|signed|sizeof|static|struct|switch|template|this|typedef|unsigned|using|void|while',
  verilog: 'always|always_comb|always_ff|assign|begin|case|default|else|end|endcase|endmodule|for|generate|if|initial|inout|input|logic|module|negedge|output|parameter|posedge|reg|wire',
};
const COMMENT = { python: '#[^\\n]*', matlab: '%[^\\n]*', js: '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/', c: '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/', verilog: '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/' };
const STRING = {
  python: '"""[\\s\\S]*?"""|\'\'\'[\\s\\S]*?\'\'\'|"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'',
  matlab: '"[^"\\n]*"|(?<![\\w)\\]}\'.])\'[^\'\\n]*\'',
};

export function highlight(src, lang) {
  if (!KW[lang]) return esc(src);
  const str = STRING[lang] || '"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'|`(?:\\\\.|[^`\\\\])*`';
  const re = new RegExp(`(${str})|(${COMMENT[lang]})|\\b(${KW[lang]})\\b|\\b(\\d[\\d_]*(?:\\.\\d+)?(?:e[+-]?\\d+)?)\\b|\\b([A-Za-z_]\\w*)(?=\\()`, 'g');
  let out = '', last = 0;
  for (const m of src.matchAll(re)) {
    out += esc(src.slice(last, m.index));
    const cls = m[1] ? 's' : m[2] ? 'c' : m[3] ? 'k' : m[4] ? 'n' : 'f';
    out += `<span class="t-${cls}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(src.slice(last));
}

const codeBlock = (src, lang) => {
  const n = src.split('\n').length;
  return `<div class="codeview"><pre class="ln" aria-hidden="true">${Array.from({ length: n }, (_, i) => i + 1).join('\n')}</pre><pre class="src" tabindex="0"><code>${highlight(src, lang)}</code></pre></div>`;
};

const join = (x) => (Array.isArray(x) ? x.join('') : x || '');

// 노트북은 글자와 이미지 출력만 보여 줍니다. HTML 출력은 실행하지 않고, 실행 오류 문구는 생략합니다.
function notebook(src) {
  const nb = JSON.parse(src);
  return `<div class="nb">${nb.cells.map((c) => {
    const s = join(c.source);
    if (!s.trim()) return '';
    if (c.cell_type !== 'code') return `<div class="nb-md">${esc(s.replace(/^#+\s*/gm, ''))}</div>`;
    const outs = (c.outputs || []).map((o) => {
      const png = o.data?.['image/png'];
      if (png) return `<img class="nb-img" alt="노트북 출력 그래프" src="data:image/png;base64,${esc(join(png).replace(/\s/g, ''))}">`;
      const t = join(o.text) || join(o.data?.['text/plain']);
      return t.trim() ? `<pre class="nb-out">${esc(t.length > 4000 ? `${t.slice(0, 4000)}\n… 출력이 길어 줄였어요` : t)}</pre>` : '';
    }).join('');
    return `<div class="nb-cell">${codeBlock(s.replace(/\n$/, ''), 'python')}${outs}</div>`;
  }).join('')}</div>`;
}

let token = 0;
export async function showFile(el, f) {
  if (!el || !f) return;
  const my = ++token;
  el.innerHTML = '<p class="v-msg">여는 중이에요</p>';
  let html = '';
  try {
    const blob = await getBlob(f.id);
    if (!blob) html = `<p class="v-msg">${VISITOR ? '파일을 불러오지 못했어요.' : '이 브라우저에 파일 내용이 없어요. 파일을 다시 첨부하거나 백업을 불러와 주세요.'}</p>`;
    else if (f.kind === 'image') html = `<div class="v-img"><img alt="${esc(f.note || f.name)}" src="${await blobUrl(f.id)}"></div>`;
    else if (f.kind === 'pdf') {
      if (!urls.has(f.id)) urls.set(f.id, URL.createObjectURL(new Blob([blob], { type: 'application/pdf' })));
      html = `<iframe class="v-pdf" title="${esc(f.name)}" src="${urls.get(f.id)}#view=FitH"></iframe>`;
    } else if (f.kind === 'other') html = '<p class="v-msg">미리 볼 수 없는 형식이에요. 내려받아서 열어 주세요.</p>';
    else {
      const src = (await blob.text()).replace(/\r\n/g, '\n');
      if (f.kind === 'notebook') html = notebook(src);
      else html = codeBlock(src.length > 300000 ? `${src.slice(0, 300000)}\n… 파일이 커서 앞부분만 표시해요` : src, LANG[ext(f.name)]);
    }
  } catch (e) {
    console.warn(e);
    html = '<p class="v-msg">파일을 읽지 못했어요. 내려받아서 확인해 주세요.</p>';
  }
  if (my === token && el.isConnected) { el.innerHTML = html; el.scrollTop = 0; }
}

/* ---------- 백업 ---------- */
const toData = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
export async function exportBlobs() {
  const out = {};
  for (const f of store.state.files) { const b = await getBlob(f.id); if (b) out[f.id] = await toData(b); }
  return out;
}
export async function importBlobs(map) {
  for (const [id, data] of Object.entries(map || {})) {
    if (typeof data === 'string' && data.startsWith('data:')) await putBlob(id, await (await fetch(data)).blob());
  }
}
