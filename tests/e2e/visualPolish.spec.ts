import { expect, test } from '@playwright/test'
import { installOfflineDist } from './offline'

test.beforeEach(async ({ page }) => { await installOfflineDist(page) })

test('hero 陀螺可播放并直达对应童年玩具', async ({ page }) => {
  await page.goto('./')
  const scene = page.locator('.hero-toy-stage .top-scene')
  await expect(scene).toHaveClass(/playing|revealed/)
  await page.getByTestId('hero-toy').hover()
  await expect(page.getByTestId('hero-toy')).toBeVisible()
  await page.getByTestId('hero-toy').click()
  await expect(page).toHaveURL(/toy=top$/)
  await expect(page.getByTestId('select-top')).toHaveAttribute('aria-selected', 'true')
})

test('减少动态下 hero 为静态终态且八张卡片均有母题', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await expect(page.locator('.hero-toy-stage .top-scene')).toHaveClass(/revealed/)
  const ids = ['bubble', 'muyu', 'clicker', 'childhood', 'pomodoro', 'notes', 'random', 'answers']
  for (const id of ids) {
    const background = await page.getByTestId(`feature-card-${id}`).first().evaluate((element) =>
      getComputedStyle(element, '::before').backgroundImage)
    expect(background, id).not.toBe('none')
  }
  const heroShadow = await page.locator('.hero').evaluate((element) => getComputedStyle(element).boxShadow)
  expect(heroShadow).toContain('inset')
})

test('亮暗主题在 360、768、1440 视口下的视觉截图', async ({ page }) => {
  test.setTimeout(60000)
  for (const theme of ['light', 'dark'] as const) {
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('./')
      if (theme === 'dark' && await page.locator('html').getAttribute('data-theme') !== 'dark') {
        if (width <= 760) {
          await page.getByRole('button', { name: '设置', exact: true }).click()
          await page.getByRole('button', { name: '深色', exact: true }).click()
          await page.getByRole('button', { name: '关闭弹窗', exact: true }).click()
        } else {
          await page.getByRole('button', { name: '切换深色主题', exact: true }).click()
        }
      }
      await page.waitForTimeout(width > 760 ? 3100 : 250)
      await page.screenshot({ path: `test-results/visual-${theme}-${width}.png`, fullPage: true })
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
      expect(overflow, `${theme}-${width}`).toBe(false)
    }
  }
})