import { store } from '../store.js';
import { esc, today } from '../util.js';
import { icon, openForm, toast } from '../ui.js';
import { clearBlobs, exportBlobs, importBlobs } from '../files.js';
import { buildSite, folderOut } from '../publish.js';
import { getPack, packFromFolder, packActions, importButton } from '../pack.js';

let resetArmed = false;
let skipRisky = false;
let building = '';

function themeLabel() {
  const t = document.documentElement.dataset.theme;
  return t === 'dark' ? '다크' : t === 'light' ? '라이트' : '시스템 설정';
}

export function render(s) {
  const p = s.profile;
  const counts = `첨부 ${s.files.length} · 지원 ${s.applications.length} · 경험 ${s.experiences.length} · 프로젝트 ${s.projects.length} · 과목 ${s.subjects.length} · 학습 기록 ${s.sessions.length}`;
  return `
  <header class="page-head"><div><h1>설정</h1><p class="sub">프로필과 데이터를 관리해요.</p></div></header>
  <section class="grid-2">
    <div class="card">
      <div class="card-title"><h2>프로필</h2><button class="btn tertiary sm" data-act="editProfile">${icon('edit', 16)}수정</button></div>
      <dl class="kv">
        <dt>이름</dt><dd>${esc(p.name)}</dd>
        <dt>첫 화면 문장</dt><dd>${esc(p.headline) || '-'}</dd>
        <dt>학교</dt><dd>${esc(p.school)}</dd>
        <dt>전공</dt><dd>${esc(p.major)}</dd>
        <dt>복수전공</dt><dd>${esc(p.double)}</dd>
        <dt>목표 회사</dt><dd>${(p.targets || []).map((t) => `<span class="pill blue" style="margin-right:4px">${esc(t)}</span>`).join('') || '-'}</dd>
        <dt>목표 직무</dt><dd>${esc(p.goal) || '-'}</dd>
      </dl>
    </div>
    <div class="card">
      <div class="card-title"><h2>데이터</h2></div>
      <div class="setting-row"><div><div class="t1">백업 파일 내려받기</div><div class="t2">${counts}</div></div><button class="btn secondary sm" data-act="export">${icon('download', 16)}내보내기</button></div>
      <div class="setting-row"><div><div class="t1">백업 파일 불러오기</div><div class="t2">현재 데이터를 백업 파일 내용으로 바꿔요.</div></div>
        <label class="btn tertiary sm" style="cursor:pointer">${icon('upload', 16)}불러오기<input type="file" accept="application/json,.json" data-change="import" class="sr-only"></label></div>
      <div class="setting-row"><div><div class="t1">자료 팩</div><div class="t2">${getPack() ? `자료 ${getPack().docs.length}권 · 면접 질문 ${getPack().questions.length}개` : '아직 불러오지 않았어요'}</div></div>${packFromFolder() ? '<span class="muted" style="font-size:13px">private 폴더에서 자동으로 읽어요</span>' : getPack() ? '<button class="btn ghost sm danger" data-act="removePack">지우기</button>' : importButton('tertiary sm')}</div>
      <div class="setting-row"><div><div class="t1">화면 테마</div><div class="t2">현재: ${themeLabel()}</div></div><button class="btn tertiary sm" data-act="theme">바꾸기</button></div>
      <div class="setting-row"><div><div class="t1">메뉴에서 뺀 화면</div><div class="t2 hidden-links"><a href="#/exp">경험 뱅크</a><a href="#/apps">지원 현황</a><a href="#/interview">면접 트레이너</a><a href="#/study">전공 학습</a></div></div></div>
      <div class="setting-row"><div><div class="t1">초기화</div><div class="t2">첨부 파일까지 모두 지우고 처음 상태로 돌려요. 내 PC에서는 private 폴더의 프로젝트를 다시 가져와요.</div></div><button class="btn ghost sm danger ${resetArmed ? 'armed' : ''}" data-act="reset">${resetArmed ? '한 번 더 누르면 초기화' : '초기화'}</button></div>
    </div>
  </section>
  <section class="card mt-16">
    <div class="card-title"><h2>공개 사이트</h2></div>
    <div class="setting-row"><div><div class="t1">배포본 만들기</div><div class="t2" id="build-msg">${building || '프로젝트, 블로그(초안 포함), 이력, 자료실을 public 폴더에 담아요. 내용을 고친 뒤에는 다시 만들어 주세요. semicon-command-center 폴더를 골라 주세요.'}</div></div><button class="btn primary sm" data-act="build" ${building ? 'disabled' : ''}>만들기</button></div>
    <div class="setting-row"><label for="skip-risky"><div class="t1">전자책과 겹치는 글 빼기</div><div class="t2">켜면 겹치는 문장이 10% 이상인 연재 글을 배포본에 담지 않아요.</div></label><input type="checkbox" id="skip-risky" data-change="skipRisky" ${skipRisky ? 'checked' : ''}></div>
    <div class="setting-row"><div><div class="t1">방문자 화면 미리 보기</div><div class="t2">마지막으로 만든 배포본을 보여 줘요. 수정 버튼과 설정은 나오지 않아요.</div></div><a class="btn tertiary sm" href="?public=1#/home" target="_blank">미리 보기</a></div>
  </section>
  <section class="card mt-16">
    <div class="card-title"><h2>데이터는 어디에 저장되나요?</h2></div>
    <p class="muted" style="font-size:14px;line-height:1.8">
      입력한 내용은 첨부 파일까지 이 브라우저 안에 저장돼요. ‘배포본 만들기’로 담아 GitHub에 올린 내용만 공개돼요.<br>
      그래서 다른 기기나 브라우저에서는 보이지 않고, 브라우저 데이터를 지우면 함께 사라져요. 일주일에 한 번 백업 파일을 내려받아 두세요.
      ${store.saveOk ? '' : '<br><b class="c-red">지금 이 브라우저에서는 저장이 막혀 있어요. 시크릿 모드라면 일반 창에서 열어 주세요.</b>'}
    </p>
  </section>`;
}

export const actions = {
  ...packActions,
  skipRisky: (el) => { skipRisky = el.checked; },
  build: async () => {
    if (!window.showDirectoryPicker) { toast('Chrome이나 Edge에서 열어 주세요'); return; }
    let out;
    try { out = await folderOut(await window.showDirectoryPicker({ mode: 'readwrite' })); } catch (e) { if (e.name !== 'AbortError') toast('semicon-command-center 폴더를 골라 주세요'); return; }
    const say = (t) => { building = t; const el = document.getElementById('build-msg'); if (el) el.textContent = t; };
    say('담는 중이에요');
    window.dispatchEvent(new Event('scc:render'));
    let msg;
    try {
      const r = await buildSite(out, { skipRisky, onProgress: (a, b) => say(`블로그 이미지를 담는 중이에요 (${a}/${b})`) });
      msg = `프로젝트 ${r.projects}개, 글 ${r.posts}편, 자료 ${r.files}개를 담았어요`;
    } catch (e) { console.warn(e); msg = '배포본을 만들지 못했어요. 다시 시도해 주세요'; }
    building = '';
    window.dispatchEvent(new Event('scc:render'));
    toast(msg);
  },
  editProfile: () => {
    const p = store.state.profile;
    openForm({
      title: '프로필 수정',
      values: p,
      fields: [
        { name: 'name', label: '이름', required: true, half: true },
        { name: 'school', label: '학교', half: true },
        { name: 'headline', label: '첫 화면 문장', type: 'textarea', rows: 2, hint: '줄을 바꾸면 화면에서도 바뀌어요. 비워 두면 이름이 크게 보여요.' },
        { name: 'major', label: '전공', half: true },
        { name: 'double', label: '복수전공 · 부전공', half: true },
        { name: 'targets', label: '목표 회사', type: 'tags', placeholder: '삼성전자 DS, SK하이닉스' },
        { name: 'goal', label: '목표 직무', placeholder: '공정기술 · 양산기술' },
      ],
      onSubmit: (v) => { store.update((s) => { Object.assign(s.profile, v); }); toast('프로필을 저장했어요'); },
    });
  },
  export: async () => {
    let blobs;
    try { blobs = await exportBlobs(); } catch { toast('첨부 파일을 읽지 못해 백업을 만들지 않았어요'); return; }
    const blob = new Blob([JSON.stringify({ ...store.state, blobs })], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `command-center-backup-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('백업 파일을 내려받았어요');
  },
  import: (el) => {
    const file = el.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const { blobs, ...data } = JSON.parse(reader.result);
        if (!Array.isArray(data.subjects) || !data.profile) throw new Error('형식 오류');
        await importBlobs(blobs);
        store.replace(data);
        toast('백업을 불러왔어요');
      } catch {
        toast('백업을 불러오지 못했어요. 파일을 확인해 주세요');
      }
      el.value = '';
    };
    reader.readAsText(file);
  },
  theme: () => {
    const root = document.documentElement;
    const order = [undefined, 'light', 'dark'];
    const next = order[(order.indexOf(root.dataset.theme) + 1) % order.length];
    if (next) root.dataset.theme = next; else delete root.dataset.theme;
    try { next ? localStorage.setItem('scc-theme', next) : localStorage.removeItem('scc-theme'); } catch {}
    toast(`테마: ${themeLabel()}`);
    window.dispatchEvent(new Event('scc:render'));
  },
  reset: () => {
    if (!resetArmed) {
      resetArmed = true;
      window.dispatchEvent(new Event('scc:render'));
      setTimeout(() => { resetArmed = false; if (location.hash === '#/settings') window.dispatchEvent(new Event('scc:render')); }, 3000);
      return;
    }
    resetArmed = false;
    clearBlobs().catch(() => {});
    store.reset();
    toast('초기화했어요');
  },
};
