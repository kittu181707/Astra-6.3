import { MathUtils, Quaternion } from 'three'

// All three gaits start with the same lead foot. The in-place samples carry
// the pelvis sway and lift followed by 13 local (x, y, z, w) joint rotations.
// Horizontal travel belongs to the controller so a clip can never move the
// actor through a wall. Cycling by distance keeps the pace independent of FPS.
const frames = 48,
  stride = 2 + 13 * 4,
  cycleSize = frames * stride
const { lerp, smoothstep } = MathUtils
function gait(speed) {
  return smoothstep(speed, 1.44, 3.46) + smoothstep(speed, 3.56, 7.05)
}

export function stepLength(speed) {
  const u = gait(speed)
  return u <= 1 ? lerp(1.45, 2.34, u) : lerp(2.34, 3.46, u - 1)
}

export function motion(data) {
  if (data.byteLength !== 2 * 3 * cycleSize) throw Error('Invalid movement tracks')
  const samples = Float32Array.from(new Int16Array(data), (v) => v / 30000)
  const q = new Quaternion()
  const clipA = new Float32Array(4),
    clipB = new Float32Array(4)
  return (actor, cycle, speed, amount = 1) => {
    if (amount < 0.0001) return
    const { bones, rest } = actor
    const t = frames * (cycle - Math.floor(cycle)),
      a = Math.floor(t),
      b = (a + 1) % frames,
      f = t - a
    const u = gait(speed),
      base = Math.min(1, Math.floor(u)),
      w = u - base
    const start = base * cycleSize + a * stride,
      end = base * cycleSize + b * stride
    const root = (i) =>
      lerp(
        lerp(samples[start + i], samples[end + i], f),
        lerp(samples[start + i + cycleSize], samples[end + i + cycleSize], f),
        w,
      )
    const hips = bones[0]
    hips.position.x = lerp(hips.position.x, root(0), amount)
    hips.position.y = lerp(hips.position.y, (0.98 + root(1)) * (rest[0].y / 0.98194), amount)
    for (let i = 0; i < 13; i++) {
      const offset = 2 + i * 4
      Quaternion.slerpFlat(clipA, 0, samples, start + offset, samples, end + offset, f)
      if (w > 0) {
        Quaternion.slerpFlat(
          clipB,
          0,
          samples,
          start + offset + cycleSize,
          samples,
          end + offset + cycleSize,
          f,
        )
        Quaternion.slerpFlat(clipA, 0, clipA, 0, clipB, 0, w)
      }
      q.fromArray(clipA).normalize()
      if (amount > 0.9999) bones[i].quaternion.copy(q)
      else bones[i].quaternion.slerp(q, amount)
    }
  }
}
