import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { PI, sin, cos } = Math
const { lerp, clamp } = T.MathUtils
const vec = (...p) => new T.Vector3(...p)
const axles = [-1.39, 1.37]

// Interpolate the drawings in longitudinal sections. The tangent of each
// interior knot depends on its neighbours, including unevenly spaced knots.
function section(rows, z) {
  let i = 1
  while (i < rows.length - 1 && rows[i][0] < z) i++
  const a = rows[Math.max(0, i - 2)],
    b = rows[i - 1],
    c = rows[i],
    d = rows[Math.min(rows.length - 1, i + 1)]
  const delta = c[0] - b[0],
    t = clamp((z - b[0]) / delta, 0, 1)
  return b.slice(1).map((v, col) => {
    const k = col + 1
    const start = (c[k] - a[k]) / (c[0] - a[0]),
      end = (d[k] - v) / (d[0] - b[0])
    return lerp(v, c[k], t * t * (3 - 2 * t)) + delta * t * (1 - t) * (start * (1 - t) - end * t)
  })
}

const coach = [
  // z, maximum half width, fender crest, hood or trunk, sill
  [-2.172, 0.607, 0.564, 0.539, 0.326],
  [-2.112, 0.777, 0.676, 0.637, 0.293],
  [-1.975, 0.87, 0.777, 0.698, 0.243],
  [-1.79, 0.919, 0.828, 0.732, 0.221],
  [-1.39, 0.958, 0.86, 0.77, 0.198],
  [-1.06, 0.918, 0.852, 0.806, 0.183],
  [-0.86, 0.897, 0.832, 0.828, 0.18],
  [-0.52, 0.881, 0.811, 0.819, 0.174],
  [0.18, 0.886, 0.813, 0.83, 0.168],
  [0.75, 0.924, 0.854, 0.862, 0.172],
  [1.12, 0.967, 0.899, 0.885, 0.183],
  [1.4, 0.976, 0.915, 0.879, 0.205],
  [1.81, 0.949, 0.879, 0.838, 0.246],
  [2.051, 0.888, 0.825, 0.807, 0.282],
  [2.135, 0.816, 0.784, 0.782, 0.311],
]
const cabin = [
  // z, sill width, cant rail width, belt height, roof height
  [-0.976, 0.749, 0.718, 0.802, 0.826],
  [-0.894, 0.782, 0.739, 0.803, 0.889],
  [-0.676, 0.797, 0.712, 0.804, 1.054],
  [-0.419, 0.802, 0.671, 0.804, 1.226],
  [-0.269, 0.804, 0.653, 0.805, 1.298],
  [0.037, 0.807, 0.662, 0.807, 1.342],
  [0.43, 0.806, 0.658, 0.825, 1.33],
  [0.661, 0.803, 0.641, 0.844, 1.281],
  [0.856, 0.803, 0.625, 0.851, 1.218],
  [1.191, 0.792, 0.608, 0.864, 1.067],
  [1.52, 0.769, 0.603, 0.875, 0.923],
  [1.604, 0.72, 0.591, 0.859, 0.871],
]
function arch(z) {
  const d = Math.min(...axles.map((a) => Math.abs(z - a)))
  if (d >= 0.424) return 0
  return d > 0.399 ? (0.352 * (0.424 - d)) / 0.025 : 0.352 + Math.sqrt(Math.max(0, 0.399 ** 2 - d * d))
}

function bodyLine(z) {
  const [w, crest, bonnet, base] = section(coach, z)
  const cut = arch(z),
    lo = Math.max(base, cut)
  const flare = clamp((cut - 0.19) * 4, 0, 1)
  const side = [
    [w * 0.669, bonnet - 0.013],
    [w * 0.766, lerp(bonnet, crest, 0.42)],
    [w * 0.865, crest - 0.006],
    [w * 0.923, crest],
    [w * 0.964, crest - 0.013],
    [w * 0.994, crest - 0.05],
    [w, lerp(crest - 0.05, lo, 0.27)],
    [w - 0.008 + 0.008 * flare, lerp(crest - 0.05, lo, 0.57)],
    [w - 0.038 + 0.04 * flare, lerp(crest - 0.05, lo, 0.84)],
    [w - 0.063 + 0.062 * flare, lo + 0.014],
    [w - 0.092 + 0.081 * flare, lo],
    [w - 0.145, lo + 0.004],
  ]
  return [
    ...side
      .slice()
      .reverse()
      .map(([x, y]) => [-x, y]),
    [0, bonnet],
    ...side,
  ]
}
function glassLine(z) {
  const [w, top, y, h] = section(cabin, z)
  const side = [
    [top * 0.72, lerp(y, h, 0.979)],
    [top * 0.947, lerp(y, h, 0.947)],
    [top, lerp(y, h, 0.907)],
    [lerp(top, w, 0.19), lerp(y, h, 0.807)],
    [lerp(top, w, 0.69), lerp(y, h, 0.389)],
    [w, y],
  ]
  return [
    ...side
      .slice()
      .reverse()
      .map(([x, v]) => [-x, v]),
    [0, h],
    ...side,
  ]
}
function between(a, b, n) {
  return Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n))
}

function sweep(sections, cross, close = false) {
  const vertices = [],
    tri = [],
    uv = []
  const n = cross(sections[0]).length
  for (const [i, z] of sections.entries()) {
    const row = cross(z)
    for (const [j, [x, y]] of row.entries()) {
      vertices.push(x, y, z)
      uv.push(j / (n - 1), i / (sections.length - 1))
      const k = n * i + j
      if (i && j) tri.push(k - n - 1, k - 1, k, k - n - 1, k, k - n)
    }
  }
  if (close)
    for (const i of [0, sections.length - 1]) {
      const row = cross(sections[i]),
        z = sections[i],
        p = vertices.length / 3
      const y = (row[0][1] + row[(n - 1) / 2][1]) / 2
      vertices.push(0, y, z)
      uv.push(0.5, 0.5)
      for (const [x, h] of row) {
        const k = vertices.length / 3
        vertices.push(x, h, z)
        uv.push(0, 0)
        if (k > p + 1) tri.push(p, ...(i ? [k, k - 1] : [k - 1, k]))
      }
      if (i) tri.push(p, p + 1, p + n)
      else tri.push(p, p + n, p + 1)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(tri)
  g.computeVertexNormals()
  return g
}

export function grandTourer(paint = 0x154138, detail = true) {
  const root = new T.Group(),
    body = new T.Group(),
    wheels = []
  root.add(body)
  const panel = new T.MeshPhysicalMaterial({
    color: paint,
    metalness: 0.49,
    roughness: 0.274,
    clearcoat: 1,
    clearcoatRoughness: 0.084,
    envMapIntensity: 0.98,
  })
  const chrome = new T.MeshStandardMaterial({ color: 0xc7c9c6, metalness: 0.91, roughness: 0.164 })
  const tyre = new T.MeshStandardMaterial({ color: 0x191c1f, roughness: 0.8, side: T.DoubleSide })
  const glass = new T.MeshStandardMaterial({
    color: 0x253037,
    metalness: 0.58,
    roughness: 0.118,
    envMapIntensity: 0.91,
  })
  const back = new T.MeshBasicMaterial({ color: 0xe4291d, toneMapped: false })
  const lamp = new T.MeshBasicMaterial({
    color: new T.Color(0xffefd4).multiplyScalar(2.1),
    toneMapped: false,
  })
  function put(geometry, m, x = 0, y = 0, z = 0, parent = body) {
    const mesh = new T.Mesh(geometry, m)
    mesh.position.set(x, y, z)
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const box = (x, y, z, w, h, d, m, r = 0.018) => {
    const g = detail && r > 0 ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d)
    return put(g, m, x, y, z)
  }
  const pipe = (points, r, m, steps = 16) => {
    const line = new T.CatmullRomCurve3(points.map((p) => vec(...p)))
    return put(new T.TubeGeometry(line, steps, r, detail ? 6 : 4), m)
  }
  const lens = (x, y, z, rad, deep, m) => {
    const o = put(new T.CylinderGeometry(rad, rad, deep, detail ? 24 : 10), m, x, y, z)
    o.rotation.x = PI / 2
    return o
  }
  const rows = between(-2.172, 2.135, detail ? 54 : 20)
  for (const wheel of axles) {
    for (const a of between(-PI / 2, PI / 2, detail ? 24 : 10)) rows.push(wheel + 0.399 * sin(a))
    for (const s of [-1, 1]) rows.push(wheel + s * 0.424)
  }
  rows.sort((a, b) => a - b)
  put(sweep(rows, bodyLine, true), panel)
  put(sweep(between(-0.976, 1.604, detail ? 36 : 14), glassLine), glass)
  put(
    sweep(between(-0.304, 0.659, detail ? 17 : 5), (z) =>
      glassLine(z)
        .slice(3, -3)
        .map(([x, y]) => [x * 1.012, y + 0.012]),
    ),
    panel,
  )
  box(0, 0.24, 0, 1.5, 0.14, 3.78, tyre, 0)
  // The corners roll away from a recessed grille and a pair of inset valances.
  box(0, 0.417, -2.084, 1.557, 0.269, 0.174, panel, 0.069)
  box(0, 0.478, -2.17, 1.075, 0.212, 0.046, chrome, 0.024)
  box(0, 0.474, -2.191, 1.033, 0.171, 0.024, tyre, 0.012)
  box(0, 0.303, -2.107, 1.632, 0.067, 0.119, chrome)
  box(0, 0.624, 2.124, 1.682, 0.226, 0.061, tyre, 0.03)
  box(0, 0.411, 2.113, 1.713, 0.094, 0.125, chrome, 0.035)
  box(0, 0.618, 2.174, 0.506, 0.135, 0.025, chrome, 0.008)
  if (detail) {
    for (let i = -12; i <= 12; i++) box(i * 0.04, 0.475, -2.207, 0.0085, 0.145, 0.009, chrome, 0)
    box(0, 0.485, -2.216, 0.068, 0.067, 0.024, panel, 0.013).rotation.z = PI / 4
    if (typeof document !== 'undefined') {
      const plate = document.createElement('canvas')
      plate.width = 512
      plate.height = 128
      const ctx = plate.getContext('2d')
      ctx.fillStyle = '#101518'
      ctx.fillRect(0, 0, 512, 128)
      ctx.fillStyle = '#e9e3d2'
      ctx.font = 'bold 89px monospace'
      ctx.textAlign = 'center'
      ctx.fillText('RD-427-P', 256, 97)
      const plateMap = new T.CanvasTexture(plate)
      plateMap.colorSpace = T.SRGBColorSpace
      plateMap.anisotropy = 4
      put(
        new T.PlaneGeometry(0.493, 0.121),
        new T.MeshStandardMaterial({ map: plateMap, roughness: 0.49 }),
        0,
        0.618,
        2.188,
      )
    }
    // A restrained chrome script above the plate.
    pipe(
      [
        [-0.123, 0.766, 2.136],
        [-0.032, 0.764, 2.14],
        [0, 0.745, 2.144],
        [0.032, 0.764, 2.14],
        [0.123, 0.766, 2.136],
      ],
      0.006,
      chrome,
    )
  }
  for (const s of [-1, 1]) {
    const border = (z, index = 0, extra = 0.006) => {
      const row = glassLine(z)
      const [x, y] = row[row.length - 1 - index]
      return [s * (x + extra), y + 0.013, z]
    }
    const belt = between(-0.91, 1.524, 16).map((z) => border(z, 0, 0.018))
    pipe(belt, 0.013, chrome, detail ? 25 : 9)
    const gutter = between(-0.928, 1.503, 16).map((z) => border(z, 3))
    pipe(gutter, 0.014, chrome, detail ? 28 : 9)
    // A-pillar, quarter glass, roof return and polished sill.
    pipe(
      between(-0.935, -0.294, 8).map((z) => border(z, 3, 0.009)),
      0.027,
      panel,
      detail ? 13 : 6,
    )
    pipe([border(0.418), border(0.453, 1), border(0.484, 3)], 0.021, tyre, 6)
    pipe(
      [border(0.674, 3), border(0.972, 3), border(1.31, 2), border(1.547)],
      0.053,
      panel,
      detail ? 15 : 7,
    )
    box(0.844 * s, 0.235, 0, 0.04, 0.041, 1.971, chrome)
    // Round primary headlights and smaller auxiliaries.
    lens(s * 0.654, 0.642, -2.083, 0.138, 0.131, chrome)
    lens(s * 0.654, 0.642, -2.149, 0.111, 0.017, lamp)
    lens(s * 0.654, 0.439, -2.169, 0.047, 0.021, lamp)
    for (const x of [0.427, 0.68]) {
      lens(s * x, 0.617, 2.154, 0.105, 0.053, chrome)
      lens(s * x, 0.617, 2.183, 0.088, 0.021, back)
      if (detail) {
        put(new T.TorusGeometry(0.063, 0.005, 5, 22), tyre, s * x, 0.617, 2.194)
        lens(s * x, 0.617, 2.195, 0.033, 0.005, chrome)
        lens(s * x, 0.617, 2.199, 0.026, 0.005, back)
      }
    }
    lens(s * 0.569, 0.261, 2.065, 0.066, 0.249, chrome)
    lens(s * 0.569, 0.261, 2.191, 0.053, 0.012, tyre)
    if (detail) {
      // Body cut lines, flank vents, filler neck, window rubber and mirror.
      for (const wheel of axles) {
        const lip = between(-PI / 2, PI / 2, 26).map((a) => {
          const z = wheel + 0.413 * sin(a),
            [w] = section(coach, z)
          return [s * (w + 0.007), 0.352 + 0.413 * cos(a), z]
        })
        lip.unshift([s * (section(coach, wheel - 0.422)[0] - 0.034), 0.226, wheel - 0.422])
        lip.push([s * (section(coach, wheel + 0.422)[0] - 0.034), 0.226, wheel + 0.422])
        pipe(lip, 0.0125, panel, 32)
        const inner = lip.slice(1, -1).map(([x, y, z]) => [x - s * 0.009, y - 0.014, z])
        pipe(inner, 0.006, chrome, 30)
      }
      pipe(
        between(-0.75, 0.79, 12).map((z) => {
          const [w, y] = section(coach, z)
          return [s * (w + 0.001), y - 0.106, z]
        }),
        0.0048,
        chrome,
      )
      pipe(
        [
          [-0.647, 0.804, 0.85],
          [-0.623, 0.66, 0.888],
          [-0.571, 0.412, 0.863],
          [-0.549, 0.249, 0.841],
          [-0.115, 0.235, 0.839],
          [0.45, 0.235, 0.848],
          [0.59, 0.289, 0.863],
          [0.635, 0.59, 0.912],
          [0.594, 0.807, 0.897],
        ].map(([z, y, x]) => [s * x, y, z]),
        0.004,
        tyre,
        34,
      )
      box(0.897 * s, 0.643, 0.412, 0.025, 0.041, 0.207, tyre)
      box(0.913 * s, 0.651, 0.406, 0.021, 0.025, 0.176, chrome)
      for (let j = 0; j < 4; j++)
        box((0.904 - j * 0.004) * s, 0.554, -0.865 + 0.049 * j, 0.018, 0.162, 0.02, tyre, 0).rotation.x =
          -0.27
      pipe([border(-0.612), [0.861 * s, 0.852, -0.616], [0.931 * s, 0.915, -0.621]], 0.014, chrome, 6)
      put(new T.SphereGeometry(1, 16, 10).scale(0.101, 0.064, 0.073), panel, s * 0.963, 0.907, -0.638)
      put(new T.SphereGeometry(1, 14, 7).scale(0.08, 0.05, 0.009), chrome, s * 0.968, 0.909, -0.588)
      pipe(
        between(-1.885, -0.986, 8).map((z) => [s * 0.525, section(coach, z)[2] - 0.006, z]),
        0.006,
        tyre,
      )
      box(0.694 * s, 0.413, 2.167, 0.048, 0.196, 0.061, tyre)
      box(0.65 * s, 0.316, -2.172, 0.044, 0.148, 0.063, tyre)
      const divider = between(-0.222, 0.62, 8).map((z) => border(z, 2, 0.032))
      pipe(divider, 0.009, chrome)
      const seal = between(-0.88, 1.46, 16).map((z) => border(z, 0, 0.009))
      pipe(seal, 0.014, tyre, 23)
    }
    for (const z of axles) {
      const hub = new T.Group()
      root.add(hub)
      hub.position.set(0.842 * s, 0.352, z)
      wheels.push(hub)
      function revolve(profile, m, n = 40) {
        const ring = new T.LatheGeometry(
          profile.map((p) => new T.Vector2(...p)),
          detail ? n : 16,
        )
        put(ring, m, 0, 0, 0, hub).rotation.z = (-s * PI) / 2
      }
      revolve(
        [
          [0.168, -0.104],
          [0.26, -0.11],
          [0.309, -0.111],
          [0.34, -0.09],
          [0.352, -0.067],
          [0.352, 0.071],
          [0.348, 0.09],
          [0.322, 0.11],
          [0.268, 0.115],
          [0.228, 0.108],
          [0.196, 0.094],
          [0.17, 0.097],
        ],
        tyre,
      )
      revolve(
        [
          [0.237, 0.075],
          [0.239, 0.105],
          [0.226, 0.117],
          [0.212, 0.113],
          [0.204, 0.098],
          [0.197, 0.081],
        ],
        chrome,
      )
      const disc = (r, d, x, m, n = 30) => {
        put(new T.CylinderGeometry(r, r, d, detail ? n : 14), m, x * s, 0, 0, hub).rotation.z = PI / 2
      }
      disc(0.211, 0.155, -0.004, tyre)
      disc(0.087, 0.217, 0, chrome)
      if (detail) {
        for (const r of [0.258, 0.318]) {
          const ring = put(new T.TorusGeometry(r, 0.0026, 4, 40), tyre, 0.114 * s, 0, 0, hub)
          ring.rotation.y = PI / 2
        }
        disc(0.053, 0.014, 0.113, tyre)
        disc(0.033, 0.019, 0.118, chrome)
      }
      const n = detail ? 12 : 6
      for (let i = 0; i < n; i++) {
        const a = (2 * PI * i) / n
        const spoke = put(
          new T.BoxGeometry(0.016, 0.154, 0.022),
          chrome,
          s * 0.095,
          0.138 * cos(a),
          0.138 * sin(a),
          hub,
        )
        spoke.rotation.x = a + 0.082
        if (detail && i % 2 === 0) {
          put(
            new T.CylinderGeometry(0.008, 0.008, 0.018, 6),
            chrome,
            0.11 * s,
            0.066 * cos(a),
            0.066 * sin(a),
            hub,
          ).rotation.z = PI / 2
        }
      }
    }
  }
  // Distant cars share a rigid wheel set and can be instanced as one unit.
  if (!detail)
    for (const hub of wheels) {
      for (const item of [...hub.children]) {
        item.position.add(hub.position)
        body.add(item)
      }
      root.remove(hub)
    }
  // Keep indexed vertices. Split moving wheel pivots from the fixed body
  // but batch the many pieces of trim on a given part by finish.
  for (const part of [body, ...wheels]) {
    const groups = new Map()
    for (const o of [...part.children]) {
      o.updateMatrix()
      const g = o.geometry
      if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
      g.applyMatrix4(o.matrix)
      if (!groups.has(o.material)) groups.set(o.material, [])
      groups.get(o.material).push(g)
      part.remove(o)
    }
    groups.forEach((list, m) => {
      put(mergeGeometries(list), m, 0, 0, 0, part)
      for (const g of list) g.dispose()
    })
  }
  return { root, body, wheels, back, panel }
}
