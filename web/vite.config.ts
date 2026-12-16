import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('leaflet') || id.includes('supercluster') || id.includes('kdbush')) {
            return 'vendor-map'
          }
          if (id.includes('d3-') || id.includes('victory-vendor')) {
            return 'vendor-d3'
          }
          if (id.includes('recharts')) {
            return 'vendor-recharts'
          }
          if (id.includes('lucide-react')) {
            return 'vendor-icons'
          }
          return 'vendor-core'
        },
      },
    },
  },
})
