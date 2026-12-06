// =========================================================
// main.js · Punto de entrada: une el mapa, las rutas y la interfaz
// =========================================================
// De Bootstrap solo usamos Reboot (estilos base) y las utilidades: así la web pesa menos
import 'bootstrap/dist/css/bootstrap-reboot.min.css'
import 'bootstrap/dist/css/bootstrap-utilities.min.css'
import 'leaflet/dist/leaflet.css'
import './style.css' // el último, para poder sobrescribir Bootstrap y Leaflet

import { cargarRutas } from './rutas.js'
import { crearMapa, dibujarRutas, seleccionarRuta } from './mapa.js'
import { crearBotonGps } from './gps.js'

async function iniciar() {
  const mapa = crearMapa('mapa')
  crearBotonGps(mapa, 'estado-gps')

  try {
    const rutas = await cargarRutas()
    dibujarRutas(rutas, (id) => seleccionarRuta(rutas.find((r) => r.id === id)))
  } catch (error) {
    console.error(error)
  }
}

iniciar()
