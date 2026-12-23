export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const uid = () =>
  (globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);

const pad = (n) => String(n).padStart(2, '0');
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toISO(new Date());

export function parseISO(s) {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function dday(s) {
  if (!s) return null;
  return Math.round((parseISO(s) - parseISO(today())) / 86400000);
}

export function ddayLabel(n) {
  if (n === null || n === undefined) return '';
  if (n === 0) return 'D-Day';
  return n > 0 ? `D-${n}` : `D+${-n}`;
}

export function ddayTone(n) {
  if (n === null) return '';
  if (n < 0) return '';
  if (n <= 3) return 'red';
  if (n <= 7) return 'orange';
  return 'blue';
}

export const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

export function fmtDate(s) {
  if (!s) return '';
  const d = parseISO(s);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEK[d.getDay()]})`;
}

export function startOfWeek(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

export function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

export function fmtMin(m) {
  m = Math.round(m || 0);
  const h = Math.floor(m / 60), r = m % 60;
  if (!h) return `${r}분`;
  return r ? `${h}시간 ${r}분` : `${h}시간`;
}

export function minutesByDate(sessions) {
  const map = {};
  for (const s of sessions) map[s.date] = (map[s.date] || 0) + (Number(s.minutes) || 0);
  return map;
}

export function weekMinutes(sessions, ref = new Date()) {
  const start = toISO(startOfWeek(ref));
  const end = toISO(addDays(startOfWeek(ref), 6));
  return sessions.filter((s) => s.date >= start && s.date <= end).reduce((a, s) => a + (Number(s.minutes) || 0), 0);
}

export function subjectProgress(subject) {
  const ch = subject.chapters || [];
  if (!ch.length) return { pct: 0, done: 0, mid: 0, todo: 0, total: 0 };
  const done = ch.filter((c) => c.level === 2).length;
  const mid = ch.filter((c) => c.level === 1).length;
  return { pct: Math.round(((done * 2 + mid) / (ch.length * 2)) * 100), done, mid, todo: ch.length - done - mid, total: ch.length };
}
