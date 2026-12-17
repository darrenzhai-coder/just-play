import { expect, test, type Page } from '@playwright/test'
import { toyPlayDurations } from '../../src/modules/childhood'
import { installOfflineDist } from './offline'

test.beforeEach(async ({ page }) => { await installOfflineDist(page) })

const features = [
  ['bubble', '泡泡纸'], ['muyu', '电子木鱼'], ['clicker', '解压点击器'],
  ['childhood', '童年记忆玩具合集'], ['pomodoro', '番茄钟'], ['notes', '口袋便签'],
  ['random', '随机决定'], ['answers', '答案之书'],
] as const

async function goHome(page: Page): Promise<void> {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: '就是玩！', exact: true })).toBeVisible()
}

test('首页可进入全部八个功能并返回', async ({ page }) => {
  await goHome(page)
  for (const [id, name] of features) {
    await page.getByTestId(`open-${id}`).first().click()
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`#/(games|tools)/${id}$`))
    await page.getByTestId('back-home').click()
    await expect(page.getByTestId('random-play')).toBeVisible()
  }
})

test('收藏、最近使用和深色主题刷新后保留', async ({ page }) => {
  await goHome(page)
  await page.getByRole('button', { name: '收藏泡泡纸', exact: true }).click()
  await page.getByTestId('open-bubble').first().click()
  await page.getByRole('button', { name: '切换深色主题', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByTestId('back-home').click()
  await expect(page.getByTestId('favorite-list').getByTestId('open-bubble')).toBeVisible()
  await expect(page.getByTestId('recent-list').getByTestId('open-bubble')).toBeVisible()
  await page.reload()
  await expect(page.getByTestId('favorite-list').getByTestId('open-bubble')).toBeVisible()
  await expect(page.getByTestId('recent-list').getByTestId('open-bubble')).toBeVisible()
})

test('泡泡纸挤破不重复计数、重置并支持沉浸退出', async ({ page }) => {
  await page.goto('./#/games/bubble')
  const firstBubble = page.getByRole('button', { name: '泡泡 1', exact: true })
  await firstBubble.click()
  await expect(page.getByTestId('bubble-count')).toHaveText('1')
  await page.getByRole('button', { name: '泡泡 1，已挤破', exact: true }).click()
  await expect(page.getByTestId('bubble-count')).toHaveText('1')
  await page.getByTestId('reset-bubbles').click()
  await expect(page.getByTestId('bubble-count')).toHaveText('0')
  await page.getByRole('button', { name: '沉浸模式', exact: true }).click()
  await expect(page.getByRole('navigation', { name: '主导航' })).toHaveCount(0)
  await page.getByRole('button', { name: '退出沉浸', exact: true }).click()
  await expect(page.getByRole('navigation', { name: '主导航' })).toBeVisible()
})

test('木鱼点击与空格敲击并保存累计计数', async ({ page }) => {
  await page.goto('./#/games/muyu')
  const target = page.getByTestId('muyu-hit')
  await target.click()
  await target.click()
  await target.click()
  await expect(page.getByTestId('total-count')).toHaveText('3')
  await page.reload()
  await expect(page.getByTestId('total-count')).toHaveText('3')
  await expect(page.getByTestId('session-count')).toHaveText('0')
  await page.keyboard.press('Space')
  await expect(page.getByTestId('total-count')).toHaveText('4')
  await expect(page.getByTestId('session-count')).toHaveText('1')
})

test('点击器可开始、按真实结束时间结算并重玩', async ({ page }) => {
  await page.clock.install()
  await page.goto('./#/games/clicker')
  await page.getByTestId('start-clicker').click()
  for (let index = 0; index < 3; index += 1) await page.getByTestId('click-target').click()
  await expect(page.getByTestId('clicker-score')).toHaveText('3')
  await page.clock.runFor(30100)
  await expect(page.getByTestId('clicker-result')).toBeVisible()
  await expect(page.getByTestId('click-target')).toHaveCount(0)
  await page.getByTestId('restart-clicker').click()
  await expect(page.getByTestId('clicker-score')).toHaveText('0')
  await expect(page.getByTestId('clicker-time')).toHaveText('30s')
})

test('番茄钟开始、刷新恢复、暂停和重置', async ({ page }) => {
  await page.goto('./#/tools/pomodoro')
  await expect(page.getByTestId('pomodoro-time')).toHaveText('25:00')
  await page.getByTestId('start-pomodoro').click()
  await page.reload()
  await expect(page.getByTestId('pause-pomodoro')).toBeVisible()
  await page.getByTestId('pause-pomodoro').click()
  const pausedTime = await page.getByTestId('pomodoro-time').textContent()
  await page.waitForTimeout(1100)
  await expect(page.getByTestId('pomodoro-time')).toHaveText(pausedTime ?? '')
  await page.getByTestId('reset-pomodoro').click()
  await expect(page.getByTestId('pomodoro-time')).toHaveText('25:00')
  await expect(page.getByTestId('start-pomodoro')).toBeVisible()
})

test('便签编辑自动保存、刷新恢复与删除撤销', async ({ page }) => {
  await page.goto('./#/tools/notes')
  await page.getByTestId('add-note').click()
  const createdAt = await page.getByTestId('note-updated').getAttribute('datetime')
  await page.waitForTimeout(20)
  await page.locator('[data-note-title]').fill('周末清单')
  await expect(page.getByTestId('note-updated')).not.toHaveAttribute('datetime', createdAt ?? '')
  await page.getByRole('textbox', { name: /便签正文/ }).fill('去公园散步\n买一束花')
  const editedAt = await page.getByTestId('note-updated').getAttribute('datetime')
  await expect(page.getByTestId('save-status')).toHaveText('所有更改已保存')
  await page.reload()
  await expect(page.getByTestId('note-updated')).toHaveAttribute('datetime', editedAt ?? '')
  await expect(page.locator('[data-note-title]')).toHaveValue('周末清单')
  await expect(page.getByRole('textbox', { name: /便签正文/ })).toHaveValue('去公园散步\n买一束花')
  await page.getByRole('button', { name: '删除便签 周末清单', exact: true }).click()
  await expect(page.getByTestId('notes-empty')).toBeVisible()
  await page.getByRole('button', { name: '撤销', exact: true }).click()
  await expect(page.locator('[data-note-title]')).toHaveValue('周末清单')
})

test('随机决定维护选项、抽取并清空历史', async ({ page }) => {
  await page.goto('./#/tools/random')
  await page.getByRole('textbox', { name: '新选项', exact: true }).fill('拉面')
  await page.getByTestId('add-option').click()
  await expect(page.getByRole('textbox', { name: '选项 5', exact: true })).toHaveValue('拉面')
  await page.getByRole('textbox', { name: '选项 1', exact: true }).fill('饺子')
  await page.getByRole('button', { name: '删除选项 4', exact: true }).click()
  await page.getByTestId('draw-button').click()
  await expect(page.getByTestId('draw-button')).toBeDisabled()
  await expect(page.getByTestId('history-list').locator('li')).toHaveCount(1)
  const picked = await page.getByTestId('history-list').locator('li strong').textContent()
  expect(['饺子', '寿司', '麻辣烫', '拉面']).toContain(picked)
  await expect(page.getByTestId('draw-result')).toContainText(picked ?? '')
  await page.getByTestId('clear-history').click()
  await expect(page.getByTestId('history-list')).toHaveCount(0)
  await page.getByRole('textbox', { name: '选项 2', exact: true }).fill('饺子')
  await expect(page.getByTestId('option-error')).toHaveText('存在重复选项，请修改后再抽取')
  await expect(page.getByTestId('draw-button')).toBeDisabled()
})

test('答案之书翻页、刷新恢复并清空历史', async ({ page }) => {
  await page.clock.install()
  await page.goto('./#/tools/answers')
  const openButton = page.getByTestId('open-answer')
  await expect(openButton).toBeDisabled()
  await page.getByTestId('answer-question').fill('  这个周末要出去走走吗？  ')
  await openButton.click()
  await expect(openButton).toBeDisabled()
  await page.clock.runFor(750)
  await expect(openButton).toBeEnabled()
  const answer = (await page.getByTestId('answer-result').textContent())?.trim() ?? ''
  expect(answer.length).toBeGreaterThan(0)
  expect(answer).not.toBe('书页沙沙作响…')
  await expect(page.getByTestId('answer-history').locator('li')).toHaveCount(1)
  await expect(page.getByTestId('answer-history')).toContainText('这个周末要出去走走吗？')
  await expect(page.getByTestId('answer-history')).toContainText(answer)
  await page.reload()
  await expect(page.getByTestId('answer-history').locator('li')).toHaveCount(1)
  await expect(page.getByTestId('answer-history')).toContainText(answer)
  await page.getByTestId('clear-answers').click()
  await expect(page.getByTestId('answer-history')).toHaveCount(0)
  await expect(openButton).toBeDisabled()
})

test('童年玩具切换、播放动画、计数并刷新恢复', async ({ page }) => {
  await page.clock.install()
  await page.goto('./#/games/childhood')
  await page.getByTestId('play-childhood').click()
  await expect(page.getByTestId('count-copter')).toHaveText('玩过 1 次')
  await expect(page.getByTestId('play-childhood')).toBeDisabled()
  await page.clock.runFor(toyPlayDurations.copter + 100)
  await expect(page.getByTestId('play-childhood')).toBeEnabled()
  await expect(page.getByTestId('childhood-result')).not.toContainText('准备好，把小时候的风叫回来。')

  await page.getByTestId('select-top').click()
  await page.getByTestId('play-childhood').click()
  await page.clock.runFor(toyPlayDurations.top + 100)
  await expect(page.getByTestId('count-top')).toHaveText('玩过 1 次')
  await page.getByTestId('select-fortune').click()
  await page.getByTestId('play-childhood').click()
  await page.clock.runFor(toyPlayDurations.fortune + 100)
  await expect(page.getByTestId('count-fortune')).toHaveText('玩过 1 次')

  await page.reload()
  await expect(page.getByTestId('count-copter')).toHaveText('玩过 1 次')
  await expect(page.getByTestId('count-top')).toHaveText('玩过 1 次')
  await expect(page.getByTestId('count-fortune')).toHaveText('玩过 1 次')
})

test('菜单导航滚动到对应模块标题', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await goHome(page)
  const navigation = page.getByRole('navigation', { name: '主导航' })
  for (const [section, name] of [['games', '解压小游戏'], ['tools', '常用小工具']] as const) {
    await navigation.getByRole('link', { name, exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`section=${section}`))
    await expect(page.locator(`#${section}-title`)).toBeInViewport({ ratio: 1 })
  }
})

test('360px 移动视口导航可用且八个页面无横向溢出', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await goHome(page)
  const navigation = page.getByRole('navigation', { name: '主导航' })
  await expect(navigation).toBeVisible()
  await navigation.getByRole('link', { name: '解压小游戏', exact: true }).click()
  await expect(page).toHaveURL(/section=games/)
  await expect(page.locator('#games')).toBeInViewport()
  for (const path of [
    'games/bubble', 'games/muyu', 'games/clicker', 'games/childhood',
    'tools/pomodoro', 'tools/notes', 'tools/random', 'tools/answers',
  ]) {
    await page.goto(`./#/${path}`)
    await page.waitForTimeout(100)
    const sizes = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: window.innerWidth }))
    expect(sizes.width, path).toBeLessThanOrEqual(sizes.viewport)
  }
})
test('收藏显示 toast 且独立震动设置刷新后保留', async ({ page }) => {
  await goHome(page)
  await page.getByRole('button', { name: '收藏泡泡纸', exact: true }).click()
  await expect(page.getByTestId('global-toast')).toHaveText('已收藏泡泡纸')
  await page.getByRole('button', { name: '设置', exact: true }).click()
  const haptics = page.getByTestId('haptics-toggle')
  await expect(haptics).toHaveAttribute('aria-checked', 'true')
  await haptics.click()
  await expect(haptics).toHaveAttribute('aria-checked', 'false')
  await page.reload()
  await page.getByRole('button', { name: '设置', exact: true }).click()
  await expect(page.getByTestId('haptics-toggle')).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByRole('switch', { name: '全局声音', exact: true })).toHaveAttribute('aria-checked', 'true')
})

test('减少动态偏好下弹窗立即完成退出', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await goHome(page)
  await page.getByRole('button', { name: '设置', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: '游乐场设置', exact: true })
  await expect(dialog).toBeVisible()
  await page.getByRole('button', { name: '关闭弹窗', exact: true }).click()
  await expect(dialog).not.toBeVisible()
})
test('八个功能页面的可见文字均不小于 10px', async ({ page }) => {
  for (const [id] of features) {
    const feature = features.find((item) => item[0] === id)
    if (!feature) continue
    const route = feature[0] === 'bubble' || feature[0] === 'muyu' || feature[0] === 'clicker' || feature[0] === 'childhood'
      ? `games/${id}` : `tools/${id}`
    await page.goto(`./#/${route}`)
    const violations = await page.evaluate(() => {
      const elements = Array.from(document.querySelectorAll<HTMLElement>('body *'))
      return elements.flatMap((element) => {
        const hasDirectText = Array.from(element.childNodes).some((node) =>
          node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim()))
        const size = Number.parseFloat(getComputedStyle(element).fontSize)
        if (!hasDirectText || element.getClientRects().length === 0 || size >= 10) return []
        return [{ tag: element.tagName, className: element.className, size, text: element.textContent?.trim() }]
      })
    })
    expect(violations, route).toEqual([])
  }
})

test('展示字体可关闭且字体加载失败时页面正常', async ({ page }) => {
  const pageErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  await goHome(page)
  await expect(page.locator('html')).toHaveAttribute('data-display-font', 'true')
  await page.getByRole('button', { name: '设置', exact: true }).click()
  await page.getByTestId('display-font-toggle').click()
  await expect(page.locator('html')).toHaveAttribute('data-display-font', 'false')
  const family = await page.locator('.hero h1').evaluate((element) => getComputedStyle(element).fontFamily)
  expect(family).not.toContain('JustPlayDisplay')
  await page.getByTestId('display-font-toggle').click()
  await page.route('**/*.woff2', (route) => route.abort())
  await page.reload()
  await expect(page.getByRole('heading', { name: '就是玩！', exact: true })).toBeVisible()
  expect(pageErrors).toEqual([])
})
test('桌面分组导航默认折叠、可直达并记忆展开态', async ({ page }) => {
  await goHome(page)
  const gamesGroup = page.getByTestId('nav-group-games')
  const toolsGroup = page.getByTestId('nav-group-tools')
  await expect(gamesGroup).toHaveAttribute('aria-expanded', 'false')
  await expect(toolsGroup).toHaveAttribute('aria-expanded', 'false')
  await gamesGroup.click()
  await expect(gamesGroup).toHaveAttribute('aria-expanded', 'true')
  await page.getByTestId('nav-feature-childhood').click()
  await expect(page.getByRole('heading', { name: '童年记忆玩具合集', exact: true })).toBeVisible()
  await page.reload()
  await expect(gamesGroup).toHaveAttribute('aria-expanded', 'true')
  await expect(toolsGroup).toHaveAttribute('aria-expanded', 'false')
  await page.setViewportSize({ width: 360, height: 800 })
  await expect(page.getByRole('navigation', { name: '功能直达', exact: true })).toBeHidden()
  const mainNavigation = page.getByRole('navigation', { name: '主导航', exact: true })
  await expect(mainNavigation.getByRole('link')).toHaveCount(3)
  await expect(page.getByRole('button', { name: '设置', exact: true })).toBeVisible()
})