import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { sdkScript } from './scripts/sdk-plugin.ts'
import { vercelHeaders } from './scripts/vercel-headers.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), sdkScript(), vercelHeaders()],
  build: {
    modulePreload: false,
    chunkSizeWarningLimit: 1800,
    rolldownOptions: {
      output: {
        // React changes far less often than the app, so browsers keep it cached.
        codeSplitting: {
          groups: [{ name: 'react-vendor', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/ }],
        },
      },
    },
  },
})
