import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

test('si un modelo está saturado usa el siguiente y recuerda evitarlo', async () => {
  const pedidos = [];
  const srv = http.createServer((q, r) => { let b = ''; q.on('data', x => { b += x; }).on('end', () => {
    const { model } = JSON.parse(b); pedidos.push(model); r.statusCode = model === 'a' ? 503 : 200;
    r.end(JSON.stringify({ choices: [{ message: { content: 'Hola.' } }] })); }); });
  await new Promise(ok => srv.listen(0, ok));
  Object.assign(process.env, { AI_BASE_URL: `http://localhost:${srv.address().port}`, AI_MODEL: 'a, b', AI_API_KEY: 'x' });
  const { narrar } = await import('../server/ia.js');
  assert.equal(await narrar('x', 'reserva'), 'Hola.'); assert.equal(await narrar('x', 'reserva'), 'Hola.');
  assert.deepEqual(pedidos, ['a', 'b', 'b']);
  srv.closeAllConnections(); srv.close();
});
