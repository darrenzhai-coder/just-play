import { readFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import type { Page } from '@playwright/test'

const distDirectory = resolve(process.cwd(), 'dist')
const contentTypes: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.json': 'application/json',
}

export async function installOfflineDist(page: Page): Promise<void> {
  if (process.env.PLAYWRIGHT_OFFLINE !== '1') return
  await page.route('https://just-play.test/**', async (route) => {
    const url = new URL(route.request().url())
    const isIndex = url.pathname === '/just-play' || url.pathname === '/just-play/'
    const relativePath = isIndex ? 'index.html' : decodeURIComponent(url.pathname.replace(/^\/just-play\//, ''))
    const filePath = resolve(distDirectory, relativePath)
    if (filePath !== distDirectory && !filePath.startsWith(`${distDirectory}${sep}`)) {
      await route.fulfill({ status: 403, body: 'Forbidden' })
      return
    }
    try {
      const body = await readFile(filePath)
      const extension = filePath.slice(filePath.lastIndexOf('.'))
      await route.fulfill({
        status: 200,
        body,
        contentType: contentTypes[extension] ?? 'application/octet-stream',
        headers: { 'cache-control': 'no-store' },
      })
    } catch {
      await route.fulfill({ status: 404, body: 'Not found' })
    }
  })
}