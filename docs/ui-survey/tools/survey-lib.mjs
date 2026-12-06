// Shared helpers for the UI survey: a page paired to the demo server.
import { chromium } from 'playwright-core'
import { readFileSync, mkdirSync } from 'node:fs'
export const demo = JSON.parse(readFileSync(process.env.OURO_DEMO ?? '/tmp/ouro-demo.json', 'utf8'))
export const outDir = new URL('../screenshots/web', import.meta.url).pathname
mkdirSync(outDir, { recursive: true })
export const browser = await chromium.launch({ channel: 'chrome', headless: true })
export async function open(hash = '', { width = 1280, height = 800, scheme = 'light' } = {}) {
  const c = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, deviceScaleFactor: 2 })
  await c.addInitScript((t) => localStorage.setItem('ouro.web.token', t), demo.token)
  const p = await c.newPage()
  p.on('pageerror', (e) => console.log('pageerror', e.message))
  await p.goto(`${demo.url}/web/${hash}`); await p.waitForTimeout(1800)
  return p
}
export const shot = (p, name, opts = {}) => p.screenshot({ path: `${outDir}/${name}.png`, ...opts })
