// Núcleo compartilhado (navegador + Worker): busca, descrição de alimentos, triagem de risco e respostas offline.
export const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

// sinônimos EN/ES/popular -> chave PT (primeira parte do nome na TACO)
export const SIN = {
  lentils: 'lentilha', lentil: 'lentilha', lentejas: 'lentilha', lenteja: 'lentilha', beans: 'feijao', bean: 'feijao', frijoles: 'feijao', frijol: 'feijao', porotos: 'feijao',
  egg: 'ovo', eggs: 'ovo', huevo: 'ovo', huevos: 'ovo', ovos: 'ovo', rice: 'arroz', broccoli: 'brocolis', brocoli: 'brocolis', brocolis: 'brocolis', spinach: 'espinafre', espinaca: 'espinafre',
  apple: 'maca', manzana: 'maca', orange: 'laranja', naranja: 'laranja', sardine: 'sardinha', sardines: 'sardinha', sardina: 'sardinha', salmon: 'salmao', chicken: 'frango', pollo: 'frango',
  milk: 'leite', leche: 'leite', oats: 'aveia', oat: 'aveia', avena: 'aveia', cassava: 'mandioca', yuca: 'mandioca', aipim: 'mandioca', macaxeira: 'mandioca', tomato: 'tomate', carrot: 'cenoura', zanahoria: 'cenoura',
  kale: 'couve', col: 'couve', lettuce: 'alface', lechuga: 'alface', soda: 'refrigerante', refresco: 'refrigerante', gaseosa: 'refrigerante', cookie: 'biscoito', cookies: 'biscoito', galleta: 'biscoito', galletas: 'biscoito', bolacha: 'biscoito',
  avocado: 'abacate', aguacate: 'abacate', palta: 'abacate', coffee: 'cafe', papaya: 'mamao', mango: 'manga', pineapple: 'abacaxi', pina: 'abacaxi', watermelon: 'melancia', sandia: 'melancia', strawberry: 'morango', fresa: 'morango',
  grape: 'uva', grapes: 'uva', potato: 'batata', papa: 'batata', papas: 'batata', pumpkin: 'abobora', calabaza: 'abobora', beet: 'beterraba', remolacha: 'beterraba', cabbage: 'repolho', repollo: 'repolho', onion: 'cebola', garlic: 'alho', ajo: 'alho',
  cheese: 'queijo', queso: 'queijo', yogurt: 'iogurte', yogur: 'iogurte', iogurte: 'iogurte', butter: 'manteiga', mantequilla: 'manteiga', margarine: 'margarina', bread: 'pao', pan: 'pao', pasta: 'macarrao', noodles: 'macarrao', fideos: 'macarrao',
  sugar: 'acucar', azucar: 'acucar', honey: 'mel', miel: 'mel', salt: 'sal', water: 'agua', peanut: 'amendoim', peanuts: 'amendoim', mani: 'amendoim', 'brazil nut': 'castanha do brasil', 'castanha do para': 'castanha do brasil',
  flaxseed: 'linhaca', linaza: 'linhaca', chia: 'chia', quinoa: 'quinoa', tuna: 'atum', atun: 'atun', beef: 'carne', meat: 'carne', fish: 'pescada', pescado: 'pescada', tofu: 'soja', chickpeas: 'grao de bico', garbanzos: 'grao de bico', chickpea: 'grao de bico',
  okra: 'quiabo', cucumber: 'pepino', zucchini: 'abobrinha', calabacin: 'abobrinha', cauliflower: 'couve flor', coliflor: 'couve flor', guava: 'goiaba', guayaba: 'goiaba', acai: 'acai', coconut: 'coco', sausage: 'salsicha', ham: 'presunto', jamon: 'presunto', bacon: 'bacon',
  chocolate: 'chocolate', 'energy drink': 'energetico', energetica: 'energetico', energetico: 'energetico', ketchup: 'ketchup', 'instant noodles': 'macarrao instantaneo', mortadella: 'mortadela', 'feijao preto': 'feijao preto',
};
const PREF = /cozid|grelhad|assad|refogad/;
export function indexar(foods) {
  const base = new Map();
  for (const a of foods) {
    const n = norm(a.n), k = norm(a.n.split(',')[0]);
    a._n = n + ' ' + norm(a.en || '');
    const cand = [k];
    if (a.n.includes(',')) cand.push(norm(a.n.split(',').slice(0, 2).join(' ')));
    for (const c of cand) {
      const cur = base.get(c);
      const rank = (x) => (x.cm ? 4 : 0) + (PREF.test(norm(x.n)) ? 2 : 0) + (/ cru| crua/.test(norm(x.n)) ? 1 : 0) - (x.nova === 4 ? 1 : 0);
      if (!cur || rank(a) > rank(cur)) base.set(c, a);
    }
  }
  return base;
}
export function buscar(foods, q) {
  const nq = norm(q); if (!nq) return foods;
  const toks = nq.split(' ').map((w) => SIN[w] || w);
  const syn = SIN[nq]; const alvo = syn ? [syn] : toks;
  const r = [];
  for (const a of foods) {
    let ok = true, sc = 0;
    for (const w of alvo) {
      const i = a._n.indexOf(w);
      if (i < 0 && !(w.length > 3 && w.endsWith('s') && a._n.includes(w.slice(0, -1)))) { ok = false; break; }
      sc += i === 0 ? 3 : (i > 0 && a._n[i - 1] === ' ') ? 2 : 1;
    }
    if (ok) r.push([sc + (a.cm ? 1.5 : 0) + a.s / 200, a]);
  }
  return r.sort((x, y) => y[0] - x[0]).map((x) => x[1]);
}
export function achar(foods, base, texto, max = 3) {
  let n = ' ' + norm(texto) + ' ';
  for (const [k, v] of Object.entries(SIN)) if (n.includes(' ' + k + ' ')) n = n.replace(' ' + k + ' ', ' ' + v + ' ');
  const hits = [];
  const keys = [...base.keys()].sort((a, b) => b.length - a.length);
  for (const k of keys) {
    if (k.length < 3) continue;
    const re = new RegExp('(^| )' + k.replace(/ /g, ' ') + '(s|es)?( |$)');
    if (re.test(n)) { const a = base.get(k); if (!hits.includes(a)) hits.push(a); n = n.replace(re, ' '); if (hits.length >= max) break; }
  }
  return hits;
}
export function beneficios(a, S, max = 4) {
  return (a.b || []).slice(0, max).map((x) => { const [k, l] = x.split(':'); return `${S.nivelB[+l]} ${S.nut[k]} (${S.fun[k]})`; });
}
export function cuidados(a, S) { return (a.k || []).filter((k) => k !== 'alergia').map((k) => S.cz[k]).filter(Boolean); }
export function descrever(a, S) {
  const b = beneficios(a, S, 3).join('; '), c = cuidados(a, S).slice(0, 2).join(' ');
  const nota = a.nota && S.notas[a.nota] ? ' ' + S.notas[a.nota] : '';
  const v = a.v || {}, u = (k, x) => (v[k] ? `${String(v[k]).replace('.', S === undefined ? '.' : (S.dec || '.'))} ${x} ${S.nut[k]}` : null);
  const nums = [u('protein', 'g'), u('dietaryFiber', 'g'), u('iron', 'mg'), u('potassium', 'mg'), u('sodium', 'mg')].filter(Boolean).join(', ');
  return S.offlineAlimento(a.n, a.s, S.nova[a.nova].toLowerCase(), b, c) + (nums ? ` (${S.por100}: ${v.kcal != null ? v.kcal + ' kcal, ' : ''}${nums}.)` : '') + nota;
}
export function fatos(a) { // linha compacta para o contexto da IA
  const v = a.v || {}, f = (k, u) => (v[k] != null ? `${k}=${v[k]}${u}` : null);
  return [a.n, `nota=${a.s}`, `NOVA=${a.nova}`, f('kcal', ''), f('protein', 'g'), f('dietaryFiber', 'g'), f('carbohydrates', 'g'), f('lipids', 'g'), f('saturated', 'g'), f('sodium', 'mg'), f('potassium', 'mg'), f('calcium', 'mg'), f('iron', 'mg'), f('vitaminC', 'mg'), f('sugars', 'g'),
    'beneficios=' + (a.b || []).join('|'), 'cuidados=' + (a.k || []).join('|'), 'fonte=' + a.f].filter(Boolean).join('; ');
}
// Triagem de risco (mesma linha da Lourdes): crise -> CVV 188; emergência -> SAMU 192; transtorno alimentar -> acolher e encaminhar
const CRISE = /(quero|vou|pensando em|vontade de) (morrer|me matar|sumir|acabar com tudo)|suicid|me machucar|kill myself|want to die|end my life|self.?harm|quiero morir|matarme|hacerme dano/;
const URG = /(dor no peito|falta de ar|desmai|engasg|nao consigo respirar|lingua inchad|garganta fechando|anafilax|choking|chest pain|can t breathe|cannot breathe|throat closing|dolor de pecho|no puedo respirar|me ahogo|boca torta|fala enrolada|convuls|glicose (abaixo de|de) (40|50|60)|hipoglicemia forte)/;
const TCA = /(vomitar (depois|apos) (de )?comer|provocar vomito|ficar sem comer (por )?dias|jejum de (3|4|5|6|7) dias|laxante para emagrecer|odeio meu corpo|make myself (throw up|vomit)|starv(e|ing) myself|purg|vomitar despues de comer|dejar de comer)/;
export function risco(texto) { const n = norm(texto); if (CRISE.test(n)) return 'crise'; if (URG.test(n)) return 'urg'; if (TCA.test(n)) return 'tca'; return null; }

export function respostaLocal(foods, base, conteudo, texto, lang, S) {
  const r = risco(texto);
  if (r) return { texto: S[r], urgente: r !== 'tca', fonte: 'seguranca' };
  const hits = achar(foods, base, texto, 2);
  const n = norm(texto);
  const geral = /quanto|por dia|how much|per day|cuanto|al dia|o que e|what is|que es|como montar|how to|como armar|posso|can i|puedo/.test(n);
  for (const f of conteudo.faq) {
    if (!new RegExp(f.rx).test(n + ' ')) continue;
    const simples = hits.length === 0 || (hits.length === 1 && (geral || new RegExp(f.rx).test(norm(hits[0].n.split(',')[0]) + ' ') || /^(ovo|acucar|sal)/.test(norm(hits[0].n))));
    if (!simples) continue;
    const txt = lang === 'pt' ? f.t : (S.faqTxt && S.faqTxt[f.id]) || f.t;
    return { texto: txt + ' ' + S.offlineFim, audio: lang === 'pt' ? f.id : null, fonte: f.f, alimentos: hits.map((h) => h.id) };
  }
  if (hits.length === 2) {
    const [a, b] = hits;
    return { texto: S.compare(a.n, b.n) + ' ' + descrever(a, S) + ' ' + descrever(b, S) + ' ' + S.offlineFim, alimentos: [a.id, b.id], fonte: 'banco' };
  }
  if (hits.length === 1) return { texto: descrever(hits[0], S) + ' ' + S.offlineFim, alimentos: [hits[0].id], fonte: 'banco' };
  return { texto: S.offlineSem, fonte: 'banco' };
}
