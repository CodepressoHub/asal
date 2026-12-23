/*
  End-to-end test of the approval hold, as a member and as an admin.
  Run it through the throwaway demo environment (fresh database, seeded accounts):

    npm run test:e2e

  Env: APP_URL. Exits with code 1 if any check fails.
*/
import { writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { chromium } from 'playwright'

const APP_URL = process.env.APP_URL || 'http://localhost:5173'
const TITLE = '[TEST] MESYUARAT LAHITAN AGENDA AI'
const WORD = 'zorbagenda'
const exact = (text) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
const results = []
const check = (label, ok, detail = '') => {
  results.push({ label, ok })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`)
}

const file = path.join(os.tmpdir(), 'asal-e2e-mesyuarat.txt')
await writeFile(file, `Minit mesyuarat Lahitan.\n\nAgenda utama ialah ${WORD} kecerdasan buatan untuk agensi.\n`)

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
await context.addInitScript(() => localStorage.setItem('asal_lang', 'en'))
const page = await context.newPage()
page.on('pageerror', (error) => check(`no page error: ${error.message}`, false))

async function signIn(email) {
  await page.goto(APP_URL)
  await page.getByRole('button', { name: exact('Sign in') }).first().click()
  await page.locator('#signin-form input[type=email]').fill(email)
  await page.locator('#signin-form input[type=password]').first().fill('password')
  await page.locator('#signin-form button[type=submit]').click()
  await page.locator('aside').waitFor()
}
async function signOut() {
  await page.locator('aside [data-popover=user] > button').click()
  await page.getByRole('button', { name: exact('Sign out') }).click()
  await page.getByRole('button', { name: exact('Sign in') }).first().waitFor()
}
const nav = async (name) => {
  await page.locator('aside').getByRole('button', { name: exact(name) }).click()
  await page.waitForTimeout(600)
}
const card = () => page.locator('main li').filter({ hasText: TITLE })
async function askAndReadAnswer(question) {
  await nav('Ask')
  if (await page.getByRole('button', { name: /new question/i }).count()) await page.getByRole('button', { name: /new question/i }).click()
  await page.locator('#question').fill(question)
  await page.getByRole('button', { name: exact('Ask Asal') }).click()
  await page.getByRole('button', { name: /new question/i }).waitFor()
  await page.locator('section[aria-live] article').first().waitFor()
  return page.locator('section[aria-live]').innerText()
}
async function pickerHasDocument() {
  await nav('Ask')
  if (await page.getByRole('button', { name: /new question/i }).count()) await page.getByRole('button', { name: /new question/i }).click()
  await page.getByRole('button', { name: exact('Sources and upload') }).click()
  await page.locator('button[aria-controls="scope-panel"]').click()
  const found = await page.locator('#scope-panel').getByText(TITLE).count()
  await page.keyboard.press('Escape')
  await page.locator('#scope-panel').getByRole('button', { name: exact('Dismiss') }).click()
  return found > 0
}

try {
  /* 1. Member uploads: held, not usable */
  await signIn('user@asal.test')
  await nav('Library')
  await page.getByRole('button', { name: exact('Add new') }).last().click()
  await page.locator('[aria-labelledby="upload-title"] input[type=text]').fill(TITLE)
  await page.locator('[aria-labelledby="upload-title"] input[type=file]').setInputFiles(file)
  await page.locator('[aria-labelledby="upload-title"] button[type=submit]').click()
  await card().first().waitFor({ timeout: 20000 })
  check('member: upload appears in their Library', (await card().count()) === 1)
  check('member: card says "Awaiting approval"', (await card().getByText(exact('Awaiting approval')).count()) === 1)
  check('member: no Approve button for a member', (await card().getByRole('button', { name: exact('Approve') }).count()) === 0)
  await nav('Ask')
  check('member: not in "Recent documents" on Home', (await page.locator('section[aria-labelledby=recent-docs-title]').getByText(TITLE).count()) === 0)
  check('member: Home says the upload is held for approval', (await page.getByText(`“${TITLE}” is held until an admin approves it`).count()) === 1)
  check('member: not offered in the source picker', !(await pickerHasDocument()))
  const heldAnswer = await askAndReadAnswer(WORD)
  check('member: answers do not cite the held document', !heldAnswer.includes(TITLE))
  await signOut()

  /* 2. Admin: sees it waiting, approves it */
  await signIn('admin@asal.test')
  // The document list loads after sign-in, so wait for the alert dot rather than checking at once.
  const bellDot = page.locator('header button[aria-label*="need attention"] span[aria-hidden=true]')
  await bellDot.waitFor({ timeout: 10000 }).catch(() => {})
  check('admin: bell shows something needs attention', (await bellDot.count()) === 1)
  await nav('Library')
  await page.getByRole('tab', { name: exact('Needs attention') }).click()
  await page.waitForTimeout(400)
  check('admin: document listed under Needs attention', (await card().count()) === 1)
  check('admin: card has an Approve button', (await card().getByRole('button', { name: exact('Approve') }).count()) === 1)
  const adminHeld = await askAndReadAnswer(WORD)
  check('admin: answers do not cite it before approval either', !adminHeld.includes(TITLE))
  await nav('Library')
  await page.getByRole('tab', { name: exact('Needs attention') }).click()
  await card().getByRole('button', { name: exact('Approve') }).click()
  await page.waitForTimeout(1200)
  check('admin: approved document leaves Needs attention', (await card().count()) === 0)
  await page.getByRole('tab', { name: exact('Approved') }).click()
  await page.waitForTimeout(400)
  check('admin: document now under Approved', (await card().count()) === 1)

  /* Admin adds a member in Settings */
  await nav('Settings')
  check('admin: Settings lists both seeded members', (await page.locator('tbody tr').count()) >= 2)
  await page.getByRole('button', { name: exact('Add member') }).first().click()
  await page.locator('[aria-labelledby=member-title] input').nth(0).fill('Aina E2E')
  await page.locator('[aria-labelledby=member-title] input[type=email]').fill('aina.e2e@asal.test')
  await page.locator('[aria-labelledby=member-title] input[type=password]').fill('password-123')
  await page.locator('[aria-labelledby=member-title] button[type=submit]').click()
  await page.getByRole('status').filter({ hasText: 'added to the team' }).waitFor({ timeout: 10000 }).catch(() => {})
  check('admin: toast confirms the new member', (await page.getByRole('status').filter({ hasText: '“Aina E2E” was added to the team' }).count()) === 1)
  check('admin: new member appears in the table as a member', (await page.locator('tbody tr').filter({ hasText: 'aina.e2e@asal.test' }).getByText(exact('Uploads')).count()) === 1)
  await signOut()

  /* 3. Member again: now usable */
  await signIn('user@asal.test')
  await nav('Library')
  check('member: "Awaiting approval" is gone', (await card().getByText(exact('Awaiting approval')).count()) === 0)
  check('member: now offered in the source picker', await pickerHasDocument())
  const approvedAnswer = await askAndReadAnswer(WORD)
  check('member: answer now cites the approved document', approvedAnswer.includes(TITLE))
} catch (error) {
  check(`ran to the end: ${error.message.split('\n')[0]}`, false)
  await page.screenshot({ path: path.join(os.tmpdir(), 'asal-e2e-failure.png') }).catch(() => {})
  console.log(`screenshot: ${path.join(os.tmpdir(), 'asal-e2e-failure.png')}`)
} finally {
  await browser.close()
}

const failed = results.filter((result) => !result.ok).length
console.log(`\n${results.length - failed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
