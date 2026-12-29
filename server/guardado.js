// Guardados cifrados y autenticados: viven en los navegadores, pero nadie puede leerlos ni alterarlos.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

function secreto() {
  if (process.env.SAVE_SECRET) return process.env.SAVE_SECRET;
  const f = new URL('../.datos/secreto', import.meta.url);
  if (!existsSync(f)) {
    mkdirSync(new URL('../.datos/', import.meta.url), { recursive: true });
    writeFileSync(f, randomBytes(32).toString('hex'));
  }
  return readFileSync(f, 'utf8');
}
const clave = createHash('sha256').update(secreto()).digest();

export function sellar(estado) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', clave, iv);
  const datos = Buffer.concat([c.update(deflateRawSync(JSON.stringify(estado))), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), datos]).toString('base64');
}
export function abrir(texto) {
  try {
    const b = Buffer.from(String(texto), 'base64');
    const d = createDecipheriv('aes-256-gcm', clave, b.subarray(0, 12), { authTagLength: 16 });
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(inflateRawSync(Buffer.concat([d.update(b.subarray(28)), d.final()])));
  } catch { return null; }
}
