import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { appBase } from './src/config/app'

export default defineConfig({
  base: appBase,
  plugins: [vue()],
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.spec.ts'],
    restoreMocks: true,
    clearMocks: true,
  },
  build: {
    target: 'es2022',
    cssCodeSplit: true,
  },
})