# Umbral de Brasas

Juego de rol cooperativo para 1 a 6 personas. La TV es el tablero, cada celular es un héroe y el juego dirige la partida. El mundo, los personajes y el arte son originales.

## Modos

- **Crónicas:** historias distintas cada vez, en siete temas o con una idea propia. Los jugadores escriben lo que hacen.
- **La campaña:** historia fija con entrenamiento para novatos.
- **Expedición sin fin:** salas al azar, cada vez más difíciles.

## Probar en casa

```
npm install
npm start
```

Abre `http://localhost:3000`, crea una sala y elige «Usar esta pantalla como TV». Los celulares deben estar en la misma wifi. Si no cargan, permite Node.js en el firewall de Windows.

## Publicar gratis en Render

1. Crea un repositorio vacío en GitHub y sube esta carpeta:
   ```
   git init -b main
   git add .
   git commit -m "Primera versión"
   git remote add origin https://github.com/TU-USUARIO/TU-REPO.git
   git push -u origin main
   ```
2. En Render: **New > Blueprint** y elige el repositorio. `render.yaml` ya pide el plan gratuito.
3. Cuando pida `AI_API_KEY`, pega tu clave de IA. Si aún no tienes, déjala vacía.
4. Abre la dirección que te da Render.

**Nunca subas la clave a GitHub.** Va solo en Render o en el archivo `.env`, que Git ignora.

## IA gratuita (opcional)

- **NVIDIA:** crea una clave en <https://build.nvidia.com>. Es la opción configurada.
- **OpenRouter:** cambia `AI_BASE_URL` y `AI_MODEL` como indica `.env.example`. Usa solo modelos terminados en `:free`.

La IA interpreta acciones libres, narra y da voz a los personajes. El servidor lanza los dados y calcula todo. Si la IA falla o se agota el cupo, el juego usa textos preparados. Lo que escriben los jugadores se envía al proveedor de IA: no pongan datos personales.

## Límites del plan gratuito

- Render duerme el servicio tras 15 minutos sin uso; despertar tarda cerca de un minuto.
- El servidor no conserva archivos. Cada dispositivo guarda una copia cifrada de la partida y la restaura al reconectar.
- Los guardados dependen de `SAVE_SECRET`: si cambia, los anteriores dejan de servir.

## Dónde está cada cosa

| Archivo | Contenido |
|---|---|
| `server/datos.js` | Héroes, monstruos, objetos y mapas |
| `server/aventura.js` | Escenas de la campaña y salas al azar |
| `server/cronica.js` | Temas, tramas y ritmo del modo Crónicas |
| `server/sala.js` | Reglas, turnos y combate |
| `server/ia.js` | Conexión con la IA |
| `public/` | Pantallas de TV, celular y máster |

Pruebas: `npm test` (simula partidas completas).
