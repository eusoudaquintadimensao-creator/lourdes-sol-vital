// Gera ícones PNG e a imagem Open Graph com o Chrome headless.
import puppeteer from 'puppeteer-core';
import path from 'path'; import fs from 'fs'; import { fileURLToPath } from 'url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const p = await b.newPage();
for (const [n, sz, pad] of [['icone-192.png', 192, 0], ['icone-512.png', 512, 0], ['icone-180.png', 180, 0], ['icone-maskable-512.png', 512, 1]]) {
  await p.setViewport({ width: sz, height: sz });
  fs.writeFileSync(`${R}/tools/_ic.html`, `<body style="margin:0;background:#110f0c"><img src="../public/img/icone.svg" style="width:${pad ? sz * 0.8 : sz}px;height:${pad ? sz * 0.8 : sz}px;margin:${pad ? sz * 0.1 : 0}px;display:block"></body>`);
  await p.goto(`file://${R}/tools/_ic.html`);
  await new Promise((r) => setTimeout(r, 300));
  await p.screenshot({ path: `${R}/public/img/${n}`, omitBackground: false });
}
await p.setViewport({ width: 1200, height: 630 });
await p.goto(`file://${R}/tools/og.html`); await new Promise((r) => setTimeout(r, 600));
await p.screenshot({ path: `${R}/public/img/og.jpg`, type: 'jpeg', quality: 86 });
fs.unlinkSync(`${R}/tools/_ic.html`); await b.close(); console.log('imagens ok');
