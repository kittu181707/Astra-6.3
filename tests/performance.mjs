import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
  p.on('pageerror', (e) => console.log(e.message, e.stack?.slice(0, 400)))
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 700))
  })
  await p.goto(process.argv[2] || 'http://127.0.0.1:5280/')
  await p.waitForTimeout(1200)
  async function shot(n) {
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + n + '.jpg', quality: 90 })
  }
  await shot('title')
  await p.locator('#start').click()
  await p.locator('#hud').waitFor({ timeout: 12000 })
  await p.waitForTimeout(1600)
  await shot('play')
  console.log(
    await p.evaluate(async () => {
      let t = performance.now(),
        n = 0
      while (performance.now() - t < 2800) {
        await new Promise(requestAnimationFrame)
        n++
      }
      return [
        (n * 1000) / (performance.now() - t),
        view.width,
        view.height,
        document.pointerLockElement?.id,
        document.body.innerText.slice(0, 250),
      ]
    }),
  )
  await shot('fps')
} finally {
  await b.close()
}
