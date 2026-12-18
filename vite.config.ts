/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { configDefaults } from 'vitest/config'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  build: { rolldownOptions: { input: ['index.html', 'tips.html'] } },
  server: { proxy: { '/api': 'http://127.0.0.1:8791' } },
  // attic/ holds code taken out of the app, kept until Areeb deletes it.
  // src/audit/ holds Neon's proof tests, which fail until each bug is fixed. Run them with: AUDIT=1 npx vitest run src/audit
  test: { exclude: [...configDefaults.exclude, 'attic/**', '.claude/**', ...(process.env.AUDIT ? [] : ['src/audit/**'])] },
})
