import * as T from 'three'
import { nearCar } from './streets.js'
import { shops } from './rules.js'

const { clamp, damp, smoothstep } = T.MathUtils
const { sin, cos, abs } = Math
const lane = (a) => abs(a - 64 * Math.round(a / 64))
const interior = (x, z) =>
  abs(x) > 9.6 && abs(x) < 16 && shops.some((s) => s.x * x > 0 && abs(z - s.z) < 2.55)

export function ground(x, z) {
  if (interior(x, z) && abs(x) > 10) return 0.205
  return Math.min(lane(x), lane(z)) > 6 ? 0.13 : 0
}

function obstructed(x, y, z, furniture, car) {
  if (lane(x) > 9.7 && lane(z) > 9.7) {
    if (!interior(x, z) || y > 3.02 || abs(x) > 15.6) return true
    if (abs(x) > 13.89 && shops.some((s) => abs(s.z - z) < 1.22) && y < 2.5) return true
  }
  if (lane(x) > 7.93 && lane(z) > 7.93 && y > 2.75) return true
  if (nearCar({ x, z }, car, 0.25) && y < 1.54) return true
  for (const b of furniture)
    if ((x - b.x) ** 2 + (z - b.z) ** 2 < ((b.radius ?? 0.21) + 0.07) ** 2) return true
  return false
}
// Keep the near plane inside the street or room. A shorter arm reacts
// immediately to a wall, then eases out as the player leaves it.
export function freeDistance(p, origin, x, y, z, furniture, car) {
  const length = Math.hypot(x, y, z),
    step = 0.085 / length
  for (let k = step; k <= 1 + step; k += step) {
    const u = Math.min(1, k)
    if (obstructed(p.x + x * u, origin + y * u, p.z + z * u, furniture, car))
      return Math.max(0.04, u - step)
  }
  return 1
}
export function createFollow() {
  let radius = 2.96,
    zoom = 2.96,
    height = 0,
    run = 0,
    blend = 1
  const position = new T.Vector3()
  function reset() {
    height = 0
    run = 0
    radius = zoom
    blend = 1
  }
  function adjust(delta) {
    zoom = clamp(zoom + delta * 0.002, 2.11, 5.61)
  }
  function cycle() {
    zoom = zoom < 2.57 ? 2.96 : zoom < 3.92 ? 4.83 : 2.11
    return zoom < 2.57 ? 'Shoulder view' : zoom < 3.92 ? 'Follow view' : 'Wide view'
  }
  function update(cam, p, dt, speed, furniture, auto) {
    const wide = smoothstep(cam.aspect, 0.47, 1.6)
    const f = ground(p.x, p.z)
    height = damp(height, f, 23, dt)
    run = damp(run, smoothstep(speed, 3.2, 6.9), 6, dt)
    radius = damp(radius, zoom + run * 0.68, 8, dt)
    const tilt = clamp(p.pitch, -1.08, 0.29)
    const lift = clamp(-sin(tilt) * radius, -0.81, 1.77)
    const origin = height + 1.069 + 0.239 * (1 - smoothstep(radius, 2.1, 2.94))
    const yaw = p.yaw,
      side = 0.421 * wide,
      back = cos(tilt) * radius
    const dx = -sin(yaw) * back + cos(yaw) * side,
      dz = cos(yaw) * back + sin(yaw) * side
    const target = freeDistance(p, origin, dx, lift, dz, furniture, auto)
    blend = Math.min(target, damp(blend, target, 9, dt))
    const close = 1 - smoothstep(blend * radius, 0.15, 2.6)
    // Rise above the shoulders when the player backs up to a wall.
    const rise = close * (1.4 - 0.25 * clamp(lift, 0, 1))
    position.set(p.x + dx * blend, origin + lift * blend + rise, p.z + dz * blend)
    cam.position.copy(position)
    cam.rotation.set(-Math.atan2(lift * blend + rise - 0.13 * close, back * blend + 0.04), -yaw, 0, 'YXZ')
    const fov = 54.5 + run * 7.5 + close * 13 + 7 * (1 - wide)
    if (Math.abs(cam.fov - fov) > 0.025) {
      cam.fov = fov
      cam.updateProjectionMatrix()
    }
    return blend * radius
  }
  return { adjust, cycle, reset, update }
}
