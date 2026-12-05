// Gera public/sw.js com a lista de pré-cache e a versão (hash do conteúdo). Áudios ficam fora do pré-cache.
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), P = R + '/public';
const lista = ['/', '/manifest.webmanifest'];
const andar = (d) => { for (const f of fs.readdirSync(P + d)) { const rel = d + '/' + f, st = fs.statSync(P + rel); if (st.isDirectory()) { if (rel !== '/voz') andar(rel); } else if (!/^\/(sw\.js|_headers|index\.html)$/.test(rel) && !/\.map$/.test(rel) && rel !== '/img/icone-maskable-512.png') lista.push(rel); } };
andar('');
const h = crypto.createHash('sha256'); h.update(fs.readFileSync(P + '/index.html')); for (const f of lista.filter((x) => x !== '/')) h.update(f + fs.readFileSync(P + f));
for (const f of fs.readdirSync(P + '/voz', { recursive: true })) h.update(String(f));
const ver = h.digest('hex').slice(0, 10);
fs.writeFileSync(P + '/sw.js', fs.readFileSync(R + '/tools/sw.template.js', 'utf8').replace('__VERSAO__', ver).replace('__ARQUIVOS__', JSON.stringify([...new Set(lista)])));
const kb = lista.filter((x) => x !== '/').reduce((s, f) => s + fs.statSync(P + f).size, 0) / 1024;
console.log(`sw.js versão ${ver}: ${lista.length} arquivos, ${Math.round(kb)} KB pré-cache`);
