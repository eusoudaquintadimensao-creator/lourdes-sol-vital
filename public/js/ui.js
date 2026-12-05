// Helpers de DOM sem innerHTML com dados externos (tudo via textContent / createElement).
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'vars') for (const [n, x] of Object.entries(v)) el.style.setProperty(n, x);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
const NS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs, ...kids) { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v); for (const c of kids.flat()) if (c) el.append(c.nodeType ? c : document.createTextNode(String(c))); return el; }
export function limpar(el) { while (el.firstChild) el.firstChild.remove(); return el; }
let tt;
export function toast(msg, ms = 2600, onclick) {
  const el = document.getElementById('toast'); el.textContent = msg; el.hidden = false; el.onclick = onclick || null;
  clearTimeout(tt); tt = setTimeout(() => { el.hidden = true; }, ms);
}
export function anel(v, big) {
  const c = v >= 70 ? 'var(--ok)' : v >= 45 ? 'var(--sun)' : v >= 20 ? 'var(--clay)' : 'var(--bad)';
  return h('span', { class: 'anel' + (big ? ' big' : ''), vars: { '--v': Math.max(3, v), '--c': c }, role: 'img', 'aria-label': String(v) + '/100' }, h('span', null, v == null ? '—' : String(v)));
}
export function fmt(x, lang) { if (x == null) return '—'; const n = Math.abs(x) >= 100 ? Math.round(x) : Math.round(x * 10) / 10; return n.toLocaleString(lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'pt-BR'); }
export function embaralhar(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function confete() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = h('canvas', { class: 'confete', 'aria-hidden': 'true' }); document.body.append(c);
  const x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const GA = Math.PI * (3 - Math.sqrt(5)); // ângulo áureo
  const ps = Array.from({ length: 144 }, (_, i) => ({ a: i * GA, r: 0, v: 2 + (i % 13) / 3, c: ['#f4c77d', '#e0a04a', '#9db58a', '#d27650', '#f3eee6'][i % 5] }));
  let f = 0; (function anda() {
    x.clearRect(0, 0, c.width, c.height);
    for (const p of ps) { p.r += p.v; const px = c.width / 2 + Math.cos(p.a + f / 40) * p.r, py = c.height / 2.4 + Math.sin(p.a + f / 40) * p.r + f * 1.4; x.fillStyle = p.c; x.globalAlpha = Math.max(0, 1 - f / 90); x.beginPath(); x.arc(px, py, 3, 0, 7); x.fill(); }
    if (++f < 90) requestAnimationFrame(anda); else c.remove();
  })();
}
// espiral áurea (retângulos de Fibonacci) e filotaxia
export function espiral() {
  const PHI = (1 + Math.sqrt(5)) / 2, W = 323.6, H = 200;
  const svg = s('svg', { class: 'spiral', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Espiral áurea φ = 1,618' });
  const defs = s('defs', {}, s('linearGradient', { id: 'ouro', x1: '0', y1: '0', x2: '1', y2: '1' }, s('stop', { offset: '0', 'stop-color': '#9db58a' }), s('stop', { offset: '.5', 'stop-color': '#f4c77d' }), s('stop', { offset: '1', 'stop-color': '#d27650' })),
    s('radialGradient', { id: 'solg', cx: '.4', cy: '.35' }, s('stop', { offset: '0', 'stop-color': '#fff6dc' }), s('stop', { offset: '.55', 'stop-color': '#f4c77d' }), s('stop', { offset: '1', 'stop-color': '#c46a45', 'stop-opacity': '.9' })));
  svg.append(defs);
  let x = 0, y = 0, w = W, hh = H, d = '', dir = 0; const sq = [];
  for (let i = 0; i < 9; i++) {
    let side, cx, cy, sx, sy, ex, ey;
    if (dir === 0) { side = hh; sq.push([x, y, side]); sx = x; sy = y + side; ex = x + side; ey = y; cx = x + side; cy = y + side; x += side; w -= side; }
    else if (dir === 1) { side = w; sq.push([x, y, side]); sx = x; sy = y; ex = x + side; ey = y + side; cx = x; cy = y + side; y += side; hh -= side; }
    else if (dir === 2) { side = hh; sq.push([x + w - side, y, side]); sx = x + w; sy = y; ex = x + w - side; ey = y + side; cx = x + w - side; cy = y; w -= side; }
    else { side = w; sq.push([x, y + hh - side, side]); sx = x + w; sy = y + hh; ex = x; ey = y + hh - side; cx = x + w; cy = y + hh - side; hh -= side; }
    d += (i === 0 ? `M${sx} ${sy}` : '') + ` A${side} ${side} 0 0 1 ${ex} ${ey}`;
    dir = (dir + 1) % 4; if (side < 2) break;
  }
  for (const [a, b, c] of sq) svg.append(s('rect', { class: 'sq', x: a, y: b, width: c, height: c }));
  svg.append(s('path', { class: 'arc', d }));
  const last = sq[sq.length - 1]; svg.append(s('circle', { class: 'sol', cx: last[0] + last[2] / 2, cy: last[1] + last[2] / 2, r: 15 }));
  svg.append(s('text', { x: W - 8, y: H - 8, 'text-anchor': 'end', fill: '#b3a899', 'font-size': '10', 'font-family': 'Fraunces, serif' }, 'φ = ' + PHI.toFixed(3)));
  return svg;
}
export function orbe(sm) {
  const GA = Math.PI * (3 - Math.sqrt(5)), N = sm ? 89 : 233, R = 48;
  const svg = s('svg', { viewBox: '-50 -50 100 100', 'aria-hidden': 'true' });
  svg.append(s('defs', {}, s('radialGradient', { id: sm ? 'og2' : 'og1' }, s('stop', { offset: '0', 'stop-color': '#f4c77d', 'stop-opacity': '.35' }), s('stop', { offset: '1', 'stop-color': '#110f0c', 'stop-opacity': '0' }))));
  svg.append(s('circle', { r: 50, fill: `url(#${sm ? 'og2' : 'og1'})` }));
  for (let i = 1; i <= N; i++) { const r = R * Math.sqrt(i / N), a = i * GA; svg.append(s('circle', { class: 'dot', cx: (r * Math.cos(a)).toFixed(2), cy: (r * Math.sin(a)).toFixed(2), r: (0.5 + 1.6 * (1 - i / N) + (sm ? .6 : 0)).toFixed(2), opacity: (0.35 + 0.65 * (1 - i / N)).toFixed(2) })); }
  return h('div', { class: 'orb' + (sm ? ' sm' : '') }, svg);
}
// append() nativo transforma null em "null"; aqui ignoramos null/false (blocos condicionais).
const _ap = Element.prototype.append;
Element.prototype.append = function (...k) { return _ap.apply(this, k.filter((x) => x != null && x !== false)); };
