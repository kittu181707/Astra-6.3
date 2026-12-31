// Compile the graphics pipeline on an isolated blank page. No application,
// controls, world, or game assets are loaded and no pixels are read back.
import { build } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const [bundle] = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  build: {
    lib: { entry: 'tests/materials-lab.js', formats: ['iife'], name: 'lab' },
    minify: false,
    write: false,
  },
})
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text())
  })
  await page.addScriptTag({ content: bundle.output[0].code })
  const report = await page.evaluate(() => window.lab.verify())
  assert.deepEqual(errors, [])
  assert.equal(report.glError, 0)
  assert.ok(report.programs >= 9)
  assert.ok(report.comparisonDepth)
  console.log('WebGL material checks passed', report)
} finally {
  await browser.close()
}
