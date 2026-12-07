// =========================================================
// mapa.js · Mapa de Leaflet: capas, rutas y puntos de interés
// =========================================================
import L from 'leaflet'
import { INICIO, DIFICULTAD, formatoKm } from './rutas.js'

// Colores de cada dificultad (los mismos que en style.css)
const COLORES = { facil: '#15803d', media: '#b45309', dificil: '#b91c1c' }

let mapa
const capasRuta = {} // id de ruta -> capa de Leaflet con su línea
let capaParadas // marcadores de la ruta seleccionada
let marcadoresParadas = [] // para abrirlos desde la lista de etapas
let rutaActiva = null
let limitesTodas // encuadre con todas las rutas
let avisarParada = () => {} // main.js nos dice qué hacer al pulsar una parada

/** Crea el mapa con sus capas base y el punto de inicio */
export function crearMapa(idContenedor) {
  mapa = L.map(idContenedor, {
    center: [INICIO.lat, INICIO.lng],
    zoom: 13,
    keyboard: true, // flechas para mover y +/- para el zoom
    zoomControl: false,
  })
  L.control.zoom({ position: 'bottomright', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(mapa)

  // --- Capas base ---
  // className 'capa-atenuada': el mapa base pierde color para que las rutas destaquen
  const callejero = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    className: 'capa-atenuada',
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  })
  const topografico = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
    maxZoom: 17,
    className: 'capa-atenuada',
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, © <a href="https://opentopomap.org">OpenTopoMap</a> (CC BY-SA)',
  })
  const satelite = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    { maxZoom: 19, attribution: 'Imagen © Esri, Maxar, Earthstar Geographics' },
  )
  topografico.addTo(mapa) // por defecto: topográfico, el más útil para caminar

  const selectorCapas = L.control
    .layers({ Topográfico: topografico, Callejero: callejero, Satélite: satelite }, null, { position: 'topright' })
    .addTo(mapa)
  // Leaflet trae el texto en inglés ("Layers"): lo traducimos
  const botonCapas = selectorCapas.getContainer().querySelector('.leaflet-control-layers-toggle')
  botonCapas.title = 'Capas del mapa'
  botonCapas.setAttribute('aria-label', 'Cambiar capa del mapa')

  // --- Marcador del punto de salida ---
  L.marker([INICIO.lat, INICIO.lng], {
    icon: L.divIcon({ className: 'marcador-inicio', html: '<span>S</span>', iconSize: [32, 32] }),
    title: `Salida: ${INICIO.nombre}`,
    alt: `Salida: ${INICIO.nombre}`,
    zIndexOffset: 1000,
  })
    .bindPopup(`<strong>Salida de todas las rutas</strong><br>${INICIO.nombre}`)
    .addTo(mapa)

  capaParadas = L.layerGroup().addTo(mapa)
  return mapa
}

/** Función que se llama al pulsar una parada en el mapa (para marcarla en la lista) */
export function alPulsarParada(funcion) {
  avisarParada = funcion
}

/** Dibuja todas las rutas. Al pulsar una línea se llama a alElegir(id) */
export function dibujarRutas(rutas, alElegir) {
  const limites = L.latLngBounds([])

  rutas.forEach((ruta) => {
    const puntos = ruta.linea.map(([lat, lng]) => [lat, lng])
    // Dos líneas: un borde blanco debajo y el color encima, para que se vea en cualquier capa
    const borde = L.polyline(puntos, { color: '#fff', weight: 8, opacity: 0.9 })
    const linea = L.polyline(puntos, { color: COLORES[ruta.dificultad], weight: 4.5 })
    const grupo = L.featureGroup([borde, linea]).addTo(mapa)

    grupo.bindTooltip(`${ruta.nombre} (${DIFICULTAD[ruta.dificultad].toLowerCase()}, ${formatoKm(ruta.distanciaKm)})`, { sticky: true })
    grupo.on('click', () => alElegir(ruta.id))

    capasRuta[ruta.id] = { grupo, borde, linea }
    limites.extend(grupo.getBounds())
  })

  limitesTodas = limites
  verTodas()
}

/** Encuadra todas las rutas */
export function verTodas() {
  mapa.fitBounds(limitesTodas, { padding: [24, 24] })
}

/** Resalta una ruta, atenúa las demás y muestra sus paradas */
export function seleccionarRuta(ruta) {
  rutaActiva = ruta ? ruta.id : null

  Object.entries(capasRuta).forEach(([id, capa]) => {
    const activa = !rutaActiva || id === rutaActiva
    capa.linea.setStyle({ opacity: activa ? 1 : 0.35, weight: id === rutaActiva ? 6 : 4.5 })
    capa.borde.setStyle({ opacity: activa ? 0.9 : 0.3, weight: id === rutaActiva ? 10 : 8 })
    if (id === rutaActiva) capa.grupo.bringToFront()
  })

  capaParadas.clearLayers()
  marcadoresParadas = []
  if (!ruta) return

  // Las paradas van numeradas: siguen el orden real del recorrido
  ruta.paradas.forEach((parada) => {
    if (parada.tipo === 'inicio') {
      marcadoresParadas.push(null) // el inicio ya tiene su propio marcador
      return
    }
    const marcador = L.marker([parada.lat, parada.lng], {
      icon: L.divIcon({
        className: `marcador-parada ${parada.tipo === 'fin' ? 'es-fin' : ''}`,
        html: `<span>${parada.tipo === 'fin' ? '' : parada.orden - 1}</span>`,
        iconSize: [30, 30],
      }),
      title: parada.nombre,
      alt: parada.nombre,
    }).bindPopup(
      `<strong>${parada.nombre}</strong><br>` +
        `<span class="popup-datos">Km ${parada.km.toLocaleString('es-ES')} de la ruta, a ${parada.altitud} m de altitud</span>` +
        `<p>${parada.descripcion}</p>`,
    )
    // Mapa → lista: al pulsar el punto se marca su etapa en la lista
    const indice = marcadoresParadas.length
    marcador.on('click', () => avisarParada(indice))
    capaParadas.addLayer(marcador)
    marcadoresParadas.push(marcador)
  })

  mapa.flyToBounds(capasRuta[ruta.id].grupo.getBounds(), { padding: [40, 40], duration: reducirMovimiento() ? 0 : 0.6 })
}

/** Vista previa: al pasar por una tarjeta se resalta su ruta en el mapa */
export function previsualizarRuta(id) {
  if (rutaActiva) return // con una ruta abierta no cambiamos nada
  Object.entries(capasRuta).forEach(([idRuta, capa]) => {
    const resaltada = !id || idRuta === id
    capa.linea.setStyle({ opacity: resaltada ? 1 : 0.3, weight: idRuta === id ? 6 : 4.5 })
    capa.borde.setStyle({ opacity: resaltada ? 0.9 : 0.25, weight: idRuta === id ? 10 : 8 })
    if (idRuta === id) capa.grupo.bringToFront()
  })
}

/** Muestra u oculta rutas según el filtro de dificultad */
export function filtrarRutas(idsVisibles) {
  Object.entries(capasRuta).forEach(([id, capa]) => {
    if (idsVisibles.includes(id)) capa.grupo.addTo(mapa)
    else capa.grupo.remove()
  })
}

/** Centra el mapa en una parada y abre su ventana (desde la lista de etapas) */
export function irAParada(indice) {
  const marcador = marcadoresParadas[indice]
  if (!marcador) {
    mapa.setView([INICIO.lat, INICIO.lng], 15)
    return
  }
  mapa.setView(marcador.getLatLng(), Math.max(mapa.getZoom(), 15), { animate: !reducirMovimiento() })
  marcador.openPopup()
}

export function obtenerMapa() {
  return mapa
}

// Respeta la preferencia "reducir movimiento" del sistema
function reducirMovimiento() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
