/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { configDefaults } from 'vitest/config'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://127.0.0.1:8791' } },
  // attic/ holds code taken out of the app, kept until Areeb deletes it.
  test: { exclude: [...configDefaults.exclude, 'attic/**'] },
})
