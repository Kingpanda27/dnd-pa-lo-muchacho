import assert from 'node:assert/strict';
import { Sala } from '../server/sala.js';
import { HEROES } from '../server/datos.js';

const espera = () => new Promise(r => setImmediate(r));
const pick = a => a[Math.floor(Math.random() * a.length)];

export function montar(n, modo, tema = null) {
  const s = new Sala('TEST', modo, 'clave', 0, tema);
  const cs = Object.keys(HEROES).slice(0, n).map((h, i) => {
    const c = { token: String(i).repeat(32), heroe: h, enviar(m) { if (m.t === 'estado') this.v = m; } };
    s.entrar(c); s.recibir(c, { t: 'elegir', heroe: h, nombre: 'Bot' + i }); return c;
  });
  cs.forEach(c => s.recibir(c, { t: 'listo' }));
  return { s, cs };
}
function comprobar(s) {
  for (const j of s.S.jugadores) { assert.ok(j.hp >= 0 && j.hp <= j.maxhp, 'vida fuera de rango'); assert.ok(Object.values(j.inv).every(x => x >= 0)); }
  assert.ok(s.S.oro >= 0);
  if (s.S.fase === 'combate') {
    const vivos = s.enJuego(), pos = new Set(vivos.map(u => u.x + ',' + u.y));
    assert.equal(pos.size, vivos.length, 'dos unidades en la misma casilla');
    for (const u of vivos) assert.notEqual(s.celda(u.x, u.y), '#');
  }
}
function actuar(s, c) {
  const v = c.v, y = v.yo;
  if (v.fase === 'tiradas') return s.recibir(c, { t: 'lanzar' });
  if (v.fase === 'escena' && v.escena.abierta) return s.recibir(c, { t: 'actuar', texto: pick(['Hablo con ellos con calma', 'Trepo por el muro', 'Examino las huellas', 'Empujo la puerta', '', 'Atacamos']) });
  if (v.fase === 'escena') {
    if (v.escena.tienda && Math.random() < 0.3) s.recibir(c, { t: 'comprar', id: pick(['pocion', 'bomba', 'filo', 'broche']) });
    if (Math.random() < 0.05) return s.recibir(c, { t: 'libre', texto: 'empujo la estatua' });
    if (v.escena.npc && Math.random() < 0.1) return s.recibir(c, { t: 'hablar', texto: '¿Qué sabes?' });
    return s.recibir(c, { t: 'votar', i: Math.floor(Math.random() * v.escena.opciones.length) });
  }
  if (v.fase === 'prueba') return s.recibir(c, { t: 'lanzar' });
  if (v.fase !== 'combate' || !y.turno) return;
  const caido = v.jugadores.find(j => j.hp <= 0 && !j.fuera);
  if (caido) { const h = y.habilidades.find(h => h.tipo === 'cura' && h.quedan && h.objetivos.includes(caido.id)); if (h) return s.recibir(c, { t: 'habilidad', id: h.id, obj: caido.id }); }
  if (y.inv.bomba && y.objBomba.length) return s.recibir(c, { t: 'objeto', id: 'bomba', obj: y.objBomba[0] });
  const at = y.habilidades.filter(h => h.tipo === 'ataque' && h.quedan !== 0 && h.objetivos.some(o => o[0] === 'm'));
  if (at.length) { const h = at.at(-1); return s.recibir(c, { t: 'habilidad', id: h.id, obj: h.objetivos.find(o => o[0] === 'm') }); }
  if (y.accion && y.movLibre && y.celdas.length) {
    const m = v.combate.monstruos[0], d = k => { const [x, z] = k.split(',').map(Number); return Math.max(Math.abs(x - m.x), Math.abs(z - m.y)) + (v.combate.mapa[z][x] === '~' ? 5 : 0); };
    const k = y.celdas.reduce((a, b) => d(b) < d(a) ? b : a), [x, z] = k.split(',').map(Number);
    if (d(k) < d(`${v.jugadores.find(j => j.id === y.id).x},${v.jugadores.find(j => j.id === y.id).y}`)) return s.recibir(c, { t: 'mover', x, y: z });
  }
  s.recibir(c, { t: 'terminar' });
}
export async function jugar(n, modo, tema) {
  const { s, cs } = montar(n, modo, tema); let evitados = 0; const ce = s.cronEscena; s.cronEscena = function (p) { if (p.tipo === 'evitado') evitados++; return ce.call(this, p); }; let pasos = 0, derrotas = 0; const ev = s.ev; s.ev = function (e) { if (e.tipo === 'derrota') derrotas++; ev.call(this, e); };
  while (s.S.fase !== 'fin' && pasos++ < 60000) { for (const c of cs) { actuar(s, c); comprobar(s); } await espera(); }
  assert.equal(s.S.fase, 'fin', `no terminó: fase ${s.S.fase}, nodo ${s.S.nodo}`);
  const r = { derrotas, evitados, rondas: s.S.cron?.ronda, prof: s.S.prof, nivel: s.nivel() }; s.cerrar(); return r;
}

