import { encender, apagar, vozActiva, decir } from './voz.js';
import { $, el, icono, conectar, sala, mem, avisar, despierta, tablero, STATS, signo, estados } from './comun.js';
const app = $('#app'); let v, elegido = null, sel = null, fase = '', agitar = false, abierto = {}, borrador = {};
const enviar = conectar('jugador', m => {
  if (m.t === 'noexiste') return app.replaceChildren(el('h1', {}, 'Sala no encontrada'), el('p', {}, `La sala ${sala} no existe o ya se cerró.`), el('a', { href: './' }, 'Volver al inicio'));
  if (m.t === 'aviso') return avisar(m.txt);
  if (m.t === 'ev') { if (m.tipo === 'fase' || m.tipo === 'narra') decir(m.txt); if (m.tipo === 'turno' && m.id === v?.yo?.id) navigator.vibrate?.([120, 60, 120]); if (m.tipo === 'golpe' && m.id === v?.yo?.id && m.n) navigator.vibrate?.(200); return; }
  if (m.t === 'estado') { v = m; if (!v.yo?.turno) sel = null; if (v.fase === 'prueba' && fase !== 'prueba' && v.prueba.jid === v.yo?.id) navigator.vibrate?.(150); fase = v.fase; pintar(); narrar(); }
});
despierta();
let leido = '';
function narrar() { const E = v?.escena, t = E && v.fase !== 'combate' && v.fase !== 'prueba' && v.fase !== 'tiradas' ? E.charla?.texto || [E.previo, E.texto].filter(Boolean).join(' ') : ''; if (t && t !== leido) { leido = t; decir(t); } }
async function alternarVoz() { if (vozActiva()) apagar(); else if (await encender()) { leido = ''; decir('Narrador activado.'); setTimeout(narrar, 2200); } else avisar('Este celular no tiene voz en español.'); pintar(); }
// ---------- ayuda para novatos ----------
let consejos = mem.get('ub-consejos') !== 'no';
const consejo = t => consejos && t && el('p', { class: 'consejo' }, el('b', {}, 'Consejo: '), t);
/** Probabilidad (%) de llegar a la dificultad: el 1 siempre falla y el 20 siempre acierta. */
function prob(dif, mod) { let p = Math.max(1, Math.min(19, 21 - dif + mod)) / 20; if (v.ventaja) p = 1 - (1 - p) ** 2; return Math.round(p * 100); }
const alcanza = (dif, mod) => Math.max(2, Math.min(20, dif - mod));
function consejoCombate(y, yo) {
  const caido = v.jugadores.find(j => j.hp <= 0 && !j.fuera && j.id !== yo.id), listas = y.habilidades.filter(h => h.nivel <= v.nivel && h.quedan !== 0), hay = f => listas.some(f), enemigo = h => h.tipo === 'ataque' && h.objetivos.some(o => o[0] === 'm');
  if (yo.fuera || yo.hp <= 0) return 'cada turno se lanza un dado por ti. Con tres éxitos te levantas; si un compañero te cura, vuelves al momento.';
  if (!y.turno) return 'mientras esperas, mira el mapa. Los círculos son ustedes y los hexágonos son enemigos. Planeen juntos a quién atacar.';
  if (sel) return sel.tipo === 'ataque' || sel.id === 'bomba' ? 'elige al enemigo con menos vida: un enemigo derrotado ya no ataca.' : 'elige a quién ayudar.';
  if (!y.accion) return y.movLibre ? 'ya usaste tu acción. Puedes moverte a un lugar más seguro o presionar «Terminar turno».' : 'presiona «Terminar turno».';
  if (caido && hay(h => h.tipo === 'cura' && h.objetivos.includes(caido.id))) return `${caido.nombre} ha caído. Usa una cura para levantarlo.`;
  if (yo.hp / yo.maxhp < .35 && y.inv.pocion) return 'te queda poca vida. Usa Caldo de lumbre y elígete a ti.';
  if (hay(enemigo)) return 'tienes un enemigo al alcance. Toca un ataque iluminado y luego elige el objetivo.';
  return y.movLibre ? 'ningún enemigo está a tu alcance. Toca una casilla verde del mapa para acercarte.' : 'nadie está a tu alcance. Protege a alguien o termina el turno.';
}
const ayuda = () => el('details', { open: abierto.ayuda, 'data-d': 'ayuda' }, el('summary', {}, '¿Cómo se juega?'), el('div', { class: 'detalle' },
  el('p', {}, el('b', {}, 'Historia: '), 'lean la TV, háblenlo y voten. Gana la opción más votada.'),
  el('p', {}, el('b', {}, 'Pruebas: '), 'dado de 20 caras + tu atributo. Si llega a la dificultad, lo logras.'),
  el('p', {}, el('b', {}, 'Combate: '), 'en tu turno te mueves y usas una acción, en el orden que quieras.'),
  el('p', {}, el('b', {}, 'Vida y defensa: '), 'si tu vida llega a 0, caes, pero pueden curarte. La defensa es lo que el enemigo debe igualar para darte.'),
  el('p', {}, el('b', {}, 'Tus ideas: '), 'escribe cualquier acción que se te ocurra y el dado decidirá.'),
  el('a', { href: 'guia.html', target: '_blank' }, 'Leer la guía completa'),
  el('button', { onclick: () => { consejos = !consejos; mem.set('ub-consejos', consejos ? 'si' : 'no'); pintar(); } }, consejos ? 'Ocultar consejos' : 'Mostrar consejos'),
  el('button', { onclick: alternarVoz }, vozActiva() ? 'Dejar de narrar en este celular' : 'Narrar en este celular')));
const medalla = (id, c) => el('span', { class: 'medalla', css: { '--c': c } }, icono(id, '#0c1514', 34));

function lobby() {
  const H = v.heroes.find(h => h.id === elegido), mio = v.jugadores.find(j => j.id === v.yo?.id);
  const nombre = el('input', { maxlength: 16, placeholder: 'Tu nombre', 'aria-label': 'Tu nombre', value: borrador.nombre ?? mem.get('ub-nombre') ?? '', oninput: e => { borrador.nombre = e.target.value; } });
  if (mio && v.pensando) return [el('h1', {}, mio.nombre), el('p', { class: 'turno' }, 'Escribiendo una historia nueva…')];
  if (mio) return [
    el('h1', {}, mio.nombre), el('div', { class: 'ficha' }, medalla(mio.heroe, mio.color), el('p', {}, `${mio.rol}. Tu objetivo secreto: ${v.yo.objetivo.texto}`)),
    el('button', { class: 'fuerte', onclick: () => enviar({ t: 'listo' }) }, mio.listo ? 'Esperando a los demás…' : 'Estoy listo'),
    el('button', { onclick: () => enviar({ t: 'soltar' }) }, 'Cambiar de héroe'),
    el('p', { class: 'suave' }, `${v.jugadores.filter(j => j.listo).length} de ${v.jugadores.length} listos. La aventura empieza cuando todos lo estén.`)];
  return [el('h1', {}, v.fase === 'lobby' ? 'Elige tu héroe' : 'Únete a la partida'), nombre,
    el('div', { class: 'heroes' }, v.heroes.map(h => {
      const d = v.jugadores.find(j => j.heroe === h.id), no = d && (v.fase === 'lobby' || d.on);
      return el('div', { class: 'heroes' }, el('button', { class: 'heroe', disabled: no, 'aria-pressed': String(elegido === h.id), onclick: () => { elegido = elegido === h.id ? null : h.id; pintar(); } }, medalla(h.id, h.color), el('span', {}, el('strong', {}, h.nombre), el('br'), el('span', { class: 'suave' }, d ? (no ? `Lo lleva ${d.persona}` : `${d.persona} se desconectó: toma el relevo`) : h.rol))),
        H === h && !no && el('div', { class: 'detalle' }, el('p', {}, `«${h.lema}»`), el('p', {}, el('b', {}, `Dificultad ${h.facil.toLowerCase()}. `), h.consejo), el('div', { class: 'stats' }, Object.entries(h.stats).map(([k, n]) => el('span', {}, el('b', {}, signo(n)), STATS[k]))), el('p', { class: 'suave' }, `Vida ${h.hp} · Defensa ${h.def} · Movimiento ${h.mov}`), h.habilidades.map(a => el('p', {}, el('b', {}, a.nombre), `: ${a.desc}${a.nivel > 1 ? ` (nivel ${a.nivel})` : ''}`)),
          el('button', { class: 'fuerte', onclick: () => { mem.set('ub-nombre', nombre.value); enviar({ t: 'elegir', heroe: h.id, nombre: nombre.value }); pedirMovimiento(); } }, `Jugar con ${h.nombre.split(' ')[0]}`)));
    }))];
}
function cabecera(j) {
  return el('header', { class: 'ficha' }, medalla(j.heroe, j.color), el('div', {}, el('h2', {}, j.nombre), el('div', { class: 'vida' }, el('i', { class: j.hp / j.maxhp < .35 ? 'baja' : '', css: { width: 100 * j.hp / j.maxhp + '%' } })), el('small', { class: 'suave' }, [`Vida ${j.hp}/${j.maxhp}`, `Defensa ${j.def}`, ...estados(j)].join(' · '))), el('div', {}, `Nivel ${v.nivel}`, el('br'), `${v.oro} oro`));
}
function campo(clave, etiqueta, boton, mandar) {
  const i = el('input', { class: 'crece', maxlength: 160, placeholder: etiqueta, 'aria-label': etiqueta, value: borrador[clave] || '', 'data-k': clave, oninput: e => { borrador[clave] = e.target.value; } });
  return el('form', { class: 'fila', onsubmit: e => { e.preventDefault(); if (i.value.trim()) { mandar(i.value); borrador[clave] = ''; i.value = ''; } } }, i, el('button', {}, boton));
}
function escena() {
  const E = v.escena, o = [];
  o.push(el('h1', {}, E.titulo), consejo(E.opciones?.length > 1 ? 'háblenlo y elijan una opción. Si pone «Prueba», alguien tendrá que lanzar el dado: conviene que la vote quien sea bueno en eso.' : E.tienda ? 'aquí pueden comprar. El oro es de todos, así que pónganse de acuerdo.' : ''));
  if (v.yo.pistas) o.push(...v.yo.pistas.map(p => el('p', { class: 'pista' }, `Solo tú lo oyes: «${p}»`)));
  if (v.pensando) o.push(el('p', { class: 'turno' }, 'La historia se está escribiendo…'));
  if (E.charla) o.push(el('div', { class: 'detalle' }, el('p', {}, E.charla.texto), E.charla.nota && el('p', { class: 'suave' }, E.charla.nota)));
  const mio = v.jugadores.find(j => j.id === v.yo.id).voto;
  o.push(el('div', { class: 'opciones' }, (E.opciones || []).map((op, i) => el('button', { class: E.opciones.length === 1 ? 'fuerte' : mio === i ? 'mio' : '', onclick: () => enviar({ t: 'votar', i }) }, op.txt, op.stat && el('small', {}, `Prueba de ${STATS[op.stat]}`)))));
  if (mio !== null) o.push(el('p', { class: 'suave' }, 'Voto enviado. Puedes cambiarlo hasta que voten todos.'));
  if (E.npc) o.push(campo('npc', `Dile algo a ${E.npc}`, 'Hablar', t => enviar({ t: 'hablar', texto: t })));
  if (!v.yo.usoLibre) o.push(campo('libre', 'O intenta otra cosa…', 'Intentar', t => enviar({ t: 'libre', texto: t })));
  if (v.tienda) o.push(tienda());
  return o;
}
const redactar = (titulo, i = {}) => el('textarea', { rows: 3, maxlength: 220, 'data-k': 'actuar', 'aria-label': titulo, placeholder: 'Escribe o dicta lo que hace tu héroe…', oninput: e => { borrador.actuar = e.target.value; }, ...i }, borrador.actuar || '');
function abierta() {
  const E = v.escena, yo = v.jugadores.find(j => j.id === v.yo.id), mia = v.acciones[yo.id], o = [el('h1', {}, E.titulo)];
  if (v.pensando) return [...o, el('p', { class: 'turno' }, 'La historia se está escribiendo…'), mia && el('p', { class: 'suave' }, `Tu acción: ${mia}`)];
  o.push(el('details', { open: abierto.texto, 'data-d': 'texto' }, el('summary', {}, 'Leer la escena aquí'), E.previo && el('p', {}, E.previo), el('p', {}, E.texto)));
  if (E.charla) o.push(el('div', { class: 'detalle' }, el('p', {}, E.charla.texto)));
  const mandar = t => { enviar({ t: 'actuar', texto: t }); borrador.actuar = ''; };
  if (mia !== undefined && borrador.cambiar !== E.titulo) o.push(el('div', { class: 'detalle' }, el('p', {}, mia ? `${yo.nombre.split(' ')[0]}: ${mia}` : 'Observas y dejas actuar a los demás.'), el('p', { class: 'suave' }, `Faltan por decidir: ${v.jugadores.filter(j => j.on && v.acciones[j.id] === undefined).map(j => j.persona).join(', ') || 'nadie'}`), el('button', { onclick: () => { borrador.actuar = mia; borrador.cambiar = E.titulo; pintar(); } }, 'Cambiar mi acción')));
  else {
    const enviarla = () => { const t = (borrador.actuar || '').trim(); if (t.length < 3) return avisar('Escribe qué hace tu héroe.'); borrador.cambiar = null; mandar(t); };
    o.push(el('h2', {}, `¿Qué hace ${yo.nombre.split(' ')[0]}?`), consejo('di qué haces y cómo: «Me cuelo por la ventana mientras Bruna los distrae». Puedes hablar, engañar, investigar, usar magia o atacar. Usa lo que mejor se te da.'), redactar('Qué hace tu héroe'), el('button', { class: 'fuerte', onclick: enviarla }, 'Hacerlo'), el('button', { onclick: () => { borrador.cambiar = null; mandar(''); } }, 'Observar esta vez'));
    if (E.ideas?.length) o.push(el('details', { open: abierto.ideas, 'data-d': 'ideas' }, el('summary', {}, '¿Sin ideas?'), el('div', { class: 'opciones' }, E.ideas.map(i => el('button', { onclick: () => { borrador.actuar = i; abierto.ideas = false; pintar(); app.querySelector('textarea')?.focus(); } }, i)))));
  }
  if (E.npc) o.push(campo('npc', `Pregunta a ${E.npc}`, 'Hablar', t => enviar({ t: 'hablar', texto: t })));
  if (v.tienda) o.push(tienda());
  return o;
}
function tiradas() {
  const t = v.tiradas[v.yo.id], faltan = v.jugadores.filter(j => v.tiradas[j.id] && !v.tiradas[j.id].r).map(j => j.persona).join(', ');
  if (v.pensando || !t || t.r) return [el('h1', {}, v.pensando ? 'La historia se escribe…' : t ? (t.r.exito ? '¡Lo logras!' : 'No sale bien') : 'Observas'), t && el('p', {}, t.motivo), !v.pensando && faltan && el('p', { class: 'suave' }, `Faltan por lanzar: ${faltan}`)];
  return [el('h1', {}, 'Te toca lanzar'), el('p', {}, t.motivo), el('p', { class: 'suave' }, `${t.stat}: dado de 20 ${signo(t.mod)}, dificultad ${t.dif}`), el('p', { class: 'consejo' }, `Necesitas sacar un ${alcanza(t.dif, t.mod)} o más. Probabilidad: ${prob(t.dif, t.mod)} %.`), el('button', { class: 'lanzar fuerte', onclick: () => { pedirMovimiento(); enviar({ t: 'lanzar' }); } }, agitar ? 'Agita o toca' : 'Lanzar el dado')];
}
const tienda = () => el('details', { open: abierto.tienda ?? true, 'data-d': 'tienda' }, el('summary', {}, `Tienda (${v.oro} de oro del grupo)`), el('div', { class: 'opciones' }, v.tienda.map(x => el('button', { disabled: v.oro < x.precio || (x.max && v.yo.inv[x.id] >= x.max), onclick: () => enviar({ t: 'comprar', id: x.id }) }, el('span', {}, el('b', {}, x.nombre), el('br'), x.desc), el('small', {}, `${x.precio} oro`)))));
function prueba() {
  const P = v.prueba, mia = P.jid === v.yo.id;
  return [el('h1', {}, mia ? 'Te toca lanzar' : `Lanza ${P.nombre}`), el('p', {}, P.motivo), el('p', { class: 'suave' }, `${P.stat}: dado de 20 ${signo(P.mod)}, dificultad ${P.dif}${v.ventaja ? ', con ventaja (dos dados y vale el mejor)' : ''}`), el('p', { class: 'consejo' }, `Necesita sacar un ${alcanza(P.dif, P.mod)} o más. Probabilidad: ${prob(P.dif, P.mod)} %.`),
    mia && el('button', { class: 'lanzar fuerte', onclick: () => { pedirMovimiento(); enviar({ t: 'lanzar' }); } }, agitar ? 'Agita o toca' : 'Lanzar el dado')];
}
function combate() {
  const y = v.yo, yo = v.jugadores.find(j => j.id === y.id), act = [...v.jugadores, ...v.combate.monstruos].find(u => u.id === v.combate.actual), o = [];
  if (v.pensando) o.push(el('p', { class: 'turno' }, 'La historia se está escribiendo…'));
  else if (y.turno) o.push(el('p', { class: 'turno', role: 'status' }, sel ? `Toca un objetivo para: ${sel.nombre}` : `Tu turno. Te quedan ${y.movLibre} pasos${y.accion ? ' y una acción' : ''}.`));
  else o.push(el('p', { role: 'status' }, yo.fuera ? 'Estás fuera de combate. Volverás cuando termine la pelea.' : yo.hp <= 0 ? `Has caído. Resistes: ${y.salv.ok} de 3. Un aliado puede curarte.` : `Turno de ${act?.nombre || '…'}`));
  o.push(consejo(consejoCombate(y, yo)));
  const cv = el('canvas', { id: 'mini', 'aria-label': 'Mapa del combate' }); o.push(cv);
  requestAnimationFrame(() => {
    const r = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (!w) return; cv.width = w * r; cv.height = h * r; const ctx = cv.getContext('2d'); ctx.scale(r, r);
    const g = tablero(ctx, w, h, v, { celdas: sel ? [] : y.celdas || [], blancos: sel?.objetivos || [] });
    cv.onclick = e => {
      const b = cv.getBoundingClientRect(), x = Math.floor((e.clientX - b.left - g.ox) / g.k), q = Math.floor((e.clientY - b.top - g.oy) / g.k);
      if (!y.turno) return;
      if (sel) { const u = [...v.jugadores, ...v.combate.monstruos].find(u => u.x === x && u.y === q && sel.objetivos.includes(u.id)), id = u?.id || (sel.objetivos.includes(`b:${x},${q}`) ? `b:${x},${q}` : null); if (id) usar(id); else { sel = null; pintar(); } }
      else if (y.celdas.includes(`${x},${q}`)) enviar({ t: 'mover', x, y: q });
    };
  });
  if (sel) o.push(el('div', { class: 'opciones' }, sel.objetivos.map(id => { const u = [...v.jugadores, ...v.combate.monstruos].find(u => u.id === id); return el('button', { onclick: () => usar(id) }, u ? u.nombre : 'Barril explosivo', u && el('small', {}, `Vida ${u.hp}/${u.maxhp}${sel.tipo === 'ataque' ? ` · ${prob(u.def, sel.mod)} % de acertar` : ''}`)); }), el('button', { onclick: () => { sel = null; pintar(); } }, 'Cancelar')));
  else {
    const acc = [...y.habilidades.filter(h => h.nivel <= v.nivel).map(h => ({ ...h, m: 'habilidad', info: `${h.dados} · alcance ${h.alcance}${h.quedan !== null ? ` · quedan ${h.quedan}` : ''}` })),
      y.inv.pocion && { m: 'objeto', id: 'pocion', nombre: 'Caldo de lumbre', desc: 'Cura a alguien pegado a ti', info: `tienes ${y.inv.pocion}`, objetivos: y.objPocion || [] }, y.inv.bomba && { m: 'objeto', id: 'bomba', nombre: 'Frasco volátil', desc: 'Explosión segura en zona', info: `tienes ${y.inv.bomba}`, objetivos: y.objBomba || [] }].filter(Boolean);
    o.push(el('div', { class: 'habs' }, acc.map(h => el('button', { disabled: !y.turno || !h.objetivos.length || h.quedan === 0, onclick: () => { sel = h; pintar(); } }, el('b', {}, h.nombre), el('span', {}, h.desc), el('small', {}, y.turno && y.accion && !h.objetivos.length && h.quedan !== 0 ? 'Nadie al alcance' : h.info)))));
    if (y.turno && y.accion) o.push(campo('lucha', 'Improvisa: lanzo arena a sus ojos…', 'Hacer', t => enviar({ t: 'libre', texto: t })));
    if (y.turno) o.push(el('button', { class: y.accion ? '' : 'fuerte', onclick: () => enviar({ t: 'terminar' }) }, 'Terminar turno'));
  }
  return o;
}
function usar(obj) { const s = sel; sel = null; enviar({ t: s.m, id: s.id, obj }); pintar(); }
function mochila(yo) {
  const y = v.yo, otros = v.jugadores.filter(j => j.id !== yo.id), cosas = [['pocion', 'Caldo de lumbre'], ['bomba', 'Frasco volátil']].filter(([k]) => y.inv[k]);
  return el('details', { open: abierto.ficha, 'data-d': 'ficha' }, el('summary', {}, 'Ficha, mochila y secreto'), el('div', { class: 'detalle' },
    el('div', { class: 'stats' }, Object.entries(y.stats).map(([k, n]) => el('span', {}, el('b', {}, signo(n)), STATS[k]))),
    el('p', {}, el('b', {}, 'Secreto: '), `${y.objetivo.texto} (${y.objetivo.va}/${y.objetivo.meta})`), el('p', { class: 'suave' }, `Experiencia del grupo: ${v.xp}${v.xpSig ? ` de ${v.xpSig}` : ''}. Filo +${y.inv.filo}, broches +${y.inv.broche}.`),
    cosas.map(([k, n]) => el('div', { class: 'fila' }, el('span', { class: 'crece' }, `${n} ×${y.inv[k]}`), k === 'pocion' && v.fase === 'escena' && el('button', { disabled: yo.hp >= yo.maxhp, onclick: () => enviar({ t: 'objeto', id: k }) }, 'Beber'), otros.length > 0 && el('select', { 'aria-label': `Dar ${n} a`, onchange: e => enviar({ t: 'dar', id: k, a: e.target.value }) }, el('option', { value: '' }, 'Dar a…'), otros.map(j => el('option', { value: j.id }, j.nombre.split(' ')[0]))))),
    y.habilidades.map(h => el('p', { class: h.nivel > v.nivel ? 'suave' : '' }, el('b', {}, h.nombre), `: ${h.desc}${h.nivel > v.nivel ? ` (nivel ${h.nivel})` : ''}`))));
}
function pintar() {
  const foco = document.activeElement?.dataset?.k, yo = v.jugadores.find(j => j.id === v.yo?.id); let o;
  if (!yo && v.fase === 'fin') o = [el('h1', {}, 'La partida ha terminado')];
  else if (!yo || v.fase === 'lobby') o = lobby();
  else {
    o = [cabecera(yo)];
    if (v.pausa) o.push(el('p', { class: 'turno' }, 'Partida en pausa'));
    o.push(...(v.fase === 'tiradas' ? tiradas() : v.fase === 'escena' && v.escena.abierta ? abierta() : v.fase === 'escena' ? escena() : v.fase === 'prueba' ? prueba() : v.fase === 'combate' ? combate() : [el('h1', {}, v.escena.titulo), ...v.fin.secretos.filter(s => s.nombre === yo.nombre).map(s => el('p', {}, `Tu secreto: ${s.texto} ${s.ok ? '¡Conseguido!' : 'Otra vez será.'}`)), el('button', { class: 'fuerte', onclick: () => enviar({ t: 'otra' }) }, 'Jugar otra vez')]));
    if (v.fase !== 'fin') o.push(mochila(yo));
  }
  o.push(ayuda());
  app.replaceChildren(...o.filter(Boolean));
  app.querySelectorAll('details').forEach(d => d.addEventListener('toggle', () => { abierto[d.dataset.d] = d.open; }));
  if (foco) { const i = app.querySelector(`[data-k="${foco}"]`); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
}
let ultimo = 0;
async function pedirMovimiento() {
  if (agitar || !window.DeviceMotionEvent || !isSecureContext) return;
  try { if (DeviceMotionEvent.requestPermission && await DeviceMotionEvent.requestPermission() !== 'granted') return; } catch { return; }
  addEventListener('devicemotion', e => {
    const a = e.accelerationIncludingGravity; if (!a?.x && !a?.y) return; agitar = true;
    if (Math.hypot(a.x, a.y, a.z) > 24 && ((v?.fase === 'prueba' && v.prueba.jid === v.yo?.id) || (v?.fase === 'tiradas' && v.tiradas[v.yo?.id] && !v.tiradas[v.yo.id].r)) && Date.now() - ultimo > 1500) { ultimo = Date.now(); enviar({ t: 'lanzar' }); }
  });
}
