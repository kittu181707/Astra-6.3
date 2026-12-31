import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const { sin, cos, PI } = Math,
  tau = PI * 2
const { clamp, lerp, smoothstep, damp } = T.MathUtils
const vec = (...p) => new T.Vector3(...p)
const night = 0x20232a,
  wool = 0x262a31,
  lapel = 0x32363e,
  silk = 0xe3dcca,
  leather = 0x1b1818,
  black = 0x101218,
  gold = 0xd4a365
function group(parent, x = 0, y = 0, z = 0) {
  const bone = new T.Group()
  parent.add(bone)
  bone.position.set(x, y, z)
  return bone
}
function mesh(pos, indices) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
// Each horizontal row describes the pattern at a different height, in metres.
// Small irregular changes to the radius form creases at the seams and joints.
function loft(rows, fold = 0, n = 24) {
  const p = [],
    idx = []
  // Subdivide the hero's patterns only. Bias the creases diagonally so they
  // gather at the elbow, knee and waist instead of forming concentric rings.
  const detailed = n >= 24 && fold > 0
  if (detailed)
    rows = rows.flatMap((row, i) => {
      if (i === rows.length - 1) return [row]
      const b = rows[i + 1],
        steps = Math.ceil((b[0] - row[0]) / 0.011)
      return Array.from({ length: steps }, (_, j) =>
        Array.from({ length: 5 }, (_, k) => lerp(row[k] ?? 0, b[k] ?? 0, j / steps)),
      )
    })
  rows.forEach(([y, w, d, z = 0, x = 0], i) => {
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n
      let wrinkle = fold * (0.31 * sin(5 * a + 12 * y) + 0.24 * cos(a * 3 - 23 * y))
      if (detailed) {
        const drape = y + 0.036 * sin(a * 1.0 + 9 * y) + 0.015 * cos(2 * a - y)
        const tension = 0.5 + 0.5 * cos(a * 2.0 + 24 * y)
        const ridge = Math.pow(0.5 + 0.5 * cos(drape * 107 + 1.1 * sin(a * 3)), 5)
        const gather = n === 40 ? Math.exp(-120 * (y - 0.158) ** 2) : 0.48 + 0.39 * cos(38 * y + 2 * a)
        wrinkle += fold * gather * (1.83 * ridge - 0.68) * (0.57 + tension)
        if (n === 24) wrinkle += 0.045 * Math.pow(Math.abs(cos(a)), 24)
      }
      p.push(x + w * sin(a) * (1 + wrinkle), y, z + d * cos(a) * (1 + wrinkle))
      const k = i * n + j,
        l = i * n + ((j + 1) % n)
      if (i) idx.push(k - n, l - n, k, k, l - n, l)
    }
  })
  const top = (rows.length - 1) * n
  for (let i = 1; i < n - 1; i++) idx.push(0, i + 1, i, top, top + i, top + i + 1)
  return mesh(p, idx)
}
function colorize(g, paint) {
  const pos = g.getAttribute('position')
  const arr = new Float32Array(pos.count * 3),
    c = new T.Color()
  for (let i = 0; i < pos.count; i++) {
    if (typeof paint === 'function') paint(c, pos.getX(i), pos.getY(i), pos.getZ(i), i)
    else c.set(paint)
    c.toArray(arr, 3 * i)
  }
  g.setAttribute('color', new T.BufferAttribute(arr, 3))
}
function tailor(bone, material) {
  const pieces = []
  function put(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
    for (let name in g.attributes) if (!['normal', 'position'].includes(name)) g.deleteAttribute(name)
    colorize(g, color)
    g.rotateX(rx)
    g.rotateY(ry)
    g.rotateZ(rz)
    g.translate(x, y, z)
    pieces.push(g)
  }
  function panel(points, color) {
    const idx = []
    for (let j = 2; j < points.length; j++) idx.push(0, j - 1, j)
    put(mesh(points.flat(), idx), color)
  }
  function oval(color, x, y, z, w, h, d, ...angles) {
    put(new T.SphereGeometry(1, 14, 10).scale(w, h, d), color, x, y, z, ...angles)
  }
  function piping(points, r, color, n = 10) {
    put(new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => vec(...p))), n, r, 6), color)
  }
  function finish() {
    const joined = new T.Mesh(mergeGeometries(pieces), material)
    joined.receiveShadow = true
    joined.layers.enable(2)
    bone.add(joined)
    for (const piece of pieces) piece.dispose()
    return joined
  }
  return { put, oval, piping, panel, finish }
}
function portrait(bone, data, cloth, polished) {
  const { put, oval, piping, finish } = tailor(bone, cloth)
  const count = new Uint32Array(data, 0, 1)[0]
  const xyz = Float32Array.from(new Int16Array(data, 4, count * 3), (n) => n * 0.00001)
  const face = mesh(xyz, Array.from(new Uint16Array(data, 4 + count * 6)))
  const hair = 0x1e1816
  const stubble = new T.Color(0x44312b)
  const mouth = new T.Color(0x9b5547)
  const pos = face.attributes.position
  for (let i = 0; i < count; i++) {
    const jaw = (1 - smoothstep(pos.getY(i), 0.049, 0.111)) * smoothstep(pos.getZ(i), 0.018, 0.089)
    pos.setX(i, pos.getX(i) * (1 + 0.129 * jaw))
  }
  face.computeVertexNormals()
  let seed = 819
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  put(face, (c, x, y, z) => {
    c.set(0xc08b70)
    const side = Math.abs(x)
    const line = 0.052 + side * 0.68
    const beard = (1 - smoothstep(y, line - 0.015, line + 0.015)) * smoothstep(z, 0.023, 0.084)
    const upperLip =
      (1 - smoothstep(Math.abs(y - 0.088), 0.002, 0.011)) *
      smoothstep(z, 0.109, 0.121) *
      (1 - smoothstep(side, 0.019, 0.035))
    c.lerp(stubble, Math.max(beard, upperLip) * (0.56 + random() * 0.115))
    c.lerp(
      mouth,
      (1 - smoothstep(Math.abs(y - 0.073), 0.003, 0.007)) *
        smoothstep(z, 0.114, 0.122) *
        (1 - smoothstep(side, 0.017, 0.029)),
    )
    if ((y > 0.105 && z < 0.022) || y > 0.199) c.lerp(new T.Color(hair), smoothstep(y, 0.111, 0.165))
    const neck = smoothstep(z, 0.067, 0.112) + smoothstep(y, 0.04, 0.081)
    c.multiplyScalar(0.49 + 0.51 * Math.min(1, neck))
  })
  // Swept-back hair. The silhouette follows the temple, ears and nape.
  const scalp = [],
    tri = []
  const lock = (a, t) => {
    const front = cos(a),
      part = smoothstep(front, 0.2, 0.92)
    const line = 0.162 + 0.036 * part - 0.097 * smoothstep(-front, 0.04, 0.82) + 0.005 * sin(5 * a)
    const lat = lerp(Math.asin((line - 0.149) / 0.137), PI / 2, t)
    const fullness = 0.003 * sin(a * 11 + t * 6) + 0.002 * cos(21 * a + t * 3)
    return [
      sin(a) * (0.084 + fullness) * cos(lat) - 0.013 * t,
      0.149 + (0.123 + fullness) * sin(lat) + 0.014 * part * sin(t * PI),
      (0.124 + fullness) * front * cos(lat) - 0.001 - 0.012 * t,
    ]
  }
  for (let i = 0; i <= 14; i++)
    for (let j = 0; j < 64; j++) {
      scalp.push(...lock((tau * j) / 64, i / 14))
      let a = i * 64 + j,
        b = i * 64 + ((j + 1) % 64)
      if (i) tri.push(a - 64, b - 64, a, a, b - 64, b)
    }
  put(mesh(scalp, tri), hair)
  for (let j = 0; j < 112; j++) {
    const a = (tau * (j + random())) / 112,
      swirl = 0.36 + random() * 0.23,
      start = random() * 0.23 - 0.05
    const points = [0, 0.15, 0.37, 0.6, 0.8].map((t) => lock(a + t * swirl, t + start * (1 - t)))
    piping(points, 0.0009 + random() * 0.0018, [0x1f1614, 0x241c17, 0x211a16, 0x342821][j % 4], 8)
  }
  for (let j = 0; j < 26; j++) {
    const x = (j / 25 - 0.5) * 0.108,
      k = 0.01 * random()
    piping(
      [
        [x, 0.196, 0.081],
        [x - 0.005, 0.226 + k, 0.088],
        [x - 0.012, 0.255 + k, 0.067],
        [x - 0.02, 0.276, 0.021],
        [x - 0.016, 0.258, -0.04],
      ],
      0.0016 + random() * 0.002,
      j % 3 ? hair : 0x3d2c22,
    )
  }
  const shades = tailor(bone, polished)
  for (let side of [-1, 1]) {
    const x = side * 0.038
    oval(black, x, 0.148, 0.116, 0.035, 0.021, 0.006, -0.13, side * 0.34)
    shades.oval(0x1b2329, x, 0.147, 0.118, 0.032, 0.0185, 0.006, -0.13, side * 0.34)
    shades.piping(
      [
        [side * 0.073, 0.156, 0.101],
        [side * 0.078, 0.155, 0.067],
        [side * 0.08, 0.156, 0.008],
        [side * 0.08, 0.14, -0.012],
      ],
      0.0032,
      leather,
    )
    shades.oval(gold, side * 0.078, 0.155, 0.085, 0.002, 0.002, 0.006)
    piping(
      [
        [side * 0.013, 0.173, 0.115],
        [side * 0.043, 0.18, 0.102],
        [side * 0.061, 0.173, 0.082],
      ],
      0.004,
      hair,
    )
  }
  shades.piping(
    [
      [-0.012, 0.154, 0.122],
      [0, 0.158, 0.124],
      [0.012, 0.154, 0.122],
    ],
    0.003,
    black,
  )
  shades.finish()
  finish()
}
function jacket(bone, cloth) {
  const { put, oval, piping, panel, finish } = tailor(bone, cloth)
  const rows = [
    [-0.119, 0.206, 0.156, -0.008],
    [-0.108, 0.207, 0.157, -0.008],
    [-0.065, 0.207, 0.151, -0.009],
    [0.015, 0.201, 0.148, -0.012],
    [0.053, 0.192, 0.139, -0.008],
    [0.102, 0.176, 0.121, -0.003],
    [0.135, 0.173, 0.114],
    [0.153, 0.171, 0.117],
    [0.162, 0.17, 0.116],
    [0.172, 0.174, 0.123],
    [0.191, 0.168, 0.114],
    [0.202, 0.174, 0.117],
    [0.26, 0.178, 0.132, 0.002],
    [0.342, 0.199, 0.146, 0.008],
    [0.399, 0.211, 0.146, 0.009],
    [0.455, 0.213, 0.132, 0.001],
    [0.491, 0.206, 0.104],
    [0.519, 0.18, 0.091],
    [0.541, 0.132, 0.086],
    [0.578, 0.093, 0.076],
  ]
  const coat = loft(rows, 0.048, 40)
  // Flatten the front of the hem over the thighs like the skirt of a tailored jacket.
  const hem = coat.attributes.position
  for (let i = 0; i < hem.count; i++) {
    let x = hem.getX(i),
      z = hem.getZ(i),
      y = hem.getY(i)
    const edge = (1 - smoothstep(y, 0.015, 0.14)) * smoothstep(Math.abs(x), 0, 0.099)
    const opening =
      (1 - smoothstep(Math.abs(x), 0, 0.101)) *
      (1 - smoothstep(y, -0.12, 0.122)) *
      smoothstep(z, 0.088, 0.13)
    hem.setY(i, y + opening * 0.122 + 0.005 * sin(24 * x) * edge)
    hem.setZ(i, z * (1 + edge * 0.21) - 0.014 * opening)
  }
  coat.computeVertexNormals()
  put(coat, (c, x, y) => {
    const underArm = smoothstep(Math.abs(x), 0.111, 0.197) * Math.exp(-23 * (y - 0.306) ** 2)
    const collar = Math.exp(-144 * (y - 0.53) ** 2) * (1 - smoothstep(Math.abs(x), 0.069, 0.16))
    c.set(wool).multiplyScalar(1 - 0.44 * underArm - 0.35 * collar)
  })
  piping(
    rows.map(([y, , d, z = 0]) => [0, y, z - d - 0.002]),
    0.0018,
    night,
  )
  put(
    loft([
      [0.521, 0.075, 0.075, 0.018],
      [0.57, 0.059, 0.062, 0.018],
      [0.648, 0.06, 0.064, 0.023],
    ]),
    0x9f7056,
  )
  put(
    loft([
      [0.528, 0.086, 0.087, 0.012],
      [0.594, 0.074, 0.076, 0.017],
      [0.599, 0.074, 0.076, 0.017],
    ]),
    silk,
  )
  put(
    loft([
      [0.531, 0.108, 0.092],
      [0.567, 0.092, 0.09],
      [0.58, 0.089, 0.085],
    ]),
    night,
  )
  for (let i = 0; i < 2; i++) oval(black, 0.013, 0.192 - i * 0.092, 0.121, 0.011, 0.011, 0.005)
  for (let side of [-1, 1]) {
    const flip = (points) => points.map(([x, y, z]) => [x * side, y, z])
    const v = [
      [0, 0.295, 0.163],
      [0.033, 0.412, 0.164],
      [0.064, 0.508, 0.135],
      [0.071, 0.565, 0.112],
    ]
    const seams = [
      [0, 0.295, 0.163],
      [0.112, 0.412, 0.15],
      [0.157, 0.478, 0.109],
      [0.069, 0.565, 0.094],
    ]
    for (let i = 1; i < v.length; i++) {
      const left = v[i - 1],
        right = v[i]
      const front = (p) => [0, p[1], p[2] + 0.002]
      panel(flip([front(left), left, right, front(right)]), silk)
      panel(flip([left, seams[i - 1], seams[i], right]), lapel)
    }
    panel(
      flip([
        [0.013, 0.556, 0.139],
        [0.044, 0.498, 0.145],
        [0.078, 0.557, 0.113],
        [0.062, 0.594, 0.084],
      ]),
      silk,
    )
    panel(
      flip([
        [0.077, 0.474, 0.134],
        [0.128, 0.51, 0.118],
        [0.071, 0.573, 0.089],
        [0.05, 0.519, 0.144],
      ]),
      night,
    )
    piping(
      flip([
        [0.113, 0.455, -0.115],
        [0.103, 0.371, -0.121],
        [0.092, 0.191, -0.1],
        [0.12, -0.106, -0.119],
      ]),
      0.0017,
      night,
    )
    piping(
      flip([
        [0.048, 0.075, 0.117],
        [0.104, 0.067, 0.1],
        [0.156, 0.055, 0.058],
      ]),
      0.006,
      night,
    )
  }
  panel(
    [
      [-0.019, 0.557, 0.148],
      [0.019, 0.557, 0.148],
      [0.01, 0.521, 0.16],
      [-0.01, 0.521, 0.16],
    ],
    0x521e25,
  )
  panel(
    [
      [-0.01, 0.521, 0.16],
      [0.01, 0.521, 0.16],
      [0.018, 0.392, 0.181],
      [-0.018, 0.392, 0.181],
    ],
    0x521e25,
  )
  panel(
    [
      [-0.018, 0.392, 0.181],
      [0.018, 0.392, 0.181],
      [0, 0.285, 0.171],
    ],
    0x521e25,
  )
  for (let i = 0; i < 3; i++)
    piping(
      [
        [0.068, 0.346 + i * 0.006, 0.153],
        [0.103, 0.354 + i * 0.008, 0.14],
        [0.145, 0.367, 0.113],
      ],
      0.004,
      i === 0 ? night : silk,
    )
  finish()
}
function arm(left, upper, fore, cloth, shiny) {
  const a = tailor(upper, cloth),
    f = tailor(fore, cloth)
  a.put(
    loft(
      [
        [-0.362, 0.047, 0.045],
        [-0.339, 0.061, 0.068],
        [-0.303, 0.065, 0.071],
        [-0.28, 0.058, 0.062],
        [-0.253, 0.068, 0.076],
        [-0.222, 0.065, 0.073],
        [-0.127, 0.074, 0.084],
        [-0.044, 0.074, 0.089],
        [0.016, 0.073, 0.092],
        [0.046, 0.064, 0.079],
        [0.063, 0.044, 0.053],
        [0.072, 0.015, 0.023],
      ],
      0.047,
    ),
    wool,
  )
  a.finish()
  f.put(
    loft(
      [
        [-0.263, 0.056, 0.061],
        [-0.231, 0.052, 0.064],
        [-0.138, 0.057, 0.067],
        [-0.089, 0.067, 0.075],
        [-0.06, 0.065, 0.072],
        [-0.032, 0.066, 0.065],
        [0.01, 0.061, 0.068],
        [0.046, 0.048, 0.052],
      ],
      0.046,
    ),
    wool,
  )
  f.put(
    loft([
      [-0.282, 0.044, 0.05],
      [-0.241, 0.046, 0.053],
    ]),
    silk,
  )
  for (let i = 0; i < 4; i++) f.oval(black, left * 0.035, -0.244 + i * 0.017, -0.047, 0.006, 0.006, 0.006)
  f.finish()
  const h = tailor(fore, shiny)
  h.put(
    loft([
      [-0.391, 0.023, 0.03, 0.018],
      [-0.365, 0.03, 0.048, 0.009],
      [-0.33, 0.029, 0.045],
      [-0.297, 0.028, 0.038],
      [-0.257, 0.036, 0.044],
    ]),
    leather,
  )
  h.oval(leather, -left * 0.018, -0.357, 0.044, 0.017, 0.042, 0.02, -0.26)
  for (let i = 0; i < 4; i++) {
    const z = 0.037 - i * 0.021
    h.piping(
      [
        [0, -0.362, z],
        [-left * 0.007, -0.397, z],
        [-left * 0.025, -0.416 + i * 0.005, z],
        [-left * 0.046, -0.4, z],
      ],
      0.011,
      leather,
      7,
    )
  }
  h.finish()
}
function leg(thigh, shin, foot, cloth, shiny) {
  const t = tailor(thigh, cloth),
    s = tailor(shin, cloth),
    f = tailor(foot, shiny)
  t.put(
    loft(
      [
        [-0.484, 0.054, 0.065],
        [-0.451, 0.069, 0.071],
        [-0.403, 0.071, 0.084],
        [-0.32, 0.073, 0.089],
        [-0.21, 0.081, 0.108],
        [-0.151, 0.089, 0.109],
        [-0.126, 0.092, 0.107],
        [-0.07, 0.095, 0.104],
        [0.006, 0.094, 0.103],
        [0.06, 0.08, 0.088],
      ],
      0.029,
    ),
    night,
  )
  t.finish()
  s.put(
    loft(
      [
        [-0.402, 0.07, 0.086, 0.008],
        [-0.386, 0.071, 0.086, 0.009],
        [-0.366, 0.066, 0.075, 0.005],
        [-0.339, 0.069, 0.079],
        [-0.317, 0.062, 0.068],
        [-0.267, 0.064, 0.068, -0.006],
        [-0.16, 0.067, 0.074, -0.006],
        [-0.101, 0.07, 0.082, -0.013],
        [-0.063, 0.064, 0.078, -0.008],
        [-0.039, 0.074, 0.082],
        [-0.016, 0.07, 0.078],
        [0.033, 0.067, 0.072],
        [0.062, 0.056, 0.064],
      ],
      0.061,
    ),
    night,
  )
  s.finish()
  f.put(
    loft([
      [-0.091, 0.059, 0.147, 0.067],
      [-0.072, 0.06, 0.149, 0.067],
      [-0.069, 0.059, 0.147, 0.067],
    ]),
    0x131112,
  )
  f.put(
    loft([
      [-0.069, 0.059, 0.144, 0.066],
      [-0.053, 0.06, 0.146, 0.063],
      [-0.037, 0.057, 0.131, 0.056],
      [-0.02, 0.051, 0.098, 0.026],
      [0.029, 0.048, 0.068],
      [0.083, 0.046, 0.061],
    ]),
    leather,
  )
  for (let i = 0; i < 4; i++)
    f.piping(
      [
        [-0.03, -0.023 + i * 0.007, 0.109 - i * 0.01],
        [0, -0.014 + i * 0.008, 0.116 - i * 0.01],
        [0.03, -0.023 + i * 0.007, 0.109 - i * 0.01],
      ],
      0.0025,
      black,
    )
  f.finish()
}
function carry(bone, material) {
  const b = tailor(bone, material)
  b.put(new RoundedBoxGeometry(0.51, 0.25, 0.208, 4, 0.079), 0x64402e)
  b.put(new RoundedBoxGeometry(0.54, 0.102, 0.22, 3, 0.044), leather, 0, -0.083, 0)
  for (let side of [-1, 1]) {
    const x = side * 0.133
    b.piping(
      [
        [x, -0.114, -0.101],
        [x, 0.04, -0.106],
        [x, 0.123, -0.05],
        [x, 0.128, 0.039],
        [x, 0.073, 0.099],
      ],
      0.014,
      0x382219,
    )
    b.put(new T.BoxGeometry(0.037, 0.033, 0.009), gold, x, 0.062, -0.112)
    b.put(new T.BoxGeometry(0.028, 0.022, 0.012), 0x291b14, x, 0.062, -0.113)
    for (const y of [-0.075, -0.052, 0.014, 0.043, 0.079])
      b.oval(0xb38856, x, y, -0.121, 0.003, 0.003, 0.002)
    b.piping(
      [
        [side * 0.227, -0.054, -0.098],
        [side * 0.251, 0.061, -0.054],
        [side * 0.244, 0.088, 0.035],
      ],
      0.005,
      0x815239,
    )
  }
  b.piping(
    [
      [-0.126, 0.07, -0.111],
      [-0.086, 0.174, -0.056],
      [0.067, 0.174, -0.056],
      [0.13, 0.068, -0.112],
    ],
    0.011,
    leather,
  )
  b.piping(
    [
      [-0.225, 0.106, 0],
      [0, 0.128, 0],
      [0.226, 0.106, 0],
    ],
    0.003,
    gold,
  )
  b.put(new T.BoxGeometry(0.069, 0.028, 0.016), gold, 0, 0.011, -0.103)
  b.finish()
}

// Project each swatch in joint space so the nap follows the garment as it moves.
// Smoothly weight the projections around a sleeve or shoe, avoiding a UV seam.
export function fabric(gloss, maps) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: gloss ? 0.46 : 0.87,
  })
  material.onBeforeCompile = (s) => {
    const swatch = gloss ? 'hide' : 'tweed'
    s.uniforms.grainMap = { value: maps[swatch] }
    s.uniforms.reliefMap = { value: maps[swatch + '-n'] }
    s.uniforms.polish = { value: gloss ? 1 : 0 }
    const vary = 'varying vec3 cut, panelNormal;\n'
    s.vertexShader =
      vary +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      cut=position;
      panelNormal=normal;
    `,
      )
    s.fragmentShader =
      vary +
      'uniform sampler2D grainMap,reliefMap;uniform float polish;uniform mat3 normalMatrix;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 p=cut*mix(1.93,2.6,polish);
      vec3 w=pow(abs(panelNormal),vec3(5.));
      w/=max(dot(w,vec3(1.)),.001);
      float yarn=dot(w,vec3(texture2D(grainMap,p.zy).r,texture2D(grainMap,p.xz).r,texture2D(grainMap,p.xy).r));
      diffuseColor.rgb*=clamp(1.+(yarn-.48)*1.9,.58,1.42);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      vec2 sx=texture2D(reliefMap,p.zy).rg-.5;
      vec2 sy=texture2D(reliefMap,p.xz).rg-.5;
      vec2 sz=texture2D(reliefMap,p.xy).rg-.5;
      vec3 nap=w.x*vec3(0.,sx.yx)+w.y*vec3(sy.x,0.,sy.y)+w.z*vec3(sz,0.);
      normal=normalize(normal+normalMatrix*nap*mix(.79,1.1,polish));
      roughnessFactor=clamp(roughnessFactor+(yarn-.5)*.32,.3,.98);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.1);
      outgoingLight+=edge*(.15+reflectedLight.directDiffuse*1.4)*vec3(.043,.055,.073)*(1.-polish);
      #include <opaque_fragment>`,
        )
  }
  return material
}

export function complexion() {
  const skin = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.74 })
  skin.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float backlight=max(0.,dot(-normal,normalize(mat3(viewMatrix)*vec3(-.163,.341,-1.))));
      float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      outgoingLight+=diffuseColor.rgb*vec3(.17,.071,.035)*(.33+backlight*edge);
      #include <opaque_fragment>`,
    )
  }
  return skin
}
export function createThief(data, maps) {
  const root = new T.Group(),
    hips = group(root),
    body = group(hips),
    head = group(body, 0, 0.569, 0.047)
  const cloth = fabric(false, maps),
    shiny = fabric(true, maps)
  head.scale.set(1.036, 0.982, 1)
  const lenses = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.165,
    metalness: 0.46,
    envMapIntensity: 1.7,
  })
  portrait(head, data, complexion(), lenses)
  jacket(body, cloth)
  const bag = group(body, -0.073, 0.073, -0.211)
  carry(bag, shiny)
  const sling = group(body)
  const strap = tailor(sling, shiny)
  const belt = [
    [0.088, 0.11, -0.196],
    [0.152, 0.279, -0.105],
    [0.139, 0.496, -0.087],
    [0.128, 0.562, 0],
    [0.112, 0.512, 0.109],
    [0.062, 0.414, 0.156],
    [-0.064, 0.275, 0.15],
    [-0.16, 0.193, 0.082],
    [-0.181, 0.112, -0.05],
    [-0.209, 0.081, -0.212],
  ]
  for (let w = -0.017; w <= 0.017; w += 0.008)
    strap.piping(
      belt.map(([x, y, z]) => [x + w, y, z]),
      0.006,
      Math.abs(w) > 0.014 ? 0x714932 : 0x3b251b,
      38,
    )
  strap.finish()
  const limbs = [-1, 1].map((side) => {
    const thigh = group(hips, side * 0.094),
      shin = group(thigh, 0, -0.45, 0),
      foot = group(shin, 0, -0.446, 0)
    leg(thigh, shin, foot, cloth, shiny)
    const shoulder = group(body, side * 0.193, 0.442, -0.006),
      elbow = group(shoulder, 0, -0.306, 0)
    arm(side, shoulder, elbow, cloth, shiny)
    return { side, thigh, shin, foot, shoulder, elbow }
  })
  let cycle = 0,
    weight = 0,
    running = 0,
    time = 0,
    facing = 0
  function reset(yaw) {
    facing = yaw
    weight = running = time = cycle = 0
  }
  function move(dt, p, dx, dz, floor, looted) {
    const length = Math.hypot(dx, dz)
    const speed = dt ? Math.min(8, length / dt) : 0
    const angle = length > 0.0001 ? Math.atan2(dx, -dz) : facing
    const difference = Math.atan2(sin(angle - facing), cos(angle - facing))
    facing += difference * (1 - Math.exp(-dt * 18))
    time += dt
    const drive = smoothstep(speed, 0.1, 1.16)
    weight = damp(weight, drive, dt && drive > weight ? 21 : 12, dt)
    running = damp(running, smoothstep(speed, 1.9, 6.5), 16, dt)
    const stride =
      speed < 3.55
        ? lerp(1.55, 2.42, smoothstep(speed, 1.3, 3.55))
        : lerp(2.42, 3.84, smoothstep(speed, 3.55, 7.1))
    const before = cycle
    cycle += length / stride
    const phase = cycle * tau
    const lift = weight * (0.023 + running * 0.022)
    root.position.set(p.x, floor, p.z)
    root.rotation.y = PI - facing
    const breath = sin(time * 2.53)
    hips.position.y = 0.979 - 0.054 * weight - lift * cos(phase * 2 - 0.3)
    hips.position.x = 0.015 * sin(phase) * weight + (1 - weight) * (0.021 + 0.008 * cos(time * 0.83))
    hips.rotation.y = -0.107 * cos(phase) * weight
    body.rotation.set(
      0.04 + 0.178 * running + breath * 0.008,
      0.277 * cos(phase) * weight + (1 - weight) * (0.108 + 0.047 * sin(time * 0.76)),
      clamp(difference * 0.058, -0.12, 0.12) - 0.023 * weight * sin(phase) + 0.044 * (1 - weight),
    )
    head.rotation.set(
      -body.rotation.x * 0.86 + 0.026 + 0.018 * sin(time * 1.4),
      -0.13 * cos(phase) * weight +
        sin(time * 0.84) * 0.145 * (1 - weight) -
        clamp(difference * 0.18, -0.24, 0.24),
      -0.062 * (1 - weight),
    )
    bag.visible = sling.visible = looted
    bag.rotation.z = -0.197 + 0.066 * weight * cos(phase + 0.6)
    bag.position.y = 0.103 - lift * 0.62 * sin(phase * 2)
    bag.rotation.x = 0.088 + 0.13 * weight * cos(phase * 2)
    for (const { thigh, shin, foot, shoulder, elbow, side } of limbs) {
      const u = (cycle + (side === 1 ? 0 : 0.5)) % 1
      const contact = lerp(0.49, 0.243, running)
      const extent = lerp(0.354, 0.445, running)
      const swing = clamp((u - contact) / (1 - contact), 0, 1)
      const z =
        side * 0.106 * (1 - weight) +
        weight * extent * (u < contact ? 1 - (2 * u) / contact : -cos(PI * swing))
      const toe = sin(PI * swing)
      const y = 0.092 + weight * toe * (0.142 + running * 0.333) * (1.07 + 0.37 * cos(PI * swing))
      const drop = hips.position.y - y
      // Two-link leg solve keeps the support foot level through the stride.
      const bend = Math.acos(
        clamp((z * z + drop * drop - 0.45 ** 2 - 0.446 ** 2) / (2 * 0.45 * 0.446), -1, 1),
      )
      thigh.rotation.x = -Math.atan2(z, drop) - Math.atan2(0.446 * sin(bend), 0.45 + 0.446 * cos(bend))
      shin.rotation.x = bend
      thigh.rotation.z = side * (0.031 + 0.026 * (1 - weight))
      foot.rotation.x =
        -thigh.rotation.x - bend + toe * weight * (0.4 + 0.66 * running) * (0.57 + 0.56 * cos(PI * swing))
      foot.rotation.y = 0.115 * side
      const swingArm = cos(u * tau + 0.13)
      shoulder.rotation.set(
        0.215 +
          0.33 * running +
          weight * swingArm * (0.4 + 0.46 * running) +
          breath * 0.022 +
          side * 0.159 * (1 - weight),
        -side * (0.24 + 0.07 * running),
        side * (0.132 + 0.065 * running + 0.014 * sin(time) * !drive),
      )
      elbow.rotation.x =
        -0.427 - side * 0.098 * (1 - weight) - weight * (0.16 + 0.64 * running - 0.15 * swingArm)
      elbow.rotation.z = -side * 0.163
    }
    return Math.floor(cycle * 2) !== Math.floor(before * 2)
  }
  return { root, reset, move }
}

// Use a small, separately batched wardrobe for bystanders. Each joint is
// shared across the entire crowd, with just its instance transforms changing.
export function pedestrians(scene, portrait, shadow) {
  const citizens = []
  const coats = [0x764130, 0xb18156, 0x334746, 0x38455d, 0x713033, 0x544633]
  for (let i = 0; i < 12; i++) {
    const cross = i >= 6,
      side = i % 2 === 0 ? 1 : -1
    const corner = i % 4 < 2 ? 1 : -1
    const scale = 0.89 + 0.08 * (0.5 + 0.5 * sin(13 * i))
    citizens.push({
      cross,
      side,
      corner,
      scale,
      pace: 1.1 + 0.21 * cos(i * 7),
      distance: [21, 36, 8, 28, 14, 64, 42, 17, 24, 63, 2, 43][i],
      phase: i * 0.32,
    })
  }
  const cloth = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  function batches(name, paint, build) {
    const parent = new T.Group(),
      pattern = tailor(parent, cloth)
    build(pattern)
    const geometry = pattern.finish().geometry
    const obj = new T.InstancedMesh(geometry, cloth, citizens.length)
    obj.name = 'Passersby • ' + name
    obj.frustumCulled = false
    obj.receiveShadow = true
    if (paint) citizens.forEach((c, i) => obj.setColorAt(i, new T.Color(paint[i % paint.length])))
    scene.add(obj)
    return obj
  }
  const body = batches('coat', coats, ({ put, oval }) => {
    put(
      loft(
        [
          [-0.206, 0.212, 0.169],
          [-0.098, 0.196, 0.15],
          [0.137, 0.165, 0.123],
          [0.355, 0.201, 0.136],
          [0.448, 0.205, 0.118],
          [0.512, 0.182, 0.085],
          [0.536, 0.068, 0.055],
        ],
        0.032,
        14,
      ),
      0xfcfcfc,
    )
    oval(0xbdbabc, 0, 0.506, 0.028, 0.14, 0.081, 0.105)
    oval(0xd0cbc2, -0.068, 0.395, 0.121, 0.055, 0.179, 0.024, 0.24)
    for (let i = 0; i < 4; i++) oval(0x352d20, 0.014, 0.293 - 0.091 * i, 0.014, 0.014, 0.014, 0.007)
  })
  const hats = batches('cap', [0x201f26, 0x6d282b, 0x353341, 0x443626], ({ put, oval }) => {
    put(
      loft(
        [
          [0.083, 0.079, 0.081, -0.019],
          [0.169, 0.09, 0.096, -0.012],
          [0.224, 0.079, 0.087],
          [0.25, 0.04, 0.045],
        ],
        0.15,
        12,
      ),
      0x46382f,
    )
    oval(0xe7e7e7, 0, 0.229, 0.013, 0.109, 0.058, 0.133, 0, 0, 0.14)
    oval(0xc0c0be, 0, 0.201, 0.018, 0.102, 0.016, 0.139)
    oval(0x212331, 0, 0.149, 0.108, 0.081, 0.018, 0.018)
  })
  const count = new Uint32Array(portrait, 0, 1)[0]
  const face = mesh(
    Float32Array.from(new Int16Array(portrait, 4, count * 3), (n) => n * 0.00001),
    Array.from(new Uint16Array(portrait, 4 + count * 6)),
  )
  const faces = batches('head', [0x966149, 0xc18062, 0xc29378, 0x88513a, 0xb58167], ({ put }) =>
    put(face, 0xffffff),
  )
  const sides = [-1, 1].map((side) => ({
    side,
    knee: batches('trousers', null, ({ put }) => {
      put(
        loft(
          [
            [-0.475, 0.052, 0.064],
            [-0.38, 0.073, 0.078],
            [-0.07, 0.098, 0.116],
            [0.02, 0.079, 0.103],
          ],
          0.049,
          10,
        ),
        0x252429,
      )
    }),
    shin: batches('shoe', null, ({ put, oval }) => {
      put(
        loft(
          [
            [-0.405, 0.061, 0.067],
            [-0.18, 0.066, 0.072],
            [-0.091, 0.068, 0.074],
            [0.036, 0.065, 0.07],
          ],
          0.054,
          10,
        ),
        0x252429,
      )
      oval(0x151418, 0, -0.419, 0.055, 0.062, 0.058, 0.132)
    }),
    arm: batches('sleeves', coats, ({ put, oval }) => {
      put(
        loft(
          [
            [-0.585, 0.055, 0.062, 0.056],
            [-0.342, 0.066, 0.073, -0.012],
            [-0.251, 0.073, 0.081, -0.009],
            [0, 0.085, 0.095],
            [0.047, 0.068, 0.064],
            [0.067, 0.022, 0.023],
          ],
          0.046,
          10,
        ),
        0xeae9e7,
      )
      oval(0x252226, 0, -0.633, 0.073, 0.036, 0.083, 0.042, 0.27)
    }),
  }))
  const shadows = new T.InstancedMesh(new T.PlaneGeometry(1.5, 1.2), shadow, citizens.length)
  shadows.frustumCulled = false
  scene.add(shadows)
  const pivot = new T.Object3D(),
    bone = new T.Object3D()
  const update = (dt, player) => {
    let count = 0
    for (let c of citizens) {
      c.distance = (c.distance + dt * c.pace) % 79
      const direction = c.distance < 39.5 ? c.corner : -c.corner
      const along = c.corner * (12.2 + Math.min(c.distance, 79 - c.distance))
      const offset = c.side * (direction > 0 ? 8.18 : 8.87)
      let x = c.cross ? along : offset,
        z = c.cross ? offset : along
      if (!c.cross && c.side < 0 && along < 21 && along > 0) x = -7.39
      const near = Math.hypot(player.x - x, player.z - z)
      if (near < 2.4) {
        if (c.cross) z += c.side * (player.z * c.side > Math.abs(z) ? -1 : 1) * 0.52 * (1 - near / 2.4)
        else x += c.side * (player.x * c.side > Math.abs(x) ? -1 : 1) * 0.52 * (1 - near / 2.4)
      }
      c.phase += (dt * c.pace * tau) / (1.46 * c.scale)
      const step = cos(c.phase)
      const turn = Math.min(Math.abs(c.distance - 39.5), c.distance, 79 - c.distance)
      const yaw =
        (c.cross ? PI / 2 : 0) +
        (direction < 0 ? PI : 0) +
        direction * 0.5 * PI * (1 - smoothstep(turn, 0, 0.57))
      const i = count++
      pivot.position.set(x, 0.138, z)
      pivot.rotation.set(-PI / 2, 0, 0)
      pivot.scale.setScalar(1)
      pivot.updateMatrix()
      shadows.setMatrixAt(i, pivot.matrix)
      pivot.rotation.set(0, yaw, 0)
      pivot.position.y += (0.934 - 0.024 * cos(2 * c.phase)) * c.scale
      pivot.scale.setScalar(c.scale)
      pivot.updateMatrix()
      function pose(batch, x, y, z, pitch, twist = 0, roll = 0) {
        bone.position.set(x, y, z)
        bone.rotation.set(pitch, twist, roll)
        bone.updateMatrix()
        bone.matrix.premultiply(pivot.matrix)
        batch.setMatrixAt(i, bone.matrix)
      }
      pose(body, 0, 0, 0, 0.04, 0.108 * step)
      pose(faces, 0, 0.545, 0.054, 0, 0.05 * step)
      pose(hats, 0, 0.545, 0.054, 0, 0.05 * step)
      for (const { side, arm, knee, shin } of sides) {
        const a = side * step,
          bend = 0.12 + 0.48 * Math.max(0, -side * sin(c.phase))
        const angle = a * 0.35 - bend * 0.48
        pose(arm, side * 0.2, 0.431, 0, -a * 0.29, 0, 0.1 * side)
        pose(knee, side * 0.09, 0, 0, angle)
        pose(shin, side * 0.09, -0.44 * cos(angle), -0.44 * sin(angle), angle + bend)
      }
    }
    for (let batch of [body, hats, faces, shadows, ...sides.flatMap((s) => [s.arm, s.knee, s.shin])])
      batch.instanceMatrix.needsUpdate = true
  }
  return update
}
