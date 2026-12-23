// 개인 자료 팩: 구매한 자료는 저장소에 올리지 않고 이 브라우저(IndexedDB)에만 보관합니다.
import { icon, toast, rerender } from './ui.js';
import { LOCAL } from './mode.js';

const DB = 'semicon-command-center';
const STORE = 'pack';

let pack = null;
let loading = true;
let fromFolder = false;

function idb(mode, run) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(STORE, mode);
      const req = run(tx.objectStore(STORE));
      tx.oncomplete = () => { db.close(); resolve(req.result); };
      tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

const valid = (p) => p && p.kind === 'semicon-pack' && Array.isArray(p.docs) && Array.isArray(p.questions);

export const getPack = () => pack;
export const packFromFolder = () => fromFolder;

export async function initPack() {
  try {
    const saved = await idb('readonly', (s) => s.get('current'));
    if (valid(saved)) pack = saved;
  } catch (e) { console.warn('자료 팩 저장소를 열지 못했습니다.', e); }
  // 내 PC에서 실행할 때만 private/ 폴더를 바로 읽습니다. 배포된 사이트에는 이 파일이 없습니다.
  if (LOCAL) {
    try {
      const res = await fetch('private/europoo-pack.json', { cache: 'no-cache' });
      const data = res.ok ? await res.json() : null;
      if (valid(data)) { pack = data; fromFolder = true; }
    } catch { /* 파일이 없으면 저장된 팩을 그대로 씁니다 */ }
  }
  loading = false;
  rerender();
}

export const packActions = {
  importPack: async (el) => {
    const file = el.files?.[0];
    if (!file) return;
    let data = null;
    try { data = JSON.parse(await file.text()); } catch { /* 아래에서 안내 */ }
    if (!valid(data)) { el.value = ''; toast('자료 팩 파일이 아니에요'); return; }
    pack = data;
    try {
      await idb('readwrite', (s) => s.put(data, 'current'));
      toast('자료 팩을 불러왔어요');
    } catch { toast('불러왔지만 저장하지 못해, 새로고침하면 사라져요'); }
    rerender();
  },
  removePack: async () => {
    try { await idb('readwrite', (s) => s.delete('current')); } catch { toast('삭제하지 못했어요'); return; }
    pack = null;
    toast('이 브라우저에서 자료 팩을 지웠어요');
    rerender();
  },
};

export const importButton = (cls = 'primary') =>
  `<label class="btn ${cls}" style="cursor:pointer">${icon('upload', 16)}자료 팩 불러오기<input type="file" accept="application/json,.json" data-change="importPack" class="sr-only"></label>`;

export function packEmpty() {
  if (loading) return '<div class="empty big"><p class="em-title">자료를 불러오는 중이에요</p></div>';
  return `<div class="empty big"><p class="em-title">자료 팩을 불러와 주세요</p>
    <p>PC의 <b>private/europoo-pack.json</b> 파일을 선택하면 돼요.<br>파일은 이 브라우저에만 저장되고 어디에도 올라가지 않아요.</p><div style="margin-top:14px">${importButton()}</div></div>`;
}
