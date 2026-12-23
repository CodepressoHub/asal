/*
  Records the lessons against a throwaway demo environment, so your real data
  and database are never touched and every run shows the same content.

    npm run record:demo            all lessons
    npm run record:demo -- ask-1   one lesson
    npm run record:screens         the README and docs screenshots (screens.mjs)
    npm run test:e2e               the end-to-end approval test (e2e/approval.e2e.mjs)

  It starts its own backend (127.0.0.1:8001, temp SQLite file, no OpenAI key so
  answers are the deterministic local ones) and a Vite dev server (DEMO_PORT, default 5175,
  so it does not clash with a dev server on 5173 or 5174), seeds two documents and one
  question, runs record.mjs (or screens.mjs), then stops everything.
  Needs `php` on PATH.
*/
import { spawn, spawnSync } from 'node:child_process'
import { writeFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const frontend = path.resolve(here, '../..')
const backend = path.resolve(frontend, '../backend')
const dbFile = path.join(os.tmpdir(), `asal-demo-${Date.now()}.sqlite`)
const API = 'http://127.0.0.1:8001/api'
const PORT = process.env.DEMO_PORT || '5175'
const APP = `http://localhost:${PORT}`
// First argument picks what runs against the demo: lessons (default), screens or e2e.
const modes = { screens: 'screens.mjs', e2e: '../../e2e/approval.e2e.mjs' }
const mode = modes[process.argv[2]] ? process.argv[2] : null
const script = mode ? modes[mode] : 'record.mjs'
const scriptArgs = process.argv.slice(mode ? 3 : 2)

const backendEnv = {
  ...process.env,
  APP_ENV: 'local',
  DB_CONNECTION: 'sqlite',
  DB_DATABASE: dbFile,
  OPENAI_API_KEY: '',
  QUEUE_CONNECTION: 'sync',
}
const children = []
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function waitFor(url, label) {
  for (let i = 0; i < 60; i++) {
    try {
      await fetch(url)
      return
    } catch {
      await sleep(500)
    }
  }
  throw new Error(`${label} did not start at ${url}`)
}

async function api(pathname, { token, ...options } = {}) {
  const response = await fetch(`${API}${pathname}`, {
    ...options,
    headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
  })
  if (!response.ok) throw new Error(`${pathname} -> ${response.status} ${await response.text()}`)
  return response.json()
}

async function seed() {
  const { token } = await api('/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@asal.test', password: 'password' }),
  })
  const docs = [
    ['Pekeliling Perkhidmatan 04/2025', 'Annual leave depends on years of service. Officers with under 10 years of service receive 20 days of annual leave; 10 years or more receive 25 days. Leave must be approved by the head of department.'],
    ['Garis Panduan Kerja Lebih Masa', 'Overtime must be approved in writing by the head of department before the work is done. Claims are submitted within 30 days and are limited to 80 hours per month.'],
  ]
  for (const [title, text] of docs) {
    const form = new FormData()
    form.append('title', title)
    form.append('document', new Blob([text], { type: 'text/plain' }), `${title}.txt`)
    await api('/documents', { method: 'POST', token, body: form })
  }
  if (mode === 'screens') {
    // A member's upload waiting for approval, so the screenshots show the approval workflow too.
    const member = await api('/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'user@asal.test', password: 'password' }),
    })
    const form = new FormData()
    form.append('title', 'Borang Permohonan Latihan (draf)')
    form.append('document', new Blob(['Draf borang untuk memohon kursus latihan. Pegawai mengisi nama, jawatan dan kursus yang dipohon, kemudian menghantar kepada Ketua Bahagian untuk kelulusan.'], { type: 'text/plain' }), 'borang-permohonan-latihan.txt')
    await api('/documents', { method: 'POST', token: member.token, body: form })
  }
  await api('/questions', {
    method: 'POST',
    token,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: 'When must overtime be approved?' }),
  })
}

function stop() {
  for (const child of children) {
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
    else child.kill()
  }
}

let code = 1
try {
  const shell = process.platform === 'win32' // php is a .bat under Herd
  const php = (args) => spawnSync('php', args, { cwd: backend, env: backendEnv, stdio: 'inherit', shell })
  await writeFile(dbFile, '')
  if (php(['artisan', 'migrate:fresh', '--seed', '--force']).status !== 0) throw new Error('migrate failed')

  children.push(
    spawn(
      'php',
      ['-d', 'max_execution_time=300', '-S', '127.0.0.1:8001', '../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php'],
      { cwd: path.join(backend, 'public'), env: backendEnv, stdio: 'ignore', shell },
    ),
    spawn('npx', ['vite', '--port', PORT, '--strictPort', '--bypass-lock'], {
      cwd: frontend,
      env: { ...process.env, VITE_API_URL: API },
      stdio: 'ignore',
      shell: true,
    }),
  )
  await waitFor(`${API}/me`, 'demo backend')
  await waitFor(APP, 'demo frontend')
  await seed()

  const record = spawnSync('node', [path.join(here, script), ...scriptArgs], {
    cwd: frontend,
    env: { ...process.env, APP_URL: APP },
    stdio: 'inherit',
  })
  code = record.status ?? 1
} catch (error) {
  console.error(error.message)
} finally {
  stop()
  await sleep(500)
  await rm(dbFile, { force: true }).catch(() => {})
}
process.exit(code)
