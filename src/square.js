import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, PI } = Math
const { smoothstep } = T.MathUtils
function pigeon(wing) {
  const shapes = []
  function oval(color, x, y, z, w, h, d, tilt, lean = 0) {
    const g = new T.IcosahedronGeometry(1, 0)
    g.scale(w, h, d).rotateX(tilt).rotateY(lean).translate(x, y, z)
    const attr = g.attributes.position
    const ink = new T.Color(color),
      colors = new Float32Array(attr.count * 3)
    for (let i = 0; i < attr.count; i++) ink.toArray(colors, i * 3)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    shapes.push(g)
  }
  if (wing) {
    oval(0x828a96, 0.088, 0, -0.022, 0.15, 0.024, 0.084, 0.13)
    for (let i = 0; i < 6; i++) {
      const k = i / 5
      oval(
        i === 1 || i === 4 ? 0x373948 : 0x5d6371,
        0.19 + 0.08 * k,
        -0.014,
        -0.105 + 0.119 * k,
        0.137 - 0.049 * k,
        0.014,
        0.026,
        0.16,
        0.48 - 0.41 * k,
      )
    }
  } else {
    oval(0x737985, 0, 0, 0, 0.088, 0.096, 0.16, -0.31)
    oval(0x355354, 0, 0.077, 0.092, 0.065, 0.095, 0.063, 0.42)
    oval(0x535366, 0, 0.145, 0.121, 0.054, 0.057, 0.062, 0.19)
    oval(0xc89878, 0, 0.138, 0.194, 0.022, 0.015, 0.043, 0.11)
    oval(0x323748, 0, -0.027, -0.156, 0.072, 0.019, 0.121, -0.16)
    for (const s of [-1, 1]) {
      oval(0xe8a250, s * 0.046, 0.159, 0.141, 0.007, 0.009, 0.009, 0)
      oval(0xc66645, s * 0.038, -0.089, 0.019, 0.009, 0.073, 0.009, -0.28)
      oval(0x574f5b, s * 0.05, 0.018, -0.035, 0.041, 0.066, 0.163, -0.22)
    }
  }
  const g = mergeGeometries(shapes)
  for (const geo of shapes) geo.dispose()
  return g
}
export function flock(scene, shadow, rand) {
  const list = []
  for (const [x, z, n] of [
    [3.41, 28.41, 7],
    [-3.63, -17.9, 5],
    [34, 3.2, 6],
    [62, -61.4, 4],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = 0.34 + rand() * 1.49
      list.push({ x: x + sin(a) * r, z: z + cos(a) * r, key: rand(), yaw: a, flight: -1, side: x > 20 })
    }
  }
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const bodies = new T.InstancedMesh(pigeon(false), mat, list.length)
  const wings = new T.InstancedMesh(pigeon(true), mat, list.length * 2)
  const contact = new T.InstancedMesh(new T.PlaneGeometry(), shadow, list.length)
  const o = new T.Object3D(),
    q = new T.Object3D()
  for (const m of [bodies, wings, contact]) {
    m.frustumCulled = false
    m.receiveShadow = m !== contact
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(m)
  }
  const reset = () => {
    for (const b of list) b.flight = -1
  }
  function update(t, dt, source) {
    let count = 0,
      n = 0,
      k = 0
    for (const b of list) {
      const d = Math.hypot(source.x - b.x, source.z - b.z)
      if (b.flight < 0 && d < 2.05 + b.key * 1.37) b.flight = 0
      if (b.flight >= 0) b.flight += dt
      if (b.flight > 3.1 && d > 34) b.flight = -1
      if (d > 41 || b.flight > 3.1) continue
      const f = Math.max(0, b.flight),
        depart = smoothstep(f, 0, 0.32)
      const forward = (b.side ? PI / 2 : PI) + (b.key - 0.5) * 0.37
      const yaw = b.yaw + Math.atan2(sin(forward - b.yaw), cos(forward - b.yaw)) * depart
      const travel = (4.8 + 1.57 * b.key) * f
      const x = b.x + sin(forward) * travel,
        z = b.z + cos(forward) * travel
      const y = 0.155 + f * (2.91 + b.key * 1.74) + 0.048 * depart * sin(f * 28)
      o.position.set(x, y, z)
      o.rotation.set(
        -0.28 * depart + 0.39 * (1 - depart) * Math.max(0, sin(t * 4 + b.key * 13)) ** 6,
        yaw,
        0.061 * cos(t * 4 + b.yaw),
        'YXZ',
      )
      o.scale.setScalar((0.81 + b.key * 0.25) * (1 - smoothstep(f, 2.48, 3.1)))
      o.updateMatrix()
      bodies.setMatrixAt(count++, o.matrix)
      if (f < 0.82) {
        q.position.set(x, 0.023, z)
        q.rotation.set(-PI / 2, yaw, 0, 'YXZ')
        const dim = 1 - smoothstep(f, 0.01, 0.82)
        q.scale.set(0.55 * dim, 0.89 * dim, 1)
        q.updateMatrix()
        contact.setMatrixAt(n++, q.matrix)
      }
      if (f > 0) {
        for (const s of [-1, 1]) {
          q.position.set(s * 0.05, 0.042, 0.017)
          q.rotation.set(0, s < 0 ? PI : 0, 0.3 + sin(f * (27 + 4 * b.key)) * 0.99, 'YXZ')
          q.scale.setScalar(depart)
          q.updateMatrix()
          q.matrix.premultiply(o.matrix)
          wings.setMatrixAt(k++, q.matrix)
        }
      }
    }
    bodies.count = count
    wings.count = k
    contact.count = n
    for (const m of [bodies, wings, contact]) if (m.count) m.instanceMatrix.needsUpdate = true
  }
  return { reset, update }
}
