import { $, el, icono, conectar, sala, despierta, tablero, STATS, signo, estados } from './comun.js';
import { encender, apagar, vozActiva, decir, alCambiarHabla } from './voz.js';
const esc = $('#esc'), cola = []; let v, ocupado = false, pos = {}, efectos = [], cv = null, enlace = location.host;
fetch('api/enlace/' + sala).then(r => r.ok && r.json()).then(d => { if (d) { enlace = d.url; if (v?.fase === 'lobby') pintar(); } }).catch(() => {});
conectar('tv', m => {
  if (m.t === 'noexiste') return esc.replaceChildren(el('div', { class: 'narracion' }, el('h2', {}, 'Sala no encontrada'), el('p', {}, el('a', { href: './' }, 'Crear una nueva'))));
  if (m.t === 'ev' || m.t === 'estado') { cola.push(m); if (!ocupado) seguir(); }
});
despierta();
const dormir = ms => new Promise(r => setTimeout(r, ms));
async function seguir() {
  ocupado = true;
  while (cola.length) { const m = cola.shift(); try { if (m.t === 'estado') { v = m; pintar(); } else await evento(m, cola.length > 14); } catch (e) { console.error(e); } }
  ocupado = false;
}
// ---------- sonido sintetizado ----------
let ac, bajo = 1; alCambiarHabla(h => { bajo = h ? .25 : 1; }); // la música baja mientras habla el narrador
function nota(f, d = .2, tipo = 'triangle', vol = .15, hasta = f, cuando = 0) { if (!ac) return; const t = ac.currentTime + cuando, o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, hasta), t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
function ruido(d = .3, f = 800, vol = .3) { if (!ac) return; const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = vol; s.connect(q).connect(g).connect(ac.destination); s.start(); }
$('#bson').onclick = async e => {
  ac ??= new AudioContext(); ac.resume(); e.target.hidden = true; nota(220, .5); nota(330, .7, 'triangle', .12, 330, .15); ambiente();
  if (!vozActiva()) ponerVoz(); // sonido y voz se encienden juntos
};
async function ponerVoz() {
  const b = $('#bvoz'); b.textContent = 'Buscando voz…'; const ok = await encender();
  b.textContent = ok ? 'Voz: sí' : 'Voz: no disponible'; b.setAttribute('aria-pressed', ok);
  if (ok) { leido = ''; leer(v?.escena?.texto); }
  else await cartel('Esta pantalla no tiene voz en español. En un celular, presionen «Narrar en este celular».', 7000);
}
function ambiente() { // notas lentas al azar en escala menor; más tensas en combate
  if (!document.hidden && v) { const E = [0, 2, 3, 7, 8, 12], pelea = v.fase === 'combate', b = pelea ? 82 : 110; nota(b * 2 ** (E[Math.floor(Math.random() * E.length)] / 12), pelea ? .7 : 2.8, 'sine', .07 * bajo); if (pelea) nota(55, .25, 'sine', .16, 40); }
  setTimeout(ambiente, v?.fase === 'combate' ? 700 : 1900);
}
$('#bvoz').onclick = e => { if (vozActiva()) { apagar(); e.target.textContent = 'Voz: no'; e.target.setAttribute('aria-pressed', false); } else ponerVoz(); };
$('#bfull').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
let leido = ''; function leer(t) { if (!t || t === leido) return; leido = t; decir(t); }

// ---------- eventos ----------
async function cartel(t, ms = 1700) { const c = $('#cartel'); c.textContent = t; c.classList.add('ver'); await dormir(ms); c.classList.remove('ver'); }
async function evento(e, prisa) {
  const k = prisa ? .25 : 1;
  if (e.tipo === 'dado') return tirarDado(e, k);
  if (e.tipo === 'mueve') { const p = pos[e.id] ??= { x: e.camino[0][0], y: e.camino[0][1] }; for (const [x, y] of e.camino) { const a = { ...p }; for (let i = 1; i <= 5; i++) { p.x = a.x + (x - a.x) * i / 5; p.y = a.y + (y - a.y) * i / 5; await dormir(18 * k); } nota(140, .05, 'square', .03); } return; }
  const u = e.id && [...v.jugadores, ...(v.combate?.monstruos || [])].find(x => x.id === e.id), p = e.id && (pos[e.id] || u);
  const flota = (txt, color) => p && efectos.push({ t: performance.now(), d: 1200, tipo: 'txt', x: p.x, y: p.y, txt, color });
  if (e.tipo === 'golpe') { flota(e.n ? `−${e.n}` : 'Bloqueado', '#ff8f6e'); ruido(.2, 600); nota(160, .2, 'sawtooth', .1, 60); await dormir(280 * k); }
  if (e.tipo === 'cura') { flota(`+${e.n}`, '#9ff0a8'); nota(520, .3); nota(780, .4, 'sine', .1, 780, .1); await dormir(280 * k); }
  if (e.tipo === 'escudo') { flota(`Escudo ${e.n}`, '#8fe0ff'); nota(300, .4, 'triangle', .12, 420); await dormir(280 * k); }
  if (e.tipo === 'texto') { flota(e.txt, '#f4ecd2'); await dormir(300 * k); }
  if (e.tipo === 'disparo') { const a = pos[e.de]; if (a) efectos.push({ t: performance.now(), d: 320, tipo: 'rayo', a: { ...a }, x: e.x, y: e.y, color: e.color }); nota(700, .15, 'sawtooth', .05, 200); await dormir(300 * k); }
  if (e.tipo === 'boom') { efectos.push({ t: performance.now(), d: 600, tipo: 'boom', x: e.x, y: e.y, r: e.r }); ruido(.6, 420, .5); await dormir(350 * k); }
  if (e.tipo === 'cae') { nota(200, .6, 'triangle', .14, 50); await dormir(250 * k); }
  if (e.tipo === 'turno') { nota(440, .15); nota(660, .25, 'triangle', .12, 660, .12); }
  if (e.tipo === 'combate') { pos = {}; ruido(.8, 200, .5); await cartel('¡Combate!', 1200); }
  if (e.tipo === 'fase' || e.tipo === 'narra') { leer(e.txt); await cartel(e.txt, Math.min(7000, 1800 + e.txt.length * 35)); }
  if (e.tipo === 'nivel') { [330, 415, 494, 660].forEach((f, i) => nota(f, .4, 'triangle', .13, f, i * .1)); await cartel(`Nivel ${e.n}`, 1700); }
  if (e.tipo === 'victoria') { [262, 330, 392, 523].forEach((f, i) => nota(f, .5, 'triangle', .14, f, i * .12)); await dormir(300); }
  if (e.tipo === 'derrota') { nota(220, 1.6, 'sawtooth', .1, 45); await cartel('La lumbre se apaga…', 2000); }
  if (e.tipo === 'llega') { nota(392, .2); nota(587, .3, 'triangle', .12, 587, .1); }
}
async function tirarDado(e, k) {
  const caja = $('#dado'), c = caja.querySelector('canvas').getContext('2d'); $('#dmot').textContent = `${e.quien}: ${e.motivo}`; $('#dres').textContent = ''; $('#ddet').textContent = ''; caja.classList.add('ver');
  const dibuja = (ang, n, esc, col) => {
    c.clearRect(0, 0, 440, 440); c.save(); c.translate(220, 220); c.rotate(ang); c.scale(esc, esc); const P = r => i => [r * Math.sin(i * Math.PI / 3), -r * Math.cos(i * Math.PI / 3)], o = [0, 1, 2, 3, 4, 5].map(P(180)), t = [0, 2, 4].map(P(108));
    const cara = (ps, f) => { c.beginPath(); ps.forEach(q => c.lineTo(...q)); c.closePath(); c.fillStyle = f; c.fill(); c.strokeStyle = '#10201f'; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(); };
    const L = ['#c9643f', '#a94f33', '#8c3f2c']; [0, 1, 2].forEach(i => { const a = t[i], b = t[(i + 1) % 3], p = o[i * 2], q = o[i * 2 + 1], s = o[(i * 2 + 2) % 6]; cara([a, p, q], L[i]); cara([a, q, b], L[(i + 1) % 3]); cara([b, q, s], L[(i + 2) % 3]); }); cara(t, col);
    c.rotate(-ang); c.fillStyle = '#1d1706'; c.font = '600 92px "Grenze Gotisch",Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 0, 6); c.restore();
  };
  const N = Math.round(16 * k) + 2; for (let i = 0; i < N; i++) { dibuja((N - i) ** 1.7 / 12, 1 + Math.floor(Math.random() * 20), .72 + .28 * i / N, '#f0a765'); if (i % 3 === 0) ruido(.05, 2500, .15); await dormir(28 + i * 3); }
  dibuja(0, e.n, 1, e.n === 20 ? '#9ff0d8' : e.n === 1 ? '#d9694f' : '#f7c35f'); const r = $('#dres');
  r.textContent = e.n === 20 ? '¡Veinte natural!' : e.n === 1 ? 'Pifia' : e.exito ? 'Éxito' : 'Fallo'; r.className = 'res ' + (e.exito ? 'exito' : 'fallo');
  $('#ddet').textContent = `${e.n} ${e.mod ? signo(e.mod) + ' = ' + e.total : ''} contra ${e.contra}${e.descartado !== null && e.descartado !== undefined ? ` (ventaja: se descarta ${e.descartado})` : ''}`;
  if (e.exito) { nota(523, .25); nota(784, .4, 'triangle', .14, 784, .12); } else nota(196, .5, 'triangle', .14, 98);
  await dormir(k < 1 ? 400 : 1300); caja.classList.remove('ver');
}
// ---------- pantallas ----------
function ayudaTV() {
  const j = v.jugadores.find(x => x.id === v.combate.actual); if (!j) return 'Turno del enemigo. Piensen su próximo movimiento.';
  return j.hp <= 0 ? `${j.nombre} ha caído. Cúrenlo para que vuelva.` : `${j.nombre.split(' ')[0]}: muévete y usa una acción desde tu celular.`;
}
const medalla = j => el('span', { class: 'medalla', css: { '--c': j.color } }, icono(j.heroe, '#0c1514'));
function pintar() {
  $('#grupo').replaceChildren(...v.jugadores.map(j => el('div', { class: (v.combate?.actual === j.id ? 'activo ' : '') + (j.on ? '' : 'off') }, medalla(j), el('span', {}, el('strong', {}, j.nombre), el('small', {}, v.fase === 'lobby' ? `${j.persona}: ${j.listo ? 'listo' : 'preparándose'}` : [j.persona, `${j.hp}/${j.maxhp}`, ...estados(j)].join(' · '))), el('div', { class: 'vida' }, el('i', { class: j.hp / j.maxhp < .35 ? 'baja' : '', css: { width: 100 * j.hp / j.maxhp + '%' } })))));
  cv = null; const E = v.escena;
  if (v.fase === 'lobby') return esc.replaceChildren(el('div', { class: 'lobby' }, el('div', {}, el('h1', {}, 'Umbral de Brasas'), el('p', {}, '1. Escanea el código con tu celular. 2. Elige héroe. 3. Presiona «Estoy listo». Si son nuevos, el juego les enseña.'), v.pensando ? el('p', { css: { color: 'var(--lumbre)' } }, 'Escribiendo una historia nueva…') : el('p', { class: 'suave' }, `O entra en ${enlace} y escribe el código.`)), el('div', {}, el('img', { src: 'qr/' + sala, alt: `Código QR para entrar en la sala ${sala}` }), el('p', { class: 'codigo' }, sala))));
  if (v.fase === 'combate') {
    for (const u of [...v.jugadores, ...v.combate.monstruos]) if (u.x !== undefined) pos[u.id] = { x: u.x, y: u.y };
    cv = el('canvas', { 'aria-label': 'Tablero de combate' }); const us = v.combate.orden.map(id => v.jugadores.find(j => j.id === id && !j.fuera) || v.combate.monstruos.find(m => m.id === id)).filter(Boolean);
    return esc.replaceChildren(el('div', { class: 'pelea' }, cv, el('aside', { class: 'lateral' }, el('h2', {}, v.pausa ? 'En pausa' : v.pensando ? 'Narrando…' : `Ronda ${v.combate.ronda}`), el('div', { class: 'orden' }, us.map(u => el('div', { class: u.id === v.combate.actual ? 'activo' : '', css: { '--c': u.color } }, u.nombre))), el('p', { class: 'ayudatv' }, ayudaTV()), el('div', { class: 'log' }, v.diario.slice(-4).map(t => el('p', {}, t))))));
  }
  if (v.fase === 'fin') { leer(E.texto); return esc.replaceChildren(el('div', { class: 'final' }, el('h2', {}, E.titulo), el('p', {}, E.texto), el('div', { class: 'premios' }, v.fin.premios.map(p => el('div', {}, el('h3', {}, p.titulo), el('p', {}, `${p.nombre} (${p.persona})`), el('p', { class: 'suave' }, p.valor)))), el('p', { class: 'suave' }, 'Secretos cumplidos: ' + (v.fin.secretos.filter(s => s.ok).map(s => s.nombre).join(', ') || 'ninguno')))); }
  if (v.cron && (E.abierta || v.fase === 'tiradas')) return cronica(E);
  const P = v.fase === 'prueba' && v.prueba, n = E.opciones?.length || 0;
  esc.replaceChildren(el('div', { class: 'narracion' }, E.previo && el('p', {}, E.previo), el('p', { class: 'suave' }, `${E.lugar} · ${v.oro} de oro${v.pausa ? ' · En pausa' : ''}`), el('h2', {}, E.titulo), !E.charla && el('p', {}, E.texto), E.nota && el('p', { css: { color: 'var(--menta)' } }, E.nota),
    E.charla && el('div', { class: 'charla' }, el('p', { class: 'suave' }, `${E.charla.quien}: ${E.charla.dice}`), el('p', {}, E.charla.texto), E.charla.nota && el('p', { class: 'suave' }, E.charla.nota)),
    v.pensando ? el('p', { css: { color: 'var(--lumbre)' } }, 'La historia se está escribiendo…') : P ? el('div', { class: 'charla' }, el('p', {}, `${P.nombre} se la juega: ${P.motivo}`), el('p', { css: { color: 'var(--lumbre)' } }, `${P.stat}: necesita ${P.dif} con d20 ${signo(P.mod)}. Lanza desde tu celular.`)) :
      n > 1 ? el('div', { class: 'tvop' }, E.opciones.map((o, i) => el('div', {}, o.txt, o.stat && el('span', { css: { color: 'var(--menta)' } }, STATS[o.stat]), el('span', { class: 'votos' }, v.jugadores.filter(j => j.voto === i).map(j => icono(j.heroe, j.color, 26)))))) : n && el('p', { css: { color: 'var(--lumbre)' } }, `En el celular: ${E.opciones[0].txt}`)));
  leer(E.charla ? E.charla.texto : [E.previo, E.texto].filter(Boolean).join(' '));
}
/** Historia abierta: el texto a la izquierda y lo que intenta cada héroe a la derecha. */
function cronica(E) {
  const C = v.cron, hecho = j => {
    const t = v.tiradas?.[j.id], a = v.acciones?.[j.id];
    if (v.fase === 'tiradas') return t ? [el('p', {}, t.motivo), el('p', { css: { color: t.r ? (t.r.exito ? 'var(--menta)' : 'var(--coral)') : 'var(--lumbre)' } }, t.r ? (t.r.trivial ? 'Lo hace sin problema' : `${t.r.exito ? 'Éxito' : 'Fallo'} (${t.r.total} contra ${t.dif})`) : `${t.stat}: lanza desde tu celular, dificultad ${t.dif}`)] : [el('p', { class: 'suave' }, 'Observa')];
    return [el('p', { class: a === undefined ? 'suave' : '' }, a === undefined ? 'Escribiendo…' : a || 'Observa')];
  };
  esc.replaceChildren(el('div', { class: 'cronica' }, el('div', { class: 'narracion' }, el('p', { class: 'suave' }, `${C.titulo} · Acto ${C.acto} de 3 · ${E.lugar} · ${v.oro} de oro${v.pausa ? ' · En pausa' : ''}`), E.previo && el('p', { class: 'previo' }, E.previo), E.nota && el('p', { css: { color: 'var(--menta)' } }, E.nota), el('h2', {}, E.titulo), el('p', {}, E.texto),
    E.charla && el('div', { class: 'charla' }, el('p', { class: 'suave' }, `${E.charla.quien}: ${E.charla.dice}`), el('p', {}, E.charla.texto))),
    el('aside', { class: 'lateral' }, el('h2', {}, v.pensando ? 'La historia se escribe…' : v.fase === 'tiradas' ? 'Que decidan los dados' : '¿Qué hacen?'), v.jugadores.map(j => el('div', { class: 'intento', css: { '--c': j.color } }, el('b', {}, j.nombre.split(' ')[0]), hecho(j))), el('div', { class: 'relojes' }, reloj('Avance', C.progreso, C.meta, 'var(--menta)'), reloj('Peligro', C.peligro, C.limite, 'var(--coral)')))));
  leer(E.charla ? E.charla.texto : [E.previo, E.texto].filter(Boolean).join(' '));
}
const reloj = (t, n, max, color) => el('div', { role: 'img', 'aria-label': `${t}: ${n} de ${max}` }, el('span', {}, t), Array.from({ length: max }, (_, i) => el('i', { css: { background: i < n ? color : 'transparent', 'border-color': color } })));
// ---------- paisajes pintados por código ----------
const cielo = $('#cielo'), chispas = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), v: .3 + Math.random(), r: Math.random() }));
const TONOS = { castillo: ['#232a45', '#6f6276', '#171b2d'], montana: ['#27404f', '#8a8378', '#1a2a30'], mar: ['#16323f', '#5c8488', '#0e2530'], desierto: ['#3a3550', '#b07f5c', '#33251f'], villa: ['#1c3440', '#47605f', '#152b2c'], bosque: ['#182f2f', '#52695a', '#10231f'], mina: ['#141f27', '#33454a', '#0d171a'], templo: ['#1e2438', '#4b5273', '#131829'], abismo: ['#0c1720', '#5a3d3f', '#0b1216'] };
let fondo = document.createElement('canvas'), claveFondo = '';
function paisaje(tipo, w, h) {
  fondo.width = w; fondo.height = h; const c = fondo.getContext('2d'), [a, b, s] = TONOS[tipo]; let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h);
  let semilla = tipo.length * 97 + tipo.charCodeAt(0); const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647; rnd(); rnd();
  for (let capa = 0; capa < 3; capa++) {
    c.globalAlpha = .4 + capa * .3; c.fillStyle = s; const base = h * (.55 + capa * .13); c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 40; x += 40) c.lineTo(x, base + Math.sin(x / w * 7 + capa * 2) * h * .04 - rnd() * h * .025); c.lineTo(w, h); c.fill();
    for (let i = 0; i < 9; i++) {
      const x = (i + rnd()) * w / 9, e = h * (.08 + rnd() * .12) * (1 + capa * .4);
      if (tipo === 'villa') { c.fillRect(x, base - e * .7, e * .8, e + h * .1); c.beginPath(); c.moveTo(x - e * .12, base - e * .68); c.lineTo(x + e * .4, base - e * 1.25); c.lineTo(x + e * .92, base - e * .68); c.fill(); if (rnd() > .5) { c.fillStyle = '#f7c35f'; c.fillRect(x + e * .3, base - e * .42, e * .13, e * .18); c.fillStyle = s; } }
      else if (tipo === 'bosque') { c.lineWidth = e * .09; c.strokeStyle = s; c.beginPath(); c.moveTo(x, base + h * .1); c.lineTo(x + e * .1, base - e * 2); for (let r = 0; r < 5; r++) { const y = base - e * (.5 + r * .3), q = r % 2 ? 1 : -1; c.moveTo(x + e * .06, y); c.lineTo(x + q * e * .6, y - e * .45); } c.stroke(); }
      else if (tipo === 'castillo') { const an = e * .55; c.fillRect(x, base - e * 1.5, an, e * 1.5 + h * .1); for (let q = 0; q < 3; q++) c.fillRect(x - e * .06 + q * an * .4, base - e * 1.68, an * .24, e * .2); if (rnd() > .5) { c.fillStyle = '#f7c35f'; c.fillRect(x + an * .4, base - e * 1.1, an * .16, e * .2); c.fillStyle = s; } }
      else if (tipo === 'montana') { c.beginPath(); c.moveTo(x - e * 1.3, base + h * .06); c.lineTo(x + e * .2, base - e * 1.7); c.lineTo(x + e * .5, base - e * 1.2); c.lineTo(x + e * 1.7, base + h * .06); c.fill(); }
      else if (tipo === 'mar') { if (i % 5 === 1) { c.fillRect(x + e * .5, base - e * 1.3, e * .06, e * 1.3); c.beginPath(); c.moveTo(x + e * .6, base - e * 1.25); c.lineTo(x + e * 1.2, base - e * .4); c.lineTo(x + e * .6, base - e * .4); c.fill(); c.beginPath(); c.moveTo(x, base - e * .25); c.lineTo(x + e * 1.3, base - e * .25); c.lineTo(x + e, base + h * .03); c.lineTo(x + e * .2, base + h * .03); c.fill(); } }
      else if (tipo === 'desierto') { if (i % 3 === 0) { c.beginPath(); c.moveTo(x - e, base + h * .05); c.lineTo(x + e * .3, base - e * 1.1); c.lineTo(x + e * 1.6, base + h * .05); c.fill(); } }
      else { const inv = capa < 2 || tipo === 'mina'; c.beginPath(); c.moveTo(x, inv ? 0 : h); c.lineTo(x + e * (tipo === 'templo' ? .05 : .35), inv ? e * 2.6 : base - e); c.lineTo(x + e * (tipo === 'templo' ? .55 : .5), inv ? e * 2.5 : base - e); c.lineTo(x + e * .7, inv ? 0 : h); c.fill(); }
    }
  }
  c.globalAlpha = 1; g = c.createLinearGradient(0, h * .3, 0, h); g.addColorStop(0, '#0a161500'); g.addColorStop(1, '#0a1615dd'); c.fillStyle = g; c.fillRect(0, 0, w, h);
}
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
function cuadro(t) {
  requestAnimationFrame(cuadro); const w = innerWidth, h = innerHeight, tipo = TONOS[v?.escena?.fondo] ? v.escena.fondo : 'villa', k = tipo + w + h;
  if (k !== claveFondo) { claveFondo = k; cielo.width = w; cielo.height = h; paisaje(tipo, w, h); }
  const c = cielo.getContext('2d'); c.drawImage(fondo, 0, 0);
  if (!quieto) for (const p of chispas) { p.y -= p.v * .0009; if (p.y < 0) { p.y = 1; p.x = Math.random(); } c.globalAlpha = .7 * p.y; c.fillStyle = p.r > .4 ? '#f7c35f' : '#e8795a'; c.beginPath(); c.arc((p.x + Math.sin(t / 2500 + p.r * 9) * .012) * w, p.y * h, 1 + p.r * 2.4, 0, 7); c.fill(); } c.globalAlpha = 1;
  if (!cv?.isConnected) return;
  const r = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
  const x = cv.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); const g = tablero(x, W, H, v, { pos: u => pos[u.id] || u, t, nombres: true });
  efectos = efectos.filter(e => t - e.t < e.d);
  for (const e of efectos) {
    const f = Math.max(0, (t - e.t) / e.d), X = g.ox + (e.x + .5) * g.k, Y = g.oy + (e.y + .5) * g.k; x.globalAlpha = 1 - f;
    if (e.tipo === 'txt') { x.font = `600 ${g.k * .52}px "Grenze Gotisch",Georgia,serif`; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = '#0a1413'; x.strokeText(e.txt, X, Y - f * g.k * .9); x.fillStyle = e.color; x.fillText(e.txt, X, Y - f * g.k * .9); }
    else if (e.tipo === 'rayo') { const A = g.ox + (e.a.x + .5) * g.k, B = g.oy + (e.a.y + .5) * g.k; x.fillStyle = e.color; x.globalAlpha = 1; for (let i = 0; i < 5; i++) { const q = Math.max(0, f - i * .06); x.beginPath(); x.arc(A + (X - A) * q, B + (Y - B) * q, g.k * (.15 - i * .02), 0, 7); x.fill(); } }
    else { x.fillStyle = '#f7a24a'; x.beginPath(); x.arc(X, Y, (e.r + .5) * g.k * Math.sqrt(f), 0, 7); x.fill(); }
  }
  x.globalAlpha = 1;
}
requestAnimationFrame(cuadro);
// Los mandos se esconden durante la partida y vuelven al tocar la pantalla o mover el ratón.
let tMandos; const mandos = $('.mandos');
const mostrarMandos = () => { mandos.classList.remove('oculto'); clearTimeout(tMandos); tMandos = setTimeout(() => { if (v && v.fase !== 'lobby') mandos.classList.add('oculto'); else mostrarMandos(); }, 4000); };
for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, mostrarMandos);
mostrarMandos();
