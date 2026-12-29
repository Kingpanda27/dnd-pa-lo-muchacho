import { MONSTRUOS } from './datos.js';

// Una opción puede llevar: ir (escena siguiente), prueba, marca (recuerda una decisión).
// Un combate escala con el número de jugadores.
export const CAMPANA = {
  bienvenida: {
    lugar: 'Villa Candil', titulo: '¿Es su primera vez?', fondo: 'villa',
    texto: 'Antes de salir, la sargento Olmo les corta el paso en el patio de guardia. «¿Saben pelear o solo saben posar?». Si son nuevos, les enseña lo básico en unos cinco minutos, sin peligro. Elijan en el celular: gana la opción más votada.',
    opciones: [{ txt: 'Somos nuevos: queremos entrenar', ir: 'ent1' }, { txt: 'Ya sabemos jugar: a la aventura', ir: 'inicio' }]
  },
  ent1: {
    lugar: 'Patio de guardia', titulo: 'Lección 1: las pruebas', fondo: 'villa',
    texto: 'Cuando algo puede salir mal, se lanza un dado de 20 caras. Al número se le suma lo bueno que sea tu héroe en eso. Si el total llega a la dificultad, lo consigues. Lanza el mejor de quienes votaron la opción. Prueben: aquí fallar no tiene consecuencias.',
    opciones: [
      { txt: 'Levantar la viga del patio', ir: 'ent2', prueba: { stat: 'fue', dif: 10, exito: { texto: '«¡Arriba!». La viga sube. Olmo casi sonríe. Eso es un éxito: el total llegó a la dificultad.' }, fallo: { texto: 'La viga ni se entera. Olmo se encoge de hombros. Eso es un fallo: el total no llegó. En la aventura, la historia seguiría, pero con algún contratiempo.' } } },
      { txt: 'Convencer a Olmo de que ya saben bastante', ir: 'ent2', prueba: { stat: 'car', dif: 10, exito: { texto: '«Buen pico», admite Olmo. Eso es un éxito. Aun así, se quedan a la lección siguiente.' }, fallo: { texto: '«No», dice Olmo. Eso es un fallo: el total no llegó a la dificultad. En la aventura, la historia seguiría, pero con algún contratiempo.' } } }
    ]
  },
  ent2: {
    lugar: 'Patio de guardia', titulo: 'Lección 2: el combate', fondo: 'villa',
    texto: 'Se juega por turnos. En el tuyo puedes hacer dos cosas, en el orden que quieras: moverte por las casillas verdes y usar una acción, como atacar o curar. Olmo suelta unos muñecos de paja encantados que apenas hacen cosquillas. El celular les irá diciendo qué hacer.',
    combate: { mapa: 'patio', enemigos: ['muneco', 'muneco'], porJugador: 'muneco', cada: 2 }, ir: 'ent3'
  },
  ent3: {
    lugar: 'Patio de guardia', titulo: 'Lección 3: jueguen a su manera', fondo: 'villa', descanso: true,
    texto: 'Tres consejos de Olmo. Uno: hablen entre ustedes antes de votar. Dos: si alguien cae, cúrenlo; no está perdido. Tres: no se limiten a los botones. Pueden escribir cualquier idea, como «distraigo al guardia con una canción», y el dado dirá si funciona. Pruébenlo ahora si quieren.',
    npc: { nombre: 'la sargento Olmo', perfil: 'sargento veterana, seca y burlona, que en el fondo se encariña con los novatos', frases: ['«Primero se piensa, luego se pega. En ese orden, a ser posible.»', '«No se separen. El que se separa vuelve en trozos.»', '«Lo hacen pésimo. Mejor que los últimos.»'] },
    opciones: [{ txt: 'Empezar la aventura', ir: 'inicio' }]
  },
  inicio: {
    lugar: 'Villa Candil', titulo: 'La noche sin hogueras', fondo: 'villa',
    texto: 'En Villa Candil el fuego se muere. Las velas encienden, pero no calientan; el Gran Hogar de la plaza, que ardió trescientos años, es ya un puñado de brasas. La alcaldesa Brisa Montoro os reúne bajo la nieve gris: «Algo, allá abajo, se está bebiendo la lumbre».',
    npc: { nombre: 'Brisa Montoro', perfil: 'alcaldesa práctica, cansada e irónica; teme por su pueblo y sospecha de la vieja mina', frases: ['«La mina lleva cerrada desde que era niña. Anoche oí golpes. Desde dentro.»', '«Si volvéis con la lumbre, os debo una cena. Caliente, a ser posible.»', '«El farolero Nuño vive junto al camino. Está medio loco, pero tiene buen caldo.»'] },
    opciones: [
      { txt: 'Examinar las brasas del Gran Hogar', prueba: { stat: 'men', dif: 11, exito: { texto: 'Las brasas se inclinan todas hacia el norte, como hierba al viento. Algo tira de ellas desde la mina. Entre la ceniza halláis monedas de ofrenda.', oro: 15, xp: 10 }, fallo: { texto: 'Una brasa salta y os muerde los dedos. Al menos una cosa queda clara: el fuego está asustado.', dano: 2 } }, ir: 'cruce' },
      { txt: 'Preguntar en la taberna El Último Tizón', prueba: { stat: 'car', dif: 11, exito: { texto: 'Un minero jubilado os cuenta lo que nunca contó: bajo la mina hay una puerta que no hizo nadie. Os regala su petaca.', objeto: 'pocion', xp: 10 }, fallo: { texto: 'Invitáis a una ronda, y a otra. Nadie sabe nada, pero todos brindan por vosotros.', oro: -5 } }, ir: 'cruce' },
      { txt: 'Partir antes de que caiga la noche', ir: 'cruce' }
    ]
  },
  cruce: {
    lugar: 'Camino del Norte', titulo: 'Dos sendas', fondo: 'bosque',
    texto: 'El camino se parte junto a un farol torcido. A la izquierda, el Bosque de Ceniza, donde los árboles arden sin llama. A la derecha, el Puente Quebrado, más corto y con peor fama.',
    opciones: [
      { txt: 'Atravesar el Bosque de Ceniza', ir: 'bosque' },
      { txt: 'Cruzar el Puente Quebrado', prueba: { stat: 'agi', dif: 12, exito: { texto: 'Pasáis de tabla en tabla sin mirar abajo. Al otro lado cuelga la bolsa de alguien que sí miró.', oro: 20, xp: 12 }, fallo: { texto: 'Cede una tabla, luego seis. Llegáis al otro lado magullados y haciendo muchísimo ruido.', dano: 4 } }, ir: 'puente' }
    ]
  },
  bosque: {
    lugar: 'Bosque de Ceniza', titulo: 'Los que barren la luz', fondo: 'bosque',
    texto: 'La ceniza del suelo se levanta y toma forma: manos, rodillas, bocas sin dientes. Son tiznados, lo que queda cuando un fuego muere triste.',
    combate: { mapa: 'bosque', enemigos: ['tiznado', 'tiznado', 'escupe'], porJugador: 'tiznado' }, ir: 'farolero'
  },
  puente: {
    lugar: 'Puente Quebrado', titulo: 'Peaje', fondo: 'abismo',
    texto: 'Unas siluetas de hollín esperan al final del puente. Una de ellas escupe una brasa al abismo y cuenta, muy despacio, cuánto tarda en apagarse.',
    combate: { mapa: 'puente', enemigos: ['tiznado', 'escupe', 'escupe'], porJugador: 'tiznado' }, ir: 'farolero'
  },
  farolero: {
    lugar: 'La Garita', titulo: 'El farolero Nuño', fondo: 'villa', descanso: true, tienda: true,
    texto: 'Una garita con cien faroles, todos encendidos. Nuño os abre antes de que llaméis. «Dormid, comed, comprad. Y bajad por mí a esa mina, que mis rodillas ya no bajan a nada». El grupo recupera toda la vida.',
    npc: { nombre: 'Nuño', perfil: 'farolero anciano, excéntrico y tierno; habla con sus faroles y conoció al Rey cuando aún era hombre', frases: ['«El Rey no nació sin lumbre. La regaló toda, y nadie le devolvió ni una chispa.»', '«En la mina hay cuatro runas. Habladlo entre vosotros: nadie sabe la respuesta entera.»', '«Este farol se llama Remedios. No la mires fijo, se azora.»'] },
    opciones: [{ txt: 'Bajar a la mina', ir: 'runas' }]
  },
  runas: {
    lugar: 'Mina Vieja', titulo: 'La puerta que no hizo nadie', fondo: 'mina',
    texto: 'Al fondo de la galería, una puerta lisa con cuatro runas. Cada uno de vosotros nota un murmullo distinto. Miren su celular: cada quien tiene pistas distintas, así que háblenlo.',
    pistas: ['La runa verdadera no tiene alas.', 'El agua apaga la lumbre: no toques lo que corre.', 'Lo que brilla de noche brilla con luz prestada, y miente.', 'Lo verdadero nace de la tierra y muere en el pan.'],
    opciones: [
      { txt: 'Runa del Cuervo', ir: 'runasMal' }, { txt: 'Runa del Río', ir: 'runasMal' },
      { txt: 'Runa de la Espiga', ir: 'runasBien' }, { txt: 'Runa de la Luna', ir: 'runasMal' }
    ]
  },
  runasBien: {
    lugar: 'Mina Vieja', titulo: 'La Espiga', fondo: 'mina', premio: { oro: 30, xp: 20, objeto: 'bomba' },
    texto: 'La Espiga se calienta bajo la mano como pan recién hecho. La puerta se abre sin ruido y deja ver un nicho con ofrendas: oro y unos frascos que burbujean con mal genio.',
    opciones: [{ txt: 'Entrar en el nido', ir: 'madre' }]
  },
  runasMal: {
    lugar: 'Mina Vieja', titulo: 'La runa equivocada', fondo: 'mina', castigo: 4,
    texto: 'La runa se enfría hasta quemar. Un latigazo de escarcha os derriba, y la puerta se abre de todos modos. Ahora ya saben que venís.',
    opciones: [{ txt: 'Entrar en el nido', ir: 'madre' }]
  },
  madre: {
    lugar: 'El Nido', titulo: 'Madre Hollín', fondo: 'mina',
    texto: 'La cámara respira. En el centro, una figura enorme acuna un farol apagado y le canta. Al veros, deja de cantar.',
    combate: { mapa: 'mina', enemigos: ['madre', 'tiznado'], porJugador: 'tiznado', cada: 2 }, ir: 'ilan'
  },
  ilan: {
    lugar: 'El Nido', titulo: 'El aprendiz', fondo: 'mina',
    texto: 'Entre los capullos de hollín hay un muchacho encadenado. Se llama Ilán y fue aprendiz del Rey Sin Lumbre. «Le ayudé a robar vuestros fuegos», admite. «También sé cómo hacerle daño. Decidid vosotros cuál de las dos cosas pesa más».',
    npc: { nombre: 'Ilán', perfil: 'aprendiz arrepentido, joven, asustado y sincero; conoce la grieta en la armadura del Rey', frases: ['«Hay una grieta en su costado izquierdo. Yo mismo se la abrí, sin querer.»', '«Él solo quería no tener frío. Al principio.»', '«Si me dejáis aquí, lo entenderé. No me gustará, pero lo entenderé.»'] },
    opciones: [
      { txt: 'Liberarlo y confiar en él', marca: 'ilan', ir: 'campamento' },
      { txt: 'Sonsacarle la verdad antes de decidir', prueba: { stat: 'car', dif: 13, exito: { texto: 'Ilán lo cuenta todo, llorando: la grieta, los turnos, el nombre verdadero del Rey. Lo soltáis. Se queda con vosotros.', marca: 'ilan', xp: 20 }, fallo: { texto: 'Apretáis demasiado. Ilán se cierra como una piedra y, en cuanto os despistáis, huye túnel arriba.' } }, ir: 'campamento' },
      { txt: 'Dejarlo atrás y llevarse su bolsa', premio: { oro: 25 }, ir: 'campamento' }
    ]
  },
  campamento: {
    lugar: 'Orilla del Umbral', titulo: 'La última hoguera', fondo: 'abismo', descanso: true, tienda: true,
    texto: 'Acampáis al borde de una escalera que baja hasta donde no llega la vista. Un mercader mudo despliega su manta como si os esperase. El grupo recupera toda la vida. Nadie duerme mucho.',
    opciones: [
      { txt: 'Contar historias junto al fuego', prueba: { stat: 'car', dif: 10, exito: { texto: 'Alguien cuenta una historia tan mala que os reís hasta llorar. El fuego crece un palmo. Os sentís capaces.', ventaja: true, xp: 15 }, fallo: { texto: 'La historia termina en un silencio incómodo. Bueno. Pronto amanecerá, en alguna parte.' } }, ir: 'puerta' },
      { txt: 'Descender sin esperar al alba', ir: 'puerta' }
    ]
  },
  puerta: {
    lugar: 'El Umbral', titulo: 'La guardia del frío', fondo: 'templo',
    texto: 'Al pie de la escalera, un templo invertido: las columnas cuelgan del techo. Los guardacostras se despegan de las paredes. Algo sin cuerpo pronuncia vuestros nombres, y los pronuncia bien.',
    combate: { mapa: 'templo', enemigos: ['costra', 'susurro'], porJugador: 'escupe' }, ir: 'antesala'
  },
  antesala: {
    lugar: 'El Umbral', titulo: 'Antesala', fondo: 'templo', descanso: true,
    texto: 'Tras el altar arde una sola vela. La reconocéis: es la primera lumbre de Villa Candil. Os devuelve las fuerzas. Más allá, alguien muy grande respira.',
    opciones: [{ txt: 'Cruzar juntos la última puerta', ir: 'rey' }]
  },
  rey: {
    lugar: 'Salón Apagado', titulo: 'El Rey Sin Lumbre', fondo: 'abismo',
    texto: 'Sobre un trono de velas consumidas se sienta una armadura con corona. «Yo calenté este valle», dice, y os sale vaho de la boca. «Ahora os toca a vosotros pasar frío».',
    combate: { mapa: 'trono', enemigos: ['rey', 'tiznado'], porJugador: 'tiznado', debil: 'ilan' }, ir: 'decision'
  },
  decision: {
    lugar: 'Salón Apagado', titulo: 'Toda la lumbre del valle', fondo: 'abismo',
    texto: 'La armadura cae y de ella sale, tibia y dorada, toda la lumbre robada. Flota ante vosotros, esperando. Dentro del yelmo hay un hombre viejo que tirita.',
    opciones: [
      { txt: 'Devolverla entera al Gran Hogar', ir: 'finHogar' },
      { txt: 'Compartirla también con el viejo Rey', ir: 'finRey' },
      { txt: 'Quedarse con la lumbre', ir: 'finPoder' }
    ]
  },
  finHogar: { lugar: 'Villa Candil', titulo: 'Final: El Hogar', fondo: 'villa', final: true, texto: 'El Gran Hogar ruge como hace trescientos años. Brisa Montoro cumple su promesa: la cena está caliente. En la plaza graban vuestros nombres, y solo uno lleva una falta de ortografía.' },
  finRey: { lugar: 'Villa Candil', titulo: 'Final: La silla junto al fuego', fondo: 'villa', final: true, texto: 'Dais al viejo una chispa, la que nadie le devolvió. Vuelve con vosotros sin corona. En Villa Candil el Hogar arde algo más bajo que antes, pero siempre hay una silla de más junto a él, y nunca está vacía.' },
  finPoder: { lugar: 'El Umbral', titulo: 'Final: Los Nuevos Reyes', fondo: 'abismo', final: true, texto: 'La lumbre entra en vosotros y es maravillosa. Durante años nadie en el mundo es más poderoso. Una noche notáis un poco de frío. Solo un poco. Miráis hacia el valle, donde aún queda alguna vela.' }
};

const azar = a => a[Math.floor(Math.random() * a.length)];
const LUGARES = [
  { lugar: 'Galerías de Sal', fondo: 'mina', mapa: 'mina', t: 'Las paredes blancas devuelven vuestra luz multiplicada. Alguien ha contado aquí los días con arañazos, y dejó de contar de golpe.' },
  { lugar: 'Raíces Huecas', fondo: 'bosque', mapa: 'bosque', t: 'Un bosque crece cabeza abajo desde el techo de la caverna. Las hojas caen hacia arriba.' },
  { lugar: 'Capilla Hundida', fondo: 'templo', mapa: 'templo', t: 'Los bancos siguen en fila, mirando a un altar que ya no está. La cera del suelo aún está blanda.' },
  { lugar: 'Pasarela del Vacío', fondo: 'abismo', mapa: 'puente', t: 'Una pasarela estrecha cruza una oscuridad que parece devolveros la mirada.' }
];
const EVENTOS = [
  { txt: 'Forzar un cofre soldado', stat: 'fue', ok: 'La tapa cede con un quejido. Dentro hay monedas aún tibias.', mal: 'El cofre muerde. No es una metáfora.' },
  { txt: 'Colarse por una grieta que brilla', stat: 'agi', ok: 'Al otro lado, un escondrijo de viajero intacto.', mal: 'Os atascáis y salís con menos piel.' },
  { txt: 'Descifrar un mural incompleto', stat: 'men', ok: 'El mural es un mapa, y señala una hornacina con ofrendas.', mal: 'El mural os descifra a vosotros. Jaqueca general.' },
  { txt: 'Negociar con una voz tras la pared', stat: 'car', ok: 'La voz se aburre mucho. Paga bien por una buena conversación.', mal: 'La voz se ofende y tira la pared.' }
];

/** Genera la siguiente sala del modo Expedición. */
export function generarSala(prof) {
  const l = azar(LUGARES), jefe = prof % 5 === 0;
  if (jefe || prof % 2 === 0) {
    const tipos = prof < 4 ? ['tiznado', 'escupe'] : ['tiznado', 'escupe', 'costra', 'susurro'];
    const enemigos = jefe ? [prof % 10 === 0 ? 'rey' : 'madre', azar(tipos)] : [azar(tipos), azar(tipos)];
    return {
      lugar: l.lugar, fondo: l.fondo, titulo: jefe ? `Profundidad ${prof}: ${MONSTRUOS[enemigos[0]].nombre}` : `Profundidad ${prof}`,
      texto: l.t + ' No estáis solos.', combate: { mapa: l.mapa, enemigos, porJugador: azar(['tiznado', 'escupe']), escala: 1 + prof * 0.06 }, ir: '*'
    };
  }
  const descanso = prof % 5 === 1 && prof > 1;
  const evs = [...EVENTOS].sort(() => Math.random() - 0.5).slice(0, 2);
  return {
    lugar: l.lugar, fondo: l.fondo, titulo: descanso ? `Profundidad ${prof}: refugio` : `Profundidad ${prof}`, descanso, tienda: descanso || prof % 5 === 3,
    texto: l.t + (descanso ? ' Encontráis un rincón seguro y el grupo recupera toda la vida.' : ''),
    opciones: [
      ...evs.map(e => ({ txt: e.txt, ir: '*', prueba: { stat: e.stat, dif: Math.min(18, 11 + Math.floor(prof / 3)), exito: { texto: e.ok, oro: 12 + prof * 2, xp: 10 }, fallo: { texto: e.mal, dano: 2 + Math.floor(prof / 3) } } })),
      { txt: 'Seguir bajando sin tocar nada', ir: '*' }
    ]
  };
}
