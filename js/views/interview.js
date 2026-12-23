import { store } from '../store.js';
import { esc, uid } from '../util.js';
import { icon, openForm, toast, rerender } from '../ui.js';
import { getPack, packActions, packEmpty } from '../pack.js';

const RATES = [['1', '부족'], ['2', '보통'], ['3', '자신 있음']];
const STEP = 30;
const MINE = '내 질문';

let cat = '전체';
let currentId = null;
let showGuide = false;
let query = '';
let limit = STEP;
let seconds = 60;
let left = 60;
let ticking = null;

const questions = () => [
  ...store.state.customQuestions.map((q) => ({ ...q, cat: MINE, custom: true })),
  ...(getPack()?.questions || []),
];
const inCat = (list) => (cat === '전체' ? list : list.filter((q) => q.cat === cat));
const answerOf = (id) => store.state.answers[id] || {};
const isDone = (id) => !!answerOf(id).text?.trim();

function setAnswer(id, patch, quiet) {
  const run = (s) => { s.answers[id] = { ...s.answers[id], ...patch, updatedAt: new Date().toISOString() }; };
  if (quiet) store.quiet(run); else store.update(run);
}

function stop() { clearInterval(ticking); ticking = null; }

const clock = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;

// 답변을 쓰는 중에도 화면을 다시 그리지 않도록 타이머 부분만 바꿉니다.
function paintTimer() {
  const t = document.getElementById('timer');
  if (!t) { stop(); return; }
  t.textContent = clock(left);
  t.classList.toggle('c-red', left <= 10);
  document.getElementById('timer-bar').style.width = `${(left / seconds) * 100}%`;
  document.getElementById('timer-btn').textContent = ticking ? '멈추기' : left === 0 ? '다시 재기' : left < seconds ? '이어서' : '시작';
}

function select(id) {
  stop();
  currentId = id;
  left = seconds;
  showGuide = false;
  rerender();
}

// 홈의 웨이퍼에서 질문을 바로 열 때 씁니다.
export function openQuestion(id) {
  stop();
  cat = '전체';
  currentId = id;
  left = seconds;
  showGuide = false;
}

function pickRandom() {
  const pool = inCat(questions()).filter((q) => q.id !== currentId);
  const fresh = pool.filter((q) => !isDone(q.id));
  const from = fresh.length ? fresh : pool;
  if (from.length) select(from[Math.floor(Math.random() * from.length)].id);
}

function listHtml() {
  const q = query.toLowerCase();
  const list = inCat(questions()).filter((x) => !q || x.q.toLowerCase().includes(q));
  if (!list.length) return '<p class="empty">조건에 맞는 질문이 없어요.</p>';
  return `<div class="list">${list.slice(0, limit).map((x) => `
    <button class="qrow ${x.id === currentId ? 'on' : ''}" data-act="pick" data-id="${esc(x.id)}">
      <span class="dot ${isDone(x.id) ? 'done' : ''}" title="${isDone(x.id) ? '답변 있음' : '답변 없음'}"></span>
      <span class="grow">${esc(x.q)}</span><span class="muted qcat">${esc(x.cat)}</span>
    </button>`).join('')}</div>
    ${list.length > limit ? `<button class="btn tertiary sm mt-8" data-act="more">더 보기 (${list.length - limit}개 남음)</button>` : ''}`;
}

export function render(s) {
  const all = questions();
  const cats = ['전체', ...new Set(all.map((q) => q.cat))];
  if (!cats.includes(cat)) cat = '전체';
  if (!all.some((q) => q.id === currentId)) currentId = inCat(all)[0]?.id || null;
  const cur = all.find((q) => q.id === currentId);
  const a = cur ? answerOf(cur.id) : {};
  const done = all.filter((q) => isDone(q.id)).length;
  const weak = all.filter((q) => answerOf(q.id).rate === '1').length;
  const guides = cur ? getPack()?.guides?.[cur.cat] || [] : [];
  const hasGuide = !!(cur?.guide || guides.length);

  return `
  <header class="page-head">
    <div><h1>면접 트레이너</h1><p class="sub">무작위 질문에 시간을 재며 답하고, 경험 카드와 연결해요.</p></div>
    <div class="head-actions">
      <button class="btn tertiary" data-act="addQ">${icon('plus', 18)}내 질문</button>
      ${all.length ? '<button class="btn primary" data-act="random">랜덤 질문</button>' : ''}
    </div>
  </header>
  ${getPack() ? '' : `<div style="margin-bottom:16px">${packEmpty()}</div>`}
  ${cur ? `
  <div class="chips" style="margin-bottom:16px" role="group" aria-label="질문 분류">
    ${cats.map((c) => `<button class="chip ${c === cat ? 'on' : ''}" aria-pressed="${c === cat}" data-act="cat" data-v="${esc(c)}">${esc(c.replace(/^(직무|인성) · /, ''))}<span class="cnt">${c === '전체' ? all.length : all.filter((q) => q.cat === c).length}</span></button>`).join('')}
  </div>
  <section class="grid-21">
    <div class="card">
      <div class="card-title"><span class="pill blue">${esc(cur.cat)}</span>
        ${cur.custom ? `<button class="icon-btn" data-act="editQ" aria-label="내 질문 수정">${icon('edit', 18)}</button>` : `<span class="muted" style="font-size:13px">${esc(cur.src || '')}</span>`}</div>
      <h2 class="question">${esc(cur.q)}</h2>
      ${hasGuide ? `<button class="btn ghost sm" data-act="guide" aria-expanded="${showGuide}" style="margin-left:-12px">${showGuide ? '가이드 숨기기' : '가이드 보기'}</button>` : ''}
      ${showGuide && hasGuide ? `<div class="guide">${[cur.guide, ...guides].filter(Boolean).map((g) => `<p>${esc(g)}</p>`).join('')}</div>` : ''}
      <label class="flabel" for="answer">내 답변 <span class="muted" style="font-weight:400">· 자동 저장 · <span id="answer-len">${(a.text || '').length}</span>자</span></label>
      <textarea id="answer" class="answer" rows="8" data-input="answer" placeholder="결론 → 근거가 되는 경험 → 직무와의 연결 순서로 적어 보세요.">${esc(a.text)}</textarea>
      <label class="flabel" for="answer-exp">연결한 경험 카드</label>
      <select id="answer-exp" class="input" data-change="exp">
        <option value="">${s.experiences.length ? '선택 안 함' : '아직 경험 카드가 없어요'}</option>
        ${s.experiences.map((e) => `<option value="${e.id}" ${e.id === a.expId ? 'selected' : ''}>${esc(e.title)}</option>`).join('')}
      </select>
      <p class="flabel">스스로 평가</p>
      <div class="chips" role="group" aria-label="스스로 평가">${RATES.map(([v, l]) => `<button class="chip ${a.rate === v ? 'on' : ''}" aria-pressed="${a.rate === v}" data-act="rate" data-v="${v}">${l}</button>`).join('')}</div>
    </div>
    <div class="stack" style="align-content:start">
      <div class="card">
        <div class="card-title"><h2>타이머</h2></div>
        <div id="timer" class="timer ${left <= 10 ? 'c-red' : ''}" role="timer">${clock(left)}</div>
        <div class="bar"><i id="timer-bar" style="width:${(left / seconds) * 100}%"></i></div>
        <div class="chips mt-16" role="group" aria-label="답변 시간">${[30, 60, 90].map((n) => `<button class="chip ${n === seconds ? 'on' : ''}" aria-pressed="${n === seconds}" data-act="secs" data-v="${n}">${n}초</button>`).join('')}</div>
        <button class="btn primary mt-16" style="width:100%" id="timer-btn" data-act="toggle">${ticking ? '멈추기' : left === 0 ? '다시 재기' : left < seconds ? '이어서' : '시작'}</button>
      </div>
      <div class="kpi"><div class="label">답변 준비</div><div class="value">${done}<small>/ ${all.length}</small></div><div class="foot">다시 볼 질문 ${weak}개</div></div>
    </div>
  </section>
  <section class="card mt-16">
    <div class="toolbar"><h2 style="font-size:17px">질문 목록</h2>
      <label class="search in-card">${icon('search', 18)}<span class="sr-only">질문 검색</span><input type="search" placeholder="질문 검색" value="${esc(query)}" data-input="search"></label></div>
    <div id="q-list">${listHtml()}</div>
  </section>` : ''}`;
}

function questionForm(q) {
  openForm({
    title: q ? '내 질문 수정' : '내 질문 추가',
    values: q || {},
    fields: [
      { name: 'q', label: '질문', required: true, placeholder: '왜 양산기술 직무에 지원했나요?' },
      { name: 'guide', label: '답변 가이드', type: 'textarea', placeholder: '꼭 넣을 키워드나 방향' },
    ],
    onSubmit: (v) => {
      const id = q?.id || uid();
      store.update((s) => {
        if (q) Object.assign(s.customQuestions.find((x) => x.id === q.id), v);
        else s.customQuestions.push({ id, ...v });
      });
      if (!q) { cat = '전체'; select(id); }
      toast('저장했어요');
    },
    onDelete: q ? () => {
      store.update((s) => { s.customQuestions = s.customQuestions.filter((x) => x.id !== q.id); delete s.answers[q.id]; });
      toast('삭제했어요');
    } : null,
  });
}

const paintList = () => { document.getElementById('q-list').innerHTML = listHtml(); };

export const actions = {
  ...packActions,
  addQ: () => questionForm(),
  editQ: () => questionForm(store.state.customQuestions.find((q) => q.id === currentId)),
  random: pickRandom,
  cat: (el) => { cat = el.dataset.v; limit = STEP; select(inCat(questions())[0]?.id || null); },
  pick: (el) => { select(el.dataset.id); window.scrollTo({ top: 0, behavior: 'smooth' }); },
  more: () => { limit += STEP; paintList(); },
  guide: () => { showGuide = !showGuide; rerender(); },
  rate: (el) => setAnswer(currentId, { rate: el.dataset.v }),
  exp: (el) => setAnswer(currentId, { expId: el.value }, true),
  answer: (el) => {
    setAnswer(currentId, { text: el.value }, true);
    document.getElementById('answer-len').textContent = el.value.length;
  },
  search: (el) => { query = el.value.trim(); limit = STEP; paintList(); },
  secs: (el) => { stop(); seconds = left = Number(el.dataset.v); rerender(); },
  toggle: () => {
    if (ticking) stop();
    else {
      if (left === 0) left = seconds;
      const end = Date.now() + left * 1000;
      ticking = setInterval(() => {
        left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        if (left === 0) { stop(); toast('시간이 다 됐어요'); }
        paintTimer();
      }, 250);
    }
    paintTimer();
  },
};
