import { defineConfig } from '@playwright/test'

const offline = process.env.PLAYWRIGHT_OFFLINE === '1'
const previewUrl = 'http://127.0.0.1:4173/just-play/'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 30000,
  reporter: 'list',
  use: {
    baseURL: offline ? 'https://just-play.test/just-play/' : previewUrl,
    browserName: 'chromium',
    viewport: { width: 1280, height: 900 },
    actionTimeout: 10000,
    trace: 'retain-on-failure',
  },
  webServer: offline ? undefined : {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173',
    url: previewUrl,
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
})