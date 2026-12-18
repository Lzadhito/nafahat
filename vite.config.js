import { defineConfig } from 'vite'
import solid from '@solidjs/vite-plugin'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [solid(), tailwindcss()],
  worker: { format: 'es' },
  server: { proxy: { '/api': 'http://localhost:8787' } },
})
