import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],

  server: {
    // En desarrollo, /api va al Express local. En producción lo hace nginx.
    // Así el código del front siempre usa rutas relativas y la imagen
    // no depende del entorno en el que se construyó.
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, ''),
      },
    },
  },

  preview: {
    // host explícito: por defecto Vite bindea solo ::1 (IPv6) y entonces el
    // `wait-on: http://127.0.0.1:4173` del CI nunca conecta y el job se cuelga.
    host: '127.0.0.1',
    port: 4173,
    // strictPort: si 4173 está ocupado, falla en vez de cambiar de puerto
    // en silencio y dejar al CI esperando.
    strictPort: true,
  },
})
