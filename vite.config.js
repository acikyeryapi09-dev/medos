import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // ❌ ECR CİHAZI KAPATILMIŞ - .env.local VITE_ECR_ENABLED=false
      // '/paygo': {
      //   target: 'http://192.168.1.100:8080',
      //   changeOrigin: true,
      //   ws: false,
      //   proxyTimeout: 30000
      // },

      // ❌ YAZICI KAPATILMIŞ - .env.local VITE_PRINTER_ENABLED=false
      // '/printer': {
      //   target: 'http://192.168.1.101:9100',
      //   changeOrigin: true,
      //   ws: false,
      //   proxyTimeout: 10000
      // }
    }
  }
})
