// =========================================================
// rutas.js · Carga de las rutas (GeoJSON) y utilidades
// =========================================================

// Punto de salida común a todas las rutas: Parque Tecnológico de Fuerteventura
export const INICIO = { lat: 28.52365, lng: -13.8929, nombre: 'Parque Tecnológico de Fuerteventura' }

// Archivos de cada ruta dentro de /public/data/rutas
const ARCHIVOS = ['r1-tetir', 'r2-rio-cabras', 'r3-casillas']

// Textos de cada nivel de dificultad
export const DIFICULTAD = {
  facil: 'Fácil',
  media: 'Media',
  dificil: 'Difícil',
}

/**
 * Descarga los 3 GeoJSON y los convierte en objetos fáciles de usar:
 * { id, nombre, dificultad, ..., linea: [[lat, lng, ele], ...], paradas: [...] }
 */
export async function cargarRutas() {
  // BASE_URL vale "/" en local y "/pasos-majoreros/" en GitHub Pages
  const base = import.meta.env.BASE_URL

  const respuestas = await Promise.all(
    ARCHIVOS.map(async (archivo) => {
      const res = await fetch(`${base}data/rutas/${archivo}.geojson`)
      if (!res.ok) throw new Error(`No se pudo cargar ${archivo}`)
      const geojson = await res.json()
      return convertirRuta(geojson, archivo)
    }),
  )
  return respuestas
}

// Pasa un FeatureCollection a un objeto "ruta"
function convertirRuta(geojson, archivo) {
  const traza = geojson.features.find((f) => f.properties.kind === 'track')
  const puntos = geojson.features.filter((f) => f.properties.kind === 'poi')
  const p = traza.properties

  // OJO: GeoJSON guarda [lon, lat, ele] y Leaflet usa [lat, lon]
  const linea = traza.geometry.coordinates.map(([lon, lat, ele]) => [lat, lon, ele])

  const paradas = puntos
    .sort((a, b) => a.properties.order - b.properties.order)
    .map((f) => ({
      orden: f.properties.order,
      nombre: f.properties.name,
      tipo: f.properties.type,
      km: f.properties.km,
      altitud: f.properties.ele_m,
      descripcion: f.properties.description,
      lat: f.geometry.coordinates[1],
      lng: f.geometry.coordinates[0],
    }))

  return {
    id: p.id,
    nombre: p.name,
    dificultad: p.difficulty,
    descripcion: p.description,
    distanciaKm: p.distance_km,
    subidaM: p.ascent_m,
    bajadaM: p.descent_m,
    horas: p.time_h,
    altitudMax: Math.round(Math.max(...linea.map((c) => c[2] ?? 0))),
    gpx: `${import.meta.env.BASE_URL}data/rutas/${archivo}.gpx`,
    linea,
    paradas,
  }
}

// ---------- Formatos para mostrar los datos ----------

// 4.47 -> "4,5 km"
export function formatoKm(km) {
  return `${km.toLocaleString('es-ES', { maximumFractionDigits: 1 })} km`
}

// 1.3 -> "1 h 20 min" · 3 -> "3 h"
export function formatoHoras(horas) {
  const totalMin = Math.round((horas * 60) / 5) * 5 // redondeo a 5 minutos
  const h = Math.floor(totalMin / 60)
  const min = totalMin % 60
  if (h === 0) return `${min} min`
  return min === 0 ? `${h} h` : `${h} h ${min} min`
}

// Distancia en km entre dos puntos (fórmula de Haversine)
export function distanciaKm(lat1, lng1, lat2, lng2) {
  const R = 6371 // radio de la Tierra en km
  const rad = (g) => (g * Math.PI) / 180
  const dLat = rad(lat2 - lat1)
  const dLng = rad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}
