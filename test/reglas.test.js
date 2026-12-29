import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMPANA } from '../server/aventura.js';
import { sellar, abrir } from '../server/guardado.js';
import { montar } from './bots.js';

test('todas las escenas enlazan con una existente', () => {
  for (const [k, e] of Object.entries(CAMPANA)) for (const o of [e, ...(e.opciones || [])]) if (o.ir) assert.ok(CAMPANA[o.ir], `${k} → ${o.ir}`);
});
test('el guardado se restaura y rechaza cambios', () => {
  const { s } = montar(3, 'campana'), g = sellar(s.S);
  assert.deepEqual(abrir(g), JSON.parse(JSON.stringify(s.S)));
  const b = Buffer.from(g, 'base64'); b[40] ^= 1; assert.equal(abrir(b.toString('base64')), null); assert.equal(abrir('basura'), null);
});
test('cada pantalla ve solo lo suyo', () => {
  const { s, cs } = montar(2, 'campana'); s.irA('runas');
  const tv = JSON.stringify(s.vista({ token: null })), uno = JSON.stringify(s.vista(cs[0]));
  for (const x of [tv, uno]) { assert.ok(!x.includes(cs[1].token)); assert.ok(!x.includes('runasBien')); }
  assert.ok(!tv.includes('no tiene alas')); assert.ok(uno.includes('no tiene alas')); assert.ok(!uno.includes('El agua apaga'));
});
test('mensajes inválidos no rompen la sala; el héroe se bloquea; deshacer funciona', () => {
  const { s, cs } = montar(2, 'campana');
  for (const m of [{ t: 'votar', i: '__proto__' }, { t: 'comprar', id: 'constructor' }, { t: 'habilidad', id: 'x', obj: 5 }, { t: 'mover', x: 1e9, y: -1 }, { t: 'm:oro', n: 99 }, { t: 'constructor' }]) s.recibir(cs[0], m);
  assert.equal(s.S.oro, 20);
  const nuevo = { token: 'f'.repeat(32), enviar(m) { this.u = m; } }; s.entrar(nuevo); s.recibir(nuevo, { t: 'elegir', heroe: cs[0].heroe, nombre: 'X' });
  assert.equal(s.S.jugadores.length, 2);
  const M = { master: true, token: null, enviar() {} }; s.recibir(M, { t: 'm:oro', n: 50 }); assert.equal(s.S.oro, 70); s.recibir(M, { t: 'm:deshacer' }); assert.equal(s.S.oro, 20); s.cerrar();
});
test('una acción libre pendiente no se cruza con un cambio de escena', async () => {
  const { s, cs } = montar(2, 'campana'); s.irA('decision');
  s.recibir(cs[0], { t: 'libre', texto: 'empujo el trono' });
  cs.forEach(c => s.recibir(c, { t: 'votar', i: 0 }));
  await new Promise(r => setImmediate(r));
  assert.equal(s.S.nodo, 'decision'); assert.equal(s.S.fase, 'prueba'); s.cerrar();
});
