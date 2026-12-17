import { expect, test } from '@playwright/test'
import { installOfflineDist } from './offline'

test.beforeEach(async ({ page }) => { await installOfflineDist(page) })

test('答案揭示与随机停定具备一次性签名动效', async ({ page }) => {
  await page.goto('./#/tools/answers')
  await page.getByTestId('answer-question').fill('今晚要去散步吗？')
  await page.getByTestId('open-answer').click()
  await expect(page.getByTestId('open-answer')).toBeEnabled({ timeout: 3000 })
  const answerAnimations = await page.locator('.book-page').evaluate((element) => ({
    answer: getComputedStyle(element.querySelector('strong')!).animationName,
    sheen: getComputedStyle(element, '::before').animationName,
  }))
  expect(answerAnimations.answer).toMatch(/^answer-reveal/)
  expect(answerAnimations.sheen).toMatch(/^page-sheen/)

  await page.goto('./#/tools/random')
  await page.getByTestId('draw-button').click()
  await expect(page.getByTestId('draw-button')).toBeEnabled({ timeout: 3000 })
  const decisionAnimations = await page.locator('.draw-result').evaluate((element) => ({
    stop: getComputedStyle(element.querySelector('strong')!).animationName,
    flash: getComputedStyle(element, '::after').animationName,
  }))
  expect(decisionAnimations.stop).toMatch(/^decision-stop/)
  expect(decisionAnimations.flash).toMatch(/^decision-flash/)
})

test('泡泡全破延迟展示庆祝并可直接复玩', async ({ page }) => {
  await page.goto('./#/games/bubble')
  await page.locator('.bubble').evaluateAll((elements) => {
    elements.slice(0, -1).forEach((element) => (element as HTMLButtonElement).click())
  })
  await page.locator('.bubble').last().click()
  await expect(page.getByTestId('bubble-count')).toHaveText('96')
  await expect(page.getByTestId('replay-bubbles')).toHaveCount(0)
  await expect(page.getByTestId('replay-bubbles')).toBeVisible({ timeout: 1000 })
  await page.getByTestId('replay-bubbles').click()
  await expect(page.getByTestId('bubble-count')).toHaveText('0')
  await expect(page.getByTestId('replay-bubbles')).toHaveCount(0)
})