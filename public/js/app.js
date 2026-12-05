// Lourdes Sol Vital — app principal (sem framework, CSP rígida: nada inline).
import { S, t, setLang, lang, LANGS } from './i18n.js';
import { h, s, limpar, toast, anel, fmt, espiral, orbe } from './ui.js';
import { indexar, buscar, beneficios, cuidados } from './nucleo.js';
import { voz } from './voz.js';
import { DICAS, DICAS_TXT } from './dicas.js';

export const D = { foods: [], byId: new Map(), base: null, conteudo: null, narr: null };
export const st = {
  get grupo() { return localStorage.getItem('sv.grupo') || ''; }, set grupo(v) { localStorage.setItem('sv.grupo', v); },
};
const ICON = {
  inicio: 'M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  banco: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zm0 0v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6',
  lousa: 'M3 4h18v12H3zM8 20l4-4 4 4M7 9l2 2 4-4',
  aurora: 'M12 2a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  rotulo: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  sobre: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5v.5',
};
const VIEWS = ['inicio', 'banco', 'lousa', 'aurora', 'rotulo', 'sobre'];
const loaded = {};
let atual = 'inicio';

async function carregar() {
  const [f, c, n] = await Promise.all(['/data/alimentos.json', '/data/conteudo.json', '/data/narracao.json'].map((u) => fetch(u).then((r) => r.json())));
  D.foods = f; D.conteudo = c; D.narr = n; D.base = indexar(f); f.forEach((a) => D.byId.set(a.id, a));
}
function nav() {
  const el = limpar(document.getElementById('nav'));
  for (const v of VIEWS) {
    el.append(h('a', { href: '#' + v, 'aria-current': v === atual ? 'page' : null, title: t('navLong.' + v) },
      s('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, s('path', { d: ICON[v] })), h('span', null, t('nav.' + v))));
  }
}
function textos() { document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); }); document.querySelectorAll('.langs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang()))); }
const RENDER = {};
export function registrar(nome, fn) { RENDER[nome] = fn; }
async function rota() {
  const [v, ...resto] = (location.hash.slice(1) || 'inicio').split('/');
  const view = VIEWS.includes(v) ? v : 'inicio';
  if (view !== atual) voz.parar();
  atual = view;
  VIEWS.forEach((x) => { document.getElementById('v-' + x).hidden = x !== view; });
  nav();
  if (!loaded[view] || loaded[view] !== lang()) {
    if (view === 'lousa' && !RENDER.lousa) await import('./jogos.js');
    if (view === 'aurora' && !RENDER.aurora) await import('./chat.js');
    RENDER[view](document.getElementById('v-' + view), resto); loaded[view] = lang();
  } else if (RENDER[view + ':rota']) RENDER[view + ':rota'](resto);
  document.title = (view === 'inicio' ? '' : t('navLong.' + view) + ' · ') + 'Lourdes Sol Vital';
  if (resto[0] && view === 'banco') abrirAlimento(resto[0]);
}
export function redesenhar() { for (const k in loaded) delete loaded[k]; textos(); rota(); }

/* ---------- Início ---------- */
function hoje() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function marcas() { try { return JSON.parse(localStorage.getItem('sv.marcas') || '{}'); } catch { return {}; } }
function sequencia(m) { let n = 0; const d = new Date(); for (;;) { const k = d.toISOString().slice(0, 10); const dd = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); const v = m[dd]; if (v && v.every(Boolean) && v.length === 4) { n++; d.setDate(d.getDate() - 1); } else break; void k; } return n; }
function mini(a) {
  return h('button', { class: 'mini', type: 'button', onclick: () => abrirAlimento(a.id) }, anel(a.s), h('span', null, a.n, h('span', { class: 'd' }, a.nota ? t('notas')[a.nota].split('.')[0] + '.' : (beneficios(a, S[lang()], 1)[0] || cuidados(a, S[lang()])[0] || t('nova')[a.nova]))));
}
registrar('inicio', (el) => {
  limpar(el);
  const L = S[lang()], m = marcas(), hj = m[hoje()] || [false, false, false, false];
  const leg = h('p', { class: 'legenda-voz', 'aria-live': 'polite' });
  const orb = orbe();
  const bt = h('button', { class: 'btn sun', type: 'button', id: 'ouvir', onclick: async () => { if (bt.dataset.on) { voz.parar(); return; } await voz.tocar('intro', { forcar: true }); } }, t('ouvir'));
  const off = voz.on((e) => { if (atual !== 'inicio') return; if (e.tipo === 'fim') { orb.classList.remove('fala'); bt.textContent = t('ouvir'); delete bt.dataset.on; leg.textContent = ''; } else { orb.classList.add('fala'); bt.textContent = t('parar'); bt.dataset.on = '1'; leg.textContent = e.texto || ''; } });
  void off;
  const semana = h('div', { class: 'semana', 'aria-hidden': 'true' });
  const pintaSemana = () => { limpar(semana); const mm = marcas(); for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); const v = mm[k]; semana.append(h('i', { class: v && v.every(Boolean) && v.length === 4 ? 'ok' : '' })); } };
  const seq = h('p', { class: 'muted', 'aria-live': 'polite' });
  const pintaSeq = () => { const n = sequencia(marcas()); seq.textContent = n ? L.sequencia(n) : ''; pintaSemana(); };
  const lista = h('ul', { class: 'marcas' }, L.marcas.map((txt, i) => h('li', null, h('label', null, h('input', { type: 'checkbox', checked: hj[i] || null, onchange: (ev) => { const mm = marcas(); const v = mm[hoje()] || [false, false, false, false]; v[i] = ev.target.checked; mm[hoje()] = v; localStorage.setItem('sv.marcas', JSON.stringify(mm)); pintaSeq(); if (v.every(Boolean)) { import('./ui.js').then((u) => u.confete()); } } }), h('span', null, txt)))));
  pintaSeq();
  const prato = s('svg', { class: 'prato', viewBox: '-50 -50 100 100', role: 'img', 'aria-label': L.pH + ', ' + L.pP + ', ' + L.pG });
  prato.append(s('circle', { r: 49, fill: '#2a241c', stroke: '#3a332a' }), s('path', { class: 'h', d: 'M0 0 L0 -44 A44 44 0 0 0 0 44 Z' }), s('path', { class: 'p', d: 'M0 0 L0 -44 A44 44 0 0 1 44 0 Z' }), s('path', { class: 'g', d: 'M0 0 L44 0 A44 44 0 0 1 0 44 Z' }),
    s('text', { x: -22, y: 2, 'text-anchor': 'middle' }, '½'), s('text', { x: 18, y: -14, 'text-anchor': 'middle' }, '¼'), s('text', { x: 18, y: 20, 'text-anchor': 'middle' }, '¼'));
  const pick = (nomes) => nomes.map((n) => D.foods.find((a) => a.n === n)).filter(Boolean);
  const protege = pick(['Água', 'Brócolis, cozido', 'Lentilha, cozida', 'Espinafre, Nova Zelândia, refogado', 'Sardinha, assada', 'Feijão, preto, cozido']);
  const prejud = pick(['Energético, com açúcar', 'Margarina, com óleo hidrogenado, com sal (65% de lipídeos)', 'Refrigerante, tipo cola', 'Biscoito, doce, recheado com chocolate', 'Macarrão, instantâneo', 'Óleo de fritura reutilizado']);
  const di = DICAS[Math.floor(Date.now() / 864e5) % DICAS.length];
  const dTxt = lang() === 'pt' ? D.narr.pt[di] : DICAS_TXT[lang()][di];
  el.append(
    h('div', { class: 'hero' },
      h('div', null, h('p', { class: 'kicker' }, t('heroKicker')), h('h1', { id: 'h-inicio' }, t('heroTitle')), h('p', { class: 'lead' }, t('heroText')),
        h('div', { class: 'row' }, bt, h('a', { class: 'btn', href: '#lousa' }, t('jogar')), h('a', { class: 'btn ghost', href: '#banco' }, t('abrirBanco')))),
      h('div', null, espiral(), orb, leg)),
    h('div', { class: 'grid-phi' },
      h('div', { class: 'card' }, h('p', { class: 'kicker' }, t('hojeT')), h('p', { class: 'muted' }, t('hojeS')), lista, h('div', { class: 'row' }, semana, seq)),
      h('div', { class: 'card' }, h('h2', null, t('pratoT')), prato, h('ul', { class: 'legenda' }, h('li', { class: 'h' }, L.pH), h('li', { class: 'p' }, L.pP), h('li', { class: 'g' }, L.pG)), h('p', { class: 'muted' }, t('pratoS')))),
    h('div', { class: 'grid-3' }, L.fatos.map(([n, txt]) => h('div', { class: 'card fato' }, h('b', null, n), h('p', null, txt)))),
    h('div', { class: 'grid-phi rev' },
      h('div', { class: 'card' }, h('h3', null, t('dicaDia')), h('p', null, dTxt), h('button', { class: 'btn small', type: 'button', onclick: () => (lang() === 'pt' ? voz.tocar(di, { forcar: true }) : voz.falar(dTxt)) }, '▶ ' + t('ouvir'))),
      h('div', { class: 'card' }, h('h3', null, t('ideias')), h('div', { class: 'grid-auto' }, L.ideiasL.map(([a, b]) => h('div', null, h('b', null, a), h('p', { class: 'muted' }, b)))))),
    h('div', { class: 'grid-phi' },
      h('div', { class: 'card' }, h('h3', null, t('protege')), h('div', { class: 'mini-lista' }, protege.map(mini))),
      h('div', { class: 'card' }, h('h3', null, t('prejudica')), h('div', { class: 'mini-lista' }, prejud.map(mini)))),
    h('p', { class: 'emerg' }, t('emerg')),
    h('footer', { class: 'aviso' }, t('aviso')));
});

/* ---------- Banco ---------- */
const ORDEM = ['s', 'dietaryFiber', 'protein', 'potassium', 'iron', 'calcium', 'vitaminC', 'sodiumAsc', 'n'];
const VD = { protein: 50, dietaryFiber: 25, rae: 800, vitaminC: 100, calcium: 1000, iron: 14, potassium: 3500, magnesium: 420, zinc: 11, saturated: 20, sodium: 2000, folateDFE: 400, vitaminK: 120, b12: 2.4, phosphorus: 700, carbohydrates: 300, lipids: 55, kcal: 2000 };
const UN = { kcal: 'kcal', protein: 'g', carbohydrates: 'g', dietaryFiber: 'g', lipids: 'g', saturated: 'g', sodium: 'mg', potassium: 'mg', calcium: 'mg', iron: 'mg', magnesium: 'mg', vitaminC: 'mg', rae: 'µg', zinc: 'mg', phosphorus: 'mg', sugars: 'g', folateDFE: 'µg', vitaminK: 'µg', b12: 'µg', cholesterol: 'mg' };
const MAU = new Set(['saturated', 'sodium', 'sugars', 'cholesterol']);
const cmp = [];
registrar('banco', (el) => {
  limpar(el);
  const L = S[lang()];
  let filtro = { q: '', c: '', nova: 0, ord: 's', n: 40 };
  const q = h('input', { type: 'search', id: 'busca', placeholder: t('buscar'), 'aria-label': t('buscar'), autocomplete: 'off' });
  const cat = h('select', { 'aria-label': t('todos') }, h('option', { value: '' }, t('todos')), Object.entries(L.cat).map(([k, v]) => h('option', { value: k }, v)));
  const grp = h('select', { 'aria-label': t('meuGrupo') }, h('option', { value: '' }, t('meuGrupo') + ': ' + t('nenhumGrupo')), Object.entries(L.grupoN).map(([k, v]) => h('option', { value: k, selected: st.grupo === k || null }, t('meuGrupo') + ': ' + v)));
  const ord = h('select', { 'aria-label': t('ordenar') }, ORDEM.map((k) => h('option', { value: k }, t('ordenar') + ': ' + L.ordem[k])));
  const novas = h('div', { class: 'row', role: 'group', 'aria-label': 'NOVA' }, [1, 2, 3, 4].map((n) => h('button', { type: 'button', class: 'chip n' + n, 'aria-pressed': 'false', onclick: (e) => { filtro.nova = filtro.nova === n ? 0 : n; novas.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', 'false')); if (filtro.nova) e.currentTarget.setAttribute('aria-pressed', 'true'); filtro.n = 40; pinta(); } }, 'NOVA ' + n + ' · ' + L.novaCurta[n])));
  const info = h('p', { class: 'muted', 'aria-live': 'polite' });
  const lista = h('div', { class: 'lista', id: 'lista-banco' });
  const mais = h('button', { class: 'btn', type: 'button', onclick: () => { filtro.n += 60; pinta(); } }, t('maisR'));
  const GI = ['diabetes', 'pressao', 'avc', 'jovem', 'rim', 'gestante'];
  function pinta() {
    let r = filtro.q ? buscar(D.foods, filtro.q) : D.foods.slice();
    if (filtro.c) r = r.filter((a) => String(a.c) === filtro.c);
    if (filtro.nova) r = r.filter((a) => a.nova === filtro.nova);
    if (!filtro.q || filtro.ord !== 's') {
      const o = filtro.ord;
      if (o === 'n') r.sort((a, b) => a.n.localeCompare(b.n, 'pt'));
      else if (o === 'sodiumAsc') r = r.filter((a) => a.v.sodium != null).sort((a, b) => a.v.sodium - b.v.sodium);
      else if (o === 's') r.sort((a, b) => b.s - a.s);
      else r = r.filter((a) => a.v[o] != null).sort((a, b) => b.v[o] - a.v[o]);
    }
    const g = st.grupo, gi = GI.indexOf(g);
    info.textContent = L.resultados(r.length, D.foods.length);
    limpar(lista);
    if (!r.length) lista.append(h('p', null, t('nada')));
    for (const a of r.slice(0, filtro.n)) {
      const gs = gi >= 0 ? a.g[gi] : null;
      const sub = [L.cat[a.c], 'NOVA ' + a.nova];
      if (filtro.ord !== 's' && filtro.ord !== 'n') { const k = filtro.ord === 'sodiumAsc' ? 'sodium' : filtro.ord; sub.push(L.nut[k] + ' ' + fmt(a.v[k], lang()) + ' ' + UN[k]); }
      else { const b = beneficios(a, L, 1)[0]; if (b) sub.push(b.split(' (')[0]); }
      lista.append(h('button', { class: 'item', type: 'button', 'data-id': a.id, onclick: () => abrirAlimento(a.id) }, anel(a.s),
        h('span', null, h('span', { class: 'nm' }, a.n), h('span', { class: 'sub' }, sub.join(' · '))),
        gs === '+' ? h('span', { class: 'chip n1', title: L.gSim }, '✓ ' + L.gSim) : gs === '−' ? h('span', { class: 'chip n4', title: L.gNao }, '! ' + L.gNao) : h('span', { class: 'chip n' + a.nova }, L.novaCurta[a.nova])));
    }
    mais.hidden = r.length <= filtro.n;
  }
  let tm; q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { filtro.q = q.value; filtro.n = 40; pinta(); }, 120); });
  cat.addEventListener('change', () => { filtro.c = cat.value; filtro.n = 40; pinta(); });
  grp.addEventListener('change', () => { st.grupo = grp.value; pinta(); });
  ord.addEventListener('change', () => { filtro.ord = ord.value; filtro.n = 40; pinta(); });
  el.append(h('h1', null, t('navLong.banco')), h('p', { class: 'muted' }, L.bancoS(D.foods.length, D.foods.filter((a) => a.f === 'TACO').length, D.foods.filter((a) => a.f === 'USDA').length)),
    h('div', { class: 'filtros' }, q, cat, grp, ord), novas, info, lista, h('div', { class: 'row' }, mais), h('footer', { class: 'aviso' }, t('aviso')));
  pinta();
});
function barra(k, v, L, liq) {
  const vd = VD[k]; const p = vd ? Math.round(100 * v / vd) : null;
  return h('div', { class: 'barra' + (MAU.has(k) ? ' mau' : '') }, h('span', null, L.nut[k][0].toUpperCase() + L.nut[k].slice(1)),
    h('span', { class: 'tr', 'aria-hidden': 'true' }, h('i', { vars: { '--w': Math.min(100, p ?? 0) } })),
    h('b', null, fmt(v, lang()) + ' ' + UN[k] + (p != null ? ` · ${p}%` : '')));
  void liq;
}
export function abrirAlimento(id) {
  const a = D.byId.get(id); if (!a) return;
  const L = S[lang()], dlg = document.getElementById('dlg'), c = limpar(document.getElementById('dlg-c'));
  const liq = a.c === 8 || /suco|leite, de|bebida|água/i.test(a.n);
  const ks = ['kcal', 'protein', 'carbohydrates', 'dietaryFiber', 'sugars', 'lipids', 'saturated', 'sodium', 'potassium', 'calcium', 'iron', 'magnesium', 'phosphorus', 'zinc', 'vitaminC', 'rae', 'folateDFE', 'vitaminK', 'b12', 'cholesterol'].filter((k) => a.v[k] != null);
  const GI = ['diabetes', 'pressao', 'avc', 'jovem', 'rim', 'gestante'];
  const fonte = a.f === 'TACO' ? h('p', { class: 'muted' }, `${t('fonte')}: TACO 4ª ed. (NEPA/Unicamp), item ${a.id.slice(1)} · ${liq ? L.por100ml : L.por100}`)
    : a.f === 'USDA' ? h('p', { class: 'muted' }, `${t('fonte')}: USDA FoodData Central, `, h('a', { href: `https://fdc.nal.usda.gov/food-details/${a.fdc}/nutrients`, target: '_blank', rel: 'noopener' }, `FDC ${a.fdc} — ${a.en}`), ` · ${L.por100}`)
    : h('p', { class: 'muted' }, t('foraFormula'));
  const bens = beneficios(a, L, 8), cz = (a.k || []).map((k) => L.cz[k]).filter(Boolean);
  c.append(
    h('header', null, anel(a.s, true), h('div', null, h('h2', { id: 'dlg-t' }, a.n), h('div', { class: 'row' }, h('span', { class: 'chip n' + a.nova, title: L.nova[a.nova] }, 'NOVA ' + a.nova + ' · ' + L.novaCurta[a.nova]), h('span', { class: 'chip' }, L.cat[a.c]))),
      h('button', { class: 'icon-btn fecha', type: 'button', 'aria-label': t('fechar'), onclick: () => dlg.close() }, '✕')),
    a.nota ? h('p', null, L.notas[a.nota]) : null,
    a.nova === 4 ? h('p', { class: 'feedback no' }, t('ultraAviso')) : null,
    bens.length ? h('div', null, h('h3', null, a.nova === 4 ? t('presentes') : t('serve')), h('ul', { class: 'bul' }, bens.map((b) => h('li', null, b)))) : null,
    cz.length ? h('div', null, h('h3', null, t('cuid')), h('ul', { class: 'bul' }, cz.map((b) => h('li', null, b)))) : null,
    a.tr && a.tr.length ? h('div', null, h('h3', null, t('trocas')), h('div', { class: 'mini-lista' }, a.tr.map((x) => D.byId.get(x)).filter(Boolean).map((b) => h('button', { class: 'mini', type: 'button', onclick: () => abrirAlimento(b.id) }, anel(b.s), h('span', null, b.n))))) : null,
    h('h3', null, t('grupos')), h('div', { class: 'grp' }, GI.map((g, i) => { const x = a.g[i]; return h('span', { class: x === '+' ? 's' : x === '−' ? 'x' : 'z' }, L.grupoN[g], h('br'), x === '+' ? L.gSim : x === '−' ? L.gNao : L.gNeutro); })),
    ks.length ? h('div', null, h('h3', null, (liq ? L.por100ml : L.por100) + ' · ' + t('vd')), h('div', { class: 'barras' }, ks.map((k) => barra(k, a.v[k], L, liq)))) : null,
    a.sx && a.sx !== 'fora' ? h('details', null, h('summary', null, t('formula')), h('p', { class: 'formula' }, `0,5 × D ${a.sx.Q} + 0,5 × N ${a.sx.N} − 0,25 × L ${a.sx.L} + G ${a.sx.G} ≈ ${a.s}`), h('ul', { class: 'bul muted' }, L.formulaL.map((x) => h('li', null, x)))) : null,
    fonte,
    h('div', { class: 'row' }, h('a', { class: 'btn sun small', href: '#aurora', onclick: () => { sessionStorage.setItem('sv.perg', (lang() === 'en' ? 'What is ' + a.n + ' good for?' : lang() === 'es' ? '¿Para qué sirve ' + a.n + '?' : 'Para que serve ' + a.n + '?')); dlg.close(); } }, t('perguntar')),
      h('button', { class: 'btn small', type: 'button', onclick: () => { if (!cmp.includes(a.id)) { cmp.push(a.id); if (cmp.length > 2) cmp.shift(); } barraCmp(); dlg.close(); } }, t('comparar'))));
  if (!dlg.open) dlg.showModal();
  dlg.setAttribute('aria-labelledby', 'dlg-t');
}
function barraCmp() {
  const b = limpar(document.getElementById('cmpbar')); b.hidden = !cmp.length; if (!cmp.length) return;
  b.append(h('span', null, t('comparando') + ': ' + cmp.map((x) => D.byId.get(x).n.split(',')[0]).join(' × ')),
    cmp.length === 2 ? h('button', { class: 'btn sun small', type: 'button', onclick: comparar }, t('comparar')) : null,
    h('button', { class: 'btn small', type: 'button', onclick: () => { cmp.length = 0; barraCmp(); } }, t('limpar')));
}
function comparar() {
  const L = S[lang()], [a, b] = cmp.map((x) => D.byId.get(x)), dlg = document.getElementById('dlg'), c = limpar(document.getElementById('dlg-c'));
  const ks = ['kcal', 'protein', 'dietaryFiber', 'carbohydrates', 'sugars', 'lipids', 'saturated', 'sodium', 'potassium', 'calcium', 'iron', 'magnesium', 'vitaminC', 'rae', 'zinc'].filter((k) => a.v[k] != null || b.v[k] != null);
  const col = (x) => h('div', null, h('div', { class: 'row' }, anel(x.s), h('b', null, x.n)), h('p', null, h('span', { class: 'chip n' + x.nova }, 'NOVA ' + x.nova)), h('div', { class: 'barras' }, ks.filter((k) => x.v[k] != null).map((k) => barra(k, x.v[k], L))));
  c.append(h('header', null, h('h2', { id: 'dlg-t' }, t('comparando')), h('button', { class: 'icon-btn fecha', type: 'button', 'aria-label': t('fechar'), onclick: () => dlg.close() }, '✕')), h('div', { class: 'cmp' }, col(a), col(b)), h('p', { class: 'muted' }, L.por100));
  if (!dlg.open) dlg.showModal();
}

/* ---------- Detetive de rótulo ---------- */
export const LIM = { s: { acucar: 15, gord: 6, sodio: 600 }, l: { acucar: 7.5, gord: 3, sodio: 300 } }; // Anvisa RDC 429/2020 + IN 75/2020
export function lupas(tipo, ac, gs, na) { const l = LIM[tipo]; return { acucar: ac >= l.acucar, gord: gs >= l.gord, sodio: na >= l.sodio }; }
const MARCAS_UP = [
  ['xarope de glicose|xarope de milho|glucose syrup|corn syrup|jarabe de glucosa|jarabe de maiz|frutose|fructose|fructosa|acucar invertido|invert sugar|azucar invertido|dextrose|dextrosa|maltodextrina|maltodextrin|polidextrose|polydextrose', 'açúcares industriais'],
  ['hidrogenad|hydrogenated|interesterificad|interesterified|gordura vegetal|vegetable fat|grasa vegetal|shortening', 'gorduras industriais'],
  ['proteina isolada|protein isolate|proteina aislada|proteina hidrolisada|hydrolyzed protein|proteina hidrolizada|proteina texturizada|textured|soro de leite em po|whey|caseinato|caseinate', 'proteínas industriais'],
  ['amido modificado|modified starch|almidon modificado|fecula modificada', 'amido modificado'],
  ['aromatizante|aroma |aroma,|aroma idêntico|flavoring|flavouring|natural flavor|artificial flavor|saborizante|aromatizante', 'aromatizantes'],
  ['corante|caramelo iv|caramelo iii|color|colorante|tartrazina|tartrazine|amarelo crepusculo|sunset yellow|vermelho 40|red 40', 'corantes'],
  ['realcador de sabor|glutamato monossodico|monosodium glutamate|msg|flavor enhancer|realzador|potencializador de sabor|inosinato|guanilato', 'realçadores de sabor'],
  ['emulsificante|emulsifier|emulsionante|lecitina|lecithin|mono e digliceridos|polissorbato|polysorbate|estearoil', 'emulsificantes'],
  ['espessante|thickener|espesante|goma xantana|xanthan|carragena|carrageenan|carboximetilcelulose|carboxymethyl|goma guar|guar gum', 'espessantes'],
  ['edulcorante|adocante|sweetener|sucralose|sucralosa|aspartame|acessulfame|acesulfame|ciclamato|cyclamate|sacarina|saccharin|esteviosideo|steviol|glicosideos de esteviol', 'adoçantes'],
  ['estabilizante|stabilizer|estabilizador|antiespumante|antifoaming|glaceante|glazing', 'estabilizantes/outros cosméticos'],
];
const nrm = (x) => x.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
export function raioX(txt) { const n = ' ' + nrm(txt) + ' '; const achados = []; for (const [rx, nome] of MARCAS_UP) { const m = n.match(new RegExp(rx)); if (m) achados.push([nome, m[0].trim()]); } const primeiro = (txt.split(/[,;:.]/)[0] || '').trim(); return { achados, primeiro }; }
registrar('rotulo', (el) => {
  limpar(el); const L = S[lang()];
  const tipo = h('select', { 'aria-label': t('tipo') }, h('option', { value: 's' }, t('solido')), h('option', { value: 'l' }, t('liquido')));
  const inp = (lab, id, ph) => h('label', { class: 'campo' }, lab, h('input', { type: 'number', id, min: '0', step: 'any', inputmode: 'decimal', placeholder: ph }));
  const form = h('div', { class: 'grid-auto' }, h('label', { class: 'campo' }, t('tipo'), tipo), inp(t('acAd'), 'r-ac', '0'), inp(t('gsat'), 'r-gs', '0'), inp(t('sod'), 'r-na', '0'), inp(t('porcao'), 'r-po', '30'));
  const res = h('div', { 'aria-live': 'polite', id: 'r-res' });
  const calc = () => {
    const v = (id) => parseFloat(el.querySelector('#' + id).value.replace(',', '.')) || 0;
    const ac = v('r-ac'), gs = v('r-gs'), na = v('r-na'), po = v('r-po');
    const lu = lupas(tipo.value, ac, gs, na); limpar(res);
    const ls = Object.entries(lu).filter(([, x]) => x).map(([k]) => h('span', { class: 'lupa' }, '🔍 ALTO EM ' + L.lupa[k]));
    res.append(h('h3', null, t('rotRes')), h('div', { class: 'lupas' }, ls.length ? ls : h('span', { class: 'chip n1' }, t('nenhuma'))),
      h('ul', { class: 'bul' }, h('li', null, L.colheres(fmt(ac / 4, lang()))), h('li', null, L.salEq(fmt(na * 2.5 / 1000, lang()))),
        po ? h('li', null, `${t('porPorcao')} (${fmt(po, lang())}): ${L.ofOMS(Math.round(100 * ac * po / 100 / 25))} · ${L.ofSal(Math.round(100 * na * po / 100 / 2000))}`) : null),
      h('p', { class: 'muted' }, L.formulaL ? 'Anvisa RDC 429/2020 · IN 75/2020 — ' + (tipo.value === 's' ? '15 g · 6 g · 600 mg / 100 g' : '7,5 g · 3 g · 300 mg / 100 ml') : ''));
  };
  form.addEventListener('input', calc); tipo.addEventListener('change', calc);
  const ta = h('textarea', { id: 'raio-in', placeholder: t('raioPh'), 'aria-label': t('raioS') });
  const raioR = h('div', { 'aria-live': 'polite', id: 'raio-res' });
  const bt = h('button', { class: 'btn sun', type: 'button', id: 'raio-bt', onclick: () => {
    const r = raioX(ta.value); limpar(raioR); if (!ta.value.trim()) return;
    raioR.append(r.achados.length ? h('p', { class: 'feedback no' }, L.raioUltra(r.achados.length)) : h('p', { class: 'feedback ok' }, t('raioOk')),
      r.achados.length ? h('ul', { class: 'bul' }, r.achados.map(([n, m]) => h('li', null, `${n}: “${m}”`))) : null,
      r.primeiro ? h('p', { class: 'muted' }, L.raioPrimeiro(r.primeiro)) : null);
  } }, t('analisar'));
  el.append(h('h1', null, t('rotT')), h('p', { class: 'muted' }, t('rotS')),
    h('div', { class: 'grid-phi' }, h('div', { class: 'card' }, form, res), h('div', { class: 'card' }, h('h2', null, t('raioT')), h('p', { class: 'muted' }, t('raioS')), ta, h('div', { class: 'row' }, bt), raioR, h('p', { class: 'muted' }, D.conteudo.fontes.guia))),
    h('footer', { class: 'aviso' }, t('aviso')));
  calc();
});

/* ---------- Guia / Sobre ---------- */
registrar('sobre', (el) => {
  limpar(el); const L = S[lang()], F = D.conteudo.fontes;
  const btInst = h('button', { class: 'btn sun', type: 'button', hidden: !window.__instalar || null, onclick: async () => { if (window.__instalar) { window.__instalar.prompt(); window.__instalar = null; btInst.hidden = true; } } }, t('instalar'));
  el.append(h('h1', null, t('sobreT')),
    h('div', { class: 'card' }, h('h2', null, t('nomeT')), h('p', null, t('nomeS'))),
    h('div', { class: 'card' }, h('h2', null, t('formulaT')), h('p', { class: 'muted' }, t('formulaS')), h('p', { class: 'formula' }, 'Nota = 0,5·D + 0,5·N − 0,25·L + G'), h('ul', { class: 'bul' }, L.formulaL.map((x) => h('li', null, x)))),
    h('div', { class: 'grid-phi' },
      h('div', { class: 'card' }, h('h2', null, t('bancoT')), h('p', null, L.bancoS(D.foods.length, D.foods.filter((a) => a.f === 'TACO').length, D.foods.filter((a) => a.f === 'USDA').length)), h('h3', null, t('fontesT')), h('ul', { class: 'fontes' }, Object.values(F).map((f) => h('li', null, f)), h('li', null, 'USDA, Agricultural Research Service. FoodData Central — SR Legacy, 2018'), h('li', null, 'Monteiro CA et al. The UN Decade of Nutrition, the NOVA food classification and the trouble with ultra-processing. Public Health Nutr, 2018'))),
      h('div', null, h('div', { class: 'card' }, h('h3', null, t('vozT')), orbe(true), h('p', null, t('vozS'))), h('div', { class: 'card' }, h('h3', null, t('privT')), h('p', null, t('privS')), h('div', { class: 'row' }, btInst, h('button', { class: 'btn', type: 'button', onclick: () => { Object.keys(localStorage).filter((k) => k.startsWith('sv.')).forEach((k) => localStorage.removeItem(k)); toast(t('apagado')); } }, t('apagar')))))),
    h('p', { class: 'emerg' }, t('emerg')), h('footer', { class: 'aviso' }, t('aviso'), ' · ', t('versao'), ' 1.0.0'));
});

/* ---------- inicialização ---------- */
async function init() {
  const pref = localStorage.getItem('sv.lang') || 'pt'; // app brasileiro: PT por padrão; EN/ES no seletor
  setLang(LANGS.includes(pref) ? pref : 'pt');
  if (localStorage.getItem('sv.big') === '1') { document.documentElement.classList.add('big'); document.getElementById('btn-a').setAttribute('aria-pressed', 'true'); }
  document.querySelectorAll('.langs button').forEach((b) => b.addEventListener('click', () => { setLang(b.dataset.lang); localStorage.setItem('sv.lang', b.dataset.lang); voz.parar(); redesenhar(); }));
  document.getElementById('btn-a').addEventListener('click', (e) => { const on = document.documentElement.classList.toggle('big'); localStorage.setItem('sv.big', on ? '1' : '0'); e.currentTarget.setAttribute('aria-pressed', String(on)); });
  document.getElementById('dlg').addEventListener('click', (e) => { if (e.target.id === 'dlg') e.target.close(); });
  textos();
  await carregar();
  addEventListener('hashchange', rota);
  await rota();
  document.body.dataset.pronto = '1';
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__instalar = e; });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) toast(t('atualiza'), 9000, () => location.reload()); }); });
    }).catch(() => {});
  }
}
init();
