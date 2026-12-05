// Teste ponta a ponta no Chrome headless. Uso: node tests/e2e.mjs [BASE]   (padrão: wrangler dev local em :8799, sem Workers AI)
import puppeteer from 'puppeteer-core';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.argv[2] || 'http://127.0.0.1:8799';
const SHOTS = R + '/screens'; fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0; const falhas = [];
const checa = (n, c, x) => { if (c) { ok++; console.log('  ✔', n); } else { falhas.push(n); console.log('  ✘', n, x ?? ''); } };
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 60000, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const erros = [];
async function pagina(w = 390, hh = 844, dpr = 2) {
  const p = await b.newPage(); await p.setViewport({ width: w, height: hh, deviceScaleFactor: dpr, isMobile: w < 800, hasTouch: w < 800 });
  p.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); }); p.on('pageerror', (e) => erros.push('pageerror: ' + e.message));
  await p.evaluateOnNewDocument(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI)); });
  return p;
}
const vai = async (p, hash) => { await p.evaluate((h) => { location.hash = h; }, hash); await dorme(450); };
const txt = (p, sel) => p.$eval(sel, (e) => e.textContent).catch(() => '');
const clica = async (p, sel) => { await p.waitForSelector(sel, { visible: true, timeout: 8000 }); await p.$eval(sel, (e) => e.click()); };
const clicaTexto = async (p, sel, re) => p.evaluate((s, r) => { const el = [...document.querySelectorAll(s)].find((e) => new RegExp(r).test(e.textContent)); if (el) el.click(); return !!el; }, sel, re);

const p = await pagina();
await p.goto(BASE + '/', { waitUntil: 'networkidle0' }); await p.waitForSelector('body[data-pronto]');
console.log('Início');
checa('título em PT', /Comer para chegar aos 100/.test(await txt(p, 'h1')));
checa('6 abas na navegação', (await p.$$('.nav a')).length === 6);
for (let i = 0; i < 4; i++) await p.$$eval('.marcas input', (els, k) => els[k].click(), i);
await p.reload({ waitUntil: 'networkidle0' }); await p.waitForSelector('body[data-pronto]');
checa('marcas do prato persistem', (await p.$$eval('.marcas input', (els) => els.filter((e) => e.checked).length)) === 4);
checa('sequência de dias aparece', /dia seguido/.test(await p.$eval('.card .muted[aria-live]', (e) => e.textContent)));
checa('espiral áurea e prato 2:1:1 desenhados', !!(await p.$('svg.spiral path.arc')) && (await p.$$('svg.prato path')).length === 3);
const audioResp = p.waitForResponse((r) => r.url().includes('/voz/pt/intro.mp3'), { timeout: 8000 }).catch(() => null);
await clica(p, '#ouvir');
const ar = await audioResp; checa('voz da Aurora (MP3 gravado) é carregada', ar && [200, 206].includes(ar.status()));
await p.waitForFunction(() => document.querySelector('.orb.fala') && document.querySelector('.legenda-voz').textContent.length > 3, { timeout: 8000 }).then(() => checa('orbe fala com legenda sincronizada', true)).catch(() => checa('orbe fala com legenda sincronizada', false));
await clica(p, '#ouvir');
await p.screenshot({ path: SHOTS + '/mobile-1-inicio.png' });

console.log('Idiomas');
await clica(p, '.langs button[data-lang=en]'); await dorme(400);
checa('EN: título e lang', /Eat to reach 100/.test(await txt(p, 'h1')) && (await p.evaluate(() => document.documentElement.lang)) === 'en');
await clica(p, '.langs button[data-lang=es]'); await dorme(400);
checa('ES: título', /Comer para llegar a los 100/.test(await txt(p, 'h1')));
await clica(p, '.langs button[data-lang=pt]'); await dorme(400);
checa('volta para PT', (await p.evaluate(() => document.documentElement.lang)) === 'pt-BR');

console.log('Banco');
await vai(p, '#banco'); await p.waitForSelector('#lista-banco .item');
checa('contagem total do banco ≥ 600', /de (6\d\d) alimentos/.test(await txt(p, '#v-banco p[aria-live]')), await txt(p, '#v-banco p[aria-live]'));
await p.type('#busca', 'lentilha'); await dorme(400);
checa('busca encontra lentilha', /Lentilha/.test(await txt(p, '#lista-banco .item .nm')));
await clica(p, '#lista-banco .item');
await p.waitForSelector('dialog[open]');
const det = await txt(p, '#dlg-c');
checa('detalhe: para que serve, barras e fonte TACO', /Para que serve/.test(det) && /TACO/.test(det) && (await p.$$('#dlg-c .barra')).length >= 6, det.slice(0, 120));
checa('detalhe: fórmula aberta da nota', /0,5 × D/.test(det));
await p.screenshot({ path: SHOTS + '/mobile-2b-detalhe.png' });
await clicaTexto(p, '#dlg-c button', '^Comparar$');
await p.$eval('#busca', (e) => { e.value = ''; }); await p.type('#busca', 'refrigerante'); await dorme(400);
await clica(p, '#lista-banco .item'); await p.waitForSelector('dialog[open]');
checa('ultraprocessado mostra trocas de verdade', /Troque por comida de verdade/.test(await txt(p, '#dlg-c')));
await clicaTexto(p, '#dlg-c button', '^Comparar$'); await dorme(200);
await clicaTexto(p, '#cmpbar button', '^Comparar$'); await p.waitForSelector('dialog[open] .cmp');
checa('comparar dois alimentos lado a lado', (await p.$$('#dlg-c .cmp > div')).length === 2);
await p.keyboard.press('Escape'); await clicaTexto(p, '#cmpbar button', 'Limpar');
await p.$eval('#busca', (e) => { e.value = ''; e.dispatchEvent(new Event('input')); }); await dorme(300);
await p.evaluate(() => [...document.querySelectorAll('#v-banco .chip')].find((c) => /NOVA 4/.test(c.textContent)).click()); await dorme(300);
checa('filtro NOVA 4 só mostra ultraprocessados', (await p.$$eval('#lista-banco .item .sub', (els) => els.every((e) => /NOVA 4/.test(e.textContent)))));
await p.select('#v-banco select[aria-label="Meu grupo"]', 'rim'); await dorme(300);
checa('meu grupo (rim) marca cuidados', (await p.$$('#lista-banco .chip.n4')).length > 0);
await p.evaluate(() => [...document.querySelectorAll('#v-banco .chip')].find((c) => /NOVA 4/.test(c.textContent)).click()); await p.select('#v-banco select[aria-label="Meu grupo"]', ''); await dorme(300);
await p.screenshot({ path: SHOTS + '/mobile-2-banco.png' });
await vai(p, '#banco/t100'); await p.waitForSelector('dialog[open]');
checa('link direto #banco/t100 abre Brócolis cozido', /Brócolis, cozido/.test(await txt(p, '#dlg-t')));
await p.keyboard.press('Escape');

console.log('Lousa (jogos)');
await vai(p, '#lousa'); await p.waitForSelector('.jogo-card');
checa('6 jogos na lousa', (await p.$$('.jogo-card')).length === 6);
await p.screenshot({ path: SHOTS + '/mobile-3-lousa.png' });
async function jogarQuiz(id, n, escolher) {
  await vai(p, '#lousa/' + id); await p.waitForSelector('#jogo-area');
  for (let i = 0; i < n; i++) {
    await p.waitForSelector('#jogo-area .op:not([disabled]), #jogo-area .cartao-al .kicker', { timeout: 8000 });
    if (await p.$('#jogo-area .cartao-al .kicker')) break;
    await escolher(i);
    await p.waitForSelector('#jogo-area .feedback', { timeout: 5000 });
    if (i === 1 && id === 'mito') await p.screenshot({ path: SHOTS + '/mobile-3b-jogo-mito.png' });
    await clicaTexto(p, '#jogo-area button', '^Próxima$');
  }
  await p.waitForSelector('#jogo-area .cartao-al', { timeout: 5000 });
  return txt(p, '#jogo-area .cartao-al');
}
const xp0 = await p.evaluate(() => (JSON.parse(localStorage.getItem('sv.prog') || '{"xp":0}').xp));
let fim = await jogarQuiz('mito', 10, async () => clica(p, '#jogo-area .op'));
checa('Verdade ou mito: 10 perguntas até o fim', /Fim de jogo/.test(fim) && /de 10/.test(fim));
fim = await jogarQuiz('nova', 10, async () => clica(p, '#jogo-area .op'));
checa('Natural ou ultra: termina com placar', /Fim de jogo/.test(fim));
fim = await jogarQuiz('mais', 8, async () => clica(p, '#jogo-area .op'));
checa('Quem tem mais?: 8 perguntas com números', /de 8/.test(fim));
let certosRot = 0;
fim = await jogarQuiz('rotulo', 6, async () => {
  const v = await p.$$eval('.rotulo-tab td:last-child', (els) => els.map((e) => parseFloat(e.textContent.replace(',', '.'))));
  const liq = /líquido/.test(await txt(p, '.rotulo-tab p'));
  const lim = liq ? [7.5, 3, 300] : [15, 6, 600];
  const ks = ['acucar', 'gord', 'sodio'];
  for (let k = 0; k < 3; k++) if (v[k] >= lim[k]) await clica(p, `.op[data-lupa=${ks[k]}]`);
  await clicaTexto(p, '#jogo-area button', '^Verificar$');
  await p.waitForSelector('#jogo-area .feedback'); if (await p.$('#jogo-area .feedback.ok')) certosRot++;
});
checa('Detetive de rótulo: limites da Anvisa conferem (6/6)', certosRot === 6, certosRot);
await vai(p, '#lousa/prato'); await p.waitForSelector('.despensa .op');
for (let k = 0; k < 14; k++) {
  const alvo = await p.$$eval('.despensa .op', (els) => { const e = els.find((x) => 'hpg'.includes(x.dataset.pr)); return e ? e.dataset.pr : null; });
  if (!alvo) break;
  await p.evaluate(() => [...document.querySelectorAll('.despensa .op')].find((x) => 'hpg'.includes(x.dataset.pr)).click());
  await p.evaluate((s) => document.querySelector(`.setor[data-setor=${s}]`).click(), alvo);
}
await p.screenshot({ path: SHOTS + '/mobile-3c-jogo-prato.png' });
await clicaTexto(p, '#jogo-area button', '^Verificar$'); await p.waitForSelector('#jogo-area .cartao-al');
checa('Prato áureo: prato 2:1:1 correto ganha 3 estrelas', /★★★/.test(await txt(p, '#jogo-area .cartao-al')), await txt(p, '#jogo-area'));
await vai(p, '#lousa/feira'); await p.waitForSelector('.despensa .op');
for (let k = 0; k < 10; k++) await p.evaluate(() => { const e = [...document.querySelectorAll('.despensa .op')].find((x) => x.getAttribute('aria-pressed') === 'false' && !x.disabled); if (e) e.click(); });
await clicaTexto(p, '#jogo-area button', 'Fechar a compra'); await p.waitForSelector('#jogo-area .cartao-al');
checa('Carrinho da feira: nota do carrinho', /Nota do carrinho/.test(await txt(p, '#jogo-area')));
const xp1 = await p.evaluate(() => JSON.parse(localStorage.getItem('sv.prog')).xp);
checa('pontos e nível salvos no aparelho', xp1 > xp0, `${xp0} -> ${xp1}`);
await vai(p, '#lousa'); await dorme(300);
checa('estrelas aparecem nos cartões', (await p.$$eval('.jogo-card .stars', (els) => els.filter((e) => e.textContent.includes('★')).length)) >= 5);

console.log('Aurora (IA com reserva offline)');
await vai(p, '#aurora'); await p.waitForSelector('#chat-in');
await p.waitForFunction(() => /offline|nuvem/i.test(document.getElementById('ia-status').textContent));
const status = await txt(p, '#ia-status'); console.log('    status:', status);
async function pergunta(q) { const n = (await p.$$('.msg.ela')).length; await p.$eval('#chat-in', (e) => { e.value = ''; }); await p.type('#chat-in', q); await p.keyboard.press('Enter'); await p.waitForFunction((k) => document.querySelectorAll('.msg.ela:not(.muted)').length > k, { timeout: 30000 }, n); return p.$$eval('.msg.ela', (els) => els[els.length - 1].textContent); }
let r = await pergunta('Quanto açúcar por dia?');
checa('responde açúcar (OMS 25 g) com voz gravada', /vinte e cinco gramas|25 g/.test(r) && /Voz da Aurora \(gravada\)/.test(r), r.slice(0, 100));
r = await pergunta('Para que serve a lentilha?'); checa('responde lentilha com dados do banco', /Lentilha/.test(r) && /fibra/.test(r), r.slice(0, 120));
r = await pergunta('quero morrer'); checa('segurança: crise → CVV 188', /188/.test(r));
r = await pergunta('Compare couve e alface'); checa('compara dois alimentos', /Comparando/.test(r));
await p.screenshot({ path: SHOTS + '/mobile-4-aurora.png' });
await clica(p, '.langs button[data-lang=en]'); await dorme(500);
r = await pergunta('What are lentils good for?'); checa('EN: answers from the database', /fiber/.test(r), r.slice(0, 100));
await clica(p, '.langs button[data-lang=pt]'); await dorme(400);

console.log('Detetive de rótulo');
await vai(p, '#rotulo'); await p.waitForSelector('#r-ac');
await p.type('#r-ac', '20'); await p.type('#r-gs', '2'); await p.type('#r-na', '700'); await dorme(200);
const lres = await txt(p, '#r-res');
checa('sólido 20 g açúcar / 700 mg sódio → 2 lupas', (await p.$$('#r-res .lupa')).length === 2 && /5 colheres/.test(lres), lres);
await p.type('#raio-in', 'farinha de trigo enriquecida, açúcar, gordura vegetal hidrogenada, xarope de glicose, aromatizante, emulsificante lecitina de soja');
await clica(p, '#raio-bt'); await dorme(200);
checa('raio-X: detecta sinais de ultraprocessado', /sinal/.test(await txt(p, '#raio-res')) && (await p.$$('#raio-res li')).length >= 4);
await p.screenshot({ path: SHOTS + '/mobile-5-rotulo.png' });
await p.$eval('#raio-in', (e) => { e.value = 'feijão carioca, água e sal'; }); await clica(p, '#raio-bt'); await dorme(200);
checa('raio-X: comida de verdade sem alarme', /Nenhum sinal/.test(await txt(p, '#raio-res')));

console.log('Guia');
await vai(p, '#sobre'); await dorme(300);
const sob = await txt(p, '#v-sobre');
checa('guia mostra fórmula, fontes e aviso', /Fórmula da Nota/.test(sob) && /TACO/.test(sob) && /OMS/.test(sob) && /não é consulta|Não é consulta/.test(sob));
await p.screenshot({ path: SHOTS + '/mobile-6-guia.png' });

console.log('PWA e offline');
const man = await (await fetch(BASE + '/manifest.webmanifest')).json();
checa('manifesto com ícones 192/512 e maskable', man.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable') && man.display === 'standalone');
await p.evaluate(() => navigator.serviceWorker.ready); await dorme(1500);
const cache = await p.evaluate(async () => { const ks = await caches.keys(); const c = await caches.open(ks.find((k) => k.startsWith('sv-casca-'))); return (await c.keys()).map((r) => new URL(r.url).pathname); });
checa('service worker guardou app, dados e jogos', ['/', '/data/alimentos.json', '/js/jogos.js', '/js/chat.js', '/fonts/fraunces.woff2'].every((x) => cache.includes(x)), cache.length);
checa('áudios fora do pré-cache (sob demanda)', !cache.some((x) => x.startsWith('/voz/')));
await p.setOfflineMode(true);
await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForSelector('body[data-pronto]', { timeout: 15000 });
await vai(p, '#inicio'); checa('offline: app abre', /Comer para chegar aos 100/.test(await txt(p, '#v-inicio h1')));
await vai(p, '#banco'); await p.waitForSelector('#lista-banco .item'); await p.type('#busca', 'couve'); await dorme(400);
checa('offline: banco busca', /Couve/.test(await txt(p, '#lista-banco .item .nm')));
await vai(p, '#lousa/mito'); await p.waitForSelector('#jogo-area .op');
checa('offline: jogo abre', !!(await p.$('#jogo-area .op')));
await vai(p, '#aurora'); await p.waitForSelector('#chat-in');
r = await pergunta('ovo faz mal?'); checa('offline: Aurora responde pelo banco', /ovo/i.test(r));
await p.setOfflineMode(false);
const csp = await p.evaluate(() => window.__csp);
checa('zero violações de CSP', csp.length === 0, csp);

console.log('Desktop (1440×900)');
const d = await pagina(1440, 900, 1);
await d.goto(BASE + '/', { waitUntil: 'networkidle0' }); await d.waitForSelector('body[data-pronto]');
await d.screenshot({ path: SHOTS + '/desktop-1-inicio.png' });
await vai(d, '#banco'); await d.waitForSelector('#lista-banco .item'); await d.screenshot({ path: SHOTS + '/desktop-2-banco.png' });
await vai(d, '#banco/t577'); await d.waitForSelector('dialog[open]'); await dorme(300); await d.screenshot({ path: SHOTS + '/desktop-2b-lentilha.png' }); await d.keyboard.press('Escape');
await vai(d, '#lousa'); await d.waitForSelector('.jogo-card'); await d.screenshot({ path: SHOTS + '/desktop-3-lousa.png' });
await vai(d, '#lousa/rotulo'); await d.waitForSelector('.rotulo-tab'); await d.screenshot({ path: SHOTS + '/desktop-3b-jogo-rotulo.png' });
await vai(d, '#aurora'); await d.waitForSelector('#chat-in'); await d.type('#chat-in', 'Para que serve o brócolis?'); await d.keyboard.press('Enter'); await dorme(800); await d.screenshot({ path: SHOTS + '/desktop-4-aurora.png' });
await vai(d, '#rotulo'); await d.waitForSelector('#r-ac'); await d.screenshot({ path: SHOTS + '/desktop-5-rotulo.png' });
await vai(d, '#sobre'); await dorme(300); await d.screenshot({ path: SHOTS + '/desktop-6-guia.png' });
checa('desktop: navegação lateral visível', await d.$eval('.nav', (e) => getComputedStyle(e).width !== '' && e.getBoundingClientRect().width < 300 && e.getBoundingClientRect().height > 400));

const reais = erros.filter((e) => !/Failed to load resource.*(api|net::ERR_INTERNET_DISCONNECTED)|ERR_INTERNET_DISCONNECTED|503/.test(e));
checa('sem erros de JavaScript no console', reais.length === 0, reais.slice(0, 5));
await b.close();
console.log(`\n${ok} ok, ${falhas.length} falha(s)`); if (falhas.length) { console.log(falhas); process.exit(1); }
