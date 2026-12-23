// 내 PC에서 실행할 때 private/portfolio/ 의 프로젝트와 첨부 파일을 한 번만 가져옵니다.
// 배포된 사이트에는 이 폴더가 없으므로 아무 일도 하지 않습니다.
import { store } from './store.js';
import { VISITOR } from './mode.js';
import { kindOf, putBlob } from './files.js';

export async function initPortfolio() {
  if (VISITOR) return;
  let list, resume;
  try {
    const res = await fetch('private/portfolio/manifest.json', { cache: 'no-cache' });
    if (!res.ok) return;
    ({ projects: list, resume } = await res.json());
  } catch { return; }
  if (resume && !store.state.imported.includes('resume')) {
    store.update((s) => { s.resume ||= resume; s.imported.push('resume'); });
  }
  for (const { files = [], patch, ...p } of list) {
    if (store.state.imported.includes(p.id)) {
      // 이미 가져온 프로젝트는 내가 고치지 않은 칸만 새 내용으로 바꿉니다.
      if (patch && !store.state.imported.includes(patch.key)) {
        store.update((s) => {
          const cur = s.projects.find((x) => x.id === p.id);
          if (cur) Object.entries(patch.from).forEach(([k, old]) => { if (cur[k] === old) cur[k] = p[k]; });
          s.imported.push(patch.key);
        });
      }
      continue;
    }
    const metas = [];
    for (const [i, f] of files.entries()) {
      try {
        const res = await fetch(`private/portfolio/${encodeURIComponent(p.id)}/${encodeURIComponent(f.name)}`);
        if (!res.ok) throw new Error(res.status);
        const blob = await res.blob();
        const id = `${p.id}-${i}`;
        await putBlob(id, blob);
        metas.push({ id, name: f.name, note: f.note || '', size: blob.size, kind: kindOf(f.name), projectId: p.id, addedAt: new Date(Date.now() + i).toISOString() });
      } catch (e) { console.warn('첨부를 가져오지 못했습니다:', f.name, e); }
    }
    store.update((s) => {
      const old = s.projects.find((x) => x.id === p.id);
      if (old) Object.assign(old, p); else s.projects.push({ createdAt: new Date().toISOString(), linked: false, ...p });
      const ids = new Set(metas.map((m) => m.id));
      s.files = [...s.files.filter((x) => !ids.has(x.id)), ...metas];
      s.imported.push(p.id, ...(patch ? [patch.key] : []));
    });
  }
}
