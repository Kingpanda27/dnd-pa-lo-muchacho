import test from 'node:test';
import { jugar } from './bots.js';

test('campaña completa con 4 jugadores', async t => {
  const r = []; for (let i = 0; i < 8; i++) r.push(await jugar(4, 'campana'));
  t.diagnostic(`derrotas: ${r.map(x => x.derrotas)} · nivel: ${r.map(x => x.nivel)} · profundidad: ${r.map(x => x.prof)}`);
});
