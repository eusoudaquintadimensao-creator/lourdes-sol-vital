import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'fs';
import worker from '../../src/worker.js';
const json = fs.readFileSync(new URL('../../public/data/alimentos.json', import.meta.url), 'utf8');
const ASSETS = { fetch: async () => new Response(json, { headers: { 'content-type': 'application/json' } }) };
const req = (body, h = {}) => new Request('https://sol.example/api/chat', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://sol.example', 'cf-connecting-ip': h.ip || '1.1.1.1', ...h }, body: JSON.stringify(body) });
test('config informa IA', async () => {
  const r = await worker.fetch(new Request('https://sol.example/api/config'), { ASSETS, AI: {} }); assert.deepEqual(await r.json(), { ia: true, versao: '1.0.0' });
  const r2 = await worker.fetch(new Request('https://sol.example/api/config'), { ASSETS }); assert.equal((await r2.json()).ia, false);
});
test('chat ancorado no banco: fatos da TACO vão no prompt do sistema', async () => {
  let visto = null;
  const AI = { run: async (m, o) => { visto = o.messages; return { response: 'A lentilha é rica em fibra. **Conteúdo educativo.**' }; } };
  const r = await worker.fetch(req({ mensagens: [{ role: 'user', content: 'Para que serve a lentilha?' }], idioma: 'pt', grupo: 'rim' }), { ASSETS, AI });
  const j = await r.json();
  assert.equal(r.status, 200); assert.ok(!j.resposta.includes('**'));
  assert.match(visto[0].content, /Lentilha, cozida; nota=\d+; NOVA=1/); assert.match(visto[0].content, /doença renal/); assert.match(visto[0].content, /Nunca invente números/);
  assert.ok(j.alimentos.length >= 1);
});
test('crise responde CVV 188 sem chamar a IA', async () => {
  let chamou = false; const AI = { run: async () => { chamou = true; return { response: 'x' }; } };
  const j = await (await worker.fetch(req({ mensagens: [{ role: 'user', content: 'quero morrer' }], idioma: 'pt' }, { ip: '2.2.2.2' }), { ASSETS, AI })).json();
  assert.match(j.resposta, /188/); assert.equal(chamou, false);
});
test('emergência garante SAMU 192 mesmo se o modelo esquecer', async () => {
  const AI = { run: async () => ({ response: 'Fique calma e respire.' }) };
  const j = await (await worker.fetch(req({ mensagens: [{ role: 'user', content: 'meu filho engasgou com comida' }], idioma: 'pt' }, { ip: '3.3.3.3' }), { ASSETS, AI })).json();
  assert.match(j.resposta, /192/); assert.equal(j.urgente, true);
});
test('modelo reserva quando o primeiro falha', async () => {
  let n = 0; const AI = { run: async (m) => { n++; if (n === 1) throw new Error('cai'); return { response: 'ok ' + m }; } };
  const j = await (await worker.fetch(req({ mensagens: [{ role: 'user', content: 'ovo faz mal?' }], idioma: 'pt' }, { ip: '4.4.4.4' }), { ASSETS, AI })).json();
  assert.match(j.modelo, /mistral/);
});
test('bloqueia outra origem, pedido inválido e excesso', async () => {
  const AI = { run: async () => ({ response: 'ok' }) };
  assert.equal((await worker.fetch(req({ mensagens: [{ role: 'user', content: 'oi' }] }, { origin: 'https://mal.example', ip: '5.5.5.5' }), { ASSETS, AI })).status, 403);
  assert.equal((await worker.fetch(req({ x: 1 }, { ip: '6.6.6.6' }), { ASSETS, AI })).status, 400);
  let last; for (let i = 0; i < 22; i++) last = await worker.fetch(req({ mensagens: [{ role: 'user', content: 'oi' }] }, { ip: '7.7.7.7' }), { ASSETS, AI });
  assert.equal(last.status, 429);
});
test('sem binding de IA → 503 (o app cai para o banco offline)', async () => {
  assert.equal((await worker.fetch(req({ mensagens: [{ role: 'user', content: 'ovo?' }] }, { ip: '8.8.8.8' }), { ASSETS })).status, 503);
});
