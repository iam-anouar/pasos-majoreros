// =========================================================
// ui.js · Listado de rutas, filtros y ficha de cada ruta
// =========================================================
import { DIFICULTAD, INICIO, formatoKm, formatoHoras } from './rutas.js'
import { hayVoz } from './voz.js'

const lista = document.getElementById('lista-rutas')
const vistaListado = document.getElementById('vista-listado')
const vistaFicha = document.getElementById('vista-ficha')
const panel = document.getElementById('panel')

const escritorio = window.matchMedia('(min-width: 900px)')

let rutas = []
// Filtros activos: dificultad y distancia (se combinan)
const filtros = { dificultad: 'todas', distancia: 'todas' }
let acciones = {} // funciones que nos pasa main.js (elegir, volver, filtrar, irAParada)

/** Prepara la interfaz con las rutas cargadas */
export function iniciarUI(datos, callbacks) {
  rutas = datos
  acciones = callbacks
  pintarListado(rutas)
  prepararFiltros()
}

// ---------- Listado ----------
function pintarListado(visibles) {
  lista.innerHTML = ''
  if (visibles.length === 0) {
    lista.innerHTML = '<li class="nota-ruta">Ninguna ruta cumple esos filtros. Prueba con otra dificultad o distancia.</li>'
    return
  }
  visibles.forEach((ruta) => {
    const li = document.createElement('li')
    li.innerHTML = `
      <button type="button" class="tarjeta ${ruta.dificultad}" data-id="${ruta.id}">
        <span class="tarjeta-cabeza">
          <span class="tarjeta-titulo">${ruta.nombre}</span>
          ${insignia(ruta.dificultad)}
        </span>
        <span class="tarjeta-destino">Del Parque Tecnológico a ${ruta.destino}</span>
        <span class="datos-cortos">
          <span>${formatoKm(ruta.distanciaKm)}</span>
          <span>+${ruta.subidaM} m de subida</span>
          <span>${formatoHoras(ruta.horas)}</span>
        </span>
      </button>`
    const tarjeta = li.querySelector('button')
    tarjeta.addEventListener('click', () => acciones.elegir(ruta.id))
    // Al pasar el ratón o el foco por la tarjeta, su ruta se resalta en el mapa
    tarjeta.addEventListener('pointerenter', () => acciones.previsualizar(ruta.id))
    tarjeta.addEventListener('pointerleave', () => acciones.previsualizar(null))
    tarjeta.addEventListener('focus', () => acciones.previsualizar(ruta.id))
    tarjeta.addEventListener('blur', () => acciones.previsualizar(null))
    lista.append(li)
  })
}

function insignia(dificultad) {
  return `<span class="insignia ${dificultad}">${DIFICULTAD[dificultad]}</span>`
}

// ---------- Filtros por dificultad y por distancia ----------
// Cada grupo de botones guarda su valor en "filtros" y se aplican los dos a la vez
function prepararFiltros() {
  document.querySelectorAll('.filtros').forEach((grupo) => {
    const tipo = grupo.dataset.tipo // "dificultad" o "distancia"
    const botones = grupo.querySelectorAll('.filtro')
    botones.forEach((boton) => {
      boton.addEventListener('click', () => {
        botones.forEach((b) => b.setAttribute('aria-pressed', String(b === boton)))
        filtros[tipo] = boton.dataset.filtro
        aplicarFiltros()
      })
    })
  })
}

function aplicarFiltros() {
  const visibles = rutas.filter((r) => cumpleDificultad(r) && cumpleDistancia(r))
  pintarListado(visibles)
  acciones.filtrar(visibles.map((r) => r.id))
}

function cumpleDificultad(ruta) {
  return filtros.dificultad === 'todas' || ruta.dificultad === filtros.dificultad
}

// Corta: menos de 6 km · Larga: 6 km o más
function cumpleDistancia(ruta) {
  if (filtros.distancia === 'corta') return ruta.distanciaKm < 6
  if (filtros.distancia === 'larga') return ruta.distanciaKm >= 6
  return true
}

// ---------- Ficha de una ruta ----------
export function mostrarFicha(ruta) {
  vistaFicha.className = `ficha ${ruta.dificultad}`
  vistaFicha.innerHTML = `
    <div class="barra-ficha">
      <button type="button" class="volver" id="volver">
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        Todas las rutas
      </button>
    </div>

    ${insignia(ruta.dificultad)}
    <h2 id="titulo-ficha" tabindex="-1">${ruta.nombre}</h2>
    <p>${ruta.descripcion}</p>

    <dl class="cifras">
      <div><dt>Distancia</dt><dd>${formatoKm(ruta.distanciaKm)}</dd></div>
      <div><dt>Tiempo estimado</dt><dd>${formatoHoras(ruta.horas)}</dd></div>
      <div><dt>Subida acumulada</dt><dd>+${ruta.subidaM} m</dd></div>
      <div><dt>Bajada acumulada</dt><dd>−${ruta.bajadaM} m</dd></div>
    </dl>

    <p class="aviso-ida">
      <strong>Ruta de solo ida.</strong> Termina en ${ruta.destino}.
      ${ruta.paradas[ruta.paradas.length - 1].descripcion}
    </p>

    <div class="acciones">
      <button type="button" class="boton boton-ancho" id="empezar-ruta" aria-pressed="false">
        Empezar la ruta
      </button>
      <a class="boton boton-secundario" href="${enlaceComoLlegar()}" target="_blank" rel="noopener">
        Cómo llegar a la salida<span class="visually-hidden"> (se abre en otra pestaña)</span>
      </a>
      <button type="button" class="boton boton-secundario" id="compartir">Compartir</button>
      ${hayVoz ? '<button type="button" class="boton boton-secundario boton-ancho" id="escuchar">Escuchar la ruta</button>' : ''}
    </div>
    <p class="ayuda-empezar" id="ayuda-empezar">
      Con la ruta empezada, el mapa te sigue y te dice cuánto llevas, cuánto queda y cuál es la próxima parada.
    </p>

    <section class="etapas" aria-labelledby="titulo-etapas">
      <h3 id="titulo-etapas">Etapas del recorrido</h3>
      <ol>
        ${ruta.paradas.map((p, i) => etapa(p, i)).join('')}
      </ol>
    </section>

    <p class="nota-ruta">
      Altitud máxima: ${ruta.altitudMax} m. El tiempo es orientativo: 4 km/h más una hora
      por cada 400 m de subida, sin contar paradas.
    </p>`

  vistaFicha.querySelector('#volver').addEventListener('click', acciones.volver)
  const botonEmpezar = vistaFicha.querySelector('#empezar-ruta')
  botonEmpezar.setAttribute('aria-describedby', 'ayuda-empezar')
  botonEmpezar.addEventListener('click', () => {
    if (botonEmpezar.getAttribute('aria-pressed') === 'true') acciones.terminar()
    else acciones.empezar(ruta)
  })
  vistaFicha.querySelector('#compartir').addEventListener('click', (e) => compartir(ruta, e.currentTarget))
  const botonEscuchar = vistaFicha.querySelector('#escuchar')
  if (botonEscuchar) botonEscuchar.addEventListener('click', () => acciones.escuchar(ruta))
  vistaFicha.querySelectorAll('.etapa-boton').forEach((b) =>
    b.addEventListener('click', () => acciones.irAParada(Number(b.dataset.indice))),
  )

  vistaListado.hidden = true
  vistaFicha.hidden = false
  entrar(vistaFicha, 'desde-derecha')
  panel.scrollTop = 0
  // En móvil subimos arriba: se ve la ruta en el mapa y justo debajo el título
  if (!escritorio.matches) window.scrollTo({ top: 0 })
  // Llevamos el foco al título para que el lector de pantalla lo anuncie
  vistaFicha.querySelector('#titulo-ficha').focus({ preventScroll: true })
}

function etapa(parada, indice) {
  const marca = parada.tipo === 'inicio' ? 'S' : parada.tipo === 'fin' ? 'F' : parada.orden - 1
  const nombreMarca = parada.tipo === 'inicio' ? 'Salida' : parada.tipo === 'fin' ? 'Llegada' : `Parada ${parada.orden - 1}`
  return `
    <li>
      <span class="etapa-num" aria-hidden="true">${marca}</span>
      <button type="button" class="etapa-boton" data-indice="${indice}">
        <span class="visually-hidden">${nombreMarca}: </span>${parada.nombre}
      </button>
      <span class="etapa-datos">Km ${parada.km.toLocaleString('es-ES')}, ${parada.altitud} m de altitud</span>
      <p>${parada.descripcion}</p>
    </li>`
}

/** Vuelve al listado y devuelve el foco a la tarjeta de la ruta */
export function mostrarListado(idAnterior) {
  vistaFicha.hidden = true
  vistaListado.hidden = false
  entrar(vistaListado, 'desde-izquierda') // sale por donde entró (coherencia espacial)
  const tarjeta = lista.querySelector(`[data-id="${idAnterior}"]`)
  if (tarjeta) tarjeta.focus()
}

/** Marca una etapa de la lista (al pulsar su punto en el mapa o en la lista) */
export function resaltarEtapa(indice) {
  const items = vistaFicha.querySelectorAll('.etapas li')
  items.forEach((li, i) => {
    const activa = i === indice
    li.classList.toggle('etapa-activa', activa)
    if (activa) li.setAttribute('aria-current', 'step')
    else li.removeAttribute('aria-current')
  })
  const item = items[indice]
  if (item) item.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
}

/** Cambia el botón "Empezar la ruta" / "Terminar la ruta" */
export function marcarSeguimiento(activo) {
  const boton = document.getElementById('empezar-ruta')
  if (!boton) return
  boton.setAttribute('aria-pressed', String(activo))
  boton.textContent = activo ? 'Terminar la ruta' : 'Empezar la ruta'
  boton.classList.toggle('en-curso', activo)
}

// Google Maps con indicaciones a pie hasta la salida
export function enlaceComoLlegar() {
  return `https://www.google.com/maps/dir/?api=1&destination=${INICIO.lat},${INICIO.lng}&travelmode=walking`
}

// Compartir el enlace directo a la ruta: menú del móvil o, si no hay, copiar
async function compartir(ruta, boton) {
  const url = `${location.origin}${location.pathname}#${ruta.id}`
  const datos = { title: `${ruta.nombre} · Pasos Majoreros`, text: `Ruta a pie: ${ruta.nombre}`, url }
  try {
    if (navigator.share) {
      await navigator.share(datos)
      return
    }
    await navigator.clipboard.writeText(url)
    boton.textContent = 'Enlace copiado'
    setTimeout(() => (boton.textContent = 'Compartir'), 2500)
  } catch {
    // El usuario cerró el menú de compartir: no hacemos nada
  }
}

// Animación corta de entrada. La ficha entra desde la derecha y,
// al volver, el listado entra desde la izquierda: el mismo camino de ida y vuelta.
function entrar(elemento, clase) {
  elemento.classList.remove('desde-derecha', 'desde-izquierda')
  void elemento.offsetWidth // reinicia la animación
  elemento.classList.add(clase)
}

/** Datos de una ruta en texto, para la guía por voz */
export function textoRuta(ruta) {
  const km = (n) => formatoKm(n).replace('km', 'kilómetros')
  const horas = formatoHoras(ruta.horas).replace(/(\d+) h/, '$1 horas').replace('min', 'minutos')
  const paradas = ruta.paradas
    .map((p, i) => {
      const nombre = i === 0 ? 'Salida' : p.tipo === 'fin' ? 'Llegada' : `Parada ${i}`
      return `${nombre}: ${p.nombre}. Kilómetro ${p.km.toLocaleString('es-ES')}, a ${p.altitud} metros de altitud. ${p.descripcion}`
    })
    .join(' ')
  return (
    `${ruta.nombre}. Dificultad ${DIFICULTAD[ruta.dificultad].toLowerCase()}. ` +
    `${km(ruta.distanciaKm)}, unos ${horas}. ` +
    `Subida acumulada: ${ruta.subidaM} metros. Bajada acumulada: ${ruta.bajadaM} metros. ` +
    `${ruta.descripcion} ` +
    `Es una ruta de solo ida: termina en ${ruta.destino}. ` +
    `Etapas del recorrido. ${paradas}`
  )
}
