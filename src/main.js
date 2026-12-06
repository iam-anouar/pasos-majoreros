// =========================================================
// main.js · Punto de entrada: une el mapa, las rutas y la interfaz
// =========================================================
// De Bootstrap solo usamos Reboot (estilos base) y las utilidades: así la web pesa menos
import 'bootstrap/dist/css/bootstrap-reboot.min.css'
import 'bootstrap/dist/css/bootstrap-utilities.min.css'
import 'leaflet/dist/leaflet.css'
import './style.css' // el último, para poder sobrescribir Bootstrap y Leaflet

import { cargarRutas } from './rutas.js'
import { crearMapa, dibujarRutas, seleccionarRuta, filtrarRutas, irAParada, verTodas, previsualizarRuta } from './mapa.js'
import { crearBotonGps } from './gps.js'
import { iniciarUI, mostrarFicha, mostrarListado, textoRuta } from './ui.js'
import { iniciarAccesibilidad, hablar } from './accesibilidad.js'

let rutas = []
let idActiva = null

async function iniciar() {
  iniciarAccesibilidad()
  const mapa = crearMapa('mapa')
  crearBotonGps(mapa, 'estado-gps')

  try {
    rutas = await cargarRutas()
  } catch (error) {
    document.getElementById('lista-rutas').innerHTML =
      '<li class="nota-ruta">No se han podido cargar las rutas. Comprueba tu conexión y recarga la página.</li>'
    console.error(error)
    return
  }

  dibujarRutas(rutas, elegir)
  iniciarUI(rutas, { elegir, volver, filtrar: filtrarRutas, irAParada: verParada, previsualizar: previsualizarRuta })

  // Si la dirección trae una ruta (#r2), la abrimos: así se puede compartir el enlace
  abrirDesdeEnlace()
  window.addEventListener('hashchange', abrirDesdeEnlace)
}

function elegir(id) {
  const ruta = rutas.find((r) => r.id === id)
  if (!ruta) return
  idActiva = id
  seleccionarRuta(ruta)
  mostrarFicha(ruta)
  hablar(textoRuta(ruta))
  if (location.hash !== `#${id}`) history.replaceState(null, '', `#${id}`)
}

// Desde la lista de etapas: centra el mapa en la parada y la lee si la voz está activa
function verParada(indice) {
  irAParada(indice)
  const parada = rutas.find((r) => r.id === idActiva).paradas[indice]
  hablar(`${parada.nombre}. Kilómetro ${parada.km.toLocaleString('es-ES')}. ${parada.descripcion}`)
}

function volver() {
  const anterior = idActiva
  idActiva = null
  seleccionarRuta(null)
  verTodas()
  mostrarListado(anterior)
  history.replaceState(null, '', location.pathname)
}

function abrirDesdeEnlace() {
  const id = location.hash.slice(1)
  if (id && id !== idActiva) elegir(id)
}

iniciar()
