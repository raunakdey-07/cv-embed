import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { vercelHeaders } from './scripts/vercel-headers.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), vercelHeaders()],
  build: {
    modulePreload: false,
    chunkSizeWarningLimit: 1800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom') || id.includes('node_modules/react-router-dom')) {
            return 'react-vendor'
          }
          return undefined
        },
      },
    },
  },
})
