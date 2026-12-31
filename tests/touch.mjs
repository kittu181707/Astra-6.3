import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const issues = []
  p.on('pageerror', (e) => issues.push(e.message))
  await p.goto(process.env.URL || 'http://127.0.0.1:5280/', { waitUntil: 'networkidle' })
  await p.tap('#start')
  await p.waitForSelector('#hud', { timeout: 10000 })
  await p.waitForTimeout(630)
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/phone-v2.jpg', quality: 93 })
  const state = () =>
    p.evaluate(() => {
      const m = document.querySelector('#map').getContext('2d').getTransform()
      return [m.a, m.b, m.e, m.f]
    })
  const initial = await state()
  await p.tap('#camera')
  assert.equal(await p.innerText('#message'), 'Wide view')
  const client = await p.context().newCDPSession(p)
  async function swipe(x, y, dx, dy) {
    for (let i = 0; i <= 8; i++) {
      await client.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }],
      })
      await p.waitForTimeout(41)
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await p.waitForTimeout(140)
  }
  await swipe(278, 341, -145, -16)
  const orbit = await state()
  const bounds = await p.locator('#stick').boundingBox()
  await swipe(bounds.x + 57, bounds.y + 57, 0, -43)
  const forward = await state()
  console.log({ initial, orbit, forward })
  assert.ok(Math.abs(initial[1] - orbit[1]) > 0.2)
  assert.ok(Math.abs(forward[3] - orbit[3]) > 0.35)
  await p.tap('#pause')
  await p.getByText('Resume').tap()
  assert.deepEqual(issues, [])
} finally {
  await b.close()
}
