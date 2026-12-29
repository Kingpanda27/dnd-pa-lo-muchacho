import { readFileSync } from 'node:fs';
const t = readFileSync(new URL('../public/comun.js', import.meta.url), 'utf8');
export const ICONOS = [...t.slice(t.indexOf('ICONOS = {'), t.indexOf('export function icono')).matchAll(/^  (\w+): 'M/gm)].map(m => m[1]);
