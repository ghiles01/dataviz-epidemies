import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  // Sur GitHub Pages, le site est servi sous /dataviz-epidemies/ : VITE_BASE est défini dans le workflow.
  base: process.env.VITE_BASE ?? '/',
  test: {
    environment: 'jsdom',
    passWithNoTests: true,
  },
})
