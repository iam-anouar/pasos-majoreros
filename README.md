# Pasos Majoreros

Rutas a pie que salen del Parque Tecnológico de Fuerteventura (Los Estancos), con mapa interactivo, ubicación en tiempo real y fichas accesibles.

**Web:** https://iam-anouar.github.io/pasos-majoreros/  
**Diseño en Figma:** [Pasos Majoreros · Rutas a pie desde el Parque Tecnológico](https://www.figma.com/design/KpTLCEyb70drciJKpvD9rR)

## Qué ofrece

- **Mapa** con capas topográfica, callejero y satélite.
- **Tres rutas** desde la misma salida, coloreadas por dificultad:

  | Ruta | Distancia | Subida | Tiempo | Dificultad |
  |---|---|---|---|---|
  | Camino de Tetir | 4,5 km | +89 m | 1 h 20 min | Fácil |
  | Barranco de Río Cabras | 11,6 km | +74 m | 3 h 5 min | Media |
  | Casillas del Ángel | 10,5 km | +384 m | 3 h 35 min | Difícil |

- **Ficha de cada ruta** con cifras, etapas en orden, aviso de que es de solo ida y cómo volver, enlace para llegar a la salida y botón para compartir.
- **Empezar la ruta**: el mapa te sigue y te dice cuánto llevas, cuánto queda y cuál es la próxima parada.
- **Ubicación en tiempo real** (Geolocation API) y distancia en línea recta hasta la salida.
- **Menú** con Rutas, Cómo llegar y Antes de salir.
- **Filtros por dificultad y por distancia**, sincronizados con el mapa.
- **Etapas sincronizadas con el mapa**: al pulsar una etapa el mapa va al punto, y al pulsar un punto se marca su etapa.
- **Aviso sin conexión** cuando se pierde internet.
- **Enlaces directos** a cada ruta: `#r1`, `#r2`, `#r3`.
- **Panel de accesibilidad**: tamaño de letra, alto contraste y guía por voz.
- **Escuchar la ruta**: lectura en voz alta de la ficha completa con pausa, detener y velocidad.

## Tecnologías

| Herramienta | Para qué |
|---|---|
| [Vite](https://vite.dev) | Servidor de desarrollo y compilación |
| [Leaflet](https://leafletjs.com) | Mapa interactivo, capas y GeoJSON |
| [Bootstrap 5](https://getbootstrap.com) | Reboot y utilidades (solo lo necesario) |
| Geolocation API | Posición del usuario en tiempo real |
| Web Speech API | Guía por voz |
| GitHub Actions + Pages | Publicación automática con HTTPS |

El diseño (colores, tipografía, componentes y prototipo) está en [Figma](https://www.figma.com/design/KpTLCEyb70drciJKpvD9rR).

## Puesta en marcha

Requiere Node.js 20 o superior.

```bash
npm install
npm run dev      # desarrollo en http://localhost:5173/pasos-majoreros/
npm run build    # versión final en /dist
npm run preview  # revisar la versión final
```

Cada `push` a `master` publica la web automáticamente en GitHub Pages.

## Estructura

```
index.html              Aplicación
accesibilidad.html      Declaración de accesibilidad
public/data/rutas/      Rutas en GeoJSON (con puntos de interés) y GPX
src/
  main.js               Arranque y coordinación
  rutas.js              Carga de rutas, formatos y cálculo de distancias
  mapa.js               Mapa, capas, rutas y marcadores
  gps.js                Ubicación en tiempo real
  ui.js                 Listado, filtros y ficha
  menu.js               Menú principal
  accesibilidad.js      Botón y panel de accesibilidad
  voz.js                Lectura en voz alta (pausa, detener, velocidad)
  conexion.js           Aviso sin conexión
  style.css             Estilos y variables del sistema de diseño
```

## Datos de las rutas

Las trazas siguen caminos de OpenStreetMap y se trazaron con [gpx.studio](https://gpx.studio). Cada archivo GeoJSON contiene una línea (con altitud) y los puntos de interés. La distancia y el desnivel se calculan a partir de la traza; el tiempo estimado usa 4 km/h más una hora por cada 400 m de subida.

## Accesibilidad

Objetivo: WCAG 2.2 nivel AA. Contraste mínimo 4,5:1, uso completo con teclado, foco visible, etapas en texto como alternativa al mapa y respeto a las preferencias del sistema (reducir movimiento, transparencias y más contraste). Ver la [declaración de accesibilidad](https://iam-anouar.github.io/pasos-majoreros/accesibilidad.html).

## Licencias

- **Código:** [MIT](LICENSE).
- **Textos, rutas y diseño:** [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es). Registro en Safe Creative: [2612077868803](https://www.safecreative.org/work/2612077868803-pasos-majoreros-rutas-a-pie-desde-el-parque-tecnologico-de-fuerteventura).
- **Datos cartográficos:** © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL), © [OpenTopoMap](https://opentopomap.org) (CC BY-SA), imágenes de satélite © Esri, Maxar, Earthstar Geographics.

## Autor

Anouar Outouli · CIFP Majada Marcial · 2º DAW
