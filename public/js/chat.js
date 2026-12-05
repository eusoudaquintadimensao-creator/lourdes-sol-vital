// Aurora: conversa com IA na nuvem (Worker /api/chat, Workers AI) e reserva offline pelo banco do aparelho.
import { S, t, lang } from './i18n.js';
import { h, limpar, orbe } from './ui.js';
import { D, registrar, abrirAlimento } from './app.js';
import { respostaLocal, risco } from './nucleo.js';
import { voz } from './voz.js';

let hist = [], ia = null;
async function config() {
  if (ia !== null) return ia;
  try { const r = await fetch('/api/config', { cache: 'no-store' }); ia = r.ok && (await r.json()).ia === true; } catch { ia = false; }
  return ia;
}
async function perguntarNuvem(msgs) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 25000);
  try {
    const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mensagens: msgs, idioma: lang(), grupo: localStorage.getItem('sv.grupo') || '' }), signal: ctl.signal });
    if (!r.ok) throw new Error('http ' + r.status);
    return await r.json();
  } finally { clearTimeout(tm); }
}
registrar('aurora', async (el) => {
  limpar(el); const L = S[lang()];
  const orb = orbe(true);
  const status = h('p', { class: 'status', id: 'ia-status' }, h('i'), h('span', null, '…'));
  const leg = h('p', { class: 'legenda-voz', 'aria-hidden': 'true' });
  const msgs = h('div', { class: 'msgs', id: 'msgs', role: 'log', 'aria-live': 'polite', 'aria-label': t('auroraT') });
  const inp = h('input', { type: 'text', id: 'chat-in', placeholder: t('chatPh'), 'aria-label': t('chatPh'), maxlength: '600', autocomplete: 'off' });
  const env = h('button', { class: 'btn sun', type: 'submit', id: 'chat-env' }, t('enviar'));
  const vozBt = h('button', { class: 'icon-btn', type: 'button', 'aria-pressed': String(voz.ligada), 'aria-label': voz.ligada ? t('vozOn') : t('vozOff'), title: voz.ligada ? t('vozOn') : t('vozOff'), onclick: () => { voz.ligada = !voz.ligada; vozBt.setAttribute('aria-pressed', String(voz.ligada)); vozBt.textContent = voz.ligada ? '🔊' : '🔇'; vozBt.setAttribute('aria-label', voz.ligada ? t('vozOn') : t('vozOff')); } }, voz.ligada ? '🔊' : '🔇');
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mic = SR ? h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('falar'), onclick: () => {
    const r = new SR(); r.lang = lang() === 'en' ? 'en-US' : lang() === 'es' ? 'es-ES' : 'pt-BR'; r.interimResults = false;
    mic.textContent = '…'; inp.placeholder = t('ouvindo'); r.onresult = (e) => { inp.value = e.results[0][0].transcript; enviar(); }; r.onend = () => { mic.textContent = '🎙️'; inp.placeholder = t('chatPh'); }; r.start();
  } }, '🎙️') : null;
  const form = h('form', { class: 'composer', onsubmit: (e) => { e.preventDefault(); enviar(); } }, inp, mic || vozBt, env);
  const sug = h('div', { class: 'row' }, L.sugest.map((q) => h('button', { class: 'chip', type: 'button', onclick: () => { inp.value = q; enviar(); } }, q)));
  voz.on((e) => { if (e.tipo === 'fim') { orb.classList.remove('fala'); leg.textContent = ''; } else { orb.classList.add('fala'); leg.textContent = e.texto || ''; } });
  function bolha(quem, texto, extra = {}) {
    const meta = h('span', { class: 'meta' });
    const b = h('div', { class: 'msg ' + quem + (extra.urgente ? ' urg' : '') }, texto, quem === 'ela' ? meta : null);
    if (quem === 'ela') {
      meta.append(h('span', null, extra.origem === 'nuvem' ? '☁︎ ' + t('online') : '⌂ ' + t('offline').split(':')[0]));
      if (extra.fonte && extra.fonte !== 'banco' && extra.fonte !== 'seguranca') meta.append(h('span', null, '· ' + extra.fonte));
      (extra.alimentos || []).forEach((id) => { const a = D.byId.get(id); if (a) meta.append(h('button', { class: 'chip', type: 'button', onclick: () => abrirAlimento(id) }, a.n.split(',')[0] + ' · ' + a.s)); });
      const play = h('button', { class: 'chip', type: 'button', onclick: () => (extra.audio ? voz.tocar(extra.audio, { forcar: true }) : voz.falar(texto)) }, '▶ ' + (extra.audio ? t('vozGravada') : t('vozAparelho')));
      meta.append(play);
    }
    msgs.append(b); msgs.scrollTop = msgs.scrollHeight; return b;
  }
  async function enviar() {
    const q = inp.value.trim(); if (!q) return; inp.value = '';
    bolha('eu', q); hist.push({ role: 'user', content: q }); hist = hist.slice(-10);
    const pens = h('div', { class: 'msg ela muted' }, t('pensando')); msgs.append(pens); env.disabled = true;
    let r = null, origem = 'local';
    const rk = risco(q);
    if (!rk && (await config())) {
      try { const x = await perguntarNuvem(hist); if (x && x.resposta) { r = { texto: x.resposta, urgente: x.urgente, alimentos: x.alimentos || [] }; origem = 'nuvem'; } } catch { /* cai para o banco */ }
    }
    if (!r) { r = respostaLocal(D.foods, D.base, D.conteudo, q, lang(), S[lang()]); if (ia && !rk) r.texto = t('erroIA') + '\n' + r.texto; }
    pens.remove(); env.disabled = false;
    hist.push({ role: 'assistant', content: r.texto });
    bolha('ela', r.texto, { ...r, origem });
    if (voz.ligada) { if (r.audio) voz.tocar(r.audio); else voz.falar(r.texto.replace(t('erroIA'), '')); }
  }
  el.append(h('div', { class: 'grid-phi' },
    h('div', { class: 'card chat' }, h('div', null, h('div', { class: 'row' }, orb, h('div', null, h('h1', null, t('auroraT')), status)), h('p', { class: 'muted' }, t('auroraS')), leg, sug), msgs, form),
    h('div', null, h('div', { class: 'card' }, h('h3', null, t('vozT')), h('p', null, t('vozS')), h('div', { class: 'row' }, vozBt === form.querySelector('.icon-btn') ? null : vozBt)), h('p', { class: 'emerg' }, t('emerg')), h('footer', { class: 'aviso' }, t('aviso')))));
  bolha('ela', lang() === 'pt' ? D.narr.pt.intro : D.narr[lang()].intro, { audio: 'intro', origem: 'local' });
  const on = await config();
  status.className = 'status' + (on ? ' on' : ''); status.lastChild.textContent = on ? t('online') + ' · Workers AI' : t('offline');
  const pend = sessionStorage.getItem('sv.perg'); if (pend) { sessionStorage.removeItem('sv.perg'); inp.value = pend; enviar(); }
});
registrar('aurora:rota', () => { const pend = sessionStorage.getItem('sv.perg'); if (pend) { sessionStorage.removeItem('sv.perg'); const i = document.getElementById('chat-in'); i.value = pend; i.form.requestSubmit(); } });
