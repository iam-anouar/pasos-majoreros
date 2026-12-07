// =========================================================
// voz.js · Lectura en voz alta (Web Speech API)
// - Divide el texto en frases y las lee una detrás de otra.
//   (Chrome corta los textos largos si se leen de una vez:
//   por eso antes solo se oía una frase y se paraba.)
// - Barra de control con Pausa / Seguir, Detener y Velocidad.
// =========================================================

export const hayVoz = 'speechSynthesis' in window

const VELOCIDADES = [0.75, 1, 1.25, 1.5]

let frases = [] // texto dividido en frases
let indice = 0 // frase que se está leyendo
let velocidad = 1
let pausada = false
let vozEspanol = null
let barra, botonPausa, textoEstado, selectorVelocidad

/** Prepara la voz en español y crea la barra de control (oculta) */
export function iniciarVoz(velocidadGuardada, alCambiarVelocidad) {
  if (!hayVoz) return
  velocidad = velocidadGuardada || 1

  // Las voces se cargan tarde en algunos navegadores: esperamos al evento
  elegirVoz()
  speechSynthesis.addEventListener('voiceschanged', elegirVoz)

  document.body.insertAdjacentHTML('beforeend', plantilla())
  barra = document.getElementById('barra-voz')
  botonPausa = document.getElementById('voz-pausa')
  textoEstado = document.getElementById('voz-estado')
  selectorVelocidad = document.getElementById('voz-velocidad')
  selectorVelocidad.value = String(velocidad)

  botonPausa.addEventListener('click', () => (pausada ? seguir() : pausar()))
  document.getElementById('voz-detener').addEventListener('click', detener)
  selectorVelocidad.addEventListener('change', () => {
    velocidad = Number(selectorVelocidad.value)
    alCambiarVelocidad(velocidad)
    // Si está leyendo, repite la frase actual con la nueva velocidad
    if (frases.length && !pausada) leerFrase()
  })

  // Si se cierra o recarga la página, que no siga hablando
  window.addEventListener('pagehide', () => speechSynthesis.cancel())
}

/** Lee un texto completo. titulo: lo que se muestra en la barra */
export function leer(texto, titulo = 'Leyendo') {
  if (!hayVoz) return
  speechSynthesis.cancel()
  frases = dividirEnFrases(texto)
  indice = 0
  pausada = false
  textoEstado.textContent = titulo
  mostrarBarra(true)
  actualizarBotonPausa()
  leerFrase()
}

/** Pausa: guardamos por qué frase íbamos y cortamos la voz.
    (speechSynthesis.pause() falla en Android, así que reanudamos nosotros) */
export function pausar() {
  pausada = true
  speechSynthesis.cancel()
  actualizarBotonPausa()
}

export function seguir() {
  pausada = false
  actualizarBotonPausa()
  leerFrase()
}

export function detener() {
  frases = []
  indice = 0
  pausada = false
  speechSynthesis.cancel()
  mostrarBarra(false)
}

// Lee la frase actual y, al terminar, pasa a la siguiente
function leerFrase() {
  speechSynthesis.cancel()
  if (indice >= frases.length) {
    detener()
    return
  }
  const frase = new SpeechSynthesisUtterance(frases[indice])
  frase.lang = 'es-ES'
  frase.rate = velocidad
  if (vozEspanol) frase.voice = vozEspanol

  const numero = indice // para ignorar avisos de frases ya canceladas
  frase.onend = () => {
    if (pausada || numero !== indice) return
    indice++
    leerFrase()
  }
  speechSynthesis.speak(frase)
}

// Corta el texto en frases cortas (por puntos, dos puntos, etc.)
function dividirEnFrases(texto) {
  return texto
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?:;])\s+/)
    .map((f) => f.trim())
    .filter(Boolean)
}

// Busca una voz en español (mejor de España)
function elegirVoz() {
  const voces = speechSynthesis.getVoices()
  vozEspanol = voces.find((v) => v.lang === 'es-ES') || voces.find((v) => v.lang.startsWith('es')) || null
}

function mostrarBarra(visible) {
  barra.hidden = !visible
}

function actualizarBotonPausa() {
  botonPausa.setAttribute('aria-label', pausada ? 'Seguir leyendo' : 'Pausar la lectura')
  botonPausa.title = pausada ? 'Seguir' : 'Pausar'
  botonPausa.innerHTML = pausada ? ICONO_SEGUIR : ICONO_PAUSA
}

const ICONO_PAUSA = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
const ICONO_SEGUIR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5Z"/></svg>'

function plantilla() {
  return `
  <section id="barra-voz" class="barra-voz" aria-label="Lectura en voz alta" hidden>
    <svg class="barra-voz-icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
    <span id="voz-estado" class="voz-estado">Leyendo</span>
    <button type="button" id="voz-pausa" class="voz-boton"></button>
    <button type="button" id="voz-detener" class="voz-boton" aria-label="Detener la lectura" title="Detener">
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>
    </button>
    <label class="voz-velocidad">
      <span class="visually-hidden">Velocidad de lectura</span>
      <select id="voz-velocidad">
        ${VELOCIDADES.map((v) => `<option value="${v}">${String(v).replace('.', ',')}×</option>`).join('')}
      </select>
    </label>
  </section>`
}
