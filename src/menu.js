// =========================================================
// menu.js · Menú principal de la cabecera
// En móvil se abre y se cierra con el botón "Menú".
// =========================================================

export function iniciarMenu({ alIrAlListado }) {
  const boton = document.querySelector('.boton-menu')
  const lista = document.getElementById('menu-lista')

  const abrir = (abierto) => {
    boton.setAttribute('aria-expanded', String(abierto))
    lista.classList.toggle('abierta', abierto)
  }

  boton.addEventListener('click', () => abrir(boton.getAttribute('aria-expanded') !== 'true'))

  // Cerrar con Escape y devolver el foco al botón
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lista.classList.contains('abierta')) {
      abrir(false)
      boton.focus()
    }
  })
  // Cerrar al pulsar fuera
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.menu')) abrir(false)
  })

  // Los enlaces llevan a secciones del listado: si hay una ficha abierta,
  // primero volvemos al listado y luego bajamos a la sección
  lista.querySelectorAll('a[data-listado]').forEach((enlace) => {
    enlace.addEventListener('click', (e) => {
      e.preventDefault()
      abrir(false)
      alIrAlListado()
      const destino = document.querySelector(enlace.getAttribute('href'))
      destino.scrollIntoView({ block: 'start' })
      destino.focus({ preventScroll: true })
    })
  })
}
