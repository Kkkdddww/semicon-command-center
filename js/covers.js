// 프로젝트 커버 그래픽. 프로젝트의 cover 값에 따라 직접 그립니다.
import { esc } from './util.js';

export const COVERS = [['auto', '자동 패턴'], ['layers', '다층 박막'], ['graph', '그래프 · 네트워크'], ['ranks', '계급 계단']];

const seedOf = (s) => [...(s || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

// 다층 박막: 중심 원기둥을 겹겹이 감싼 층. bits의 1과 0이 서로 다른 물질입니다.
function layers(bits) {
  const list = (/^[01]{2,24}$/.test(bits || '') ? bits : '101010101010').split('');
  const cx = 500, cy = 640, r0 = 170, step = 330 / list.length;
  const arc = (r) => `M${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx + r} ${cy}`;
  return `<svg viewBox="0 0 1000 760" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <defs>
      <linearGradient id="cv-a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1b3fae"/><stop offset=".35" stop-color="#3f8cff"/><stop offset=".55" stop-color="#a9dcff"/><stop offset=".78" stop-color="#5a6bff"/><stop offset="1" stop-color="#2a1f80"/></linearGradient>
      <linearGradient id="cv-b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a4f5c"/><stop offset=".42" stop-color="#f3f6fb"/><stop offset=".62" stop-color="#aeb6c6"/><stop offset="1" stop-color="#3a3f4b"/></linearGradient>
      <radialGradient id="cv-c" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#dff1ff"/><stop offset=".5" stop-color="#3b7df0"/><stop offset="1" stop-color="#0a1a44"/></radialGradient>
      <radialGradient id="cv-g" cx=".5" cy=".84" r=".62"><stop offset="0" stop-color="#2f6fff" stop-opacity=".55"/><stop offset="1" stop-color="#2f6fff" stop-opacity="0"/></radialGradient>
      <linearGradient id="cv-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2742"/><stop offset="1" stop-color="#050609"/></linearGradient>
    </defs>
    <rect width="1000" height="760" fill="url(#cv-g)"/>
    ${[0, 1, 2, 3].map((i) => `<path class="cv-wave" style="animation-delay:${-i * 1.5}s" d="${arc(520)}" fill="none" stroke="#7db4ff" stroke-width="2"/>`).join('')}
    ${list.map((b, i) => `<path class="cv-layer" style="animation-delay:${i * 60}ms" d="${arc(r0 + step * (i + .5))}" fill="none" stroke="url(#cv-${b === '1' ? 'a' : 'b'})" stroke-width="${step - 3.5}"/>`).join('')}
    <path d="M${cx - r0 + 4} ${cy}A${r0 - 4} ${r0 - 4} 0 0 1 ${cx + r0 - 4} ${cy}Z" fill="url(#cv-c)"/>
    <rect y="${cy + 4}" width="1000" height="116" fill="url(#cv-s)"/><rect y="${cy + 3}" width="1000" height="1.5" fill="#8fb8ff" opacity=".6"/>
  </svg>`;
}

// 네 색 정점과 서로 겹치지 않는 두 고리
function graph() {
  const n = [[500, 96, '#ff5a4d'], [832, 380, '#2f7dff'], [500, 664, '#f4f6f8'], [168, 380, '#17c98f']];
  const edge = (a, b, k) => {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    return `M${a[0]} ${a[1]}Q${500 + (mx - 500) * k} ${380 + (my - 380) * k} ${b[0]} ${b[1]}`;
  };
  const ring = (k, cls, col) => n.map((p, i) => {
    const d = edge(p, n[(i + 1) % 4], k);
    return `<path d="${d}" fill="none" stroke="${col}" stroke-width="5" opacity=".34"/><path class="cv-pulse ${cls}" pathLength="100" style="animation-delay:${i * .7}s" d="${d}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round"/>`;
  }).join('');
  return `<svg viewBox="0 0 1000 760" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs><radialGradient id="cv-q" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#6a5cff" stop-opacity=".5"/><stop offset="1" stop-color="#6a5cff" stop-opacity="0"/></radialGradient>
    ${n.map((p, i) => `<radialGradient id="cv-n${i}"><stop offset="0" stop-color="${p[2]}" stop-opacity=".6"/><stop offset="1" stop-color="${p[2]}" stop-opacity="0"/></radialGradient>`).join('')}</defs>
    <rect width="1000" height="760" fill="url(#cv-q)"/>
    ${ring(1.62, 'a', '#8fb4ff')}${ring(.42, 'b', '#c79bff')}
    ${n.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="92" fill="url(#cv-n${i})"/><rect x="${p[0] - 36}" y="${p[1] - 36}" width="72" height="72" rx="16" fill="${p[2]}"/>`).join('')}
  </svg>`;
}

// 소위에서 장성까지 올라가는 계단
function ranks() {
  const gem = (x, y) => `<path d="M${x} ${y - 30}L${x + 15} ${y}L${x} ${y + 30}L${x - 15} ${y}Z" fill="url(#cv-m)"/><path d="M${x} ${y - 30}L${x + 15} ${y}L${x} ${y + 30}Z" fill="#000" opacity=".22"/>`;
  const star = (x, y, n, r, k, fill) => `<path d="M${Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI * i / n - Math.PI / 2, q = i % 2 ? r * k : r; return `${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; }).join('L')}Z" fill="${fill}"/>`;
  const marks = [
    (x, y) => gem(x, y),
    (x, y) => gem(x - 36, y) + gem(x, y) + gem(x + 36, y),
    (x, y) => star(x, y, 8, 38, .5, 'url(#cv-m)'),
    (x, y) => star(x, y, 5, 46, .4, 'url(#cv-y)'),
  ];
  return `<svg viewBox="0 0 1000 760" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="cv-m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#8f9bb0"/></linearGradient>
      <linearGradient id="cv-y" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6ffb8"/><stop offset="1" stop-color="#b7d84a"/></linearGradient>
      <linearGradient id="cv-k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f7a3e"/><stop offset="1" stop-color="#1c2613" stop-opacity=".2"/></linearGradient>
      <radialGradient id="cv-h" cx=".58" cy=".5" r=".5"><stop offset="0" stop-color="#8fb84a" stop-opacity=".42"/><stop offset="1" stop-color="#8fb84a" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1000" height="760" fill="url(#cv-h)"/>
    ${marks.map((m, i) => { const x = 130 + i * 205, y = 470 - i * 110; return `<g class="cv-layer" style="animation-delay:${i * 140}ms"><rect x="${x}" y="${y}" width="190" height="${700 - y}" rx="22" fill="url(#cv-k)"/><rect x="${x + 1}" y="${y + 1}" width="188" height="${698 - y}" rx="21" fill="none" stroke="${i === 3 ? '#d3f06a' : '#a8c47c'}" stroke-opacity="${i === 3 ? .9 : .3}" stroke-width="2"/>${m(x + 95, y + 88)}</g>`; }).join('')}
  </svg>`;
}

// 이름에서 만든 다이 패턴
function auto(title) {
  let x = seedOf(title);
  const rnd = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
  const hue = 200 + rnd() * 70;
  let cells = '';
  for (let j = 0; j < 11; j++) for (let i = 0; i < 14; i++) {
    const d = Math.hypot(i - 6.5, (j - 5) * 1.15) / 7;
    if (d > 1.02) continue;
    const v = rnd();
    cells += `<rect x="${60 + i * 63}" y="${40 + j * 62}" width="57" height="56" rx="5" fill="hsl(${hue + v * 50} 85% ${v > .8 ? 68 : 20 + v * 30}%)" opacity="${(1.05 - d * .75).toFixed(2)}"/>`;
  }
  return `<svg viewBox="0 0 1000 760" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${cells}</svg>`;
}

export function cover(p) {
  if (p.cover?.startsWith('file:')) return `<img alt="" data-file="${esc(p.cover.slice(5))}">`;
  if (p.cover === 'layers') return layers(p.coverData);
  if (p.cover === 'graph') return graph();
  if (p.cover === 'ranks') return ranks();
  return auto(p.title);
}
