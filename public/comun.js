// Piezas compartidas: conexión, iconos dibujados a mano y utilidades.
export const $ = s => document.querySelector(s);
export function el(tag, attrs = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'css') { for (const p in v) e.style.setProperty(p, v[p]); } else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...hijos.flat().filter(h => h !== null && h !== undefined && h !== false)); return e;
}
export const STATS = { fue: 'Fuerza', agi: 'Agilidad', men: 'Mente', car: 'Carisma' };
export const signo = n => (n >= 0 ? '+' : '−') + Math.abs(n);
export const mem = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin espacio */ } } };

// Siluetas en una caja de 24x24
export const ICONOS = {
  bruna: 'M3 6h13l5 3-5 3h-3l1 4h3v4H6v-4h3l1-4H8C5 12 3 9 3 6z',
  ciro: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 3-7 1 1 2 2 2 4 1-2 2-5 1-9z',
  nerea: 'M5 3c9 1 15 7 16 16l-2-1C17 11 13 7 6 5zM3 21l1-5 2 1L16 7l-1-2 5-1-1 5-2-1L7 18l1 2z',
  mateo: 'M20 3C9 3 4 8 5 16l-2 4 2 1 2-3c8 1 13-4 13-15zM8 15c2-4 5-6 8-8-2 4-4 6-8 8z',
  lince: 'M4 3l4 4h8l4-4 1 9-4 7-5 3-5-3-4-7zM8 11l1 3 2-1zM16 11l-1 3-2-1z',
  tadeo: 'M19 2l3 3-3 1-5 6c2 4-1 9-6 10-4 0-6-3-5-7 1-4 5-6 8-5l5-6zM8 14a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  dragon: 'M2 5l6 3 3-5 2 5 9-2-4 5 3 4-5-1c0 4-3 7-8 7l-5 2 2-4c3 0 5-1 5-3-3 1-6 0-8-3l5-1zM14 9l-1 2 3-1z',
  caballero: 'M12 1l2 4c4 1 6 4 6 8v6l-5 4v-8h2v-3H7v3h2v8l-5-4v-6c0-4 2-7 6-8zM11 15h2v8h-2z',
  hueso: 'M12 2c5 0 8 3 8 8 0 3-1 5-3 6v3H7v-3c-2-1-3-3-3-6 0-5 3-8 8-8zM8 9v4h3V9zM13 9v4h3V9zM11 14l1-1 1 1v1h-2zM8 20h2v2H8zM11 20h2v2h-2zM14 20h2v2h-2z',
  lobo: 'M3 2l6 4h6l6-4-1 9-3 4-3 7h-4l-3-7-3-4zM7 10l1 2 3 1zM17 10l-1 2-3 1zM11 18h2l-1 2z',
  mago: 'M13 1l4 10h4l1 3H2l1-3h4l3-7zM7 15h10l-1 4-4 4-4-4zM9 16v2h2zM15 16v2h-2z',
  trasgo: 'M1 7l6 2c1-4 9-4 10 0l6-2-5 7c0 4-3 7-6 7s-6-3-6-7zM8 11l1 2 2 0zM16 11l-1 2-2 0zM9 16h6l-1 2h-4z',
  muneco: 'M12 2a4 4 0 0 1 2 7.500V11h8v3h-8l4 8h-3l-3-6-3 6H6l4-8H2v-3h8V9.500A4 4 0 0 1 12 2z',
  tiznado: 'M12 3c5 0 7 4 6 8l3 4-4 1 1 5-4-3-2 4-2-4-4 3 1-5-4-1 3-4c-1-4 1-8 6-8zM8 9v3h3zM16 9v3h-3z',
  escupe: 'M4 10c0-5 4-7 8-7s8 3 8 7c0 3-2 5-4 6l-1 5-3-3-3 3-1-5c-2-1-4-3-4-6zM8 8v3l3-1zM16 8v3l-3-1zM10 13h4l-2 3z',
  costra: 'M6 3h12l3 6-2 5 1 7h-6v-5h-4v5H4l1-7-2-5zM8 8v2h3V8zM13 8v2h3V8z',
  susurro: 'M12 2c5 0 8 4 7 10-1 5 2 6 1 10-3 0-4-2-5-4-1 2-2 4-4 4-1-2-2-3-3-4-1 1-3 2-5 1 3-3 1-6 1-9 0-5 3-8 8-8zM9 8a1 2 0 1 0 .1 0zM15 8a1 2 0 1 0 .1 0z',
  madre: 'M12 5c4 0 6 3 6 6l5-3-3 6 3 5-6-2c-1 3-3 4-5 4s-4-1-5-4l-6 2 3-5-3-6 5 3c0-3 2-6 6-6zM9 10l1 3 1-2zM15 10l-1 3-1-2zM12 1l2 3h-4z',
  rey: 'M4 2l4 4 4-5 4 5 4-4-1 8v7l-4 5h-6l-4-5v-7zM8 12v2l3 1v-2zM16 12v2l-3 1v-2zM11 17h2v3h-2z'
};
export function icono(id, color, tam = 40) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', tam); s.setAttribute('height', tam); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', ICONOS[id]); p.setAttribute('fill', color); p.setAttribute('fill-rule', 'evenodd'); s.append(p); return s;
}
export const trazos = Object.fromEntries(Object.entries(ICONOS).map(([k, d]) => [k, new Path2D(d)]));

export const sala = (new URLSearchParams(location.search).get('sala') || '').toUpperCase();
function miToken() {
  let t = mem.get('ub-token');
  if (!t) { t = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); mem.set('ub-token', t); }
  return t;
}
/** Conexión con reconexión automática; devuelve el guardado si el servidor se reinició. */
export function conectar(rol, alRecibir) {
  let ws, espera = 500, fin = false;
  const barra = el('div', { class: 'conexion', role: 'status', hidden: true }, 'Reconectando…'); document.body.append(barra);
  const abrir = () => {
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    ws.onopen = () => {
      espera = 500; barra.hidden = true;
      const g = JSON.parse(mem.get('ub-guardado') || 'null');
      ws.send(JSON.stringify({ t: 'entrar', sala, rol, token: rol === 'jugador' ? miToken() : undefined, clave: rol === 'master' ? mem.get('ub-clave-' + sala) : undefined, guardado: g?.codigo === sala ? g.datos : undefined }));
    };
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.t === 'guardado') return mem.set('ub-guardado', JSON.stringify({ codigo: m.codigo, seq: m.seq, datos: m.datos, fecha: Date.now() }));
      if (m.t === 'noexiste') { fin = true; ws.close(); }
      if (m.t !== 'pong') alRecibir(m);
    };
    ws.onclose = () => { if (fin) return; barra.hidden = false; setTimeout(abrir, espera); espera = Math.min(8000, espera * 1.7); };
  };
  abrir();
  setInterval(() => ws.readyState === 1 && ws.send('{"t":"ping"}'), 25000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ws.readyState === 1) ws.send('{"t":"ping"}'); });
  return m => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
}
export async function despierta() {
  const pedir = () => navigator.wakeLock?.request('screen').catch(() => {});
  pedir(); document.addEventListener('visibilitychange', () => { if (!document.hidden) pedir(); });
}
let tAviso; export function avisar(txt) {
  let a = $('.aviso'); if (!a) document.body.append(a = el('div', { class: 'aviso', role: 'status' }));
  a.textContent = txt; a.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), 3200);
}
export const estados = u => [u.escudo ? `Escudo ${u.escudo}` : 0, u.est?.quemado ? 'Quemado' : 0, u.est?.aturdido ? 'Aturdido' : 0].filter(Boolean);

/** Pinta el tablero. pos permite pasar posiciones animadas. */
export function tablero(ctx, w, h, v, { pos = u => u, celdas = [], blancos = [], t = 0, nombres = false } = {}) {
  const M = v.combate.mapa, C = M[0].length, F = M.length, k = Math.min(w / C, h / F), ox = (w - k * C) / 2, oy = (h - k * F) / 2;
  ctx.clearRect(0, 0, w, h);
  for (let y = 0; y < F; y++) for (let x = 0; x < C; x++) {
    const X = ox + x * k, Y = oy + y * k, ch = M[y][x], r = ((x * 73 + y * 151) % 17) / 17;
    if (ch === '#') {
      ctx.fillStyle = '#0a1817'; ctx.fillRect(X, Y, k + 1, k + 1); ctx.fillStyle = `rgb(${48 + r * 14},${74 + r * 14},${71 + r * 12})`;
      ctx.beginPath(); ctx.roundRect(X + k * .05, Y + k * .02, k * .9, k * .8, k * .16); ctx.fill();
    } else {
      ctx.fillStyle = `rgb(${27 + r * 9},${49 + r * 9},${48 + r * 9})`; ctx.fillRect(X, Y, k - 1, k - 1);
      if (ch === '~') { ctx.fillStyle = `rgba(226,104,66,${.55 + .2 * Math.sin(t / 500 + x * 2 + y)})`; ctx.fillRect(X, Y, k - 1, k - 1); ctx.fillStyle = '#f7c35f'; for (let i = 0; i < 3; i++) ctx.fillRect(X + ((r * 7 + i * .31) % .85) * k, Y + ((r * 5 + i * .27) % .85) * k, k * .1, k * .06); }
      if (ch === 'o') { ctx.fillStyle = '#8c4a33'; ctx.beginPath(); ctx.roundRect(X + k * .22, Y + k * .14, k * .56, k * .7, k * .14); ctx.fill(); ctx.fillStyle = '#f7c35f'; ctx.fillRect(X + k * .22, Y + k * .3, k * .56, k * .07); ctx.fillRect(X + k * .22, Y + k * .62, k * .56, k * .07); }
    }
  }
  ctx.fillStyle = 'rgba(127,214,190,.3)'; for (const c of celdas) { const [x, y] = c.split(',').map(Number); ctx.beginPath(); ctx.roundRect(ox + x * k + 2, oy + y * k + 2, k - 5, k - 5, 5); ctx.fill(); }
  const us = [...v.jugadores.filter(j => v.combate.orden.includes(j.id) && !j.fuera).map(j => ({ ...j, icono: j.heroe, heroe: true })), ...v.combate.monstruos];
  for (const u of us) {
    const p = pos(u), X = ox + (p.x + .5) * k, Y = oy + (p.y + .5) * k, R = k * (u.jefe ? .5 : .41);
    ctx.save(); ctx.globalAlpha = u.hp > 0 ? 1 : .45;
    if (v.combate.actual === u.id) { ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = k * .06; ctx.beginPath(); ctx.arc(X, Y, R + k * (.07 + .03 * Math.sin(t / 200)), 0, 7); ctx.stroke(); }
    ctx.beginPath(); if (u.heroe) ctx.arc(X, Y, R, 0, 7); else { for (let i = 0; i < 6; i++) ctx.lineTo(X + R * Math.cos(i * Math.PI / 3), Y + R * Math.sin(i * Math.PI / 3)); ctx.closePath(); }
    ctx.fillStyle = u.heroe ? u.color : '#0c1514'; ctx.fill(); ctx.lineWidth = Math.max(1.5, k * .05); ctx.strokeStyle = u.escudo ? '#8fe0ff' : u.heroe ? '#0c1514' : u.color; ctx.stroke();
    ctx.translate(X - R * .66, Y - R * .66); ctx.scale(R * 1.32 / 24, R * 1.32 / 24); ctx.fillStyle = u.heroe ? '#0c1514' : u.color; ctx.fill(trazos[u.icono], 'evenodd'); ctx.restore();
    ctx.fillStyle = '#0a1413'; ctx.fillRect(X - R * .8, Y + R * .78, R * 1.6, k * .12); ctx.fillStyle = u.heroe ? '#8fd694' : '#e2694a'; ctx.fillRect(X - R * .8, Y + R * .78, R * 1.6 * Math.max(0, u.hp / u.maxhp), k * .12);
    if (u.est?.quemado || u.est?.aturdido) { ctx.fillStyle = u.est.aturdido ? '#d6c2ff' : '#ff9b4a'; ctx.beginPath(); ctx.arc(X + R * .75, Y - R * .75, k * .11, 0, 7); ctx.fill(); }
    if (nombres) { ctx.font = `600 ${Math.round(k * .19)}px "Alegreya Sans",sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#0a1413'; const n = u.nombre.split(' ')[0] + (u.nombre.match(/ \d+$/) || ''); ctx.strokeText(n, X, Y - R - k * .06); ctx.fillStyle = '#f4ecd2'; ctx.fillText(n, X, Y - R - k * .06); }
  }
  for (const b of blancos) { let p; if (b.startsWith('b:')) { const [x, y] = b.slice(2).split(',').map(Number); p = { x, y }; } else p = pos(us.find(u => u.id === b) || { x: -9, y: -9 }); ctx.strokeStyle = '#ffd76e'; ctx.lineWidth = 3; ctx.strokeRect(ox + p.x * k + 2, oy + p.y * k + 2, k - 5, k - 5); }
  return { k, ox, oy };
}
