import * as T from 'three'
const { sin, cos, PI } = Math
const brass = 0xb88e58,
  ink = 0x23332c

// A cluster of five folded petals with a recessed centre.
function petals() {
  const g = new T.BufferGeometry()
  const points = [],
    colors = []
  for (let i = 0; i < 5; i++) {
    const a = (2 * i * PI) / 5
    const p = (r, y, b) => [r * sin(a + b), y, r * cos(a + b)]
    const root = p(0.048, 0.06, 0),
      left = p(0.96, 0.38, -0.46),
      right = p(0.96, 0.38, 0.46),
      rim = p(1, 0.62, 0)
    points.push(...root, ...left, ...rim, ...root, ...rim, ...right)
    colors.push(0.44, 0.34, 0.22, 0.95, 0.91, 0.89, 1, 1, 1, 0.63, 0.4, 0.22, 1, 1, 1, 0.95, 0.91, 0.89)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}
export function market({
  add,
  box,
  beam,
  pole,
  iron,
  stone,
  plane,
  shadow,
  glow,
  streetFurniture,
  rand,
  planterLeaf,
  picture,
}) {
  const wheel = new T.TorusGeometry(1, 0.072, 5, 29)
  const posy = petals()
  const flowers = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const cone = new T.CylinderGeometry(0.17, 0.111, 0.329, 10)
  const scallop = new T.CircleGeometry(0.5, 12, PI, PI)
  const letters = picture(768, 148, (g) => {
    g.fillStyle = '#153930'
    g.fillRect(0, 0, 768, 148)
    g.lineWidth = 4
    g.strokeStyle = '#cb9a5a'
    g.strokeRect(11, 11, 746, 126)
    g.fillStyle = '#f7d99d'
    g.font = '58px Georgia'
    g.textAlign = 'center'
    g.fillText('M A R C H É   A U X   F L E U R S', 384, 96, 691)
  })
  const name = new T.MeshStandardMaterial({
    map: letters,
    emissiveMap: letters,
    emissive: 0xffbc77,
    emissiveIntensity: 0.29,
    roughness: 0.61,
  })
  // Local X runs along the kerb. Z faces out towards the road.
  function stall(x, z, a, stripe) {
    const s = Math.round(sin(a)),
      c = Math.round(cos(a))
    const at = (u, h, d) => new T.Vector3(x + u * c + d * s, h, z - u * s + d * c)
    function part(u, h, d, w, height, depth, col, m = iron, tilt = 0) {
      const p = at(u, h, d)
      box(p.x, h, p.z, w, height, depth, col, m, a, tilt)
    }
    function detail(g, m, u, h, d, w, height, depth, col = 0xffffff, angle = 0, tilt = 0, roll = 0) {
      const p = at(u, h, d)
      add(g, m, p.x, h, p.z, w, height, depth, col, a + angle, tilt, roll)
    }
    detail(plane, shadow, 0, 0.144, 0, 4.08, 2.23, 1, 0xffffff, 0, -PI / 2)
    for (const u of [-0.882, -0.293, 0.293, 0.882]) {
      const p = at(u, 0, 0)
      streetFurniture.push({ x: p.x, z: p.z, radius: 0.487 })
    }
    part(0, 0.762, 0, 2.496, 0.082, 0.91, 0x926649, stone)
    part(0, 0.564, 0, 2.384, 0.335, 0.778, ink)
    for (const k of [-1, 1]) {
      for (let j = -1; j < 2; j++)
        part(0, 0.556 + j * 0.108, 0.391 * k, 2.38, 0.096, 0.037, j === 0 ? 0x6c4933 : 0x805841, stone)
      for (const u of [-0.89, 0.89]) {
        detail(wheel, iron, u, 0.426, k * 0.433, 0.293, 0.293, 0.518, 0x282623)
        detail(wheel, iron, u, 0.426, k * 0.435, 0.242, 0.242, 0.254, brass)
        for (let j = 0; j < 5; j++) {
          const t = (j * PI) / 5,
            dx = 0.253 * cos(t),
            dy = 0.253 * sin(t)
          beam(at(u - dx, 0.426 - dy, k * 0.431), at(u + dx, 0.426 + dy, k * 0.431), 0.018, brass)
        }
        detail(pole, iron, u, 0.426, k * 0.447, 0.049, 0.094, 0.049, brass, 0, PI / 2)
      }
      part(k * 1.123, 1.573, -0.35, 0.058, 1.857, 0.058, ink)
      beam(at(k * 1.123, 1.972, -0.35), at(k * 1.123, 2.294, 0.52), 0.04, brass)
      for (const y of [0.81, 1.82, 2.29])
        detail(pole, iron, k * 1.123, y, -0.35, 0.053, 0.077, 0.053, brass)
    }
    part(0, 2.325, 0.609, 2.72, 0.056, 0.067, brass)
    for (let j = 0; j < 11; j++) {
      const u = (j - 5) * 0.243,
        col = j % 2 ? 0xede1bc : stripe
      part(u, 2.456, 0.048, 0.244, 0.03, 1.34, col, stone, 0.196)
      part(u, 2.248, 0.706, 0.244, 0.148, 0.032, col, stone)
      detail(scallop, stone, u, 2.179, 0.724, 0.243, 0.165, 1, col)
      if (j % 2) detail(pole, glow, u, 2.234, 0.593, 0.033, 0.091, 0.033)
    }
    detail(plane, name, 0, 0.66, 0.487, 1.407, 0.276, 1, 0xffffff)
    for (let j = 0; j < 6; j++) {
      const u = (j - 2.5) * 0.375
      const n = rand() * 0.16 + 0.062
      detail(cone, iron, u, 0.963 + n * 0.21, -0.123, 1, 1 + n, 1, j % 2 ? 0x707674 : 0x904332)
      const tone = [0xf4b049, 0xdb2337, 0xfde5bb, 0xdc718d, 0x8f70b8, 0x862032][j]
      for (let k = 0; k < 5; k++) {
        const q = rand() * 0.28 - 0.14,
          y = 1.183 + n + rand() * 0.189
        detail(
          plane,
          planterLeaf,
          u + q,
          y - 0.101,
          -0.114,
          0.49,
          0.61,
          1,
          k % 2 ? 0x84937a : 0x50775b,
          q * 3,
          0.021,
          q * 5,
        )
        for (let l = 0; l < 3; l++) {
          const size = 0.044 + 0.039 * rand()
          detail(
            posy,
            flowers,
            u + q + 0.043 * sin(l * 2),
            y + 0.035 * cos(l * 2),
            -0.053 + l * 0.057,
            size,
            size,
            size,
            tone,
            rand() * 2,
            0.82 + rand() * 0.66,
            rand() - 0.5,
          )
        }
      }
      part(u, 0.854, 0.297, 0.331, 0.084, 0.239, 0xa77545, stone)
      part(u, 0.909, 0.41, 0.358, 0.096, 0.023, 0xbe9363, stone)
      for (let k = 0; k < 6; k++) {
        detail(
          posy,
          flowers,
          u + ((k % 3) - 1) * 0.1,
          0.951 + k * 0.01,
          0.254 + (k % 2) * 0.096,
          0.086,
          0.087,
          0.091,
          j % 2 ? 0xfeab55 : 0xd2b9e9,
          0,
          0.68,
          k,
        )
      }
    }
  }
  for (const [x, z, color] of [
    [-9.13, 27.73, 0x8f232f],
    [9.13, 39.22, 0x2a5150],
    [9.13, -15.94, 0x334d52],
    [-9.13, -32.51, 0x9a582b],
  ]) {
    stall(x, z, (-Math.sign(x) * PI) / 2, color)
  }
  for (const [x, s, color] of [
    [14.5, 1, 0x8f232f],
    [24.5, -1, 0x2a5141],
    [29.5, -1, 0x64527b],
    [39.5, 1, 0x9f4a22],
    [44.5, 1, 0x873236],
    [49.5, -1, 0x18443b],
  ]) {
    stall(x, s * 9.04, s === 1 ? PI : 0, color)
  }
}
