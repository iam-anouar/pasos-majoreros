// Configuración de Vite
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

export default defineConfig({
  // GitHub Pages publica la web en /pasos-majoreros/
  base: '/pasos-majoreros/',
  build: {
    // Dos páginas: la aplicación y la declaración de accesibilidad
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        accesibilidad: resolve(import.meta.dirname, 'accesibilidad.html'),
      },
    },
  },
})
