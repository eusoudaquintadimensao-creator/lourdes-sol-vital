// Lousa: seis jogos de aprendizado. Progresso salvo em localStorage (sv.prog).
import { S, t, lang } from './i18n.js';
import { h, limpar, toast, anel, fmt, embaralhar, confete } from './ui.js';
import { D, registrar, abrirAlimento, lupas } from './app.js';
import { voz } from './voz.js';

const PHI = (1 + Math.sqrt(5)) / 2;
const JOGOS = [['prato', '🍽️'], ['mito', '⚖️'], ['nova', '🌿'], ['mais', '🔬'], ['rotulo', '🔍'], ['feira', '🧺']];
function prog() { try { return JSON.parse(localStorage.getItem('sv.prog')) || { xp: 0, j: {} }; } catch { return { xp: 0, j: {} }; } }
function salvar(p) { localStorage.setItem('sv.prog', JSON.stringify(p)); }
export function nivel(xp) { let lv = 1, need = 100, rest = xp; while (rest >= need) { rest -= need; lv++; need = Math.round(need * PHI); } return { lv, rest, need }; }
function ganhar(n) { const p = prog(); const a = nivel(p.xp).lv; p.xp += n; salvar(p); const b = nivel(p.xp).lv; if (b > a) { toast(`${t('nivel')} ${b}! ✨`); confete(); voz.tocar('nivel'); } }
function terminar(id, acertos, total, estrelas) { const p = prog(); const j = p.j[id] || { best: 0, stars: 0, n: 0 }; j.n++; j.best = Math.max(j.best, acertos); j.stars = Math.max(j.stars, estrelas); p.j[id] = j; salvar(p); ganhar(estrelas * 10); }
const fala = (ok) => { if (!voz.ligada) return; voz.tocar((ok ? 'acerto-' : 'erro-') + (1 + Math.floor(Math.random() * 2))); };
const comuns = () => D.foods.filter((a) => a.cm);
let palco = null, raiz = null;

function hub(el) {
  limpar(el); raiz = el; const L = S[lang()], p = prog(), nv = nivel(p.xp);
  el.append(h('h1', null, t('lousaT')), h('p', { class: 'muted' }, t('lousaS')),
    h('div', { class: 'card flat' }, h('div', { class: 'row' }, h('b', null, `${t('nivel')} ${nv.lv}`), h('span', { class: 'muted' }, `· ${p.xp} ${t('xp')}`)),
      h('div', { class: 'xpbar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(nv.need), 'aria-valuenow': String(nv.rest), 'aria-label': t('nivel') }, h('i', { vars: { '--w': Math.round(100 * nv.rest / nv.need) } })),
      h('p', { class: 'muted' }, L.proxNivel(nv.need - nv.rest))),
    h('div', { class: 'grid-auto', id: 'jogos' }, JOGOS.map(([id, ic]) => { const j = p.j[id]; return h('a', { class: 'jogo-card', href: '#lousa/' + id, 'data-jogo': id }, h('span', { class: 'ic', 'aria-hidden': 'true' }, ic), h('span', null, h('h3', null, L.jogos[id][0]), h('p', null, L.jogos[id][1]), h('span', { class: 'stars', 'aria-label': `${j ? j.stars : 0} ${t('estrelas')}` }, '★'.repeat(j ? j.stars : 0) + '☆'.repeat(3 - (j ? j.stars : 0))))); })),
    palco = h('div', { class: 'card palco', id: 'palco', hidden: true }),
    h('footer', { class: 'aviso' }, t('aviso')));
}
function abrir(id) {
  if (!raiz) return; const L = S[lang()];
  document.getElementById('jogos').hidden = true; palco.hidden = false; limpar(palco);
  const intro = () => (lang() === 'pt' ? voz.tocar('jogo-' + id) : voz.falar(L.jogos[id][1]));
  palco.append(h('div', { class: 'row' }, h('h2', { tabindex: '-1', id: 'jogo-t' }, L.jogos[id][0]), h('a', { class: 'btn small ghost', href: '#lousa' }, '← ' + t('sair'))));
  const area = h('div', { id: 'jogo-area' }); palco.append(area);
  ({ prato, mito, nova, mais, rotulo, feira })[id](area, L);
  intro(); palco.querySelector('#jogo-t').focus();
}
function fimDeJogo(area, id, ac, tot, est, extra) {
  const L = S[lang()]; limpar(area); terminar(id, ac, tot, est); if (est === 3) confete();
  area.append(h('div', { class: 'cartao-al' }, h('p', { class: 'kicker' }, t('fim')), h('div', null, '★'.repeat(est) + '☆'.repeat(3 - est)), h('p', null, L.placar(ac, tot))), extra || null,
    h('div', { class: 'row' }, h('button', { class: 'btn sun', type: 'button', onclick: () => abrir(id) }, t('denovo')), h('a', { class: 'btn', href: '#lousa' }, t('voltar'))));
}
function quiz(area, id, perguntas, render) {
  let i = 0, ac = 0;
  const passo = () => {
    if (i >= perguntas.length) { const est = ac / perguntas.length >= 0.9 ? 3 : ac / perguntas.length >= 0.6 ? 2 : 1; return fimDeJogo(area, id, ac, perguntas.length, est); }
    limpar(area);
    const fb = h('div', { 'aria-live': 'polite' }), prox = h('button', { class: 'btn sun', type: 'button', hidden: true, onclick: () => { i++; passo(); } }, t('proxima'));
    area.append(h('div', { class: 'progresso' }, h('span', null, `${i + 1} / ${perguntas.length}`), h('span', null, `✓ ${ac}`)));
    render(perguntas[i], area, (ok, txt, fonte) => { if (ok) { ac++; ganhar(10); } fala(ok); limpar(fb).append(h('div', { class: 'feedback ' + (ok ? 'ok' : 'no') }, h('b', null, ok ? t('acertou') : t('errou')), ' ', txt || '', fonte ? h('small', null, fonte) : null)); prox.hidden = false; prox.focus(); });
    area.append(fb, h('div', { class: 'row' }, prox));
  };
  passo();
}
function marcar(btns, certo, escolhido) { btns.forEach((b, k) => { b.disabled = true; if (k === certo) b.classList.add('certo'); else if (k === escolhido) b.classList.add('errado'); }); }

/* 1. Verdade ou mito */
function mito(area, L) {
  const l = lang();
  quiz(area, 'mito', embaralhar(D.conteudo.mitos).slice(0, 10), (m, a, res) => {
    a.append(h('p', { class: 'pergunta' }, m.t[l]));
    const bs = [h('button', { class: 'op', type: 'button' }, '✓ ' + t('verdade')), h('button', { class: 'op', type: 'button' }, '✕ ' + t('mito'))];
    bs.forEach((b, k) => b.addEventListener('click', () => { const certo = m.v ? 0 : 1; marcar(bs, certo, k); res(k === certo, m.e[l], m.f); }));
    a.append(h('div', { class: 'opcoes c2' }, bs)); void L;
  });
}
/* 2. Natural ou ultraprocessado (NOVA) */
function nova(area, L) {
  const pool = D.foods.filter((a) => a.nc && a.v && Object.keys(a.v).length);
  const n1 = embaralhar(pool.filter((a) => a.nova === 1 && a.cm)), n4 = embaralhar(pool.filter((a) => a.nova === 4));
  const bin = embaralhar([...n1.slice(0, 3), ...n4.slice(0, 3)]).map((a) => ({ a, modo: 2 }));
  const quatro = [1, 2, 3, 4].map((g) => embaralhar(pool.filter((a) => a.nova === g && !bin.some((x) => x.a === a)))[0]).filter(Boolean).map((a) => ({ a, modo: 4 }));
  quiz(area, 'nova', [...bin, ...embaralhar(quatro)], (q, a, res) => {
    a.append(h('p', { class: 'kicker' }, q.modo === 2 ? t('novaInstr1') : t('novaInstr2')), h('div', { class: 'cartao-al' }, q.a.n));
    const labels = q.modo === 2 ? L.novaBin : L.novaB;
    const bs = labels.map((x) => h('button', { class: 'op', type: 'button' }, x));
    const certo = q.modo === 2 ? (q.a.nova === 1 ? 0 : 1) : q.a.nova - 1;
    bs.forEach((b, k) => b.addEventListener('click', () => { marcar(bs, certo, k); res(k === certo, `${q.a.n}: NOVA ${q.a.nova} · ${L.nova[q.a.nova]}.` + (q.a.tr && q.a.tr.length ? ' ' + t('trocas') + ': ' + q.a.tr.slice(0, 2).map((x) => D.byId.get(x).n.split(',')[0]).join(', ') + '.' : ''), D.conteudo.fontes.guia); }));
    a.append(h('div', { class: 'opcoes ' + (q.modo === 2 ? 'c2' : 'c4') }, bs));
  });
}
/* 3. Quem tem mais? (números da TACO/USDA) */
function mais(area, L) {
  const NUT = ['dietaryFiber', 'protein', 'potassium', 'calcium', 'iron', 'vitaminC', 'magnesium', 'sodium'];
  const UN = { dietaryFiber: 'g', protein: 'g', potassium: 'mg', calcium: 'mg', iron: 'mg', vitaminC: 'mg', magnesium: 'mg', sodium: 'mg' };
  const qs = [];
  for (let tent = 0; qs.length < 8 && tent < 200; tent++) {
    const k = NUT[qs.length % NUT.length], menos = k === 'sodium';
    const pool = comuns().filter((a) => a.v[k] != null && (menos || a.nova !== 4));
    const tr = embaralhar(pool).slice(0, 3); if (tr.length < 3) continue;
    const vs = tr.map((a) => a.v[k]); const best = menos ? Math.min(...vs) : Math.max(...vs);
    const second = [...vs].sort((x, y) => (menos ? x - y : y - x))[1];
    if (menos ? second < best * 1.5 + 5 : best < second * 1.25) continue;
    qs.push({ k, tr, certo: vs.indexOf(best), menos });
  }
  quiz(area, 'mais', qs, (q, a, res) => {
    a.append(h('p', { class: 'pergunta' }, q.menos ? L.maisMenosQ(L.nut[q.k]) : L.maisQ(L.nut[q.k])));
    const bs = q.tr.map((x) => h('button', { class: 'op', type: 'button' }, x.n));
    bs.forEach((b, k) => b.addEventListener('click', () => {
      marcar(bs, q.certo, k);
      bs.forEach((bb, j) => bb.append(h('span', { class: 'val' }, `${fmt(q.tr[j].v[q.k], lang())} ${UN[q.k]} ${L.nut[q.k]}`)));
      const w = q.tr[q.certo]; res(k === q.certo, `${w.n}: ${fmt(w.v[q.k], lang())} ${UN[q.k]} ${L.por100}. ${q.menos ? '' : L.fun[q.k] ? '(' + L.fun[q.k] + ')' : ''}`, w.f === 'TACO' ? D.conteudo.fontes.taco : 'USDA FoodData Central');
    }));
    a.append(h('div', { class: 'opcoes c3' }, bs));
  });
}
/* 4. Prato áureo 2:1:1 */
function prato(area, L) {
  const c = comuns();
  const pegue = (r, n) => embaralhar(c.filter((a) => a.pr === r && a.nova !== 4)).slice(0, n);
  const ultras = embaralhar(c.filter((a) => a.nova === 4 && a.pr === 'x')).slice(0, 2);
  const itens = embaralhar([...pegue('h', 5), ...pegue('p', 3), ...pegue('g', 3), ...ultras]);
  const lugar = new Map(); let sel = null;
  const SET = { h: L.setorH, p: L.setorP, g: L.setorG };
  const desp = h('div', { class: 'despensa', role: 'group', 'aria-label': 'Despensa' });
  const setores = h('div', { class: 'setores' });
  const fb = h('div', { 'aria-live': 'polite' });
  const pinta = () => {
    limpar(desp); limpar(setores);
    for (const a of itens) if (!lugar.has(a.id)) desp.append(h('button', { class: 'op', type: 'button', 'data-pr': a.pr, 'aria-pressed': sel === a.id ? 'true' : 'false', onclick: () => { sel = sel === a.id ? null : a.id; pinta(); } }, a.n.split(',').slice(0, 2).join(',')));
    for (const k of ['h', 'p', 'g']) {
      const dentro = itens.filter((a) => lugar.get(a.id) === k);
      setores.append(h('button', { class: 'setor ' + k, type: 'button', 'data-setor': k, 'aria-label': SET[k] + (sel ? ' — colocar aqui' : ''), onclick: (e) => { if (e.target.closest('.peca')) return; if (sel) { lugar.set(sel, k); sel = null; pinta(); } } }, h('b', null, SET[k] + (k === 'h' ? ' · 50%' : ' · 25%')),
        dentro.map((a) => h('span', { class: 'peca', role: 'button', tabindex: '0', onclick: () => { lugar.delete(a.id); pinta(); }, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { lugar.delete(a.id); pinta(); } } }, a.n.split(',')[0] + ' ✕'))));
    }
  };
  const verif = h('button', { class: 'btn sun', type: 'button', onclick: () => {
    const pos = itens.filter((a) => lugar.has(a.id)); if (pos.length < 3) { limpar(fb).append(h('p', { class: 'feedback' }, t('pratoDica'))); return; }
    const err = pos.filter((a) => a.pr !== lugar.get(a.id));
    const cnt = { h: 0, p: 0, g: 0 }; pos.filter((a) => a.pr === lugar.get(a.id)).forEach((a) => cnt[a.pr]++);
    const tot = cnt.h + cnt.p + cnt.g || 1, ph = Math.round(100 * cnt.h / tot), pp = Math.round(100 * cnt.p / tot), pg = Math.round(100 * cnt.g / tot);
    const dist = Math.abs(ph - 50) + Math.abs(pp - 25) + Math.abs(pg - 25);
    const est = err.length === 0 && dist <= 10 && tot >= 4 ? 3 : err.length <= 1 && dist <= 30 ? 2 : 1;
    const msgs = err.map((a) => a.nova === 4 ? `${a.n}: ${L.nova[4]} — ${L.cz.acucar && t('ultraAviso')}` : L.pratoErr(a.n.split(',')[0], (SET[lugar.get(a.id)] || '').toLowerCase()));
    fala(est >= 2);
    fimDeJogo(area, 'prato', tot - err.length, pos.length, est, h('div', null, h('p', { class: 'formula' }, L.pratoRes(ph, pp, pg)), h('p', { class: 'muted' }, t('pratoDica')), msgs.length ? h('ul', { class: 'bul' }, msgs.map((m) => h('li', null, m))) : null));
  } }, t('verificar'));
  area.append(h('p', { class: 'muted' }, t('pratoInstr')), desp, setores, fb, h('div', { class: 'row' }, verif));
  pinta();
}
/* 5. Detetive de rótulo (rótulos fictícios; limites reais da Anvisa) */
function rotulo(area, L) {
  const R = (a, b) => Math.round((a + Math.random() * (b - a)) * 10) / 10;
  const MOD = [['Biscoito recheado', 's', [28, 38], [7, 12], [150, 350]], ['Iogurte sabor morango', 'l', [8, 13], [1, 2.5], [40, 80]], ['Suco de caixinha', 'l', [8, 11], [0, 0.1], [5, 30]], ['Salgadinho de milho', 's', [1, 4], [5, 10], [700, 1100]], ['Cereal matinal', 's', [20, 35], [0.5, 2], [150, 450]], ['Pão de forma', 's', [3, 7], [0.5, 1.5], [400, 650]], ['Macarrão instantâneo', 's', [1, 3], [6, 9], [1200, 1900]], ['Requeijão cremoso', 's', [0, 2], [9, 14], [450, 700]], ['Bebida achocolatada', 'l', [7, 10], [1, 2], [60, 120]], ['Granola', 's', [10, 22], [1, 4], [10, 120]], ['Molho de tomate pronto', 's', [2, 6], [0, 0.5], [350, 650]], ['Água de coco de caixinha', 'l', [0, 3], [0, 0.1], [20, 60]]];
  const qs = embaralhar(MOD).slice(0, 6).map(([n, tp, a, g, s]) => ({ n, tp, ac: R(...a), gs: R(...g), na: Math.round(R(...s)) }));
  quiz(area, 'rotulo', qs, (q, a, res) => {
    const certo = lupas(q.tp, q.ac, q.gs, q.na); const marc = { acucar: false, gord: false, sodio: false };
    a.append(h('p', null, t('rotQ')), h('div', { class: 'rotulo-tab', role: 'table', 'aria-label': q.n },
      h('h4', null, q.n), h('p', null, q.tp === 's' ? L.rotSolido : L.rotLiquido),
      h('table', null, h('tbody', null, h('tr', null, h('td', null, L.lupa.acucar), h('td', null, fmt(q.ac, lang()) + ' g')), h('tr', null, h('td', null, L.lupa.gord), h('td', null, fmt(q.gs, lang()) + ' g')), h('tr', null, h('td', null, L.lupa.sodio), h('td', null, q.na + ' mg'))))),
    h('p', { class: 'muted' }, t('rotFicticio')));
    const bs = Object.keys(marc).map((k) => h('button', { class: 'op', type: 'button', 'aria-pressed': 'false', 'data-lupa': k, onclick: (e) => { marc[k] = !marc[k]; e.currentTarget.setAttribute('aria-pressed', String(marc[k])); } }, '🔍 ' + L.lupa[k]));
    const ok = h('button', { class: 'btn sun', type: 'button', onclick: () => {
      const acertou = Object.keys(marc).every((k) => marc[k] === certo[k]);
      bs.forEach((b) => { b.disabled = true; const k = b.dataset.lupa; b.classList.add(certo[k] ? 'certo' : marc[k] ? 'errado' : 'x'); }); ok.hidden = true;
      const lim = q.tp === 's' ? '15 g · 6 g · 600 mg / 100 g' : '7,5 g · 3 g · 300 mg / 100 ml';
      const quais = Object.keys(certo).filter((k) => certo[k]).map((k) => L.lupa[k]).join(', ') || t('nenhuma');
      res(acertou, `${quais}. ${L.colheres(fmt(q.ac / 4, lang()))}. (${lim})`, D.conteudo.fontes.rdc429);
    } }, t('verificar'));
    a.append(h('div', { class: 'opcoes c3' }, bs), h('div', { class: 'row' }, ok));
  });
}
/* 6. Carrinho da feira */
function feira(area, L) {
  const c = comuns().filter((a) => a.n !== 'Água');
  const vit = embaralhar([...embaralhar(c.filter((a) => a.nova === 4)).slice(0, 8), ...embaralhar(c.filter((a) => a.nova !== 4)).slice(0, 16)]);
  const esc = new Set();
  const car = h('div', { class: 'carrinho', 'aria-live': 'polite' });
  const grade = h('div', { class: 'despensa' });
  const pinta = () => {
    limpar(car); if (!esc.size) car.append(h('span', { class: 'muted' }, t('feiraInstr')));
    for (const id of esc) car.append(h('span', { class: 'chip' }, D.byId.get(id).n.split(',')[0]));
    limpar(grade);
    for (const a of vit) grade.append(h('button', { class: 'op', type: 'button', 'aria-pressed': esc.has(a.id) ? 'true' : 'false', disabled: !esc.has(a.id) && esc.size >= 10 || null, onclick: () => { esc.has(a.id) ? esc.delete(a.id) : esc.add(a.id); pinta(); } }, a.n.split(',').slice(0, 2).join(',')));
    fecha.disabled = esc.size < 5;
  };
  const fecha = h('button', { class: 'btn sun', type: 'button', onclick: () => {
    const xs = [...esc].map((id) => D.byId.get(id)); const m = Math.round(xs.reduce((s, a) => s + a.s, 0) / xs.length);
    const u = xs.filter((a) => a.nova === 4); const papeis = new Set(xs.map((a) => a.pr).filter((p) => 'hpgf'.includes(p))).size;
    const nota = Math.max(0, Math.min(100, m + 3 * papeis - 5 * u.length)); const est = nota >= 75 ? 3 : nota >= 60 ? 2 : 1;
    fala(est >= 2);
    fimDeJogo(area, 'feira', Math.round(nota / 10), 10, est, h('div', null, h('div', { class: 'row' }, anel(nota, true), h('div', null, h('b', null, t('feiraNota')), h('p', null, L.feiraRes(m, u.length, papeis)))),
      u.length ? h('ul', { class: 'bul' }, u.map((a) => h('li', null, `${a.n} → ${(a.tr || []).slice(0, 2).map((x) => D.byId.get(x).n.split(',')[0]).join(' / ')}`))) : null));
  } }, t('feiraFeito'));
  area.append(h('p', { class: 'muted' }, t('feiraInstr')), car, grade, h('div', { class: 'row' }, fecha));
  pinta();
}

registrar('lousa', (el, resto) => { hub(el); if (resto && resto[0]) abrir(resto[0]); });
registrar('lousa:rota', (resto) => { if (!raiz) return; if (resto && resto[0]) abrir(resto[0]); else hub(raiz); });
void abrirAlimento;
