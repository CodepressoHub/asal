/*
  Records the Learn lessons by driving the real app with Playwright.

  Needs the backend (http://127.0.0.1:8000) and frontend (APP_URL, default http://localhost:5173)
  running with the seeded admin@asal.test account.

    npm run record:learn            all lessons
    npm run record:learn -- ask-1   one lesson

  Output: public/learn/<id>.webm plus <id>.en.vtt and <id>.ms.vtt.
  Captions are timed from the steps below, so edit the steps, not the files.
  Env: APP_URL, UI_LANG (en | ms, language of the recorded UI, default en).
*/
import { copyFile, mkdir, rename, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const APP_URL = process.env.APP_URL || 'http://localhost:5173'
const UI_LANG = process.env.UI_LANG === 'ms' ? 'ms' : 'en'
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/learn')
const SIZE = { width: 1280, height: 720 }
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const label = {
  en: { signIn: 'Sign in', send: 'Ask Asal', tools: 'Sources and upload', addNew: 'Add new', attention: 'Needs attention', all: 'All', nav: { ask: 'Ask', documents: 'Library', history: 'History', policies: 'Policies' } },
  ms: { signIn: 'Log masuk', send: 'Tanya Asal', tools: 'Sumber dan muat naik', addNew: 'Tambah baru', attention: 'Perlu tindakan', all: 'Semua', nav: { ask: 'Tanya', documents: 'Dokumen', history: 'Sejarah', policies: 'Dasar' } },
}[UI_LANG]
const exact = (text) => new RegExp(`^${text}$`, 'i')

/* Visible cursor so viewers can follow the clicks. */
const cursorScript = () => {
  window.addEventListener('DOMContentLoaded', () => {
    const dot = document.createElement('div')
    dot.style.cssText =
      'position:fixed;z-index:99999;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:rgba(53,86,224,.45);border:2px solid #3556e0;pointer-events:none;transition:transform .08s'
    document.body.appendChild(dot)
    window.addEventListener('mousemove', (e) => (dot.style.left = e.clientX + 'px') && (dot.style.top = e.clientY + 'px'), true)
    window.addEventListener('mousedown', () => (dot.style.transform = 'scale(.7)'), true)
    window.addEventListener('mouseup', () => (dot.style.transform = 'scale(1)'), true)
  })
}

async function glide(page, locator) {
  await locator.scrollIntoViewIfNeeded()
  const box = await locator.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 25 })
}
async function click(page, locator) {
  await glide(page, locator)
  await sleep(300)
  await locator.click()
}

/* Step = [en caption, ms caption, action(page, ctx), minimum seconds on screen]. */
const nav = (page, key) => click(page, page.locator('aside').getByRole('button', { name: exact(label.nav[key]) }))

const lessons = {
  'ask-1': [
    ['Type your question in plain language in the box under the greeting.', 'Taip soalan anda dalam bahasa biasa di kotak bawah ucapan.', async (page) => {
      const box = page.locator('#question')
      await click(page, box)
      await box.pressSequentially('How many days of annual leave do I get?', { delay: 60 })
    }, 3],
    ['Press the arrow to ask.', 'Tekan anak panah untuk bertanya.', (page) => click(page, page.getByRole('button', { name: exact(label.send) })), 2],
    ['Read the answer. Each [number] points to the passage it came from.', 'Baca jawapan. Setiap [nombor] menunjuk kepada petikan asalnya.', (page) => page.waitForTimeout(6000), 6],
  ],
  'ask-2': [
    ['Open the tools next to the question box, then Select sources.', 'Buka alatan di sebelah kotak soalan, kemudian Pilih sumber.', async (page) => {
      await click(page, page.getByRole('button', { name: exact(label.tools) }))
      await click(page, page.locator('button[aria-controls="scope-panel"]'))
    }, 4],
    ['Tick only the documents you trust. Typing @ opens this list too.', 'Tandakan hanya dokumen yang anda percayai. Menaip @ juga membuka senarai ini.', async (page) => {
      const boxes = page.locator('#scope-panel input[type=checkbox]')
      for (let i = 0; i < Math.min(2, await boxes.count()); i++) await click(page, boxes.nth(i))
    }, 4],
    ['Ask your question. Asal reads only the sources you picked.', 'Tanya soalan anda. Asal hanya membaca sumber yang anda pilih.', async (page) => {
      const box = page.locator('#question')
      await click(page, box)
      await box.pressSequentially('When must overtime be approved?', { delay: 60 })
      await click(page, page.getByRole('button', { name: exact(label.send) }))
      await page.waitForTimeout(4000)
    }, 5],
  ],
  'docs-1': [
    ['Open the Library and press Add new.', 'Buka Dokumen dan tekan Tambah baru.', async (page) => {
      await nav(page, 'documents')
      await click(page, page.getByRole('button', { name: exact(label.addNew) }).last())
    }, 3],
    ['Choose a PDF, Word or text file. A title is optional.', 'Pilih fail PDF, Word atau teks. Tajuk adalah pilihan.', async (page, ctx) => {
      const input = page.locator('[aria-labelledby="upload-title"] input[type="file"]')
      await glide(page, input)
      await input.setInputFiles(ctx.sampleFile)
    }, 3],
    ['Add it to the library. It appears as a card once it is read.', 'Tambahkan ke dokumen. Ia muncul sebagai kad selepas dibaca.', async (page) => {
      await click(page, page.locator('[aria-labelledby="upload-title"] button[type=submit]'))
      await page.waitForTimeout(4000)
    }, 5],
  ],
  'docs-2': [
    ['Open the Library and filter to the documents that need attention.', 'Buka Dokumen dan tapis kepada dokumen yang perlu tindakan.', async (page) => {
      await nav(page, 'documents')
      await click(page, page.getByRole('tab', { name: exact(label.attention) }))
    }, 4],
    ['Back on All, open a card menu to approve, revoke or remove a document.', 'Kembali ke Semua, buka menu kad untuk lulus, tarik balik atau padam dokumen.', async (page) => {
      await click(page, page.getByRole('tab', { name: exact(label.all) }))
      await click(page, page.locator('[aria-haspopup=menu][aria-label*=":"]').first())
    }, 5],
  ],
  'hist-1': [
    ['Open History. Every question is a row you can search, sort and filter.', 'Buka Sejarah. Setiap soalan ialah baris yang boleh dicari, disusun dan ditapis.', (page) => nav(page, 'history'), 4],
    ['Open a row to see its answer and sources again.', 'Buka baris untuk melihat jawapan dan sumbernya semula.', async (page) => {
      await click(page, page.locator('tbody button[aria-expanded]').first())
      await page.waitForTimeout(2500)
    }, 5],
  ],
  'pol-1': [
    ['Open Policies and read the responsible-use policy.', 'Buka Dasar dan baca dasar penggunaan bertanggungjawab.', (page) => nav(page, 'policies'), 4],
    ['Work through the checklist on the right.', 'Siapkan senarai semak di sebelah kanan.', async (page) => {
      const boxes = page.getByRole('checkbox')
      for (let i = 0; i < Math.min(2, await boxes.count()); i++) await click(page, boxes.nth(i))
    }, 4],
  ],
}

const vttTime = (s) => {
  const ms = Math.round(s * 1000)
  const p = (n, w = 2) => String(n).padStart(w, '0')
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}.${p(ms % 1000, 3)}`
}

async function login(page) {
  await page.goto(APP_URL)
  await page.getByRole('button', { name: exact(label.signIn) }).first().click()
  await page.locator('#signin-form button[type=submit]').click()
  await page.locator('#signin-form').waitFor({ state: 'detached' })
  // Lessons start on Ask, with the question box under the greeting.
  await page.locator('aside').getByRole('button', { name: exact(label.nav.ask) }).click()
  await page.locator('#question').waitFor()
}

async function record(browser, id, steps, sampleFile) {
  const dir = path.join(os.tmpdir(), `asal-rec-${id}-${Date.now()}`)
  const context = await browser.newContext({ viewport: SIZE, recordVideo: { dir, size: SIZE } })
  await context.addInitScript(cursorScript)
  await context.addInitScript((lang) => localStorage.setItem('asal_lang', lang), UI_LANG)
  const page = await context.newPage()
  const t0 = Date.now()
  const cues = []

  await login(page)
  await sleep(800)

  for (const [en, ms, action, minSeconds] of steps) {
    const start = (Date.now() - t0) / 1000
    await action(page, { sampleFile })
    const end = Math.max((Date.now() - t0) / 1000, start + minSeconds)
    await sleep(Math.max(0, (start + minSeconds - (Date.now() - t0) / 1000) * 1000))
    cues.push({ start, end, en, ms })
  }
  await sleep(1000)

  const video = page.video()
  await context.close()
  await mkdir(OUT, { recursive: true })
  const dest = path.join(OUT, `${id}.webm`)
  await rm(dest, { force: true }).catch(() => {})
  try {
    await rename(await video.path(), dest)
  } catch {
    await copyFile(await video.path(), dest) // rename can fail on Windows when a dev server holds the file
  }
  await rm(dir, { recursive: true, force: true })

  for (const lang of ['en', 'ms']) {
    const body = cues.map((c, i) => `${i + 1}\n${vttTime(c.start)} --> ${vttTime(c.end)}\n${c[lang]}\n`).join('\n')
    await writeFile(path.join(OUT, `${id}.${lang}.vtt`), `WEBVTT\n\n${body}`)
  }
  console.log(`recorded ${id}`)
}

const wanted = process.argv.slice(2)
const ids = wanted.length ? wanted : Object.keys(lessons)
const unknown = ids.filter((id) => !lessons[id])
if (unknown.length) {
  console.error(`Unknown lesson(s): ${unknown.join(', ')}. Known: ${Object.keys(lessons).join(', ')}`)
  process.exit(1)
}

const sampleFile = path.join(os.tmpdir(), 'asal-sample-circular.txt')
await writeFile(sampleFile, 'Sample circular\n\nAnnual leave depends on years of service. Officers with under 10 years receive 20 days; 10 years or more receive 25 days.\n')

const browser = await chromium.launch()
try {
  for (const id of ids) await record(browser, id, lessons[id], sampleFile)
} finally {
  await browser.close()
}
