import { seed } from './seed.js';
import { VISITOR } from './mode.js';

const KEY = 'semicon-command-center:v1';
const subs = new Set();

function migrate(s) {
  const base = seed();
  if (!s || typeof s !== 'object') return base;
  for (const k of Object.keys(base)) if (s[k] === undefined) s[k] = base[k];
  s.profile = { ...base.profile, ...s.profile };
  return s;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch (e) {
    console.warn('저장된 데이터를 읽지 못했습니다.', e);
  }
  return seed();
}

// 방문자 화면은 이 브라우저의 저장소를 읽지도 쓰지도 않습니다.
let state = VISITOR ? seed() : load();
let saveOk = true;

function save() {
  if (VISITOR) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    saveOk = true;
  } catch (e) {
    saveOk = false;
    console.warn('저장에 실패했습니다.', e);
  }
}

function emit() { subs.forEach((f) => f(state)); }

export const store = {
  get state() { return state; },
  get saveOk() { return saveOk; },
  update(fn) {
    fn(state);
    state.updatedAt = new Date().toISOString();
    save();
    emit();
  },
  // 화면을 다시 그리지 않고 저장만 합니다(글을 쓰는 중 자동 저장용).
  quiet(fn) {
    fn(state);
    state.updatedAt = new Date().toISOString();
    save();
  },
  replace(next) {
    state = migrate(next);
    save();
    emit();
  },
  reset() {
    state = seed();
    save();
    emit();
  },
  subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
};

try { if (!VISITOR && !localStorage.getItem(KEY)) save(); } catch { saveOk = false; }

// 다른 탭에서 바꾼 내용을 바로 반영해 서로 덮어쓰지 않게 합니다.
window.addEventListener('storage', (e) => {
  if (VISITOR || e.key !== KEY || !e.newValue) return;
  try { state = migrate(JSON.parse(e.newValue)); emit(); } catch { /* 잘못된 값은 무시합니다 */ }
});
