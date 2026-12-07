// =========================================================
// conexion.js · Aviso cuando no hay conexión a internet
// Sin conexión no cargan las partes nuevas del mapa, pero lo que
// ya está cargado (rutas, ficha, etapas y GPS) sigue funcionando.
// =========================================================

export function vigilarConexion(idAviso) {
  const aviso = document.getElementById(idAviso)

  const actualizar = () => {
    if (navigator.onLine) {
      if (!aviso.hidden) {
        aviso.textContent = 'Conexión recuperada.'
        aviso.classList.remove('sin-red')
        setTimeout(() => (aviso.hidden = true), 3000)
      }
    } else {
      aviso.textContent =
        'Sin conexión a internet. Puedes seguir usando la ruta abierta, las etapas y el GPS, pero el mapa no cargará zonas nuevas.'
      aviso.classList.add('sin-red')
      aviso.hidden = false
    }
  }

  window.addEventListener('online', actualizar)
  window.addEventListener('offline', actualizar)
  actualizar() // por si la página se abre ya sin conexión
}
