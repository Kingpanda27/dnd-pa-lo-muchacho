// Narrador con la voz del propio dispositivo: gratis, sin servicios externos.
let activa = false, alHablar = () => {}, turno = 0, viva = null;
const hay = 'speechSynthesis' in window;
const elegir = () => {
  const v = hay ? speechSynthesis.getVoices().filter(x => /^es([-_]|$)/i.test(x.lang)) : [];
  return v.find(x => /natural|online|google/i.test(x.name)) || v[0] || null;
};
/** Espera a que el navegador cargue sus voces (algunos tardan). */
async function buscar() {
  for (let i = 0; i < 12; i++) { const v = elegir(); if (v) return v; await new Promise(r => setTimeout(r, 250)); }
  return null;
}
export const vozActiva = () => activa;
export function alCambiarHabla(fn) { alHablar = fn; }
/** Enciende la voz. Debe llamarse desde un toque. Devuelve false si no hay voz en español. */
export async function encender() {
  if (!hay) return false;
  const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); // permiso en iPhone
  activa = !!await buscar(); return activa;
}
export function apagar() { activa = false; turno++; if (hay) speechSynthesis.cancel(); alHablar(false); }
export function decir(texto) {
  if (!activa || !texto) return;
  const mio = ++turno, voz = elegir();
  // Frase a frase: algunos navegadores cortan los textos largos.
  const frases = texto.match(/[^.!?…]+[.!?…]*[»"]*\s*/g) || [texto];
  speechSynthesis.cancel();
  const sigue = () => {
    if (mio !== turno) return;
    const f = frases.shift(); if (!f) return alHablar(false);
    const u = viva = new SpeechSynthesisUtterance(f.trim()); // 'viva' evita que el navegador la descarte
    u.voice = voz; u.lang = voz?.lang || 'es-ES'; u.rate = .98; u.onend = sigue;
    u.onerror = e => { if (e.error === 'interrupted' || e.error === 'canceled') return; frases.length = 0; sigue(); };
    speechSynthesis.speak(u);
  };
  alHablar(true); setTimeout(sigue, 80);
}
