import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Cross sections from the nose to the tail, in metres.
export function grandTourer(paint = 0x154138) {
  const root = new T.Group(),
    body = new T.Group(),
    wheels = []
  root.add(body)
  const panel = new T.MeshPhysicalMaterial({
    color: paint,
    metalness: 0.53,
    roughness: 0.31,
    clearcoat: 1,
    clearcoatRoughness: 0.115,
    envMapIntensity: 1.12,
  })
  const mirror = new T.MeshStandardMaterial({ color: 0xb2aca1, metalness: 0.87, roughness: 0.2 })
  const tyre = new T.MeshStandardMaterial({ color: 0x141719, roughness: 0.78 })
  const glass = new T.MeshStandardMaterial({
    color: 0x1b2429,
    metalness: 0.72,
    roughness: 0.135,
    envMapIntensity: 1.25,
  })
  const back = new T.MeshBasicMaterial({ color: 0xff2810, toneMapped: false })
  const lamp = new T.MeshBasicMaterial({
    color: new T.Color(0xffebbb).multiplyScalar(4.8),
    toneMapped: false,
  })
  function put(geometry, m, x = 0, y = 0, z = 0, parent = body) {
    const o = new T.Mesh(geometry, m)
    o.receiveShadow = true
    o.position.set(x, y, z)
    parent.add(o)
    return o
  }
  const box = (x, y, z, w, h, d, m, r = 0.025) => put(new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z)
  function shell(rows, m) {
    const pos = [],
      idx = []
    rows.forEach(([z, w, y, lo, top], i) => {
      const section = [
        [-w * 0.92, lo],
        [-w, y - 0.08],
        [-w * 0.96, y],
        [-w * 0.68, top - 0.018],
        [0, top],
        [w * 0.68, top - 0.018],
        [w * 0.96, y],
        [w, y - 0.08],
        [w * 0.92, lo],
      ]
      for (let [x, h] of section) pos.push(x, h, z)
      for (let j = 0; j < 8 && i; j++) {
        let a = 9 * i + j
        idx.push(a - 9, a, a + 1, a + 1, a - 8, a - 9)
      }
    })
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    m.side = T.DoubleSide
    put(g, m)
  }
  shell(
    [
      [-2.17, 0.65, 0.52, 0.34, 0.54],
      [-2.08, 0.85, 0.65, 0.29, 0.7],
      [-1.85, 0.91, 0.75, 0.25, 0.76],
      [-1.38, 0.94, 0.81, 0.23, 0.8],
      [-0.8, 0.88, 0.78, 0.21, 0.82],
      [0, 0.85, 0.76, 0.2, 0.8],
      [0.78, 0.92, 0.81, 0.2, 0.84],
      [1.37, 0.975, 0.89, 0.23, 0.89],
      [1.96, 0.92, 0.83, 0.29, 0.86],
      [2.12, 0.88, 0.76, 0.36, 0.8],
    ],
    panel,
  )
  shell(
    [
      [-0.95, 0.8, 0.81, 0.77, 0.84],
      [-0.29, 0.69, 1.21, 0.76, 1.29],
      [0.08, 0.686, 1.25, 0.76, 1.32],
      [0.64, 0.69, 1.21, 0.79, 1.28],
      [1.53, 0.81, 0.88, 0.82, 0.91],
    ],
    glass,
  )
  box(0.0, 1.287, 0.17, 1.34, 0.079, 1.02, panel, 0.039)
  box(0, 0.55, 2.02, 1.775, 0.52, 0.205, panel, 0.09)
  box(0, 0.62, 2.129, 1.69, 0.228, 0.05, tyre)
  box(0, 0.408, 2.14, 1.8, 0.08, 0.115, mirror)
  box(0, 0.46, -2.09, 1.63, 0.28, 0.16, panel)
  box(0, 0.48, -2.18, 1.25, 0.17, 0.026, tyre)
  box(0, 0.33, -2.16, 1.73, 0.07, 0.09, mirror)
  box(0, 0.596, 2.168, 0.47, 0.133, 0.014, tyre)
  const plate = document.createElement('canvas')
  plate.width = 256
  plate.height = 64
  const ctx = plate.getContext('2d')
  ctx.fillStyle = '#101416'
  ctx.fillRect(0, 0, 256, 64)
  ctx.fillStyle = '#f5e8c4'
  ctx.font = 'bold 45px monospace'
  ctx.textAlign = 'center'
  ctx.fillText('RD • 75', 128, 48)
  put(
    new T.PlaneGeometry(0.46, 0.118),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(plate) }),
    0,
    0.596,
    2.179,
  )
  for (const s of [-1, 1]) {
    box(0.56 * s, 0.624, 2.16, 0.462, 0.105, 0.035, back)
    box(0.56 * s, 0.624, 2.182, 0.46, 0.009, 0.012, mirror)
    box(0.69 * s, 0.413, 2.187, 0.04, 0.17, 0.055, tyre)
    box(0.5 * s, 0.27, 2.085, 0.128, 0.09, 0.26, mirror)
    box(0.5 * s, 0.27, 2.22, 0.098, 0.07, 0.012, tyre)
    box(0.685 * s, 0.64, -2.075, 0.265, 0.176, 0.084, lamp, 0.04)
    box(0.868 * s, 0.309, 0, 0.044, 0.048, 2.13, mirror)
    box(0.852 * s, 0.69, 0.38, 0.036, 0.032, 0.2, mirror)
    box(0.808 * s, 0.805, 0, 0.045, 0.026, 1.8, mirror)
    box(0.742 * s, 1.024, -0.607, 0.064, 0.064, 0.81, mirror).rotation.x = -0.6
    box(0.745 * s, 1.03, 1.04, 0.113, 0.095, 1.05, panel).rotation.x = 0.44
    box(0.713 * s, 1.015, 0.47, 0.056, 0.468, 0.065, panel).rotation.z = s * 0.13
    box(0.927 * s, 0.872, -0.635, 0.205, 0.106, 0.104, panel)
    for (let z of [-1.39, 1.37]) {
      const hub = new T.Group()
      root.add(hub)
      hub.position.set(s * 0.887, 0.352, z)
      wheels.push(hub)
      function cyl(r, d, x, m, n = 28) {
        const o = put(new T.CylinderGeometry(r, r, d, n), m, x * s, 0, 0, hub)
        o.rotation.z = Math.PI / 2
      }
      cyl(0.352, 0.218, 0, tyre)
      cyl(0.234, 0.225, 0.004, mirror)
      cyl(0.194, 0.232, 0.004, tyre)
      cyl(0.087, 0.247, 0.005, mirror)
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4
        put(
          new T.BoxGeometry(0.018, 0.14, 0.029),
          mirror,
          s * 0.127,
          0.135 * Math.cos(a),
          0.135 * Math.sin(a),
          hub,
        ).rotation.x = a
      }
    }
  }
  // Batch chrome, paint and rubber separately, retaining independent suspension and wheel pivots.
  for (const part of [body, ...wheels]) {
    const groups = new Map()
    for (const o of [...part.children]) {
      o.updateMatrix()
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry
      g.applyMatrix4(o.matrix)
      if (!groups.has(o.material)) groups.set(o.material, [])
      groups.get(o.material).push(g)
      part.remove(o)
    }
    groups.forEach((list, m) => put(mergeGeometries(list), m, 0, 0, 0, part))
  }
  return { root, body, wheels, back }
}
