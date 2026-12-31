import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { createFollow, ground, freeDistance } from '../src/follow.js'
import { resolve, shops, coupe } from '../src/rules.js'

test('the camera clears the avenue and contracts behind masonry, lamps and the car', () => {
  const start = { x: 0, z: 24 }
  assert.equal(freeDistance(start, 1.18, 0, 0.44, 3.7, [], coupe), 1)
  assert.ok(freeDistance({ x: 8, z: 20 }, 1.18, 4, 0.44, 0, [], coupe) < 0.45)
  assert.ok(freeDistance(start, 1.18, 0, 0.44, 3.7, [{ x: 0, z: 26 }], coupe) < 0.5)
  assert.ok(freeDistance({ x: 1, z: 18 }, 1.18, 4, 0.1, 0, [], coupe) < 0.55)
})
test('the player can exit every room after a sideways step', () => {
  for (const s of shops) {
    const sign = Math.sign(s.x)
    const p = { x: 12 * sign, z: s.z + 2.2 }
    resolve(Object.assign(p, { z: s.z + 2.6 }), false, { x: 12 * sign, z: s.z + 2.2 })
    assert.equal(p.x, 12 * sign)
    assert.ok(Math.abs(p.z - s.z) < 2.38)
    for (let n = 0; n < 25; n++) {
      const before = { ...p }
      p.x -= sign * 0.15
      resolve(p, false, before)
    }
    assert.ok(Math.abs(p.x) < 9.62)
    assert.equal(ground(p.x, p.z), 0.13)
    assert.equal(ground(s.x, s.z), 0.205)
  }
})
test('orbit and zoom keep the camera in bounds through close turns', () => {
  const cam = new PerspectiveCamera(62, 16 / 9, 0.055, 610)
  const rig = createFollow()
  for (let p of [
    { x: 9.6, z: 20 },
    { x: 13.54, z: 26.5 },
    { x: 0, z: 24 },
  ]) {
    rig.reset()
    for (let i = 0; i < 180; i++) {
      if (i % 30 === 0) rig.cycle()
      p.yaw = (i * Math.PI) / 90
      p.pitch = 0.29 * Math.cos(i / 9)
      rig.update(cam, p, 1 / 60, 7, [], coupe)
      assert.ok(cam.position.y > 0.23)
      if (p.x === 9.6) assert.ok(cam.position.x < 9.99)
      assert.ok(cam.fov >= 60 && cam.fov <= 85)
    }
  }
})
