import { resolve } from 'node:path'
import { defineConfig } from 'vite'

export default defineConfig({
  root: resolve(__dirname),
  publicDir: false,
  build: {
    outDir: resolve(__dirname, 'dist/public'),
    emptyOutDir: true,
    chunkSizeWarningLimit: 550,
    rollupOptions: {
      input: {
        phone: resolve(__dirname, 'index.html'),
        tv: resolve(__dirname, 'tv.html'),
        admin: resolve(__dirname, 'admin.html'),
      },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/')) return 'vendor-three'
          if (id.includes('node_modules/socket.io-client/') || id.includes('node_modules/engine.io-client/')) {
            return 'vendor-socket'
          }
          return undefined
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/socket.io': {
        target: 'http://127.0.0.1:3000',
        ws: true,
      },
      '/api': {
        target: 'http://127.0.0.1:3000',
      },
      '/media': {
        target: 'http://127.0.0.1:3000',
      },
    },
  },
})
