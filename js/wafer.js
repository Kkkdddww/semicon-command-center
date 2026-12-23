// 홈의 웨이퍼: 다이 한 칸이 기록 하나입니다. 아직 비어 있는 칸은 꺼진 실리콘으로 보입니다.
// 화면이 다시 그려져도 WebGL을 새로 만들지 않도록 캔버스 하나를 계속 옮겨 씁니다.

const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec2 uCenter; uniform float uScale; uniform mat3 uRot;
uniform float uTime, uIntro, uN; uniform vec2 uHover; uniform sampler2D uDies;
out vec4 o;
const float D = 4.0, G = 0.95;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 bump(vec3 x){ return max(vec3(0.), 1. - x * x); }
// 회절 격자의 여러 차수를 더해 실리콘 웨이퍼 특유의 무지갯빛을 만듭니다.
vec3 grating(float u){
  u = abs(u); vec3 c = vec3(0.);
  for (int m = 1; m < 6; m++) {
    float y = u / float(m);
    c += bump(3.6 * (y - vec3(.74, .54, .38))) / float(m);
  }
  return c;
}
float box(vec2 p, vec2 a, vec2 b, float w){
  vec2 s = smoothstep(a - w, a + w, p) * (1. - smoothstep(b - w, b + w, p));
  return s.x * s.y;
}

void main(){
  vec2 uv = (gl_FragCoord.xy - uCenter) / uScale;
  vec3 ro = vec3(0., 0., D), rd = normalize(vec3(uv, -D));
  vec3 N = uRot[2];
  float t = -dot(ro, N) / dot(rd, N);
  vec3 P = ro + rd * t;
  vec2 p = (transpose(uRot) * P).xy;
  float r = length(p), aa = fwidth(r);

  vec3 bg = vec3(.020, .024, .034);
  bg += vec3(.05, .13, .32) * exp(-3.2 * max(0., r - .96)) * .55;

  float disc = 1. - smoothstep(1. - aa, 1. + aa, r);
  disc *= smoothstep(.022 - aa, .022 + aa, length(p - vec2(0., -1.)));

  mat3 inv = transpose(uRot);
  vec3 lp = vec3(1.5 * cos(uTime * .13 + .6), 1.7 + .5 * sin(uTime * .17), 1.9);
  vec3 L = normalize(inv * (lp - P)), V = normalize(inv * (ro - P));
  vec3 H = L + V;

  vec2 g = (p / G * .5 + .5) * uN, id = floor(g), f = fract(g);
  float w = max(fwidth(g.x), fwidth(g.y));
  float inGrid = step(r, G);
  vec4 die = texelFetch(uDies, ivec2(clamp(id, vec2(0.), vec2(uN - 1.))), 0);
  float valid = step(.1, die.g) * inGrid;

  // 다이 안의 회로 블록
  float street = box(f, vec2(.045), vec2(.955), w * .7);
  float b1 = box(f, vec2(.12, .50), vec2(.56, .88), w);
  float b2 = box(f, vec2(.63, .50), vec2(.88, .88), w);
  float b3 = box(f, vec2(.12, .12), vec2(.36, .42), w);
  float b4 = box(f, vec2(.43, .12), vec2(.88, .42), w);
  float blocks = b1 + b2 + b3 + b4;
  float k = 1. + b1 * .10 + b2 * .24 - b3 * .12 + b4 * .05;

  vec3 rain = grating(H.x * 2.1 * k) * exp(-2.4 * H.y * H.y) + grating(H.y * 2.1 * k) * exp(-2.4 * H.x * H.x);
  float spec = pow(max(0., normalize(H).z), 60.);
  float detail = mix(.55, 1., blocks);
  vec3 si = vec3(.030, .036, .050);
  vec3 col = si + rain * .24 * detail * mix(.35, 1., street) * mix(.45, 1., valid) + vec3(.75, .85, 1.) * spec * .30;
  col = mix(si * .5 + rain * .05, col, mix(1., street, inGrid));

  // 켜진 다이: 중심에서 바깥으로 번지며 켜집니다.
  float on = smoothstep(0., .18, uIntro * 1.4 - r);
  float lit = die.r * on * valid;
  vec3 blue = vec3(.11, .42, 1.);
  float full = smoothstep(.7, 1., die.r);
  vec3 em = mix(blue * .62, mix(vec3(.24, .54, 1.), mix(vec3(.50, .74, 1.), vec3(.93, .97, 1.), clamp(b1 + b4 * .55 + hash(id + 3.) * .25, 0., 1.)), blocks), full);
  float breathe = .92 + .08 * sin(uTime * 1.3 + hash(id) * 6.28);
  col = mix(col, em * mix(.80, 1.05, blocks) * breathe * (.72 + .5 * exp(-.55 * dot(p - lp.xy * .5, p - lp.xy * .5))) + rain * .10, step(.05, lit) * on * street * mix(.75, .96, full));
  // 옆 칸으로 스미는 빛
  col += blue * texture(uDies, g / uN).r * .34 * on * inGrid;

  float hov = step(distance(id, uHover), .1) * valid;
  float ring = street - box(f, vec2(.10), vec2(.90), w);
  col += hov * (vec3(.10) * street + vec3(.9) * max(0., ring));

  float rim = smoothstep(.975, .992, r) * (1. - smoothstep(.992, 1., r));
  col += rim * vec3(.55, .68, .9) * (.25 + 1.2 * pow(max(0., dot(normalize(p), normalize(lp.xy))), 3.));

  vec3 c = mix(bg, col, disc);
  c += (hash(gl_FragCoord.xy) - .5) / 255.;
  o = vec4(c, 1.);
}`;

const G = 0.95;
const D = 4;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

let canvas, gl, loc, tex, tip;
let n = 1;
let cells = new Map();
let handlers = {};
let host = null;
let raf = 0;
let visible = true;
let start = 0;
let hover = null;
let mouse = [0, 0];
let ease = [0, 0];
let geo = { cx: 0, cy: 0, scale: 1, h: 1 };
let rot = null;

function init() {
  canvas = document.createElement('canvas');
  canvas.className = 'wafer-canvas';
  canvas.setAttribute('role', 'img');
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return false;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(sh)); gl = null; return false; }
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  loc = Object.fromEntries(['uCenter', 'uScale', 'uRot', 'uTime', 'uIntro', 'uN', 'uHover'].map((u) => [u, gl.getUniformLocation(prog, u)]));
  tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  start = performance.now();

  canvas.addEventListener('pointermove', (e) => {
    const b = canvas.getBoundingClientRect();
    if (e.pointerType === 'mouse') mouse = [(e.clientX - b.left) / b.width - 0.5, (e.clientY - b.top) / b.height - 0.5];
    setHover(pick(e.clientX - b.left, e.clientY - b.top), e.clientX - b.left, e.clientY - b.top);
  });
  canvas.addEventListener('pointerleave', () => { mouse = [0, 0]; setHover(null); });
  canvas.addEventListener('click', (e) => {
    const b = canvas.getBoundingClientRect();
    const c = pick(e.clientX - b.left, e.clientY - b.top);
    if (c) handlers.onPick?.(c.item);
  });
  new ResizeObserver(() => { resize(); draw(); }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; loop(); }).observe(canvas);
  document.addEventListener('visibilitychange', loop);
  return true;
}

// 항목 수가 들어갈 만큼만 촘촘한 격자를 고르고, 중심에서 가까운 칸부터 채웁니다.
function layout(items, min) {
  let spots = [];
  for (n = 5; n < 60; n++) {
    spots = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const far = Math.hypot(Math.max(Math.abs(x / n - 0.5), Math.abs((x + 1) / n - 0.5)), Math.max(Math.abs(y / n - 0.5), Math.abs((y + 1) / n - 0.5)));
      if (far <= 0.5) spots.push({ x, y, d: Math.hypot((x + 0.5) / n - 0.5, (y + 0.5) / n - 0.5), a: Math.atan2(y + 0.5 - n / 2, x + 0.5 - n / 2) });
    }
    if (spots.length >= Math.max(items.length, min)) break;
  }
  spots.sort((p, q) => Math.round((p.d - q.d) * n * 2) || p.a - q.a);
  const data = new Uint8Array(n * n * 4);
  cells = new Map();
  spots.forEach((s, i) => {
    const o = (s.y * n + s.x) * 4;
    data[o + 1] = 255;
    data[o] = items[i] ? [0, 110, 255][items[i].level] : 0;
    data[o + 3] = 255;
    if (items[i]) cells.set(`${s.x},${s.y}`, { x: s.x, y: s.y, item: items[i] });
  });
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
}

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(devicePixelRatio || 1, 1.75);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  geo = w < 760
    ? { cx: w * 0.5, cy: Math.min(w * 0.5, h * 0.27), scale: Math.min(w * 0.52, h * 0.27), h, dpr }
    : { cx: w - Math.min(w * 0.32, h * 0.47), cy: h * 0.40, scale: Math.min(w * 0.31, h * 0.42), h, dpr };
}

function matrix(ax, ay, az) {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(ax), Math.sin(ax), Math.cos(ay), Math.sin(ay), Math.cos(az), Math.sin(az)];
  // 열 우선: Rx · Ry · Rz
  return [
    cy * cz, sx * sy * cz + cx * sz, -cx * sy * cz + sx * sz,
    -cy * sz, -sx * sy * sz + cx * cz, cx * sy * sz + sx * cz,
    sy, -sx * cy, cx * cy,
  ];
}

function pick(px, py) {
  if (!rot) return null;
  const u = (px - geo.cx) / geo.scale, v = -(py - geo.cy) / geo.scale;
  const den = u * rot[6] + v * rot[7] - D * rot[8];
  const t = -(D * rot[8]) / den;
  const P = [u * t, v * t, D - D * t];
  const x = P[0] * rot[0] + P[1] * rot[1] + P[2] * rot[2];
  const y = P[0] * rot[3] + P[1] * rot[4] + P[2] * rot[5];
  return cells.get(`${Math.floor((x / G * 0.5 + 0.5) * n)},${Math.floor((y / G * 0.5 + 0.5) * n)}`) || null;
}

function setHover(c, x, y) {
  hover = c;
  canvas.style.cursor = c ? 'pointer' : '';
  if (tip) {
    tip.hidden = !c;
    if (c) {
      tip.innerHTML = '<b></b><span></span>';
      tip.firstChild.textContent = c.item.title;
      tip.lastChild.textContent = `${c.item.group} · ${c.item.status}`;
      const half = tip.offsetWidth / 2 + 8;
      tip.style.left = `${Math.max(half, Math.min(canvas.clientWidth - half, x))}px`;
      tip.style.top = `${y}px`;
    }
  }
  if (reduced.matches) draw();
}

function draw() {
  if (!gl || !canvas.isConnected || !canvas.width) return;
  const still = reduced.matches;
  const t = still ? 6 : (performance.now() - start) / 1000;
  ease = ease.map((v, i) => v + ((still ? 0 : mouse[i]) - v) * 0.06);
  const sc = still ? 0 : Math.min(1, scrollY / geo.h);
  rot = matrix(-0.62 + ease[1] * 0.35 - sc * 0.5 + (still ? 0 : Math.sin(t * 0.21) * 0.03), 0.30 + ease[0] * 0.45 + (still ? 0 : Math.sin(t * 0.16) * 0.05), 0.20 + sc * 0.25);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(loc.uCenter, geo.cx * geo.dpr, (geo.h - geo.cy) * geo.dpr);
  gl.uniform1f(loc.uScale, geo.scale * geo.dpr);
  gl.uniformMatrix3fv(loc.uRot, false, rot);
  gl.uniform1f(loc.uTime, t);
  gl.uniform1f(loc.uIntro, still ? 2 : Math.min(2, t / 1.4));
  gl.uniform1f(loc.uN, n);
  gl.uniform2f(loc.uHover, hover ? hover.x : -9, hover ? hover.y : -9);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

function loop() {
  cancelAnimationFrame(raf);
  if (!gl || !canvas.isConnected || !visible || document.hidden) return;
  draw();
  if (!reduced.matches) raf = requestAnimationFrame(loop);
}

export function mountWafer(el, items, label, h, min = 0) {
  if (!canvas && !init()) canvas = canvas || document.createElement('canvas');
  if (!gl) { el.classList.add('no-gl'); return; }
  host = el;
  handlers = h;
  tip = host.querySelector('.wafer-tip');
  hover = null;
  canvas.setAttribute('aria-label', label);
  host.prepend(canvas);
  layout(items, min);
  resize();
  loop();
}
