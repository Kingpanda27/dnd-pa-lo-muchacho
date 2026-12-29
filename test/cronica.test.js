import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMAS, generarMapa, sinRepetir } from '../server/cronica.js';
import { ICONOS } from './iconos.js';
import { jugar, montar } from './bots.js';

for (const n of [1, 3, 6]) test(`crónicas completas con ${n} jugadores, todos los temas`, async t => {
  const r = []; for (const tema of Object.keys(TEMAS)) r.push(await jugar(n, 'cronica', tema));
  t.diagnostic(`rondas: ${r.map(x => x.rondas)} · derrotas: ${r.map(x => x.derrotas)} · combates evitados: ${r.map(x => x.evitados)}`);
});
test('dos crónicas del mismo tema son distintas', async () => {
  const h = new Set(); for (let i = 0; i < 12; i++) { const { s } = montar(1, 'cronica', 'dragon'); await new Promise(r => setImmediate(r)); h.add(s.S.cron.villano + s.S.cron.mision + s.S.cron.giro); s.cerrar(); }
  assert.ok(h.size >= 10);
});
test('mapas al azar válidos e iconos existentes', () => {
  for (let i = 0; i < 300; i++) { const m = generarMapa(); assert.equal(m.length, 9); assert.ok(m.every(f => f.length === 14)); }
  for (const T of Object.values(TEMAS)) for (const p of Object.values(T.piel)) assert.ok(ICONOS.includes(p.icono), p.icono);
});
test('el secreto de la trama solo lo ve el máster', async () => {
  const { s, cs } = montar(2, 'cronica', 'corona'); await new Promise(r => setImmediate(r));
  assert.ok(!JSON.stringify(s.vista(cs[0])).includes(s.S.cron.giro)); assert.ok(JSON.stringify(s.vista({ master: true })).includes(s.S.cron.giro)); s.cerrar();
});
test('se eliminan las frases copiadas de la escena anterior', () => {
  const a = 'El polvo de los escombros se levanta entre los restos de madera. Una puerta se abre.';
  assert.equal(sinRepetir('El polvo de los escombros se levanta sobre restos de madera. Un jinete llega herido desde el norte.', a), 'Un jinete llega herido desde el norte.');
});
