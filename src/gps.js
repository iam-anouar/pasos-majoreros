// =========================================================
// gps.js · Ubicación en tiempo real y distancia a la salida
// Usa la Geolocation API (solo funciona con HTTPS o en localhost)
// =========================================================
import L from 'leaflet'
import { INICIO, distanciaKm } from './rutas.js'

let idSeguimiento = null // id que devuelve watchPosition
let marcador = null // punto azul del usuario
let circuloPrecision = null
let primeraPosicion = true
let boton
let estado // párrafo con aria-live donde se escriben los mensajes

/** Añade al mapa el botón "Mi ubicación" */
export function crearBotonGps(mapa, idEstado) {
  estado = document.getElementById(idEstado)

  const Control = L.Control.extend({
    options: { position: 'bottomright' },
    onAdd() {
      const contenedor = L.DomUtil.create('div', 'leaflet-bar control-gps')
      boton = L.DomUtil.create('button', 'boton-gps', contenedor)
      boton.type = 'button'
      boton.setAttribute('aria-pressed', 'false')
      boton.setAttribute('aria-label', 'Mostrar mi ubicación')
      boton.title = 'Mostrar mi ubicación'
      boton.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="8" fill="none"/></svg>'
      // Que el clic no mueva el mapa
      L.DomEvent.disableClickPropagation(contenedor)
      L.DomEvent.on(boton, 'click', () => (idSeguimiento === null ? activar(mapa) : desactivar(mapa)))
      return contenedor
    },
  })
  new Control().addTo(mapa)
}

function activar(mapa) {
  if (!('geolocation' in navigator)) {
    mostrar('Tu navegador no permite obtener la ubicación. Puedes seguir la ruta con la lista de etapas.', true)
    return
  }
  if (!window.isSecureContext) {
    mostrar('La ubicación solo funciona en una conexión segura (https).', true)
    return
  }

  primeraPosicion = true
  mostrar('Buscando tu ubicación…')
  boton.setAttribute('aria-pressed', 'true')
  boton.setAttribute('aria-label', 'Dejar de mostrar mi ubicación')
  boton.title = 'Dejar de mostrar mi ubicación'

  // watchPosition avisa cada vez que cambia la posición (en tiempo real)
  idSeguimiento = navigator.geolocation.watchPosition(
    (pos) => actualizar(mapa, pos),
    (error) => fallo(mapa, error),
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
  )
}

function desactivar(mapa) {
  if (idSeguimiento !== null) navigator.geolocation.clearWatch(idSeguimiento)
  idSeguimiento = null
  if (marcador) mapa.removeLayer(marcador)
  if (circuloPrecision) mapa.removeLayer(circuloPrecision)
  marcador = circuloPrecision = null
  boton.setAttribute('aria-pressed', 'false')
  boton.setAttribute('aria-label', 'Mostrar mi ubicación')
  boton.title = 'Mostrar mi ubicación'
  ocultar()
}

function actualizar(mapa, pos) {
  const { latitude: lat, longitude: lng, accuracy } = pos.coords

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

  // Distancia en línea recta hasta la salida
  const km = distanciaKm(lat, lng, INICIO.lat, INICIO.lng)
  const precision = `precisión ±${Math.round(accuracy)} m`
  if (km < 0.05) {
    mostrar(`Estás en la salida, en el Parque Tecnológico (${precision}).`)
  } else {
    const texto = km < 1 ? `${Math.round(km * 1000)} m` : `${km.toLocaleString('es-ES', { maximumFractionDigits: 1 })} km`
    mostrar(`Estás a ${texto} en línea recta de la salida (${precision}).`)
  }

  // La primera vez, encuadramos al usuario y la salida
  if (primeraPosicion) {
    primeraPosicion = false
    mapa.fitBounds(L.latLngBounds([[lat, lng], [INICIO.lat, INICIO.lng]]), { padding: [60, 60], maxZoom: 16 })
  }
}

function fallo(mapa, error) {
  const mensajes = {
    1: 'Has bloqueado el permiso de ubicación. Actívalo en los ajustes del navegador para ver dónde estás. Mientras, puedes seguir la ruta con la lista de etapas.',
    2: 'No se puede obtener tu ubicación ahora mismo. Comprueba que el GPS del dispositivo está activado.',
    3: 'La ubicación está tardando demasiado. Prueba en un lugar abierto o vuelve a pulsar el botón.',
  }
  desactivar(mapa)
  mostrar(mensajes[error.code] || 'No se ha podido obtener tu ubicación.', true)
}

function mostrar(texto, esError = false) {
  estado.textContent = texto
  estado.classList.toggle('es-error', esError)
  estado.hidden = false
}

function ocultar() {
  estado.hidden = true
  estado.textContent = ''
}
