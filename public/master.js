import { $, el, conectar, sala, avisar, despierta, STATS, estados } from './comun.js';
const app = $('#app'); let v, texto = '';
const enviar = conectar('master', m => {
  if (m.t === 'noexiste') return app.replaceChildren(el('h1', {}, 'Sin acceso'), el('p', {}, m.txt || `La sala ${sala} no existe.`), el('a', { href: './' }, 'Volver al inicio'));
  if (m.t === 'aviso') return avisar(m.txt); if (m.t === 'estado') { v = m; pintar(); }
});
despierta();
const b = (txt, m, extra = {}) => el('button', { onclick: () => enviar(m), ...extra }, txt);
const unidad = u => el('div', {}, el('span', { class: 'crece' }, el('b', {}, u.nombre), ` ${u.persona ? `(${u.persona}${u.on ? '' : ', desconectado'})` : ''} ${u.hp}/${u.maxhp} ${estados(u).join(', ')}`), b('−5', { t: 'm:vida', id: u.id, n: -5 }, { 'aria-label': `Quitar 5 de vida a ${u.nombre}` }), b('+5', { t: 'm:vida', id: u.id, n: 5 }, { 'aria-label': `Dar 5 de vida a ${u.nombre}` }), u.persona && b('Dar caldo', { t: 'm:objeto', id: u.id, obj: 'pocion' }), u.persona && !u.on && b('Liberar héroe', { t: 'm:liberar', id: u.id }));
function pintar() {
  const foco = document.activeElement?.id === 'narra', E = v.escena, i = el('input', { id: 'narra', class: 'crece', maxlength: 400, placeholder: 'Escribe algo y aparecerá en la TV', 'aria-label': 'Narrar en la TV', value: texto, oninput: e => { texto = e.target.value; } });
  app.replaceChildren(...[el('header', {}, el('h1', { css: { 'font-size': '46px' } }, 'Panel del máster'), el('p', { class: 'suave' }, `Sala ${v.sala}. IA: ${v.ia ? 'activa' : 'textos preparados'}. No muestres esta pantalla en la TV.`)),
    el('div', { class: 'fila' }, v.fase === 'lobby' ? b('Empezar ya', { t: 'm:empezar' }, { class: 'fuerte', disabled: !v.jugadores.length }) : b(v.pausa ? 'Reanudar' : 'Pausar', { t: 'm:pausa' }), b('Deshacer', { t: 'm:deshacer' }, { disabled: !v.puedeDeshacer }), b('Tirada oculta', { t: 'm:tirada' }), b('+10 oro', { t: 'm:oro', n: 10 }), b('−10 oro', { t: 'm:oro', n: -10 }), v.fase === 'prueba' && b('Lanzar por el jugador', { t: 'm:avanzar' }), v.fase === 'combate' && b('Saltar turno', { t: 'm:avanzar' })),
    el('form', { class: 'fila', onsubmit: e => { e.preventDefault(); if (texto.trim()) { enviar({ t: 'm:narrar', texto }); texto = ''; i.value = ''; } } }, i, el('button', {}, 'Narrar')),
    E && el('section', {}, el('h2', {}, E.titulo), el('p', {}, E.texto), v.pistasTodas && el('p', { class: 'suave' }, 'Pistas repartidas: ' + v.pistasTodas.join(' ')), v.fase === 'escena' && el('div', { class: 'opciones', css: { 'margin-top': '12px' } }, (E.opciones || []).map((o, n) => b(`${o.txt}${o.stat ? ` (${STATS[o.stat]}, dificultad ${o.dif})` : ''}: ${v.jugadores.filter(j => j.voto === n).length} votos. Forzar`, { t: 'm:avanzar', i: n })))),
    v.cron && el('section', {}, el('h2', {}, v.cron.titulo), el('p', {}, `Acto ${v.cron.acto}. Misión: ${v.cron.mision}. Avance ${v.cron.progreso}/${v.cron.meta}, peligro ${v.cron.peligro}/${v.cron.limite}.`), el('p', { class: 'suave' }, `Secreto de la trama: ${v.cron.secreto}`), (E?.abierta || v.fase === 'tiradas') && b('Seguir sin esperar a los demás', { t: 'm:avanzar' })),
    el('section', { class: 'tabla' }, el('h2', {}, `Grupo, nivel ${v.nivel}, ${v.oro} de oro`), v.jugadores.map(unidad), v.combate && el('h2', { css: { 'margin-top': '18px' } }, 'Enemigos'), v.combate && v.combate.monstruos.map(unidad)),
    el('section', { class: 'diario' }, el('h2', {}, 'Diario'), [...v.diario].reverse().map(t => el('p', {}, t)))].filter(Boolean));
  if (foco) { const n = $('#narra'); n.focus(); n.setSelectionRange(texto.length, texto.length); }
}
