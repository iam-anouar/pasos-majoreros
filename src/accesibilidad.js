// =========================================================
// accesibilidad.js · Botón flotante y panel de accesibilidad
// Tres ajustes: tamaño de letra, alto contraste y guía por voz.
// Se guardan en localStorage para la próxima visita.
// =========================================================

const CLAVE = 'pasos-majoreros-accesibilidad'
const TAMANOS = { normal: '100%', grande: '112.5%', 'muy-grande': '125%' }
const hayVoz = 'speechSynthesis' in window

let ajustes = { tamano: 'normal', contraste: false, voz: false }

/** Crea el botón flotante y el panel, y aplica lo guardado */
export function iniciarAccesibilidad() {
  ajustes = { ...ajustes, ...leer() }
  document.body.insertAdjacentHTML('beforeend', plantilla())

  const boton = document.getElementById('abrir-accesibilidad')
  const panel = document.getElementById('panel-accesibilidad')

  // <dialog> con showModal(): atrapa el foco y se cierra con Escape
  boton.addEventListener('click', () => panel.showModal())
  panel.querySelector('.cerrar').addEventListener('click', () => panel.close())
  // Cerrar al pulsar fuera del panel (en el fondo oscuro)
  panel.addEventListener('click', (e) => {
    if (e.target === panel) panel.close()
  })

  // Tamaño de letra
  panel.querySelectorAll('[data-tamano]').forEach((b) =>
    b.addEventListener('click', () => {
      ajustes.tamano = b.dataset.tamano
      aplicar()
    }),
  )

  // Interruptores (role="switch")
  panel.querySelector('#interruptor-contraste').addEventListener('click', () => {
    ajustes.contraste = !ajustes.contraste
    aplicar()
  })
  const interruptorVoz = panel.querySelector('#interruptor-voz')
  interruptorVoz.addEventListener('click', () => {
    ajustes.voz = !ajustes.voz
    aplicar()
    if (ajustes.voz) hablar('Guía por voz activada. Al elegir una ruta te leeré sus datos.')
    else speechSynthesis.cancel()
  })

  aplicar()
}

/** Lee un texto en voz alta si el usuario activó la guía por voz */
export function hablar(texto) {
  if (!ajustes.voz || !hayVoz) return
  speechSynthesis.cancel() // corta lo anterior para no acumular mensajes
  const frase = new SpeechSynthesisUtterance(texto)
  frase.lang = 'es-ES'
  frase.rate = 1
  speechSynthesis.speak(frase)
}

// Aplica los ajustes a la página y actualiza el estado de los controles
function aplicar() {
  const html = document.documentElement
  html.style.fontSize = TAMANOS[ajustes.tamano]
  html.classList.toggle('alto-contraste', ajustes.contraste)

  document.querySelectorAll('[data-tamano]').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.tamano === ajustes.tamano)),
  )
  document.getElementById('interruptor-contraste').setAttribute('aria-checked', String(ajustes.contraste))
  document.getElementById('interruptor-voz').setAttribute('aria-checked', String(ajustes.voz && hayVoz))

  guardar()
}

function leer() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE)) || {}
  } catch {
    return {}
  }
}

function guardar() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(ajustes))
  } catch {
    // Navegación privada o almacenamiento bloqueado: los ajustes duran solo esta visita
  }
}

function plantilla() {
  const icono =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4" r="2"/><path d="M4 8.5l8 1.5 8-1.5M12 10v5m0 0l-3.5 6.5M12 15l3.5 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'

  return `
  <button type="button" id="abrir-accesibilidad" class="boton-accesibilidad" aria-haspopup="dialog">
    ${icono}<span class="texto-boton-a11y">Accesibilidad</span>
  </button>

  <dialog id="panel-accesibilidad" class="panel-a11y" aria-labelledby="titulo-a11y">
    <div class="panel-a11y-cabeza">
      <h2 id="titulo-a11y">Accesibilidad</h2>
      <button type="button" class="cerrar" aria-label="Cerrar el panel de accesibilidad">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>
      </button>
    </div>

    <div class="ajuste">
      <h3 id="titulo-tamano">Tamaño de letra</h3>
      <div class="selector-tamano" role="group" aria-labelledby="titulo-tamano">
        <button type="button" data-tamano="normal" aria-label="Normal">A</button>
        <button type="button" data-tamano="grande" aria-label="Grande">A+</button>
        <button type="button" data-tamano="muy-grande" aria-label="Muy grande">A++</button>
      </div>
    </div>

    <div class="ajuste ajuste-fila">
      <div>
        <h3 id="titulo-contraste">Alto contraste</h3>
        <p id="ayuda-contraste">Texto negro sobre blanco y bordes más marcados.</p>
      </div>
      <button type="button" id="interruptor-contraste" class="interruptor" role="switch"
        aria-checked="false" aria-labelledby="titulo-contraste" aria-describedby="ayuda-contraste"></button>
    </div>

    <div class="ajuste ajuste-fila">
      <div>
        <h3 id="titulo-voz">Guía por voz</h3>
        <p id="ayuda-voz">${hayVoz ? 'Lee en voz alta los datos de la ruta y de cada etapa.' : 'Tu navegador no permite la lectura en voz alta.'}</p>
      </div>
      <button type="button" id="interruptor-voz" class="interruptor" role="switch"
        aria-checked="false" aria-labelledby="titulo-voz" aria-describedby="ayuda-voz" ${hayVoz ? '' : 'disabled'}></button>
    </div>
  </dialog>`
}
