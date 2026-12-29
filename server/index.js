import http from 'node:http';
import os from 'node:os';
import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';
import QRCode from 'qrcode';
import { WebSocketServer } from 'ws';
import { Sala } from './sala.js';
import { TEMAS } from './cronica.js';
import { abrir } from './guardado.js';
import { iaActiva } from './ia.js';

const PUERTO = Number(process.env.PORT) || 3000, MAX_SALAS = 60;
const salas = new Map(), app = express();
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ', esCodigo = c => typeof c === 'string' && /^[A-Z]{4}$/.test(c);
const nuevoCodigo = () => { let c; do c = Array.from({ length: 4 }, () => LETRAS[randomInt(LETRAS.length)]).join(''); while (salas.has(c)); return c; };

function ipLocal() {
  const todas = Object.entries(os.networkInterfaces()).flatMap(([n, a]) => a.filter(x => x.family === 'IPv4' && !x.internal).map(x => ({ n, ip: x.address })));
  return (todas.find(x => !/virtual|vethernet|wsl|docker|vpn/i.test(x.n)) || todas[0])?.ip || 'localhost';
}
function base(req) {
  if (process.env.RENDER_EXTERNAL_URL) return process.env.RENDER_EXTERNAL_URL;
  const host = String(req.headers.host || '').replace(/^(localhost|127\.0\.0\.1)/, ipLocal());
  return `http://${host}`;
}

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((q, r, n) => { r.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' }); n(); });
app.get('/salud', (q, r) => r.json({ ok: true, salas: salas.size, ia: iaActiva() }));
app.get('/api/temas', (q, r) => r.json(Object.entries(TEMAS).map(([id, t]) => ({ id, nombre: t.nombre, desc: t.desc }))));
const creadas = new Map();
app.post('/api/crear', express.json({ limit: '1kb' }), (q, r) => {
  const ahora = Date.now(), veces = (creadas.get(q.ip) || []).filter(t => ahora - t < 600000);
  if (veces.length >= 15 || salas.size >= MAX_SALAS) return r.status(429).json({ error: 'Hay demasiadas salas abiertas. Prueba en unos minutos.' });
  creadas.set(q.ip, [...veces, ahora]);
  const codigo = nuevoCodigo(), clave = randomBytes(18).toString('base64url');
  const b = q.body || {}, modo = ['cronica', 'expedicion'].includes(b.modo) ? b.modo : 'campana';
  salas.set(codigo, new Sala(codigo, modo, clave, 1, typeof b.tema === 'string' && Object.hasOwn(TEMAS, b.tema) ? b.tema : null, typeof b.premisa === 'string' ? b.premisa : ''));
  r.json({ codigo, clave });
});
app.get('/qr/:codigo', async (q, r) => {
  if (!esCodigo(q.params.codigo)) return r.sendStatus(404);
  r.type('svg').send(await QRCode.toString(`${base(q)}/jugar.html?sala=${q.params.codigo}`, { type: 'svg', margin: 2, color: { dark: '#10201f', light: '#f4ecd2' } }));
});
app.get('/api/enlace/:codigo', (q, r) => esCodigo(q.params.codigo) ? r.json({ url: base(q).replace(/^https?:\/\//, '') }) : r.sendStatus(404));
app.use(express.static(fileURLToPath(new URL('../public', import.meta.url)), { maxAge: 0 }));

const servidor = http.createServer(app);
const wss = new WebSocketServer({ server: servidor, path: '/ws', maxPayload: 128 * 1024 });
const igual = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return y.length > 0 && x.length === y.length && timingSafeEqual(x, y); };

wss.on('connection', ws => {
  const c = { token: null, master: false, enviar: m => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); } };
  let sala = null, fichas = 30, t0 = Date.now(); ws.vivo = true;
  ws.on('pong', () => { ws.vivo = true; });
  ws.on('error', () => {});
  ws.on('message', datos => {
    fichas = Math.min(30, fichas + (Date.now() - t0) / 100); t0 = Date.now(); if (--fichas < 0) return;
    let m; try { m = JSON.parse(datos); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'ping') return c.enviar({ t: 'pong' });
    try {
      if (m.t === 'entrar' && !sala) {
        if (!esCodigo(m.sala)) return c.enviar({ t: 'noexiste' });
        let s = salas.get(m.sala);
        if (m.guardado && (!s || s.intacta) && (s || salas.size < MAX_SALAS)) {
          const S = abrir(m.guardado);
          if (S?.v === 1 && S.codigo === m.sala && (!s || S.seq > s.S.seq)) {
            const previa = s; s = Sala.restaurar(S); salas.set(m.sala, s);
            if (previa) { for (const x of previa.clientes) { s.clientes.add(x); x.mudar(s); } previa.cerrar(); }
          }
        }
        if (!s) return c.enviar({ t: 'noexiste' });
        if (typeof m.token === 'string' && /^[a-f0-9]{32}$/.test(m.token)) c.token = m.token;
        c.master = !!m.clave && igual(m.clave, s.S.clave);
        if (m.rol === 'master' && !c.master) return c.enviar({ t: 'noexiste', txt: 'Este dispositivo no tiene la llave de máster de esa sala.' });
        sala = s; c.mudar = x => { sala = x; }; return s.entrar(c);
      }
      sala?.recibir(c, m);
    } catch (e) { console.error('Error al procesar', m.t, e); }
  });
  ws.on('close', () => sala?.salir(c));
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.vivo) { ws.terminate(); continue; } ws.vivo = false; ws.ping(); } }, 30000);
setInterval(() => {
  for (const [k, s] of salas) if (!s.clientes.size && Date.now() - s.ultimaActividad > 30 * 60000) { s.cerrar(); salas.delete(k); }
  for (const [k, v] of creadas) if (Date.now() - v.at(-1) > 600000) creadas.delete(k);
}, 60000);
process.on('unhandledRejection', e => console.error('Promesa rechazada', e));

servidor.listen(PUERTO, () => console.log(`Umbral de Brasas en http://localhost:${PUERTO}  ·  celulares: http://${ipLocal()}:${PUERTO}  ·  IA: ${iaActiva() ? 'activa' : 'textos preparados'}`));
