import { esc } from './util.js';

const P = {
  home: '<path d="M5 12H3l9-9 9 9h-2"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/><path d="M9 21v-6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 13a20 20 0 0 0 18 0"/>',
  cards: '<rect x="3" y="5" width="12" height="16" rx="2"/><path d="M15 7.5l3.4 1a2 2 0 0 1 1.3 2.5L17 20"/><path d="M7 10h4M7 14h3"/>',
  book: '<path d="M3 19a9 9 0 0 1 9 0 9 9 0 0 1 9 0"/><path d="M3 6a9 9 0 0 1 9 0 9 9 0 0 1 9 0"/><path d="M3 6v13M12 6v13M21 6v13"/>',
  flask: '<path d="M9 3h6M10 9h4"/><path d="M10 3v6l-4 11a.7.7 0 0 0 .5 1h11a.7.7 0 0 0 .5-1l-4-11V3"/>',
  settings: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/>',
  edit: '<path d="M4 20h4L18.5 9.5a2.8 2.8 0 0 0-4-4L4 16v4"/><path d="M13.5 6.5l4 4"/>',
  chevR: '<path d="M9 6l6 6-6 6"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  calendar: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M16 3v4M8 3v4M4 11h16"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="M21 21l-6-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
  download: '<path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2M7 11l5 5 5-5M12 4v12"/>',
  upload: '<path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2M7 9l5-5 5 5M12 4v12"/>',
  link: '<path d="M9 15l6-6M11 6l.5-.5a5 5 0 0 1 7 7l-.5.5M13 18l-.4.5a5 5 0 0 1-7-7l.5-.5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  star: '<path d="M12 17.75l-6.17 3.24 1.18-6.87-5-4.86 6.9-1 3.09-6.26 3.09 6.26 6.9 1-5 4.86 1.18 6.87z"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 2v4M14 2v4M10 18v4M14 18v4M2 10h4M2 14h4M18 10h4M18 14h4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  note: '<path d="M5 4h11l3 3v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M8 10h8M8 14h8M8 18h5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/>',
  folder: '<path d="M4 5h5l3 3h8a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a1 1 0 0 1 1-1z"/>',
  sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
};

export function icon(name, size = 20, extra = '') {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${P[name] || ''}</svg>`;
}

export function toast(msg) {
  const root = document.getElementById('toast-root');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .3s'; el.style.opacity = '0'; }, 1800);
  setTimeout(() => el.remove(), 2200);
}

export const go = (route) => { location.hash = '#/' + route; };
export const rerender = () => window.dispatchEvent(new Event('scc:render'));

let lastFocus = null;

export function closeModal() {
  const root = document.getElementById('modal-root');
  root.innerHTML = '';
  document.removeEventListener('keydown', onKey);
  document.body.style.overflow = '';
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
}

function onKey(e) { if (e.key === 'Escape') closeModal(); }

function fieldHtml(f, values) {
  const v = values[f.name] ?? f.default ?? '';
  const id = 'f-' + f.name;
  let input;
  switch (f.type) {
    case 'textarea':
      input = `<textarea id="${id}" name="${f.name}" rows="${f.rows || 3}" placeholder="${esc(f.placeholder || '')}">${esc(v)}</textarea>`;
      break;
    case 'select':
      input = `<select id="${id}" name="${f.name}">${f.options.map((o) => {
        const [val, lab] = Array.isArray(o) ? o : [o, o];
        return `<option value="${esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(lab)}</option>`;
      }).join('')}</select>`;
      break;
    case 'chips': {
      const arr = Array.isArray(v) ? v : [];
      input = `<div class="chips" data-chips="${f.name}" role="group" aria-label="${esc(f.label)}">${f.options.map((o) =>
        `<button type="button" class="chip ${arr.includes(o) ? 'on' : ''}" aria-pressed="${arr.includes(o)}" data-chip="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
      break;
    }
    case 'tags':
      input = `<input id="${id}" name="${f.name}" type="text" value="${esc(Array.isArray(v) ? v.join(', ') : v)}" placeholder="${esc(f.placeholder || '쉼표로 구분해 입력')}" autocomplete="off">`;
      break;
    default:
      input = `<input id="${id}" name="${f.name}" type="${f.type || 'text'}" value="${esc(v)}" placeholder="${esc(f.placeholder || '')}" autocomplete="off" ${f.type === 'number' ? 'inputmode="numeric" min="0" step="1"' : ''}>`;
  }
  return `<div class="field ${f.half ? 'half' : ''}" data-field="${f.name}">
    <label for="${id}">${esc(f.label)}${f.required ? ' <span class="req">*</span>' : ''}</label>
    ${f.hint ? `<p class="hint">${esc(f.hint)}</p>` : ''}
    ${input}
    <p class="err" data-err="${f.name}"></p>
  </div>`;
}

/**
 * 범용 입력 시트. onSubmit(values)가 false를 돌려주면 닫지 않습니다.
 */
export function openForm({ title, desc, fields, values = {}, submitLabel = '저장', onSubmit, onDelete, deleteLabel = '삭제' }) {
  lastFocus = document.activeElement;
  const root = document.getElementById('modal-root');
  root.innerHTML = `<div class="overlay">
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div class="sheet-head"><h2 id="sheet-title">${esc(title)}</h2><button type="button" class="icon-btn" data-close aria-label="닫기">${icon('x')}</button></div>
      ${desc ? `<p class="sheet-desc">${esc(desc)}</p>` : ''}
      <form class="sheet-body" novalidate>
        <div class="fields">${fields.map((f) => fieldHtml(f, values)).join('')}</div>
        <div class="sheet-foot">
          ${onDelete ? `<button type="button" class="btn ghost danger" data-del>${esc(deleteLabel)}</button>` : ''}
          <span class="sp"></span>
          <button type="button" class="btn tertiary" data-close>취소</button>
          <button type="submit" class="btn primary">${esc(submitLabel)}</button>
        </div>
      </form>
    </div>
  </div>`;
  document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', onKey);

  const overlay = root.querySelector('.overlay');
  const form = root.querySelector('form');

  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) closeModal(); });
  overlay.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) { closeModal(); return; }
    const chip = e.target.closest('[data-chip]');
    if (chip) {
      chip.classList.toggle('on');
      chip.setAttribute('aria-pressed', chip.classList.contains('on'));
      return;
    }
    const del = e.target.closest('[data-del]');
    if (del) {
      if (!del.classList.contains('armed')) {
        del.classList.add('armed');
        del.textContent = '한 번 더 누르면 삭제';
        setTimeout(() => { if (del.isConnected) { del.classList.remove('armed'); del.textContent = deleteLabel; } }, 3000);
        return;
      }
      onDelete();
      closeModal();
    }
  });
  form.addEventListener('input', (e) => {
    const field = e.target.closest('.field');
    if (field) { field.classList.remove('invalid'); field.querySelector('.err').textContent = ''; }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const out = {};
    let firstBad = null;
    for (const f of fields) {
      let val;
      if (f.type === 'chips') {
        val = [...form.querySelectorAll(`[data-chips="${f.name}"] .chip.on`)].map((c) => c.dataset.chip);
      } else {
        const raw = form.elements[f.name]?.value ?? '';
        if (f.type === 'tags') val = raw.split(',').map((t) => t.trim()).filter(Boolean);
        else if (f.type === 'number') val = raw === '' ? '' : Number(raw);
        else val = raw.trim();
      }
      let err = '';
      if (f.required && (val === '' || (Array.isArray(val) && !val.length))) err = `${f.label}을(를) 입력해 주세요.`;
      else if (f.type === 'number' && val !== '' && (!Number.isFinite(val) || val < (f.min ?? 0))) err = `${f.min ?? 0} 이상의 숫자를 입력해 주세요.`;
      else if (f.validate) err = f.validate(val) || '';
      const fieldEl = form.querySelector(`[data-field="${f.name}"]`);
      fieldEl.classList.toggle('invalid', !!err);
      fieldEl.querySelector('.err').textContent = err;
      if (err && !firstBad) firstBad = fieldEl.querySelector('input, select, textarea, button');
      out[f.name] = val;
    }
    if (firstBad) { firstBad.focus(); return; }
    if (onSubmit(out) !== false) closeModal();
  });

  const first = form.querySelector('input, select, textarea');
  if (first && window.matchMedia('(min-width: 921px)').matches) setTimeout(() => first.focus(), 30);
}
