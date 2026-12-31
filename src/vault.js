import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Build the moving lock once. The four safe doors share the fittings,
// while each spindle retains its own rotation about the centre of the hub.
function fittings(build, finish) {
  const pieces = []
  function put(geometry, x, y, z, rx = 0, rz = 0) {
    geometry.rotateX(rx).rotateZ(rz).translate(x, y, z)
    pieces.push(geometry)
  }
  function washer(x, y, z, r, h) {
    put(new T.CylinderGeometry(r, r, h, 36), x, y, z, Math.PI / 2)
  }
  function ring(x, y, z, r, wire) {
    put(new T.TorusGeometry(r, wire, 7, 48), x, y, z)
  }
  build(put, washer, ring)
  const m = new T.Mesh(mergeGeometries(pieces), finish)
  pieces.forEach((g) => g.dispose())
  return m
}

const { PI, sin, cos } = Math
export function vaultArt({ add, plane, pole, stone, iron, picture, glow, steel, maps }) {
  const brass = 0xc29959,
    ivory = 0xe9dcc4,
    emerald = 0x154439
  const brasswork = new T.MeshStandardMaterial({
    color: 0xc89750,
    roughness: 0.286,
    metalness: 0.654,
    emissive: 0x481f06,
    emissiveIntensity: 0.46,
  })
  const backplate = fittings((put, washer) => {
    washer(0.694, 0.102, 0.094, 0.562, 0.027)
    washer(1.492, 0.09, 0.097, 0.153, 0.027)
    put(new T.BoxGeometry(1.689, 1.897, 0.065), 0.993, 0, -0.148)
  }, steel)
  const fixed = fittings((put, washer, ring) => {
    for (const [x, y, r] of [
      [0.694, 0.102, 0.54],
      [0.694, 0.102, 0.492],
      [0.694, 0.102, 0.407],
      [1.492, 0.09, 0.252],
      [1.492, 0.09, 0.13],
    ]) {
      ring(x, y, 0.119, r, 0.014)
    }
    for (let i = 0; i < 32; i++) {
      const a = (2 * PI * i) / 32
      const x = 0.694 + 0.457 * sin(a),
        y = 0.102 + 0.457 * cos(a)
      put(new T.BoxGeometry(0.011, i % 4 === 0 ? 0.062 : 0.035, 0.012), x, y, 0.116, 0, -a)
      if (i % 4 === 0) washer(x, y, 0.128, 0.023, 0.024)
    }
    washer(1.492, 0.09, 0.153, 0.118, 0.114)
    ring(1.492, 0.09, 0.207, 0.107, 0.018)
    for (const s of [-1, 1]) {
      for (const x of [0.075, 1.912]) washer(x, s * 0.991, 0.092, 0.038, 0.041)
      for (const y of [0.65, 0, -0.65]) {
        put(new T.CylinderGeometry(0.064, 0.064, 0.458, 16), 0.039, y, 0.095)
        for (const dy of [-0.166, 0.166])
          put(new T.CylinderGeometry(0.077, 0.077, 0.056, 16), 0.039, y + dy, 0.095)
      }
      put(new T.BoxGeometry(1.812, 0.024, 0.029), 0.99, s * 0.97, -0.133)
    }
    for (let i = -1; i <= 1; i++) {
      put(new T.BoxGeometry(1.47, 0.135, 0.04), 1.005, i * 0.655, -0.198)
      put(new T.CylinderGeometry(0.077, 0.077, 1.86, 16), 1.096, i * 0.655, -0.247, 0, PI / 2)
    }
  }, brasswork)
  const handwheel = fittings((put, washer, ring) => {
    washer(0, 0, 0, 0.124, 0.149)
    ring(0, 0, 0.084, 0.113, 0.024)
    for (let i = 0; i < 3; i++) {
      const a = PI + (i * 2 * PI) / 3
      for (const [dist, rTop, rBase, h] of [
        [0.272, 0.055, 0.026, 0.386],
        [0.451, 0.064, 0.065, 0.034],
        [0.181, 0.045, 0.044, 0.033],
      ]) {
        put(new T.CylinderGeometry(rTop, rBase, h, 18), dist * sin(a), dist * cos(a), 0, 0, -a)
      }
      put(new T.SphereGeometry(0.052, 14, 9), 0.468 * sin(a), 0.468 * cos(a), 0)
    }
  }, brasswork)
  const enamel = picture(384, 384, (c) => {
    c.fillStyle = '#17312e'
    c.fillRect(0, 0, 384, 384)
    c.translate(192, 192)
    c.fillStyle = c.strokeStyle = '#d9ac65'
    c.lineWidth = 7
    for (const r of [177, 144]) {
      c.beginPath()
      c.arc(0, 0, r, 0, 2 * PI)
      c.stroke()
    }
    for (let i = 0; i < 56; i++) {
      c.rotate(PI / 28)
      c.fillRect(-2.2, 151, 4.4, 16)
    }
    c.font = 'italic bold 128px Georgia'
    c.textAlign = 'center'
    c.fillText('R', -27, 24)
    c.fillText('O', 26, 64)
  })
  const insignia = new T.Mesh(
    new T.CircleGeometry(0.099, 32),
    new T.MeshStandardMaterial({ map: enamel, roughness: 0.45, metalness: 0.24 }),
  )
  insignia.position.set(0.694, 0.102, 0.307)
  function equip(door) {
    const lever = handwheel.clone()
    lever.position.set(0.694, 0.102, 0.213)
    door.add(lever, fixed.clone(), backplate.clone(), insignia.clone())
    return lever
  }

  const floor = new T.MeshStandardMaterial({ map: maps.marble, roughness: 0.32 })
  const arch = new T.TorusGeometry(1, 0.036, 7, 32, PI)
  const globe = new T.SphereGeometry(1, 16, 11)
  const medallion = new T.CircleGeometry(1, 36)
  const etch = new T.MeshStandardMaterial({
    map: enamel,
    roughness: 0.32,
    metalness: 0.4,
    emissiveMap: enamel,
    emissive: 0xffba63,
    emissiveIntensity: 0.34,
  })
  function room(part, x, z, angle) {
    const sx = sin(angle),
      sz = cos(angle)
    const mount = (g, m, u, y, f, w, h, d, c = 0xffffff, tilt = 0, spin = 0) =>
      add(g, m, x + u * sz + sx * f, y, z - u * sx + sz * f, w, h, d, c, angle, tilt, spin)
    // Narrow bronze inlays separate the chequered marble from the wall.
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 10; j++) {
        const pale = (i + j) % 2
        const tone = pale ? 0xc1bbab : 0x4a504d
        mount(
          plane,
          floor,
          (i - 4) * 0.575,
          0.209,
          -0.302 - j * 0.589,
          0.569,
          0.583,
          1,
          tone,
          -PI / 2,
          ((i + j * 3) * PI) / 2,
        )
      }
    for (let sign of [-1, 1]) {
      part(sign * 2.365, 0.213, -2.965, 0.034, 0.009, 5.43, brass, iron)
      part(sign * 2.61, 0.333, -2.966, 0.136, 0.244, 5.93, 0x1a2720, iron)
      for (const h of [0.475, 1.15, 3.39, 3.62]) {
        part(sign * 2.59, h, -2.96, 0.158, 0.041, 5.83, brass, iron)
      }
      for (let j = 0; j < 4; j++) {
        const f = -0.846 - j * 1.462
        part(sign * 2.63, 2.27, f, 0.05, 2.039, 1.33, emerald)
        for (const k of [-1, 1]) part(sign * 2.581, 2.27, f + 0.608 * k, 0.017, 2.045, 0.026, brass, iron)
        for (const h of [1.256, 3.287]) part(sign * 2.581, h, f, 0.017, 0.026, 1.24, brass, iron)
        part(sign * 2.585, 0.796, f, 0.05, 0.574, 1.264, 0x42301e)
      }
      for (const f of [-2, -4]) {
        for (const y of [2.261, 2.839]) part(sign * 2.5, y, f, 0.277, 0.058, 0.228, brass, iron)
        for (const side of [-1, 1])
          part(sign * 2.375, 2.55, f + 0.088 * side, 0.027, 0.576, 0.027, brass, iron)
      }
      for (const h of [3.674, 3.774]) {
        part(sign * 2.444, h, -3, 0.43, 0.113, 5.9, h > 3.7 ? ivory : emerald)
        part(sign * 2.216, h, -3, 0.03, 0.057, 5.87, brass, iron)
      }
      // Fluted jambs and a brass archivolt stand proud of the safe.
      const u = 1.09 * sign
      mount(pole, stone, u, 1.32, -4.282, 0.116, 2.31, 0.116, emerald)
      for (const h of [0.276, 0.424, 2.285, 2.42])
        mount(pole, iron, u, h, -4.282, 0.165, 0.086, 0.165, brass)
      for (let i = -2; i <= 2; i++)
        mount(
          pole,
          iron,
          u + 0.112 * sin(i * 0.614),
          1.36,
          -4.28 + 0.112 * cos(i * 0.614),
          0.008,
          1.79,
          0.008,
          brass,
        )
    }
    for (const f of [-0.28, -5.655]) part(0, 0.214, f, 4.76, 0.01, 0.034, brass, iron)
    for (const r of [1.043, 1.179]) mount(arch, iron, 0, 2.407, -4.282, r, r, 1, brass)
    mount(medallion, etch, 0, 2.969, -4.8, 0.329, 0.329, 1)
    for (let j = 0; j < 3; j++) {
      const f = -0.867 - 1.35 * j
      part(0, 3.779, f, 3.88, 0.085, 1.239, emerald)
      for (const k of [-1, 1]) part(0, 3.725, f + k * 0.602, 3.91, 0.042, 0.054, brass, iron)
      for (const k of [-1, 1]) part(k * 1.91, 3.725, f, 0.056, 0.042, 1.219, brass, iron)
      for (const k of [-1, 1]) {
        mount(pole, iron, k * 1.371, 3.674, f, 0.284, 0.091, 0.284, brass)
        mount(globe, glow, k * 1.371, 3.628, f, 0.209, 0.087, 0.209, 0xffe7bb)
      }
    }
  }
  return { equip, room }
}
