// 배포본 만들기: 메뉴에 보이는 내용을 public/ 폴더에 담습니다. 배포된 사이트는 이 폴더만 읽습니다.
// 지원 현황, 경험 카드, 면접 답변, 학습 기록, 나만 보는 메모, 전자책 자료 팩은 담지 않습니다.
import { store } from './store.js';
import { getBlob } from './files.js';

const BLOG = 'private/blog/';

// 코드에 남은 컴퓨터 사용자 폴더 이름을 지웁니다. 예: C:/Users/이름/... → ~/...
export const hideHome = (t) => t.replace(/(?:[A-Za-z]:)?([\\/]+)Users\1[^\\/"'\s]+/g, '~');

async function toWebp(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  const bmp = await createImageBitmap(await res.blob());
  const c = document.createElement('canvas');
  c.width = bmp.width; c.height = bmp.height;
  c.getContext('2d').drawImage(bmp, 0, 0);
  bmp.close();
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('이미지 변환 실패'))), 'image/webp', 0.8));
}

const json = (x) => new Blob([JSON.stringify(x)], { type: 'application/json' });

// out: { list(dir) → 파일 이름들, write(path, blob), remove(path) }. 경로는 public/ 기준입니다.
export async function buildSite(out, { skipRisky = false, onProgress = () => {} } = {}) {
  const s = store.state;
  const files = [];
  for (const f of s.files) {
    let blob = await getBlob(f.id);
    if (!blob) throw new Error(`${f.name}의 내용을 찾지 못했어요`);
    if (['code', 'notebook', 'text'].includes(f.kind)) blob = new Blob([hideHome(await blob.text())]);
    const ext = (f.name.match(/\.([a-z0-9]+)$/i) || [, 'bin'])[1].toLowerCase();
    const path = `files/${f.id}.${ext}`;
    await out.write(path, blob);
    files.push({ ...f, size: blob.size, path });
  }

  const res = await fetch(`${BLOG}index.json`, { cache: 'no-cache' });
  const all = res.ok ? (await res.json()).posts : [];
  const posts = all.filter((p) => !(skipRisky && p.overlap >= 0.1));
  const images = posts.flatMap((p) => [...p.pages, ...(p.fig ? [`fig-${p.fig}`] : [])]);
  const had = new Set(await out.list('blog'));
  const todo = images.filter((n) => !had.has(`${n}.webp`));
  let done = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let n = todo.pop(); n !== undefined; n = todo.pop()) {
      await out.write(`blog/${n}.webp`, await toWebp(`${BLOG}${n}.png`));
      onProgress(++done, done + todo.length);
    }
  }));
  await out.write('blog/index.json', json({ posts: posts.map(({ overlap, ...p }) => p) }));

  const { name, headline, school, major, double, targets } = s.profile;
  const ids = new Set(posts.map((p) => p.id));
  await out.write('site.json', json({
    builtAt: new Date().toISOString(),
    profile: { name, headline, school, major, double, targets },
    projects: s.projects.map(({ memo, linked, ...p }) => p),
    resume: s.resume,
    files,
    blog: { own: s.blog.own, meta: Object.fromEntries(Object.entries(s.blog.meta).filter(([id]) => ids.has(id))) },
  }));

  // 지운 자료와 뺀 글의 이미지가 공개 폴더에 남지 않게 합니다.
  const keep = new Set([...files.map((f) => f.path), ...images.map((n) => `blog/${n}.webp`), 'blog/index.json']);
  for (const dir of ['files', 'blog']) {
    for (const n of await out.list(dir)) if (!keep.has(`${dir}/${n}`)) await out.remove(`${dir}/${n}`);
  }
  return { files: files.length, posts: posts.length + s.blog.own.length, projects: s.projects.length };
}

// 고른 프로젝트 폴더의 public/에 쓰는 out
export async function folderOut(root) {
  await root.getFileHandle('index.html');
  await root.getDirectoryHandle('js');
  const pub = await root.getDirectoryHandle('public', { create: true });
  const at = async (path) => { const [dir, name] = path.includes('/') ? path.split('/') : [null, path]; return [dir ? await pub.getDirectoryHandle(dir, { create: true }) : pub, name]; };
  return {
    list: async (dir) => { const names = []; for await (const n of (await pub.getDirectoryHandle(dir, { create: true })).keys()) names.push(n); return names; },
    write: async (path, blob) => { const [d, n] = await at(path); const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(blob); await w.close(); },
    remove: async (path) => { const [d, n] = await at(path); await d.removeEntry(n); },
  };
}
