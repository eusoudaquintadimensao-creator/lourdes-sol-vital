// Voz da Aurora: MP3 gravados (XTTS v2) com legenda por frase; leitura do aparelho (Web Speech) só como reserva, sempre sinalizada.
import { lang } from './i18n.js';
let narr = null, audio = null, ouvintes = new Set(), ligada = localStorage.getItem('sv.voz') !== '0';
const frases = (t) => t.split(/(?<=[.!?])\s+/).filter(Boolean);
export const voz = {
  get ligada() { return ligada; },
  set ligada(v) { ligada = !!v; localStorage.setItem('sv.voz', v ? '1' : '0'); if (!v) this.parar(); },
  on(fn) { ouvintes.add(fn); return () => ouvintes.delete(fn); },
  emit(ev) { ouvintes.forEach((f) => f(ev)); },
  async textos() { if (!narr) narr = await (await fetch('/data/narracao.json')).json(); return narr; },
  async tem(id, l = lang()) { const n = await this.textos(); return !!(n[l] && n[l][id]); },
  parar() { if (audio) { audio.pause(); audio.src = ''; audio = null; } if ('speechSynthesis' in window) speechSynthesis.cancel(); this.emit({ tipo: 'fim' }); },
  // toca um clipe gravado; se não existir no idioma, cai para PT (se pedir) ou para a voz do aparelho
  async tocar(id, { l = lang(), forcar = false } = {}) {
    if (!ligada && !forcar) return false;
    const n = await this.textos();
    const txt = n[l] && n[l][id];
    if (!txt) return false;
    this.parar();
    let tempos = null;
    try { const r = await fetch(`/voz/${l}/${id}.json`); if (r.ok) tempos = await r.json(); } catch {}
    const fs = frases(txt);
    return new Promise((res) => {
      const a = new Audio(`/voz/${l}/${id}.mp3`); audio = a; a.preload = 'auto';
      let ult = -1;
      a.addEventListener('timeupdate', () => {
        if (!tempos) return; const t = a.currentTime;
        const i = tempos.frases.findIndex((f) => t >= f.ini && t < f.fim + 0.3);
        if (i >= 0 && i !== ult) { ult = i; this.emit({ tipo: 'frase', texto: fs[i] || '', fonte: 'gravada' }); }
      });
      a.addEventListener('playing', () => this.emit({ tipo: 'inicio', fonte: 'gravada', texto: tempos ? fs[0] : txt }));
      a.addEventListener('ended', () => { audio = null; this.emit({ tipo: 'fim' }); res(true); });
      a.addEventListener('error', () => { audio = null; this.emit({ tipo: 'fim' }); res(this.falar(txt, l)); });
      a.play().catch(() => { this.emit({ tipo: 'fim' }); res(false); });
    });
  },
  // leitura pelo aparelho (respostas novas da IA)
  falar(texto, l = lang()) {
    if (!ligada || !('speechSynthesis' in window) || !texto) return Promise.resolve(false);
    this.parar();
    const code = l === 'en' ? 'en-US' : l === 'es' ? 'es-ES' : 'pt-BR';
    const vs = speechSynthesis.getVoices();
    const v = vs.find((x) => x.lang === code && /female|feminina|luciana|francisca|maria|google/i.test(x.name)) || vs.find((x) => x.lang === code) || vs.find((x) => x.lang.startsWith(l));
    return new Promise((res) => {
      const fs = frases(texto); let i = 0;
      const prox = () => {
        if (i >= fs.length) { this.emit({ tipo: 'fim' }); return res(true); }
        const u = new SpeechSynthesisUtterance(fs[i]); u.lang = code; if (v) u.voice = v; u.rate = 0.98; u.pitch = 1.05;
        u.onstart = () => this.emit({ tipo: i === 0 ? 'inicio' : 'frase', texto: fs[i], fonte: 'aparelho' });
        u.onend = () => { i++; prox(); }; u.onerror = () => { this.emit({ tipo: 'fim' }); res(false); };
        speechSynthesis.speak(u);
      };
      prox();
    });
  },
};
