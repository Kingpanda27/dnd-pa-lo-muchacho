import { randomInt } from 'node:crypto';
import { HEROES, MONSTRUOS, OBJETOS, MAPAS, OBJETIVOS, NIVELES, STATS } from './datos.js';
import { CAMPANA, generarSala } from './aventura.js';
import { sellar } from './guardado.js';
import * as ia from './ia.js';
import { TEMAS, metodos } from './cronica.js';

const dado = n => randomInt(1, n + 1);
const tirar = ([n, c]) => { let t = 0; for (let i = 0; i < n; i++) t += dado(c); return t; };
const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const limpio = (t, n) => String(t ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
const VEC = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const propio = (o, k) => typeof k === 'string' && Object.hasOwn(o, k) ? o[k] : null;

export class Sala {
  constructor(codigo, modo = 'campana', clave = '', factor = 1, tema = null, premisa = '') {
    this.clientes = new Set(); this.factor = factor; this.historia = []; this.epoca = 0; this.pensando = false;
    this.ultimaActividad = Date.now(); this.desconexion = {};
    this.S = { v: 1, codigo, modo, clave, tema, premisa: limpio(premisa, 240), seq: 0, fase: 'lobby', jugadores: [], sig: 1, oro: 20, nodo: null, prof: 0, marcas: {}, votos: {}, diario: [], pausa: false, ventaja: false };
  }
  static restaurar(S, factor = 1) {
    const s = new Sala(S.codigo, S.modo, S.clave, factor);
    s.S = S; s.intacta = true; s.agendar();
    return s;
  }

  // ---------- comunicación ----------
  conectado(j) { for (const c of this.clientes) if (c.token === j.token) return true; return false; }
  ev(e) { for (const c of this.clientes) c.enviar({ t: 'ev', ...e }); }
  aviso(c, txt) { c?.enviar({ t: 'aviso', txt }); }
  log(txt) { this.S.diario.push(txt); if (this.S.diario.length > 60) this.S.diario.shift(); }
  cambio() {
    this.S.seq++; this.agendar();
    for (const c of this.clientes) c.enviar({ t: 'estado', ...this.vista(c) });
    if (this.factor && this.S.fase !== 'lobby') {
      clearTimeout(this.tGuardar);
      this.tGuardar = setTimeout(() => {
        const datos = sellar(this.S);
        for (const c of this.clientes) c.enviar({ t: 'guardado', codigo: this.S.codigo, seq: this.S.seq, datos });
      }, 1500);
    }
  }
  entrar(c) { this.clientes.add(c); this.ultimaActividad = Date.now(); if (c.token) delete this.desconexion[c.token]; this.cambio(); }
  salir(c) {
    this.clientes.delete(c); this.ultimaActividad = Date.now();
    if (c.token) this.desconexion[c.token] = Date.now();
    if (this.clientes.size) this.cambio(); else this.parar();
  }
  cerrar() { this.parar(); clearTimeout(this.tGuardar); }

  // Todos los temporizadores se deducen del estado: así una partida restaurada continúa sola.
  parar() { clearTimeout(this.timer); clearImmediate(this.inmediato); }
  agendar() {
    this.parar();
    const S = this.S;
    if (S.pausa || this.pensando || (this.factor && !this.clientes.size)) return;
    const en = (ms, fn) => {
      if (this.factor) this.timer = setTimeout(() => fn.call(this), ms * this.factor);
      else this.inmediato = setImmediate(() => fn.call(this)); // pruebas: sin esperas
    };
    if (S.fase === 'combate') {
      const C = S.combate, u = this.unidad(C.orden[C.turno]);
      if (C.pend === 'sig') return en(900, this.siguienteTurno);
      if (C.pend === 'mon') return en(1300, this.turnoMonstruo);
      if (C.pend === 'salv') return en(1300, this.salvacion);
      if (C.pend === 'fin') return en(1800, this.finCombate);
      if (this.factor && u) return en(this.conectado(u) ? 120000 : 15000, () => { this.log(`${u.nombre} deja pasar su turno.`); C.pend = 'sig'; this.cambio(); });
    } else if (S.fase === 'prueba' && this.factor) {
      const j = this.jug(S.prueba.jid);
      return en(j && this.conectado(j) ? 60000 : 12000, () => this.resolverPrueba());
    } else if (S.fase === 'tiradas' && this.factor) {
      const faltan = Object.keys(S.tiradas).filter(id => !S.tiradas[id].r);
      return en(!faltan.length ? 1000 : faltan.some(id => this.jug(id) && this.conectado(this.jug(id))) ? 45000 : 8000, this.tirarFaltantes);
    } else if (S.fase === 'escena' && S.escena.abierta) {
      if (this.factor && Object.keys(S.acciones).length) return en(this.cronTodos() ? 1000 : 120000, this.juzgar);
    } else if (S.fase === 'escena' && this.factor && Object.keys(S.votos).length) return en(30000, this.cerrarVotacion);
  }

  // ---------- jugadores ----------
  jug(id) { return this.S.jugadores.find(j => j.id === id); }
  nivel() { let n = 1; NIVELES.forEach((x, i) => { if ((this.S.xp || 0) >= x) n = i + 1; }); return n; }
  prof() { return 1 + Math.ceil(this.nivel() / 2); }
  crearJugador(token, heroe, nombre) {
    const H = HEROES[heroe], nv = this.nivel(), usados = this.S.jugadores.map(j => j.objetivo);
    const libres = OBJETIVOS.filter(o => !usados.includes(o.id));
    const maxhp = H.hp + (nv - 1) * 5;
    return {
      id: 'j' + this.S.sig++, token, heroe, nombre: H.nombre, persona: limpio(nombre, 16) || 'Jugador', listo: false, hp: maxhp, maxhp, def: H.def, mov: H.mov,
      escudo: 0, est: {}, usos: {}, inv: { pocion: 1, bomba: 0, filo: 0, broche: 0 }, objetivo: libres[randomInt(libres.length)].id,
      stats: { bajas: 0, cura: 0, dano: 0, veintes: 0, unos: 0, pruebas: 0, libres: 0, caidas: 0, tiradas: 0 }
    };
  }
  darXp(n) {
    const S = this.S, antes = this.nivel(); S.xp = (S.xp || 0) + n;
    const sube = this.nivel() - antes;
    if (sube > 0) {
      for (const j of S.jugadores) { j.maxhp += 5 * sube; j.hp += 5 * sube; }
      this.log(`¡El grupo sube al nivel ${this.nivel()}!`); this.ev({ tipo: 'nivel', n: this.nivel() });
    }
  }

  // ---------- mensajes ----------
  recibir(c, m) {
    this.ultimaActividad = Date.now();
    const S = this.S, j = c.token && S.jugadores.find(x => x.token === c.token);
    if (c.master && typeof m.t === 'string' && m.t.startsWith('m:')) return this.maestro(c, m);
    if (m.t === 'elegir') return this.elegir(c, j, m);
    if (!j) return;
    if (S.pausa) return this.aviso(c, 'El máster ha pausado la partida.');
    if (this.pensando) return this.aviso(c, 'La historia se está escribiendo…');
    const accion = { listo: this.listo, soltar: this.soltar, votar: this.votar, lanzar: this.lanzar, mover: this.mover, habilidad: this.habilidad, objeto: this.objeto, terminar: this.terminar, libre: this.libre, hablar: this.hablar, actuar: this.actuar, comprar: this.comprar, dar: this.dar, otra: this.otra }[m.t];
    if (!accion) return;
    this.intacta = false;
    const antes = S.fase === 'lobby' || S.fase === 'tiradas' ? null : JSON.stringify(S), seq = S.seq;
    accion.call(this, c, j, m);
    if (antes && this.S.seq !== seq && !['votar', 'actuar'].includes(m.t)) this.recordar(antes);
  }
  recordar(txt) { this.historia.push(txt); if (this.historia.length > 15) this.historia.shift(); }

  elegir(c, j, m) {
    const S = this.S;
    if (!propio(HEROES, m.heroe)) return;
    if (j && S.fase !== 'lobby') return;
    const dueño = S.jugadores.find(x => x.heroe === m.heroe);
    if (dueño && dueño !== j) {
      const fuera = Date.now() - (this.desconexion[dueño.token] ?? 0);
      if (S.fase === 'lobby' || this.conectado(dueño) || fuera < 180000) return this.aviso(c, 'Ese héroe ya está ocupado.');
      dueño.token = c.token; dueño.persona = limpio(m.nombre, 16) || 'Jugador'; // relevo
      this.log(`${dueño.persona} toma el relevo de ${dueño.nombre}.`);
      return this.cambio();
    }
    if (j) S.jugadores.splice(S.jugadores.indexOf(j), 1);
    if (S.fase === 'fin') return;
    S.jugadores.push(this.crearJugador(c.token, m.heroe, m.nombre));
    this.ev({ tipo: 'llega', nombre: HEROES[m.heroe].nombre });
    this.cambio();
  }
  soltar(c, j) { if (this.S.fase !== 'lobby') return; this.S.jugadores.splice(this.S.jugadores.indexOf(j), 1); this.cambio(); }
  listo(c, j) {
    if (this.S.fase !== 'lobby') return;
    j.listo = !j.listo;
    if (this.S.jugadores.filter(x => this.conectado(x) || !this.factor).every(x => x.listo)) this.empezar(); else this.cambio();
  }
  empezar() {
    if (!this.S.jugadores.length || this.S.fase !== 'lobby') return;
    this.log('La expedición se pone en marcha.');
    if (this.S.modo === 'cronica') return this.cronInicio();
    this.irA(this.S.modo === 'campana' ? 'bienvenida' : '*');
  }
  otra() {
    const S = this.S; if (S.fase !== 'fin') return;
    const viejos = S.jugadores;
    Object.assign(S, { fase: 'lobby', xp: 0, oro: 20, nodo: null, prof: 0, marcas: {}, votos: {}, diario: [], combate: null, prueba: null, escena: null, cron: null, acciones: {}, tiradas: null, cobrado: false, ventaja: false, fin: null, jugadores: [] });
    for (const v of viejos) S.jugadores.push(this.crearJugador(v.token, v.heroe, v.persona));
    this.historia = []; this.cambio();
  }

  // ---------- escenas ----------
  contexto() {
    const S = this.S, E = S.escena;
    return `Lugar: ${E?.lugar}. Escena: ${E?.titulo}. ${E?.texto || ''}\nHéroes: ${S.jugadores.map(j => `${j.nombre} (${HEROES[j.heroe].rol})`).join(', ')}.\nÚltimos hechos: ${S.diario.slice(-6).join(' ')}`;
  }
  irA(id) {
    const S = this.S;
    if (id === '*') S.prof++;
    const E = structuredClone(id === '*' ? generarSala(S.prof) : CAMPANA[id]);
    S.nodo = id; S.escena = E; S.votos = {}; S.prueba = null; S.combate = null; S.fase = 'escena'; S.usosEscena = {}; S.charla = null;
    if (E.descanso) for (const j of S.jugadores) { j.hp = j.maxhp; j.est = {}; }
    if (E.premio) this.aplicar(E.premio);
    if (E.castigo) this.herirGrupo(E.castigo);
    if (E.pistas) { E.reparto = {}; E.pistas.forEach((p, i) => { const j = S.jugadores[i % S.jugadores.length]; (E.reparto[j.id] ??= []).push(p); }); }
    this.log(E.titulo + '.');
    if (E.final) this.terminarPartida(true);
    else if (E.combate) E.opciones = [{ txt: '¡A las armas!', combate: true }];
    this.ev({ tipo: 'escena' });
    this.cambio();
  }
  herirGrupo(n) { for (const j of this.S.jugadores) j.hp = Math.max(1, j.hp - n); }
  aplicar(p) {
    const S = this.S, partes = [];
    if (p.oro) { S.oro = Math.max(0, S.oro + p.oro); partes.push(`${p.oro > 0 ? '+' : ''}${p.oro} de oro`); }
    if (p.objeto) { S.jugadores[randomInt(S.jugadores.length)].inv[p.objeto]++; partes.push(OBJETOS[p.objeto].nombre); }
    if (p.xp) { this.darXp(p.xp); partes.push(`+${p.xp} de experiencia`); }
    if (p.dano) { this.herirGrupo(p.dano); partes.push(`−${p.dano} de vida al grupo`); }
    if (p.ventaja) { S.ventaja = true; partes.push('ventaja en la próxima prueba'); }
    if (p.marca) S.marcas[p.marca] = true;
    return partes.join(' · ');
  }
  resultado(titulo, texto, ir, nota = '') {
    const S = this.S, v = S.escena;
    S.escena = { lugar: v.lugar, fondo: v.fondo, titulo, texto, nota, opciones: [{ txt: 'Continuar', ir }] };
    S.fase = 'escena'; S.votos = {}; S.prueba = null; S.charla = null; this.cambio();
  }
  votar(c, j, m) {
    const S = this.S;
    if (S.fase !== 'escena' || !Number.isInteger(m.i) || !S.escena.opciones?.[m.i]) return;
    S.votos[j.id] = m.i;
    const votantes = S.jugadores.filter(x => !this.factor || this.conectado(x));
    if (S.escena.opciones.length === 1 || votantes.every(x => S.votos[x.id] !== undefined)) this.cerrarVotacion(); else this.cambio();
  }
  cerrarVotacion(forzada) {
    const S = this.S, cuenta = {};
    if (S.fase !== 'escena') return;
    for (const v of Object.values(S.votos)) cuenta[v] = (cuenta[v] || 0) + 1;
    const max = Math.max(0, ...Object.values(cuenta)), top = Object.keys(cuenta).filter(k => cuenta[k] === max);
    const i = forzada ?? (top.length ? +top[randomInt(top.length)] : 0), o = S.escena.opciones?.[i];
    if (!o) return;
    if (S.escena.opciones.length > 1) this.log(`El grupo decide: ${o.txt.toLowerCase()}.`);
    if (o.marca) S.marcas[o.marca] = true;
    if (o.premio) this.aplicar(o.premio);
    if (o.combate) return this.iniciarCombate();
    if (o.ir === '@') return this.cronTrasCombate();
    if (o.ir === '@derrota') return this.cronEscena({ tipo: 'derrota' });
    if (!o.prueba) return this.irA(o.ir);
    const cand = S.jugadores.filter(x => S.votos[x.id] === i), p = o.prueba;
    const quien = (cand.length ? cand : S.jugadores).reduce((a, b) => HEROES[b.heroe].stats[p.stat] > HEROES[a.heroe].stats[p.stat] ? b : a);
    S.prueba = { jid: quien.id, stat: p.stat, dif: p.dif, motivo: o.txt, tipo: 'opcion', i };
    S.fase = 'prueba'; this.cambio();
  }
  d20(j, stat, extra = 0, motivo = '', contra = null) {
    const S = this.S, a = dado(20); let n = a, b = null;
    if (S.ventaja && j) { b = dado(20); n = Math.max(a, b); S.ventaja = false; }
    if (j) { j.stats.tiradas++; if (n === 20) j.stats.veintes++; if (n === 1) j.stats.unos++; }
    const mod = (j ? HEROES[j.heroe].stats[stat] + this.prof() : 0) + extra, total = n + mod;
    const exito = contra === null ? null : n === 20 || (n !== 1 && total >= contra);
    return { n, mod, total, exito, descartado: b === null ? null : Math.min(a, b), contra, motivo };
  }
  lanzar(c, j) { if (this.S.fase === 'tiradas') return this.tirarLibre(j); if (this.S.fase === 'prueba' && this.S.prueba.jid === j.id) this.resolverPrueba(); }
  async resolverPrueba() {
    const S = this.S, P = S.prueba, j = this.jug(P.jid) || S.jugadores[0];
    const r = this.d20(j, P.stat, 0, P.motivo, P.dif);
    this.ev({ tipo: 'dado', quien: j.nombre, ...r, stat: STATS[P.stat] });
    if (r.exito) j.stats.pruebas++;
    this.log(`${j.nombre} ${r.exito ? 'supera' : 'falla'} una prueba de ${STATS[P.stat]} (${r.total} contra ${P.dif}).`);
    if (P.tipo === 'opcion') {
      const o = S.escena.opciones[P.i], res = r.exito ? o.prueba.exito : o.prueba.fallo;
      return this.resultado(r.exito ? 'Lo logran' : 'No sale como esperaban', res.texto, o.ir, this.aplicar(res));
    }
    // acción libre fuera de combate
    const nota = this.aplicar(r.exito ? { xp: 5, ventaja: true } : { dano: 1 });
    S.prueba = null; S.fase = 'escena';
    const t = await this.pensar(`${this.contexto()}\n${j.nombre} intentó: ${JSON.stringify(P.motivo)}. Resultado del dado: ${r.exito ? 'ÉXITO' : 'FALLO'}${r.n === 20 ? ' espectacular' : r.n === 1 ? ' desastroso' : ''}. No resuelvas la escena principal.`,
      r.exito ? `${j.nombre} lo consigue, y el grupo gana confianza para lo que viene.` : `${j.nombre} lo intenta con toda el alma. El alma no bastaba.`);
    if (t) { S.charla = { quien: j.nombre, dice: P.motivo, texto: t, nota }; this.cambio(); }
  }
  /** Llama a la IA bloqueando la sala. Devuelve null si entretanto se deshizo la acción. */
  async pensar(contexto, reserva, fn = ia.narrar) {
    const ep = ++this.epoca;
    this.pensando = true; // bloquea la sala siempre: nadie puede cambiar de escena a mitad
    if (ia.iaActiva()) this.cambio();
    let t; try { t = await fn(contexto, reserva); } catch { t = reserva; }
    if (ep !== this.epoca) return null;
    this.pensando = false; return t;
  }
  async libre(c, j, m) {
    const S = this.S, texto = limpio(m.texto, 160);
    if (texto.length < 3) return;
    if (S.fase === 'combate') return this.libreCombate(c, j, texto);
    if (S.fase !== 'escena' || S.escena.final || S.escena.abierta) return;
    if (S.usosEscena[j.id]) return this.aviso(c, 'Ya has intentado algo en esta escena.');
    S.usosEscena[j.id] = 1; j.stats.libres++;
    const p = await this.pensar(null, null, () => ia.interpretar(texto, this.contexto(), false));
    if (!p) return;
    S.prueba = { jid: j.id, stat: p.stat, dif: p.dif, motivo: texto, tipo: 'libre' }; S.fase = 'prueba'; this.cambio();
  }
  async hablar(c, j, m) {
    const S = this.S, texto = limpio(m.texto, 160), npc = S.escena?.npc;
    if (S.fase !== 'escena' || !npc || texto.length < 2) return;
    S.nCharlas = (S.usosEscena.npc || 0); S.usosEscena.npc = S.nCharlas + 1;
    if (S.nCharlas >= 8) return this.aviso(c, `${npc.nombre} ya ha dicho bastante por hoy.`);
    const r = await this.pensar(this.contexto(), npc.frases[S.nCharlas % npc.frases.length], (ctx, res) => ia.dialogar(npc, ctx, texto, res));
    if (r) { S.charla = { quien: j.nombre, dice: texto, npc: npc.nombre, texto: r }; this.cambio(); }
  }
  comprar(c, j, m) {
    const S = this.S, o = propio(OBJETOS, m.id);
    if (S.fase !== 'escena' || !S.escena.tienda || !o) return;
    if (S.oro < o.precio) return this.aviso(c, 'No hay oro suficiente.');
    if (o.max && j.inv[m.id] >= o.max) return this.aviso(c, 'Ya no puedes mejorar más con esto.');
    S.oro -= o.precio; j.inv[m.id]++; if (m.id === 'broche') j.def++;
    this.log(`${j.nombre} compra: ${o.nombre}.`); this.cambio();
  }
  dar(c, j, m) {
    const a = this.jug(m.a), o = propio(OBJETOS, m.id);
    if (!a || a === j || !o || o.pasivo || !j.inv[m.id]) return;
    j.inv[m.id]--; a.inv[m.id]++; this.log(`${j.nombre} entrega ${o.nombre} a ${a.nombre}.`); this.cambio();
  }

  // ---------- combate ----------
  unidad(id) { return this.S.combate?.monstruos.find(m => m.id === id) || this.jug(id); }
  enJuego() { const C = this.S.combate; return [...this.S.jugadores.filter(j => C.orden.includes(j.id)), ...C.monstruos.filter(m => m.hp > 0)]; }
  celda(x, y) { return this.S.combate.mapa[y]?.[x] ?? '#'; }
  ocupada(x, y, salvo) { return this.enJuego().some(u => u !== salvo && u.x === x && u.y === y); }
  crearMonstruo(tipo, escala = 1) {
    const cr = this.S.cron, piel = cr && TEMAS[cr.tema].piel[tipo];
    const M = { ...MONSTRUOS[tipo], ...piel, ...(piel && MONSTRUOS[tipo].jefe ? { nombre: tipo === 'rey' ? cr.villano : cr.teniente } : {}) }, C = this.S.combate, n = C.monstruos.filter(m => m.tipo === tipo).length + 1;
    const hp = Math.round(M.hp * escala);
    return { id: 'm' + this.S.sig++, tipo, nombre: M.jefe ? M.nombre : `${M.nombre} ${n}`, icono: M.icono, color: M.color, jefe: !!M.jefe, hp, maxhp: hp, def: M.def, escudo: 0, est: {}, fase: 0, furia: 0 };
  }
  iniciarCombate() {
    const S = this.S, B = S.escena.combate, n = S.jugadores.length;
    S.reintento = JSON.stringify({ ...S, reintento: null });
    const C = S.combate = { mapa: [...(MAPAS[B.mapa] || B.mapa)], monstruos: [], orden: [], turno: 0, ronda: 1, pend: 'sig' };
    const lista = [...B.enemigos], extra = Math.floor((n - 1) / (B.cada || 1));
    for (let i = 0; i < extra; i++) lista.push(B.porJugador);
    if (n === 1) lista.length = 1 + (MONSTRUOS[lista[0]].jefe || lista[0] === 'costra' ? 0 : 1);
    for (const t of lista) {
      const jefe = MONSTRUOS[t].jefe, esc = (B.escala || 1) * (jefe ? 0.35 + 0.22 * n : n === 1 ? 0.8 : 1) * (jefe && B.debil && S.marcas[B.debil] ? 0.8 : 1) * Math.max(0.5, 1 - 0.12 * (S.marcas.tregua || 0));
      C.monstruos.push(this.crearMonstruo(t, esc));
    }
    const colocar = (us, xs) => {
      const libres = []; for (const x of xs) for (let y = 0; y < C.mapa.length; y++) if (C.mapa[y][x] === '.') libres.push({ x, y });
      for (const u of us) Object.assign(u, libres.splice(randomInt(Math.min(libres.length, 9)), 1)[0]);
    };
    colocar(S.jugadores, [1, 0, 2, 3]); colocar(C.monstruos, [11, 12, 10, 9]);
    for (const j of S.jugadores) Object.assign(j, { escudo: 0, est: {}, usos: {}, salv: { ok: 0, mal: 0 }, fuera: false });
    const ini = [...S.jugadores.map(j => [j.id, dado(20) + HEROES[j.heroe].stats.agi]), ...C.monstruos.map(m => [m.id, dado(20) + 1])];
    C.orden = ini.sort((a, b) => b[1] - a[1]).map(x => x[0]); C.turno = -1;
    if (S.cron) S.cron.combateJefe = !!S.escena.jefe;
    S.fase = 'combate'; S.votos = {}; this.log('¡Comienza el combate!'); this.ev({ tipo: 'combate' }); this.cambio();
  }
  siguienteTurno() {
    const S = this.S, C = S.combate;
    if (!C || this.revisarFin()) return this.cambio();
    let u;
    for (let i = 0; i < C.orden.length + 1; i++) {
      C.turno++; if (C.turno >= C.orden.length) { C.turno = 0; C.ronda++; }
      u = this.unidad(C.orden[C.turno]);
      if (u && !u.fuera && (u.heroe || u.hp > 0)) break;
    }
    if (u.heroe && u.hp <= 0) { C.pend = 'salv'; return this.cambio(); }
    if (u.est.quemado) {
      u.est.quemado--; this.log(`${u.nombre} arde.`); this.danar(u, dado(4));
      if (u.hp <= 0) { C.pend = 'sig'; return this.cambio(); }
    }
    if (u.est.aturdido) { u.est.aturdido--; this.log(`${u.nombre} está aturdido y pierde el turno.`); this.ev({ tipo: 'texto', id: u.id, txt: 'Aturdido' }); C.pend = 'sig'; return this.cambio(); }
    C.mov = u.heroe ? u.mov : MONSTRUOS[u.tipo].mov; C.accion = true; C.pend = u.heroe ? 'jug' : 'mon';
    if (u.heroe) this.ev({ tipo: 'turno', id: u.id, nombre: u.nombre });
    this.cambio();
  }
  revisarFin() {
    const S = this.S, C = S.combate;
    if (C.pend === 'fin') return true;
    if (C.monstruos.every(m => m.hp <= 0)) { C.pend = 'fin'; C.gana = true; return true; }
    if (S.jugadores.filter(j => C.orden.includes(j.id)).every(j => j.hp <= 0)) { C.pend = 'fin'; C.gana = false; return true; }
    return false;
  }
  salvacion() {
    const C = this.S.combate, j = this.unidad(C.orden[C.turno]), n = dado(20), ok = n >= 10;
    this.ev({ tipo: 'dado', quien: j.nombre, n, mod: 0, total: n, exito: ok, contra: 10, motivo: 'Resistir a la oscuridad' });
    j.salv[ok ? 'ok' : 'mal'] += n === 20 ? 3 : 1;
    if (j.salv.ok >= 3) { j.hp = 1; j.salv = { ok: 0, mal: 0 }; this.log(`${j.nombre} vuelve a abrir los ojos.`); }
    else if (j.salv.mal >= 3) { j.fuera = true; this.log(`${j.nombre} queda fuera de combate.`); }
    C.pend = 'sig'; this.cambio();
  }
  /** Distancias de movimiento desde una unidad. */
  alcance(u, mov, ignorar = false) {
    const D = { [u.x + ',' + u.y]: 0 }, cola = [[u.x, u.y]], previo = {};
    while (cola.length) {
      const [x, y] = cola.shift(), d = D[x + ',' + y];
      if (d >= mov) continue;
      for (const [a, b] of VEC) {
        const nx = x + a, ny = y + b, k = nx + ',' + ny, ch = this.celda(nx, ny);
        if (k in D || ch === '#' || ch === 'o' || (!ignorar && this.ocupada(nx, ny, u))) continue;
        D[k] = d + 1; previo[k] = x + ',' + y; cola.push([nx, ny]);
      }
    }
    return { D, previo };
  }
  ve(a, b) {
    let x = a.x, y = a.y; const dx = Math.abs(b.x - x), dy = Math.abs(b.y - y), sx = x < b.x ? 1 : -1, sy = y < b.y ? 1 : -1; let e = dx - dy;
    while (x !== b.x || y !== b.y) { if ((x !== a.x || y !== a.y) && this.celda(x, y) === '#') return false; const e2 = 2 * e; if (e2 > -dy) { e -= dy; x += sx; } if (e2 < dx) { e += dx; y += sy; } }
    return true;
  }
  llevar(u, D, previo, destino) {
    const camino = []; for (let k = destino; k && D[k] !== 0; k = previo[k]) camino.unshift(k.split(',').map(Number));
    [u.x, u.y] = destino.split(',').map(Number);
    if (camino.length) this.ev({ tipo: 'mueve', id: u.id, camino });
    if (camino.some(([x, y]) => this.celda(x, y) === '~')) { this.log(`${u.nombre} pisa terreno peligroso.`); this.danar(u, 3); }
  }
  danar(u, n, autor) {
    if (u.hp <= 0) return;
    const S = this.S, C = S.combate, abs = Math.min(u.escudo || 0, n); u.escudo -= abs; const real = Math.min(u.hp, n - abs);
    u.hp -= real; this.ev({ tipo: 'golpe', id: u.id, n: n - abs, abs });
    if (autor?.heroe && !u.heroe) autor.stats.dano += real;
    if (u.hp <= 0) {
      if (u.heroe) { u.stats.caidas++; u.salv = { ok: 0, mal: 0 }; u.est = {}; this.log(`¡${u.nombre} ha caído!`); }
      else { this.log(`${u.nombre} se deshace${autor ? ` ante ${autor.nombre}` : ''}.`); if (autor?.heroe) autor.stats.bajas++; }
      this.ev({ tipo: 'cae', id: u.id });
    } else if (!u.heroe) {
      const f = MONSTRUOS[u.tipo].fases?.[u.fase];
      if (f && u.hp / u.maxhp <= f.bajo) {
        u.fase++; u.furia += f.furia || 0;
        const txt = S.cron ? `${u.nombre} pide refuerzos, y las sombras responden.` : f.texto; this.log(txt); this.ev({ tipo: 'fase', txt });
        for (let i = 0; i < Math.max(1, Math.floor(S.jugadores.length / 2)); i++) {
          const m = this.crearMonstruo(f.invoca), { D } = this.alcance(u, 3), sitio = Object.keys(D).find(k => D[k] > 0 && this.celda(...k.split(',').map(Number)) === '.' && !this.ocupada(...k.split(',').map(Number)));
          if (sitio) { [m.x, m.y] = sitio.split(',').map(Number); C.monstruos.push(m); C.orden.push(m.id); }
        }
      }
    }
  }
  estallar(x, y, autor) {
    const C = this.S.combate; C.mapa[y] = C.mapa[y].slice(0, x) + '.' + C.mapa[y].slice(x + 1);
    this.log('¡Un barril estalla!'); this.ev({ tipo: 'boom', x, y, r: 1 });
    for (const u of this.enJuego()) if (dist(u, { x, y }) <= 1) this.danar(u, tirar([2, 6]), autor);
    for (const [a, b] of VEC) if (this.celda(x + a, y + b) === 'o') this.estallar(x + a, y + b, autor);
  }
  objetivos(j, h) {
    const C = this.S.combate, vale = u => dist(j, u) <= h.alcance && this.ve(j, u);
    if (h.tipo === 'cura' || h.tipo === 'escudo') return this.enJuego().filter(u => u.heroe && !u.fuera && (h.tipo === 'cura' || u.hp > 0) && vale(u)).map(u => u.id);
    const r = C.monstruos.filter(m => m.hp > 0 && vale(m)).map(m => m.id);
    C.mapa.forEach((f, y) => [...f].forEach((ch, x) => { if (ch === 'o' && vale({ x, y })) r.push(`b:${x},${y}`); }));
    return r;
  }
  miTurno(c, j) {
    const C = this.S.combate;
    if (this.S.fase !== 'combate' || C.pend !== 'jug' || C.orden[C.turno] !== j.id) { this.aviso(c, 'Aún no es tu turno.'); return false; }
    return true;
  }
  conAccion(c, j) { if (!this.miTurno(c, j)) return false; if (!this.S.combate.accion) { this.aviso(c, 'Ya has usado tu acción.'); return false; } return true; }
  trasAccion(j) {
    const C = this.S.combate; C.accion = false;
    if (this.revisarFin()) return this.cambio();
    if (j.hp <= 0 || C.mov <= 0) C.pend = 'sig';
    this.cambio();
  }
  mover(c, j, m) {
    if (!this.miTurno(c, j) || !Number.isInteger(m.x) || !Number.isInteger(m.y)) return;
    const C = this.S.combate, { D, previo } = this.alcance(j, C.mov), k = m.x + ',' + m.y;
    if (!D[k]) return;
    C.mov -= D[k]; this.llevar(j, D, previo, k);
    if (!this.revisarFin() && (j.hp <= 0 || (C.mov <= 0 && !C.accion))) C.pend = 'sig';
    this.cambio();
  }
  terminar(c, j) { if (this.miTurno(c, j)) { this.S.combate.pend = 'sig'; this.cambio(); } }
  curar(j, u, n) {
    const antes = u.hp; u.hp = Math.min(u.maxhp, u.hp + n); u.salv = { ok: 0, mal: 0 };
    if (u !== j) j.stats.cura += u.hp - antes;
    this.ev({ tipo: 'cura', id: u.id, n: u.hp - antes });
  }
  habilidad(c, j, m) {
    if (!this.conAccion(c, j)) return;
    const S = this.S, C = S.combate, H = HEROES[j.heroe], h = H.habilidades.find(x => x.id === m.id);
    if (!h || h.nivel > this.nivel() || (h.usos && (j.usos[h.id] || 0) >= h.usos) || !this.objetivos(j, h).includes(m.obj)) return;
    if (h.usos) j.usos[h.id] = (j.usos[h.id] || 0) + 1;
    const mod = h.stat ? H.stats[h.stat] : 0;
    if (m.obj.startsWith('b:')) {
      const [x, y] = m.obj.slice(2).split(',').map(Number); this.ev({ tipo: 'disparo', de: j.id, x, y, color: H.color }); this.estallar(x, y, j); return this.trasAccion(j);
    }
    const u = this.unidad(m.obj); this.ev({ tipo: 'disparo', de: j.id, x: u.x, y: u.y, color: H.color, txt: h.nombre });
    if (h.tipo !== 'ataque') {
      const n = tirar(h.dados) + Math.max(0, mod);
      for (const a of this.enJuego().filter(a => a.heroe && !a.fuera && dist(a, u) <= h.radio)) {
        if (h.tipo === 'cura') this.curar(j, a, n);
        else if (a.hp > 0) { a.escudo = Math.max(a.escudo, n); if (a !== j) j.stats.cura += n; this.ev({ tipo: 'escudo', id: a.id, n }); }
      }
      this.log(`${j.nombre} usa ${h.nombre} (${n}).`); return this.trasAccion(j);
    }
    const r = this.d20(j, h.stat, 0, h.nombre, u.def), crit = r.n === 20;
    this.ev({ tipo: 'dado', quien: j.nombre, ...r, crit });
    const blancos = h.radio ? C.monstruos.filter(x => x.hp > 0 && dist(x, u) <= h.radio) : [u];
    if (h.radio) this.ev({ tipo: 'boom', x: u.x, y: u.y, r: h.radio });
    if (!r.exito && !h.radio) { this.log(`${j.nombre} falla con ${h.nombre}.`); this.ev({ tipo: 'texto', id: u.id, txt: 'Falla' }); return this.trasAccion(j); }
    let n = tirar(h.dados) + Math.max(0, mod) + j.inv.filo + (crit ? tirar(h.dados) : 0);
    if (!r.exito) n = Math.ceil(n / 2); // las zonas siempre hacen la mitad
    this.log(`${j.nombre} usa ${h.nombre}: ${n} de daño${crit ? ', ¡golpe crítico!' : r.exito ? '.' : ' (la mitad).'}`);
    for (const b of blancos) { this.danar(b, n, j); if (r.exito && b.hp > 0 && h.estado) this.alterar(b, h.estado); }
    this.trasAccion(j);
  }
  alterar(u, est) { for (const k in est) if (!(k === 'aturdido' && u.jefe && dado(2) === 1)) u.est[k] = Math.max(u.est[k] || 0, est[k]); }
  objeto(c, j, m) {
    const S = this.S;
    if (!['pocion', 'bomba'].includes(m.id) || !j.inv[m.id]) return;
    if (S.fase !== 'combate') { if (m.id === 'pocion' && S.fase === 'escena' && j.hp < j.maxhp) { j.inv.pocion--; this.curar(j, j, tirar([2, 6]) + 3); this.cambio(); } return; }
    if (!this.conAccion(c, j)) return;
    const h = m.id === 'pocion' ? { tipo: 'cura', alcance: 1 } : { tipo: 'ataque', alcance: 5 };
    if (!this.objetivos(j, h).includes(m.obj) || m.obj.startsWith('b:')) return;
    j.inv[m.id]--; const u = this.unidad(m.obj); this.log(`${j.nombre} usa ${OBJETOS[m.id].nombre}.`);
    if (m.id === 'pocion') this.curar(j, u, tirar([2, 6]) + 3);
    else { const n = tirar([3, 6]), p = { x: u.x, y: u.y }; this.ev({ tipo: 'boom', ...p, r: 1 }); for (const b of S.combate.monstruos.filter(b => b.hp > 0 && dist(b, p) <= 1)) this.danar(b, n, j); }
    this.trasAccion(j);
  }
  async libreCombate(c, j, texto) {
    if (!this.conAccion(c, j)) return;
    j.stats.libres++;
    const S = this.S, C = S.combate, ctx = this.contexto();
    const p = await this.pensar(null, null, () => ia.interpretar(texto, ctx, true));
    if (!p) return;
    const r = this.d20(j, p.stat, 0, texto, p.dif); this.ev({ tipo: 'dado', quien: j.nombre, ...r, stat: STATS[p.stat] });
    const u = C.monstruos.filter(m => m.hp > 0).sort((a, b) => dist(j, a) - dist(j, b))[0]; let hecho = 'no consigue nada';
    if (r.exito) {
      if (p.efecto === 'escudo') { const n = tirar([2, 6]); j.escudo = Math.max(j.escudo, n); hecho = `gana ${n} de escudo`; this.ev({ tipo: 'escudo', id: j.id, n }); }
      else if (p.efecto === 'aturdir') { u.est.aturdido = 1; hecho = `aturde a ${u.nombre}`; this.ev({ tipo: 'texto', id: u.id, txt: 'Aturdido' }); }
      else { const n = tirar([2, 6]) + this.prof(); hecho = `causa ${n} de daño a ${u.nombre}`; this.danar(u, n, j); }
    }
    const t = await this.pensar(`${ctx}\nEn pleno combate ${j.nombre} intentó: ${JSON.stringify(texto)}. Resultado: ${r.exito ? 'ÉXITO' : 'FALLO'}; ${hecho}.`, `${j.nombre}: «${texto}». ${hecho[0].toUpperCase() + hecho.slice(1)}.`);
    if (!t) return;
    this.log(t); this.ev({ tipo: 'narra', txt: t }); this.trasAccion(j);
  }
  turnoMonstruo() {
    const S = this.S, C = S.combate, m = this.unidad(C.orden[C.turno]), M = MONSTRUOS[m.tipo];
    const vivos = this.enJuego().filter(u => u.heroe && u.hp > 0);
    C.pend = 'sig';
    if (!vivos.length || m.hp <= 0) return this.cambio();
    const enAlcance = p => vivos.filter(v => dist(p, v) <= M.alcance && this.ve(p, v));
    if (!enAlcance(m).length || (M.alcance > 3 && vivos.some(v => dist(m, v) <= 1))) {
      const { D, previo } = this.alcance(m, M.mov), presa = vivos.reduce((a, b) => dist(m, b) < dist(m, a) ? b : a);
      const lejos = this.alcance(presa, 40, true).D; let mejor = null, nota = Infinity;
      for (const k in D) {
        const [x, y] = k.split(',').map(Number), p = { x, y };
        const cerca = Math.min(...vivos.map(v => dist(p, v)));
        const v = (enAlcance(p).length ? (M.alcance > 3 ? -100 - cerca : -100) : 0) + (lejos[k] ?? 50) * (M.alcance > 3 && enAlcance(p).length ? 0 : 1) + D[k] * 0.1 + (this.celda(x, y) === '~' ? 6 : 0);
        if (v < nota) { nota = v; mejor = k; }
      }
      if (mejor && D[mejor] > 0) this.llevar(m, D, previo, mejor);
      if (m.hp <= 0) { this.revisarFin(); return this.cambio(); }
    }
    const blancos = enAlcance(m);
    if (blancos.length) {
      const v = blancos[randomInt(blancos.length)], n = dado(20), total = n + M.atk, ok = n === 20 || (n !== 1 && total >= v.def);
      this.ev({ tipo: 'disparo', de: m.id, x: v.x, y: v.y, color: m.color });
      if (ok) {
        const d = tirar(M.dados) + M.bono + m.furia + Math.floor(S.prof / 5) + (n === 20 ? tirar(M.dados) : 0);
        this.log(`${m.nombre} hiere a ${v.nombre}: ${d} de daño${n === 20 ? ', ¡crítico!' : '.'}`); this.danar(v, d, m);
        if (v.hp > 0 && M.estado) this.alterar(v, M.estado);
      } else { this.log(`${m.nombre} falla contra ${v.nombre}.`); this.ev({ tipo: 'texto', id: v.id, txt: 'Falla' }); }
    }
    this.revisarFin(); this.cambio();
  }
  finCombate() {
    const S = this.S, C = S.combate;
    if (C.gana) {
      const xp = Math.round(C.monstruos.reduce((a, m) => a + MONSTRUOS[m.tipo].xp, 0) / Math.max(1, S.jugadores.length / 2)), oro = 8 + C.monstruos.length * 5;
      for (const j of S.jugadores) { j.hp = Math.min(j.maxhp, Math.max(1, j.hp) + Math.ceil(j.maxhp / 4)); j.est = {}; j.escudo = 0; j.fuera = false; }
      const ir = S.escena.ir; S.combate = null; S.reintento = null; S.marcas.tregua = 0; this.log('El grupo vence.'); this.ev({ tipo: 'victoria' });
      return this.resultado('Victoria', 'El último enemigo cae y, por un momento, solo se oye vuestra respiración. El grupo recupera parte de la vida.', ir, S.nodo === 'ent2' ? 'Entrenamiento superado' : this.aplicar({ xp, oro }));
    }
    this.ev({ tipo: 'derrota' });
    if (S.modo === 'cronica') return this.cronDerrota();
    if (S.modo !== 'campana') { S.combate = null; S.escena = { ...S.escena, titulo: `Caísteis en la profundidad ${S.prof}`, texto: 'La oscuridad cierra el libro. Alguien, arriba, encenderá una vela por vosotros. Hasta donde llegasteis, llegasteis juntos.', final: true, opciones: null }; this.terminarPartida(false); return this.cambio(); }
    const R = JSON.parse(S.reintento), seq = S.seq; // se conservan las estadísticas
    R.jugadores.forEach(r => { const j = this.jug(r.id); if (j) { r.token = j.token; r.persona = j.persona; r.stats = j.stats; } r.hp = r.maxhp; });
    for (const j of S.jugadores) if (!R.jugadores.some(r => r.id === j.id)) { j.hp = j.maxhp; j.fuera = false; R.jugadores.push(j); }
    R.marcas.tregua = (R.marcas.tregua || 0) + 1; // cada derrota debilita un poco a los enemigos
    R.oro = Math.floor(R.oro / 2); R.seq = seq; R.sig = S.sig; R.combate = null; R.votos = {}; R.fase = 'escena';
    R.escena.texto = 'Despertáis donde empezó todo, con los bolsillos más ligeros y una segunda oportunidad. Los enemigos también acusan la pelea. ' + R.escena.texto.replace(/^Despertáis.*?la pelea\. /, '');
    this.S = R; this.log('La lumbre os concede otra oportunidad.'); this.cambio();
  }
  terminarPartida(exito) {
    const S = this.S, mejor = k => S.jugadores.reduce((a, b) => b.stats[k] > a.stats[k] ? b : a), T = [];
    const t = (k, titulo, u) => { const j = mejor(k); if (j.stats[k]) T.push({ titulo, nombre: j.nombre, persona: j.persona, valor: `${j.stats[k]} ${u}` }); };
    t('dano', 'Mano pesada', 'de daño'); t('cura', 'Ángel de la guarda', 'de apoyo'); t('unos', 'Peor suerte del valle', 'unos naturales'); t('caidas', 'Amistad con el suelo', 'caídas'); t('libres', 'Ideas de bombero', 'acciones libres');
    S.fin = { exito, premios: T, secretos: S.jugadores.map(j => { const o = OBJETIVOS.find(x => x.id === j.objetivo); return { nombre: j.nombre, texto: o.texto, ok: j.stats[o.clave] >= o.meta }; }) };
    S.fase = 'fin';
  }

  // ---------- máster ----------
  maestro(c, m) {
    const S = this.S, j = this.jug(m.id), n = Math.max(-200, Math.min(200, Math.trunc(+m.n) || 0));
    this.intacta = false;
    if (m.t === 'm:deshacer') {
      const h = this.historia.pop(); if (!h) return this.aviso(c, 'No hay nada que deshacer.');
      const seq = S.seq; this.epoca++; this.pensando = false; this.S = JSON.parse(h); this.S.seq = seq; this.log('El máster rebobina el destino.'); return this.cambio();
    }
    if (m.t === 'm:tirada') return c.enviar({ t: 'aviso', txt: `Tirada oculta: ${dado(20)}` });
    if (m.t === 'm:pausa') { S.pausa = !S.pausa; return this.cambio(); }
    if (this.pensando) return this.aviso(c, 'Espera a que termine la narración.');
    if (S.fase !== 'lobby') this.recordar(JSON.stringify(S));
    if (m.t === 'm:empezar') return this.empezar();
    if (m.t === 'm:narrar') { const t = limpio(m.texto, 400); if (t) { this.log(t); this.ev({ tipo: 'narra', txt: t }); this.cambio(); } return; }
    if (m.t === 'm:oro') { S.oro = Math.max(0, S.oro + n); return this.cambio(); }
    if (m.t === 'm:vida') {
      const u = this.unidad(m.id); if (!u) return;
      if (S.fase === 'combate' && n < 0) this.danar(u, -n); else { u.hp = Math.max(S.fase === 'combate' ? 0 : 1, Math.min(u.maxhp, u.hp + n)); if (u.heroe) u.fuera = false; }
      if (S.fase === 'combate') { const C = S.combate; if (!this.revisarFin() && C.orden[C.turno] === u.id && u.hp <= 0) C.pend = 'sig'; }
      return this.cambio();
    }
    if (m.t === 'm:objeto' && j && propio(OBJETOS, m.obj)) { j.inv[m.obj]++; if (m.obj === 'broche') j.def++; return this.cambio(); }
    if (m.t === 'm:liberar' && j) { j.token = 'libre-' + j.id; this.desconexion[j.token] = 0; return this.cambio(); }
    if (m.t === 'm:avanzar') {
      if (S.fase === 'escena' && S.escena.abierta) return this.juzgar();
      if (S.fase === 'tiradas') return this.tirarFaltantes();
      if (S.fase === 'escena') return this.cerrarVotacion(Number.isInteger(m.i) ? m.i : undefined);
      if (S.fase === 'prueba') return this.resolverPrueba();
      if (S.fase === 'combate' && S.combate.pend === 'jug') { S.combate.pend = 'sig'; return this.cambio(); }
    }
  }

  // ---------- lo que ve cada pantalla ----------
  vista(c) {
    const S = this.S, C = S.combate, E = S.escena, yo = c.token && S.jugadores.find(j => j.token === c.token);
    const v = {
      sala: S.codigo, modo: S.modo, seq: S.seq, fase: S.fase, pausa: S.pausa, ia: ia.iaActiva(), pensando: this.pensando, oro: S.oro, nivel: this.nivel(), xp: S.xp || 0, xpSig: NIVELES[this.nivel()] ?? null, ventaja: S.ventaja, fin: S.fin, diario: S.diario.slice(-25),
      jugadores: S.jugadores.map(j => ({ id: j.id, heroe: j.heroe, nombre: j.nombre, persona: j.persona, rol: HEROES[j.heroe].rol, color: HEROES[j.heroe].color, listo: j.listo, hp: j.hp, maxhp: j.maxhp, def: j.def, escudo: j.escudo, est: j.est, x: j.x, y: j.y, fuera: j.fuera, on: this.conectado(j), voto: S.votos[j.id] ?? null }))
    };
    if (S.fase === 'lobby' || !yo) v.heroes = Object.entries(HEROES).map(([id, H]) => ({ id, nombre: H.nombre, rol: H.rol, color: H.color, lema: H.lema, facil: H.facil, consejo: H.consejo, hp: H.hp, def: H.def, mov: H.mov, stats: H.stats, habilidades: H.habilidades.map(h => ({ nombre: h.nombre, desc: h.desc, nivel: h.nivel })) }));
    if (E) v.escena = { lugar: E.lugar, titulo: E.titulo, fondo: E.fondo, texto: E.texto, nota: E.nota, npc: E.npc?.nombre, tienda: E.tienda, abierta: E.abierta, previo: E.previo, ideas: E.ideas, pistas: !!E.pistas, opciones: E.opciones?.map(o => ({ txt: o.txt, stat: o.prueba?.stat, dif: c.master ? o.prueba?.dif : undefined })), charla: S.charla };
    if (S.cron) {
      v.cron = { titulo: S.cron.titulo, acto: S.cron.acto, mision: S.cron.mision, progreso: Math.min(S.cron.progreso, this.cronMeta()), meta: this.cronMeta(), peligro: Math.min(S.cron.peligro, this.cronLimite()), limite: this.cronLimite() };
      if (c.master) v.cron.secreto = `${S.cron.giro}. Antagonista: ${S.cron.villano}.`;
      if (E?.abierta) v.acciones = S.acciones;
      if (S.tiradas) v.tiradas = Object.fromEntries(Object.entries(S.tiradas).filter(([id]) => this.jug(id)).map(([id, t]) => [id, { motivo: t.motivo, stat: STATS[t.stat], dif: t.dif, mod: HEROES[this.jug(id).heroe].stats[t.stat] + this.prof(), r: t.r }]));
    }
    if (S.prueba) { const j = this.jug(S.prueba.jid); v.prueba = { jid: j.id, nombre: j.nombre, stat: STATS[S.prueba.stat], dif: S.prueba.dif, mod: HEROES[j.heroe].stats[S.prueba.stat] + this.prof(), motivo: S.prueba.motivo }; }
    if (C) v.combate = { mapa: C.mapa, ronda: C.ronda, orden: C.orden, actual: C.orden[C.turno], pend: C.pend, monstruos: C.monstruos.filter(m => m.hp > 0).map(m => ({ id: m.id, nombre: m.nombre, icono: m.icono, color: m.color, jefe: m.jefe, hp: m.hp, maxhp: m.maxhp, def: m.def, est: m.est, x: m.x, y: m.y })) };
    if (E?.tienda) v.tienda = Object.entries(OBJETOS).map(([id, o]) => ({ id, ...o }));
    if (yo) {
      const o = OBJETIVOS.find(x => x.id === yo.objetivo), H = HEROES[yo.heroe];
      v.yo = { id: yo.id, inv: yo.inv, mov: yo.mov, stats: H.stats, bono: this.prof(), objetivo: { texto: o.texto, va: Math.min(yo.stats[o.clave], o.meta), meta: o.meta }, pistas: E?.reparto?.[yo.id], usoLibre: !!S.usosEscena?.[yo.id], salv: yo.salv };
      const activo = C && C.pend === 'jug' && C.orden[C.turno] === yo.id;
      v.yo.turno = activo; v.yo.habilidades = H.habilidades.map(h => ({ id: h.id, nombre: h.nombre, desc: h.desc, tipo: h.tipo, mod: h.stat ? H.stats[h.stat] + this.prof() : 0, dados: h.dados.join('d'), alcance: h.alcance, nivel: h.nivel, quedan: h.usos ? h.usos - (C ? yo.usos[h.id] || 0 : 0) : null, objetivos: activo && C.accion && h.nivel <= this.nivel() ? this.objetivos(yo, h) : [] }));
      if (activo) { v.yo.movLibre = C.mov; v.yo.accion = C.accion; v.yo.celdas = Object.entries(this.alcance(yo, C.mov).D).filter(e => e[1]).map(e => e[0]); v.yo.objPocion = C.accion ? this.objetivos(yo, { tipo: 'cura', alcance: 1 }) : []; v.yo.objBomba = C.accion ? this.objetivos(yo, { tipo: 'ataque', alcance: 5 }).filter(x => x[0] !== 'b') : []; }
    }
    if (c.master) { v.master = true; v.puedeDeshacer = this.historia.length; v.pistasTodas = E?.pistas; }
    return v;
  }
}
Object.assign(Sala.prototype, metodos);
