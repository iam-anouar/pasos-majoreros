// =========================================================
// main.js · Punto de entrada: une el mapa, las rutas y la interfaz
// =========================================================
// De Bootstrap solo usamos Reboot (estilos base) y las utilidades: así la web pesa menos
import 'bootstrap/dist/css/bootstrap-reboot.min.css'
import 'bootstrap/dist/css/bootstrap-utilities.min.css'
import 'leaflet/dist/leaflet.css'
import './style.css' // el último, para poder sobrescribir Bootstrap y Leaflet

import { cargarRutas } from './rutas.js'
import { crearMapa, dibujarRutas, seleccionarRuta, filtrarRutas, irAParada, verTodas, previsualizarRuta, alPulsarParada } from './mapa.js'
import { crearBotonGps, seguirRuta, dejarDeSeguir } from './gps.js'
import { iniciarUI, mostrarFicha, mostrarListado, textoRuta, marcarSeguimiento, resaltarEtapa } from './ui.js'
import { iniciarMenu } from './menu.js'
import { iniciarAccesibilidad, hablar, escuchar } from './accesibilidad.js'
import { vigilarConexion } from './conexion.js'

let rutas = []
let idActiva = null

async function iniciar() {
  iniciarAccesibilidad()
  vigilarConexion('aviso-conexion')
  iniciarMenu({ alIrAlListado: () => idActiva && volver() })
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
  // Mapa → lista: al pulsar una parada en el mapa se marca en la lista de etapas
  alPulsarParada(resaltarEtapa)
  iniciarUI(rutas, {
    elegir,
    volver,
    filtrar: filtrarRutas,
    irAParada: verParada,
    previsualizar: previsualizarRuta,
    empezar,
    terminar,
    escuchar: (ruta) => escuchar(textoRuta(ruta), ruta.nombre),
  })

  // Si la dirección trae una ruta (#r2), la abrimos: así se puede compartir el enlace
  abrirDesdeEnlace()
  window.addEventListener('hashchange', abrirDesdeEnlace)
}

function elegir(id) {
  const ruta = rutas.find((r) => r.id === id)
  if (!ruta) return
  if (idActiva && idActiva !== id) terminar()
  idActiva = id
  seleccionarRuta(ruta)
  mostrarFicha(ruta)
  hablar(textoRuta(ruta), ruta.nombre)
  if (location.hash !== `#${id}`) history.replaceState(null, '', `#${id}`)
}

// Desde la lista de etapas: centra el mapa en la parada y la lee si la voz está activa
function verParada(indice) {
  irAParada(indice)
  resaltarEtapa(indice)
  const parada = rutas.find((r) => r.id === idActiva).paradas[indice]
  hablar(`${parada.nombre}. Kilómetro ${parada.km.toLocaleString('es-ES')}. ${parada.descripcion}`, parada.nombre)
}

// "Empezar la ruta": activa la ubicación y el seguimiento
function empezar(ruta) {
  marcarSeguimiento(true)
  seguirRuta(ruta, () => marcarSeguimiento(false))
  // En móvil subimos para ver el mapa mientras caminas
  if (!window.matchMedia('(min-width: 900px)').matches) window.scrollTo({ top: 0 })
  hablar(`Empiezas ${ruta.nombre}. Te avisaré al llegar a cada parada.`, ruta.nombre)
}

function terminar() {
  dejarDeSeguir()
  marcarSeguimiento(false)
}

function volver() {
  terminar()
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
