/*
  Takes the screenshots used in README.md and docs/HOW-IT-WORKS.md by driving the real app.
  Run it through the demo environment so the content is the same every time:

    npm run record:screens

  Output: ../docs/screenshots/*.png at 1280x800. Env: APP_URL.
*/
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const APP_URL = process.env.APP_URL || 'http://localhost:5173'
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../docs/screenshots')
const QUESTION = 'kemudahan cuti kecederaan'
const exact = (text) => new RegExp(`^${text}$`, 'i')

await mkdir(OUT, { recursive: true })
// A visible Chrome window (moved off-screen) is needed for the built-in PDF viewer in the source dialog;
// headless Chromium shows an empty frame. Falls back to headless Chromium if Chrome is not installed.
const browser = await chromium
  .launch({ channel: 'chrome', headless: false, args: ['--window-position=-2400,0', '--window-size=1280,900'] })
  .catch(() => chromium.launch())
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })
await context.addInitScript(() => localStorage.setItem('asal_lang', 'en'))
// The visible window draws classic scrollbars; hide them so the pictures match what users see on overlay-scrollbar systems.
await context.addInitScript(() => {
  document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style')
    style.textContent = '*{scrollbar-width:none}*::-webkit-scrollbar{display:none}'
    document.head.appendChild(style)
  })
})
const page = await context.newPage()
const shot = async (name) => {
  await page.waitForTimeout(['landing', 'about', 'get-to-know'].includes(name) ? 3200 : 700)
  await page.screenshot({ path: path.join(OUT, `${name}.png`) })
  console.log(`saved ${name}.png`)
}
const nav = async (name) => {
  await page.locator('aside').getByRole('button', { name: exact(name) }).click()
  await page.waitForTimeout(900)
}

try {
  await page.goto(APP_URL)
  await page.getByRole('button', { name: exact('Sign in') }).first().waitFor()
  await shot('landing')
  await page.goto(`${APP_URL}/#/about`)
  await page.reload()
  await shot('about')

  await page.goto(`${APP_URL}/#/get-to-know`)
  await page.reload()
  await shot('get-to-know')
  await page.getByRole('button', { name: exact('Hybrid') }).first().scrollIntoViewIfNeeded()
  await page.getByRole('button', { name: exact('Hybrid') }).first().click()
  await page.getByText(/why meaning beats matching/i).first().evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(1500)
  await page.screenshot({ path: path.join(OUT, 'semantic-demo.png') })
  console.log('saved semantic-demo.png')

  await page.goto(`${APP_URL}/#/`)
  await page.reload()
  await page.getByRole('button', { name: exact('Sign in') }).first().waitFor()

  await page.getByRole('button', { name: exact('Sign in') }).first().click()
  await page.locator('#signin-form button[type=submit]').click()
  await page.locator('#signin-form').waitFor({ state: 'detached' })

  await nav('Ask')

  await page.locator('#question').fill(QUESTION)
  await page.getByRole('button', { name: exact('Ask Asal') }).click()
  await page.getByRole('button', { name: /new question/i }).waitFor()
  await page.locator('article').first().waitFor()
  await page.waitForTimeout(1500)
  // Taller window for this one so the whole answer and its cited passage fit above the question box.
  await page.setViewportSize({ width: 1280, height: 1060 })
  await page.waitForTimeout(800)
  await shot('ask-answer-citations')
  await page.setViewportSize({ width: 1280, height: 800 })

  await page.getByRole('button', { name: /open original/i }).first().click()
  await page.locator('#source-title').waitFor()
  await page.waitForTimeout(2500) // let the PDF render in the frame
  await shot('source-preview')
  await page.getByRole('button', { name: /close source/i }).click().catch(() => page.keyboard.press('Escape'))

  await nav('Ask')
  await page.getByRole('button', { name: /new question/i }).click()
  await shot('ask-home')

  await nav('Library')
  await shot('documents-library')

  await nav('History')
  await shot('history-table')

  await nav('Settings')
  await shot('settings-plan-usage')
} finally {
  await browser.close()
}
