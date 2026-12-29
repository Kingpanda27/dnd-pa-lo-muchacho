import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CAMPANA } from '../server/aventura.js';
import { HEROES, OBJETOS } from '../server/datos.js';

// Menús, opciones, ayuda y entrenamiento van en español latino. La narración conserva su estilo.
const CASTELLANO = /(?<!\p{L})(vosotr[oa]s|os|vuestr[oa]s?|sois|móvil(es)?|\p{L}+(áis|éis)|(lanz|elig|habl|escrib|mir|puls|vot|ped|abr|sub|quit|compr|atac|cur|prob|le|añad|cont|invent)[aeií]d(lo|la|los|las)?|(lleg|quer|sab|escrib|dec|viv)ís)(?!\p{L})/iu;
const revisar = (texto, donde) => { const m = texto.match(CASTELLANO); assert.ok(!m, `${donde}: «${m?.[0]}»`); };
test('la interfaz está en español latino', () => {
  for (const f of readdirSync('public').filter(f => /\.(js|html)$/.test(f))) revisar(readFileSync('public/' + f, 'utf8'), f);
  for (const [k, e] of Object.entries(CAMPANA)) for (const o of e.opciones || []) revisar(o.txt, k);
  for (const k of ['bienvenida', 'ent1', 'ent2', 'ent3']) revisar(JSON.stringify(CAMPANA[k]), k);
  revisar(JSON.stringify([HEROES, OBJETOS]), 'héroes y objetos');
  for (const m of readFileSync('server/sala.js', 'utf8').matchAll(/(?:aviso\(c, |resultado\(r\.exito \? )(['`].*?['`])\)/g)) revisar(m[1], 'avisos');
});
