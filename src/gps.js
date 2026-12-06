// =========================================================
// gps.js · Ubicación en tiempo real
// Dos usos:
//  1. Botón del mapa: ver dónde estás y a qué distancia queda la salida.
//  2. "Empezar la ruta": te va diciendo cuánto llevas, cuánto te queda
//     y cuál es la próxima parada.
// Usa la Geolocation API (solo funciona con HTTPS o en localhost).
// =========================================================
import L from 'leaflet'
import { INICIO, distanciaKm, progresoEnRuta, formatoDistancia } from './rutas.js'
import { hablar } from './accesibilidad.js'

const METROS_FUERA_DE_RUTA = 150 // a partir de aquí avisamos de que te has salido
const METROS_LLEGADA = 40 // radio para considerar que has llegado a una parada

let mapa
let idSeguimiento = null // id que devuelve watchPosition
let marcador = null // punto azul
let circuloPrecision = null
let primeraPosicion = true
let boton
let estado // párrafo con aria-live donde se escriben los mensajes

// Modo "seguir ruta"
let rutaSeguida = null
let alTerminar = null // avisa a la interfaz cuando se deja de seguir
let ultimaParadaAvisada = -1

/** Añade al mapa el botón de ubicación */
export function crearBotonGps(mapaLeaflet, idEstado) {
  mapa = mapaLeaflet
  estado = document.getElementById(idEstado)

  const Control = L.Control.extend({
    options: { position: 'bottomright' },
    onAdd() {
      const contenedor = L.DomUtil.create('div', 'leaflet-bar control-gps')
      boton = L.DomUtil.create('button', 'boton-gps', contenedor)
      boton.type = 'button'
      boton.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="8" fill="none"/></svg>'
      marcarBoton(false)
      L.DomEvent.disableClickPropagation(contenedor) // que el clic no mueva el mapa
      L.DomEvent.on(boton, 'click', () => (idSeguimiento === null ? activar() : desactivar()))
      return contenedor
    },
  })
  new Control().addTo(mapa)
}

/** Empieza a seguir una ruta. alTerminarRuta() se llama si se detiene */
export function seguirRuta(ruta, alTerminarRuta) {
  rutaSeguida = ruta
  alTerminar = alTerminarRuta
  ultimaParadaAvisada = -1
  primeraPosicion = true
  if (idSeguimiento === null) activar()
  else mostrar('Ruta iniciada. Buscando tu posición…')
  return idSeguimiento !== null
}

/** Deja de seguir la ruta (la ubicación sigue activa si lo estaba) */
export function dejarDeSeguir() {
  rutaSeguida = null
  alTerminar = null
  if (idSeguimiento !== null) mostrar('Has terminado el seguimiento de la ruta.')
}

function activar() {
  if (!('geolocation' in navigator)) {
    error('Tu navegador no permite obtener la ubicación. Puedes seguir la ruta con la lista de etapas.')
    return
  }
  if (!window.isSecureContext) {
    error('La ubicación solo funciona en una conexión segura (https).')
    return
  }
  primeraPosicion = true
  mostrar('Buscando tu ubicación…')
  marcarBoton(true)

  // watchPosition avisa cada vez que cambia la posición (en tiempo real)
  idSeguimiento = navigator.geolocation.watchPosition(actualizar, fallo, {
    enableHighAccuracy: true,
    maximumAge: 5000,
    timeout: 20000,
  })
}

function desactivar() {
  if (idSeguimiento !== null) navigator.geolocation.clearWatch(idSeguimiento)
  idSeguimiento = null
  if (marcador) mapa.removeLayer(marcador)
  if (circuloPrecision) mapa.removeLayer(circuloPrecision)
  marcador = circuloPrecision = null
  marcarBoton(false)
  ocultar()
  terminarSeguimiento()
}

function terminarSeguimiento() {
  const avisar = alTerminar
  rutaSeguida = null
  alTerminar = null
  if (avisar) avisar()
}

function actualizar(pos) {
  const { latitude: lat, longitude: lng, accuracy } = pos.coords
  dibujarPosicion(lat, lng, accuracy)

  if (rutaSeguida) informarProgreso(lat, lng)
  else informarDistanciaSalida(lat, lng, accuracy)

  // La primera vez encuadramos: tú y la salida, o tú siguiendo la ruta
  if (primeraPosicion) {
    primeraPosicion = false
    if (rutaSeguida) mapa.setView([lat, lng], 16)
    else mapa.fitBounds(L.latLngBounds([[lat, lng], [INICIO.lat, INICIO.lng]]), { padding: [60, 60], maxZoom: 16 })
  } else if (rutaSeguida && !mapa.getBounds().pad(-0.2).contains([lat, lng])) {
    mapa.panTo([lat, lng]) // durante la ruta, el mapa te acompaña
  }
}

function dibujarPosicion(lat, lng, accuracy) {
  if (!marcador) {
    marcador = L.marker([lat, lng], {
      icon: L.divIcon({ className: 'marcador-gps', html: '<span></span>', iconSize: [22, 22] }),
      title: 'Tu ubicación',
      alt: 'Tu ubicación',
      keyboard: false,
      zIndexOffset: 2000,
    }).addTo(mapa)
    circuloPrecision = L.circle([lat, lng], {
      radius: accuracy,
      color: '#2563eb',
      weight: 1,
      fillOpacity: 0.12,
      interactive: false,
    }).addTo(mapa)
  } else {
    marcador.setLatLng([lat, lng])
    circuloPrecision.setLatLng([lat, lng]).setRadius(accuracy)
  }
}

function informarDistanciaSalida(lat, lng, accuracy) {
  const km = distanciaKm(lat, lng, INICIO.lat, INICIO.lng)
  const precision = `precisión ±${Math.round(accuracy)} m`
  if (km < 0.05) mostrar(`Estás en la salida, en el Parque Tecnológico (${precision}).`)
  else mostrar(`Estás a ${formatoDistancia(km)} en línea recta de la salida (${precision}).`)
}

// Mensaje durante la ruta: cuánto llevas, cuánto queda y próxima parada
function informarProgreso(lat, lng) {
  const ruta = rutaSeguida
  const { kmHechos, metrosAlCamino } = progresoEnRuta(ruta, lat, lng)

  if (metrosAlCamino > METROS_FUERA_DE_RUTA) {
    const aLaSalida = distanciaKm(lat, lng, INICIO.lat, INICIO.lng)
    if (kmHechos < 0.2) {
      mostrar(`Aún no estás en la ruta. La salida, en el Parque Tecnológico, está a ${formatoDistancia(aLaSalida)}.`)
    } else {
      mostrar(`Te has salido del camino: estás a ${formatoDistancia(metrosAlCamino / 1000)} de la ruta.`, true)
    }
    return
  }

  // Llegada a una parada (se avisa una sola vez, también por voz)
  ruta.paradas.forEach((parada, i) => {
    if (i > ultimaParadaAvisada && distanciaKm(lat, lng, parada.lat, parada.lng) * 1000 < METROS_LLEGADA) {
      ultimaParadaAvisada = i
      hablar(parada.tipo === 'fin' ? `Has llegado a ${parada.nombre}. Fin de la ruta.` : `Has llegado a ${parada.nombre}.`)
    }
  })

  const quedan = Math.max(ruta.distanciaKm - kmHechos, 0)
  if (quedan < 0.05) {
    mostrar(`Has llegado a ${ruta.destino}. ¡Ruta completada!`)
    return
  }
  const proxima = ruta.paradas.find((p) => p.km > kmHechos + 0.02)
  const textoProxima = proxima ? ` Próxima parada: ${proxima.nombre}, a ${formatoDistancia(proxima.km - kmHechos)}.` : ''
  mostrar(`Llevas ${formatoDistancia(kmHechos)} y te quedan ${formatoDistancia(quedan)}.${textoProxima}`)
}

function fallo(err) {
  const mensajes = {
    1: 'Has bloqueado el permiso de ubicación. Actívalo en los ajustes del navegador para ver dónde estás. Mientras, puedes seguir la ruta con la lista de etapas.',
    2: 'No se puede obtener tu ubicación ahora mismo. Comprueba que el GPS del dispositivo está activado.',
    3: 'La ubicación está tardando demasiado. Prueba en un lugar más abierto.',
  }
  // Sin permiso no hay nada que hacer: paramos. Si es falta de señal o
  // tarda (códigos 2 y 3), avisamos pero seguimos escuchando: suele volver sola.
  if (err.code === 1) {
    desactivar()
    error(mensajes[1])
  } else {
    mostrar(mensajes[err.code] || 'No se ha podido obtener tu ubicación.', true)
  }
}

function marcarBoton(activo) {
  const texto = activo ? 'Dejar de mostrar mi ubicación' : 'Mostrar mi ubicación'
  boton.setAttribute('aria-pressed', String(activo))
  boton.setAttribute('aria-label', texto)
  boton.title = texto
}

function mostrar(texto, esError = false) {
  estado.textContent = texto
  estado.classList.toggle('es-error', esError)
  estado.hidden = false
}

function error(texto) {
  mostrar(texto, true)
  terminarSeguimiento()
}

function ocultar() {
  estado.hidden = true
  estado.textContent = ''
}
