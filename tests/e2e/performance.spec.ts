import { expect, test } from '@playwright/test'
import { installOfflineDist } from './offline'

test.beforeEach(async ({ page }) => { await installOfflineDist(page) })

test('视觉优化本地生产产物 LCP 与交互延迟基线', async ({ page }) => {
  await page.addInitScript(() => {
    const durations: number[] = []
    Object.assign(window, { __m5InteractionDurations: durations })
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const event = entry as PerformanceEventTiming
        if (event.interactionId > 0) durations.push(event.duration)
      }
    })
    observer.observe({ type: 'event', durationThreshold: 0, buffered: true })
  })
  await page.goto('./')
  await page.waitForTimeout(400)
  const lcp = await page.evaluate(() => new Promise<number>((resolve) => {
    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries()
      resolve(entries.at(-1)?.startTime ?? 0)
    })
    observer.observe({ type: 'largest-contentful-paint', buffered: true })
    setTimeout(() => { observer.disconnect(); resolve(0) }, 1500)
  }))
  await page.getByRole('button', { name: '收藏泡泡纸', exact: true }).click()
  await page.waitForTimeout(500)
  const durations = await page.evaluate(() =>
    (window as unknown as { __m5InteractionDurations: number[] }).__m5InteractionDurations)
  const interaction = durations.length > 0 ? Math.max(...durations) : 0
  console.info(`[visual-polish] LCP=${lcp.toFixed(1)}ms; interaction=${interaction.toFixed(1)}ms; samples=${durations.length}`)
  await page.screenshot({ path: 'test-results/visual-home.png', fullPage: true })
  expect(lcp).toBeGreaterThan(0)
  expect(interaction).toBeGreaterThanOrEqual(0)
})