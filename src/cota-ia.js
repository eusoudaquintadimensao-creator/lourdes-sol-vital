// Cota global diária de chamadas de IA (Workers AI) · um Durable Object por Worker, sem IP, sem texto, só um número por dia (UTC).
// Uso:  import { CotaIA, cotaGlobal } from './cota-ia.js';  export { CotaIA };
//       if (!(await cotaGlobal(env, 'aurora', 250))) → devolva uma resposta educada (a IA descansa até amanhã).
// wrangler: durable_objects.bindings [{ name: "COTA", class_name: "CotaIA" }] + migrations new_sqlite_classes ["CotaIA"].
// Se o DO falhar, entra um contador de emergência na memória da instância (nunca deixa a cota aberta sem limite).
import { DurableObject } from 'cloudflare:workers';

export class CotaIA extends DurableObject {
  async usa(chave, max) {
    const dia = new Date().toISOString().slice(0, 10);
    const k = 'c:' + chave + ':' + dia;
    const n = ((await this.ctx.storage.get(k)) || 0) + 1;
    if (n > max) return { ok: false, n: n - 1, max, dia };
    await this.ctx.storage.put(k, n);
    if (n === 1) { // primeiro uso do dia: apaga contadores de dias anteriores
      const velhos = [...(await this.ctx.storage.list({ prefix: 'c:' + chave + ':' })).keys()].filter((x) => x !== k);
      if (velhos.length) await this.ctx.storage.delete(velhos);
    }
    return { ok: true, n, max, dia };
  }
  async estado(chave) {
    const dia = new Date().toISOString().slice(0, 10);
    return { dia, n: (await this.ctx.storage.get('c:' + chave + ':' + dia)) || 0 };
  }
}

const EMERG = new Map(); // só se o Durable Object falhar: contador por instância (limite = max/4, conservador)
export async function cotaGlobal(env, chave, max) {
  const teto = Math.max(1, parseInt(env.COTA_IA_DIA || '', 10) || max);
  try {
    if (env.COTA) {
      const r = await env.COTA.get(env.COTA.idFromName('cota-global-v1')).usa(chave, teto);
      return r.ok;
    }
  } catch (e) { console.log('cota-do', String((e && e.message) || e).slice(0, 80)); }
  const dia = new Date().toISOString().slice(0, 10), k = chave + ':' + dia;
  const n = (EMERG.get(k) || 0) + 1; EMERG.set(k, n);
  if (EMERG.size > 20) for (const x of EMERG.keys()) if (!x.endsWith(dia)) EMERG.delete(x);
  return n <= Math.max(5, Math.floor(teto / 4));
}
