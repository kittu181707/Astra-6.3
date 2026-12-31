import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: process.env.BROWSER || 'chrome', headless: true })
const errors = []
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
  p.setDefaultTimeout(9000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 260))
  })
  const shot = async (n) => {
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + n + '.jpg', quality: 93 })
  }
  await p.goto(process.env.URL || 'http://127.0.0.1:5280/', { waitUntil: 'networkidle' })
  await shot('menu')
  await p.click('#help')
  await p.click('.close')
  // Keep the contract repeatable while exercising the live production inputs.
  await p.evaluate(() => {
    window.saved = Math.random
    Math.random = () => 0.012
  })
  await p.click('#start')
  await p.locator('#hud').waitFor()
  await p.evaluate(() => {
    Math.random = window.saved
  })
  await p.waitForTimeout(500)
  assert.match(await p.textContent('#clock'), /^(04∶00|03∶[0-5]\d)$/)
  await shot('street')
  await p.keyboard.press('v')
  assert.equal(await p.textContent('#message'), 'Wide view')
  await p.keyboard.press('v')
  assert.equal(await p.textContent('#message'), 'Close view')
  await p.keyboard.press('v')
  await p.keyboard.press('p')
  await p.getByText('Resume').click()
  await p.keyboard.down('Shift')
  async function walk(key, axis, op, limit) {
    await p.keyboard.down(key)
    await p.waitForFunction(
      ([axis, op, limit]) => {
        const t = document.querySelector('#map').getContext('2d').getTransform()
        return ((t[axis] - 180) / 1.9 - limit) * op >= 0
      },
      [axis, op, limit],
    )
    await p.keyboard.up(key)
  }
  await walk('a', 'e', -1, -6.8)
  await walk('w', 'f', -1, 14.5)
  await p.keyboard.press('e')
  await p.getByText('Find the vault').click()
  assert.equal(await p.textContent('#goal'), 'Maison Varenne')
  await p.keyboard.down('Shift')
  await walk('s', 'f', 1, 28.5)
  await walk('d', 'e', 1, 11.6)
  await p.keyboard.up('Shift')
  await p.keyboard.down('ArrowRight')
  await p.waitForFunction(() => document.querySelector('#map').getContext('2d').getTransform().a < 0.1)
  await p.keyboard.up('ArrowRight')
  await shot('vault')
  await p.keyboard.press('e')
  await p.locator('#digits').waitFor()
  await p.keyboard.type('210')
  await p.keyboard.press('Enter')
  await shot('lock')
  assert.match(await p.textContent('#feedback'), /Last try/)
  await p.keyboard.type('012')
  await p.keyboard.press('Enter')
  await p.keyboard.down('Shift')
  await p.waitForTimeout(780)
  await shot('gold')
  await walk('s', 'e', -1, 4.5)
  await p.waitForTimeout(275)
  await shot('loot')
  await walk('a', 'f', -1, 20.8)
  await p.keyboard.up('Shift')
  await shot('pickup')
  await p.keyboard.press('e')
  await p.getByText('Pont d’Iéna').waitFor()
  await p.waitForTimeout(200)
  await shot('coupe')
  await p.keyboard.down('w')
  console.log(
    'drive fps',
    await p.evaluate(async () => {
      let t = performance.now(),
        n = 0
      while (performance.now() - t < 3300) {
        await new Promise(requestAnimationFrame)
        n++
      }
      return [(n * 1000) / (performance.now() - t), view.width, view.height]
    }),
  )
  await shot('escape')
  await p.getByText('Clean getaway').waitFor()
  await p.keyboard.up('w')
  console.log(await p.innerText('#panel'))
  await shot('win')
  await p.getByText('Play again').click()
  await p.getByText('Café Marais', { exact: true }).waitFor()
  assert.deepEqual(errors, [])
  console.log('PASS')
} catch (e) {
  const p = b.contexts()[0]?.pages()[0]
  if (p) {
    console.log(
      errors,
      await p.evaluate(() => [
        document.body.innerText.slice(0, 260),
        document.querySelector('#map')?.getContext('2d').getTransform().toString(),
      ]),
    )
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/fail-run.jpg' })
  }
  throw e
} finally {
  await b.close()
}
