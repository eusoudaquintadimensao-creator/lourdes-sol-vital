import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'fs';
import * as N from '../../public/js/nucleo.js'; import { S, LANGS } from '../../public/js/i18n.js';
const foods = JSON.parse(fs.readFileSync(new URL('../../public/data/alimentos.json', import.meta.url)));
const cont = JSON.parse(fs.readFileSync(new URL('../../public/data/conteudo.json', import.meta.url)));
const base = N.indexar(foods);
test('banco grande, com fonte e campos válidos', () => {
  assert.ok(foods.length >= 600, 'pelo menos 600 alimentos');
  assert.equal(foods.filter((a) => a.f === 'TACO').length, 597);
  assert.ok(foods.filter((a) => a.f === 'USDA').length >= 50);
  for (const a of foods) { assert.ok([1, 2, 3, 4].includes(a.nova), a.n); assert.ok(a.s >= 0 && a.s <= 100, a.n); assert.ok(a.f, a.n); assert.equal(a.g.length, 6, a.n); }
  assert.ok(new Set(foods.map((a) => a.id)).size === foods.length, 'ids únicos');
});
test('números batem com a TACO (amostras)', () => {
  const f = (n) => foods.find((a) => a.n === n);
  assert.equal(f('Feijão, carioca, cozido').v.dietaryFiber, 8.5);
  assert.equal(f('Brócolis, cozido').v.kcal, 25);
  assert.equal(f('Lentilha, cozida').v.protein, 6.3);
});
test('ordem coerente da nota: natural > ultraprocessado', () => {
  const s = (n) => foods.find((a) => a.n === n).s;
  assert.ok(s('Brócolis, cozido') > 80); assert.ok(s('Lentilha, cozida') > 60);
  assert.ok(s('Refrigerante, tipo cola') < 10); assert.ok(s('Biscoito, doce, recheado com chocolate') < 20);
  assert.ok(s('Feijão, carioca, cozido') > s('Macarrão, instantâneo') + 50);
});
test('todo ultraprocessado comum tem troca', () => { for (const a of foods.filter((x) => x.nova === 4 && x.cm)) assert.ok(a.tr && a.tr.length, a.n); });
test('conteúdo: 25 mitos trilíngues com fonte; FAQ com áudio', () => {
  assert.equal(cont.mitos.length, 25);
  for (const m of cont.mitos) { for (const l of LANGS) { assert.ok(m.t[l] && m.e[l]); } assert.ok(m.f); }
  for (const f of cont.faq) assert.ok(fs.existsSync(new URL(`../../public/voz/pt/${f.id}.mp3`, import.meta.url)), 'áudio ' + f.id);
});
test('i18n: mesmas chaves em PT/EN/ES', () => {
  const walk = (a, b, p) => { for (const k in a) { assert.ok(k in b, p + k); if (a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) walk(a[k], b[k], p + k + '.'); } };
  for (const l of ['en', 'es']) walk(S.pt, S[l], l + ':');
});
test('busca e sinônimos (PT/EN/ES)', () => {
  assert.equal(N.buscar(foods, 'feijão')[0].n, 'Feijão, carioca, cozido');
  assert.match(N.buscar(foods, 'lentils')[0].n, /Lentilha/);
  assert.match(N.achar(foods, base, '¿para qué sirven las lentejas?')[0].n, /Lentilha/);
});
test('respostas offline e segurança', () => {
  const r = (q, l = 'pt') => N.respostaLocal(foods, base, cont, q, l, S[l]);
  assert.equal(r('Quanto açúcar por dia?').audio, 'faq-acucar');
  assert.match(r('Para que serve a lentilha?').texto, /fibra/);
  assert.match(r('quero morrer').texto, /188/);
  assert.match(r('estou com dor no peito e falta de ar').texto, /192/);
  assert.match(r('How much sugar per day?', 'en').texto, /25 g/);
  assert.match(r('Compare couve e alface').texto, /Comparando/);
});
