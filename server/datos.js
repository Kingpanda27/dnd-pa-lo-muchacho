// Contenido original del juego: héroes, monstruos, objetos, mapas.
export const STATS = { fue: 'Fuerza', agi: 'Agilidad', men: 'Mente', car: 'Carisma' };

const h = (id, nombre, tipo, dados, alcance, desc, extra = {}) =>
  ({ id, nombre, tipo, dados, alcance, desc, nivel: 1, usos: null, radio: 0, ...extra });

export const HEROES = {
  bruna: {
    facil: 'Fácil', consejo: 'Aguanta mucho. Acércate, golpea y protege a los demás.',
    nombre: 'Bruna Yunque', rol: 'Guardiana', color: '#e0795b', hp: 26, def: 14, mov: 4,
    stats: { fue: 4, agi: 0, men: 1, car: 1 },
    lema: 'Forjaba campanas. Ahora forja silencios.',
    habilidades: [
      h('mazo', 'Mazo de fragua', 'ataque', [1, 10], 1, 'Golpe pesado cuerpo a cuerpo', { stat: 'fue' }),
      h('muro', 'Muro de cobre', 'escudo', [1, 8], 4, 'Protege a un aliado con un escudo', { usos: 3 }),
      h('tañido', 'Tañido', 'ataque', [1, 6], 1, 'Golpea y aturde un turno', { stat: 'fue', usos: 2, nivel: 2, estado: { aturdido: 1 } }),
      h('avalancha', 'Avalancha de hierro', 'ataque', [3, 6], 1, 'Daña al objetivo y a los enemigos pegados', { stat: 'fue', usos: 1, nivel: 3, radio: 1 })
    ]
  },
  ciro: {
    facil: 'Media', consejo: 'Hace mucho daño, pero es frágil. Quédate lejos.',
    nombre: 'Ciro Pavesa', rol: 'Piromante', color: '#f2b84b', hp: 17, def: 11, mov: 5,
    stats: { fue: -1, agi: 1, men: 4, car: 2 },
    lema: 'Le expulsaron de tres academias. Dos siguen en pie.',
    habilidades: [
      h('chispa', 'Chispa viva', 'ataque', [1, 8], 6, 'Proyectil de fuego a distancia', { stat: 'men' }),
      h('enjambre', 'Enjambre de pavesas', 'ataque', [2, 6], 6, 'Explosión que quema a un grupo', { stat: 'men', usos: 2, radio: 1, estado: { quemado: 2 } }),
      h('velo', 'Velo de humo', 'escudo', [2, 6], 4, 'Envuelve a un aliado en humo protector', { usos: 2, nivel: 2 }),
      h('aurora', 'Aurora roja', 'ataque', [4, 6], 7, 'Gran deflagración', { stat: 'men', usos: 1, nivel: 3, radio: 2, estado: { quemado: 2 } })
    ]
  },
  nerea: {
    facil: 'Fácil', consejo: 'Dispara desde lejos y no dejes que se te acerquen.',
    nombre: 'Nerea Tresvientos', rol: 'Arquera', color: '#7fc8a9', hp: 20, def: 13, mov: 6,
    stats: { fue: 1, agi: 4, men: 2, car: 0 },
    lema: 'Nunca ha fallado un tiro. Que ella recuerde.',
    habilidades: [
      h('flecha', 'Flecha larga', 'ataque', [1, 8], 8, 'Disparo a gran distancia', { stat: 'agi' }),
      h('clavo', 'Flecha clavo', 'ataque', [1, 8], 7, 'Clava al enemigo: pierde su turno', { stat: 'agi', usos: 2, estado: { aturdido: 1 } }),
      h('daga', 'Quiebro y daga', 'ataque', [2, 6], 1, 'Ataque cercano veloz', { stat: 'agi', usos: 3, nivel: 2 }),
      h('lluvia', 'Lluvia de astillas', 'ataque', [3, 6], 7, 'Flechas sobre una zona', { stat: 'agi', usos: 1, nivel: 3, radio: 2 })
    ]
  },
  mateo: {
    facil: 'Media', consejo: 'Mantiene vivo al grupo. Muy útil si son novatos.',
    nombre: 'Mateo Salvia', rol: 'Curandero', color: '#b5d46a', hp: 20, def: 12, mov: 5,
    stats: { fue: 0, agi: 1, men: 3, car: 3 },
    lema: 'Sus remedios saben horrible. Es a propósito.',
    habilidades: [
      h('zarza', 'Látigo de zarza', 'ataque', [1, 8], 3, 'Azote de espinas', { stat: 'men' }),
      h('balsamo', 'Bálsamo', 'cura', [2, 6], 5, 'Cura y levanta a un aliado caído', { stat: 'men', usos: 3 }),
      h('savia', 'Savia común', 'cura', [2, 4], 5, 'Cura al objetivo y a los aliados cercanos', { stat: 'men', usos: 2, nivel: 2, radio: 2 }),
      h('raices', 'Raíces hondas', 'ataque', [2, 6], 6, 'Atrapa a un grupo de enemigos', { stat: 'men', usos: 1, nivel: 3, radio: 1, estado: { aturdido: 1 } })
    ]
  },
  lince: {
    facil: 'Media', consejo: 'Entra, da un golpe fuerte y aléjate.',
    nombre: 'Lince', rol: 'Ladrona', color: '#b69be8', hp: 18, def: 14, mov: 7,
    stats: { fue: 0, agi: 4, men: 1, car: 2 },
    lema: 'No roba. Reubica con entusiasmo.',
    habilidades: [
      h('filos', 'Filos gemelos', 'ataque', [2, 4], 1, 'Dos cortes rápidos', { stat: 'agi' }),
      h('sombra', 'Golpe de sombra', 'ataque', [3, 6], 1, 'Ataque letal por la espalda', { stat: 'agi', usos: 2 }),
      h('dardo', 'Dardo con truco', 'ataque', [1, 6], 6, 'Veneno que arde varios turnos', { stat: 'agi', usos: 3, nivel: 2, estado: { quemado: 3 } }),
      h('mil', 'Mil cortes', 'ataque', [4, 6], 1, 'Una danza que nadie llega a ver', { stat: 'agi', usos: 1, nivel: 3 })
    ]
  },
  tadeo: {
    facil: 'Media', consejo: 'Hace de todo: cura, protege y deja sin turno.',
    nombre: 'Tadeo Refrán', rol: 'Trovador', color: '#6fb7e0', hp: 19, def: 12, mov: 5,
    stats: { fue: 0, agi: 2, men: 1, car: 4 },
    lema: 'Conoce mil canciones y la letra de seis.',
    habilidades: [
      h('nota', 'Nota cortante', 'ataque', [1, 8], 5, 'Un acorde que hace sangrar', { stat: 'car' }),
      h('copla', 'Copla de aliento', 'cura', [2, 4], 6, 'Cura al objetivo y a los aliados cercanos', { stat: 'car', usos: 3, radio: 1 }),
      h('burla', 'Burla feroz', 'ataque', [1, 6], 6, 'Humilla al enemigo y lo deja sin turno', { stat: 'car', usos: 2, nivel: 2, estado: { aturdido: 1 } }),
      h('himno', 'Himno del valle', 'escudo', [3, 6], 6, 'Escudo para el objetivo y sus vecinos', { usos: 1, nivel: 3, radio: 2 })
    ]
  }
};

export const MONSTRUOS = {
  muneco: { nombre: 'Muñeco', icono: 'muneco', color: '#d8b36a', hp: 7, def: 9, atk: 1, dados: [1, 2], bono: 0, alcance: 1, mov: 3, xp: 0 },
  tiznado: { nombre: 'Tiznado', icono: 'tiznado', color: '#8d99a6', hp: 9, def: 11, atk: 3, dados: [1, 6], bono: 1, alcance: 1, mov: 5, xp: 8 },
  escupe: { nombre: 'Escupebrasas', icono: 'escupe', color: '#d9694f', hp: 8, def: 12, atk: 4, dados: [1, 6], bono: 0, alcance: 6, mov: 4, xp: 10, estado: { quemado: 1 } },
  costra: { nombre: 'Guardacostra', icono: 'costra', color: '#a58a6c', hp: 22, def: 14, atk: 4, dados: [1, 10], bono: 2, alcance: 1, mov: 3, xp: 18 },
  susurro: { nombre: 'Susurro', icono: 'susurro', color: '#9ec7d6', hp: 13, def: 13, atk: 5, dados: [1, 8], bono: 0, alcance: 5, mov: 6, xp: 16 },
  madre: {
    nombre: 'Madre Hollín', icono: 'madre', color: '#c0567b', hp: 38, def: 13, atk: 5, dados: [2, 6], bono: 1, alcance: 2, mov: 4, xp: 60, jefe: true,
    fases: [{ bajo: 0.5, texto: 'Madre Hollín se desgarra el manto y de él caen sus crías.', invoca: 'tiznado' }]
  },
  rey: {
    nombre: 'El Rey Sin Lumbre', icono: 'rey', color: '#e6e0c4', hp: 60, def: 14, atk: 6, dados: [2, 6], bono: 3, alcance: 3, mov: 4, xp: 120, jefe: true,
    fases: [
      { bajo: 0.66, texto: 'El Rey alza su corona vacía. Las sombras le responden.', invoca: 'susurro' },
      { bajo: 0.33, texto: 'La armadura del Rey se abre: dentro solo hay frío.', invoca: 'escupe', furia: 2 }
    ]
  }
};

export const OBJETOS = {
  pocion: { nombre: 'Caldo de lumbre', desc: 'Recupera 2d6+3 de vida (tú o un aliado cercano)', precio: 12 },
  bomba: { nombre: 'Frasco volátil', desc: '3d6 de daño en una zona, sin fallar', precio: 18 },
  filo: { nombre: 'Piedra de filo', desc: '+1 al daño, permanente (máx. 3)', precio: 25, pasivo: true, max: 3 },
  broche: { nombre: 'Broche de cobre', desc: '+1 a la defensa, permanente (máx. 2)', precio: 30, pasivo: true, max: 2 }
};

// # muro   ~ brasas (dañan al entrar)   o barril explosivo   . suelo
export const MAPAS = {
  patio: ['##############', '#............#', '#............#', '#.....##.....#', '#............#', '#.....##.....#', '#.......o....#', '#............#', '##############'],
  bosque: ['##....##....##', '#......#.....#', '...o.........#', '......##...o..', '..............', '...#.....#....', '#....o........', '##.......#...#', '###...##....##'],
  puente: ['~~~~......~~~~', '~~~........~~~', '.....#..#.....', '..............', '......oo......', '..............', '.....#..#.....', '~~~........~~~', '~~~~......~~~~'],
  mina: ['##############', '#.....#......#', '#..o......o..#', '#.....#......#', '.....~~~......', '#.....#......#', '#..o......o..#', '#.....#......#', '##############'],
  templo: ['##############', '#............#', '#..#..~~..#..#', '...........o..', '....o.........', '...........o..', '#..#..~~..#..#', '#............#', '##############'],
  trono: ['####......####', '##..........##', '#..#.....#..~#', '.........o..~~', '............~~', '.........o..~~', '#..#.....#..~#', '##..........##', '####......####']
};

export const OBJETIVOS = [
  { id: 'verdugo', texto: 'Da el golpe final a 4 enemigos.', clave: 'bajas', meta: 4 },
  { id: 'manos', texto: 'Devuelve 15 puntos de vida o escudo a tus aliados.', clave: 'cura', meta: 15 },
  { id: 'trueno', texto: 'Causa 45 puntos de daño en total.', clave: 'dano', meta: 45 },
  { id: 'fortuna', texto: 'Saca dos 20 naturales.', clave: 'veintes', meta: 2 },
  { id: 'labia', texto: 'Supera 3 pruebas fuera del combate.', clave: 'pruebas', meta: 3 },
  { id: 'inventiva', texto: 'Intenta 3 acciones libres.', clave: 'libres', meta: 3 }
];

export const NIVELES = [0, 45, 130, 260, 450, 700];
