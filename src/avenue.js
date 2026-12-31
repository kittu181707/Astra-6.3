import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Mouldings are joined once per prototype. Each block reuses the same cast.
function casting(build) {
  const pieces = []
  build((g, x, y, z, rx = 0, ry = 0, rz = 0) => {
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
    pieces.push(g.index ? g.toNonIndexed() : g)
  })
  const result = mergeGeometries(pieces)
  pieces.forEach((g) => g.dispose())
  return result
}
export function architecture({ add, box, beam, plane, pole, stone, iron, glass, picture, rand }) {
  const tau = Math.PI * 2
  const ecru = 0xdfd2be,
    edge = 0xa69880,
    bronze = 0x92703e,
    patina = 0x557870,
    zinc = 0x424a55
  const window = casting((put) => {
    for (const s of [-1, 1]) {
      put(new T.BoxGeometry(0.096, 1, 0.076), 0.681 * s, 0.0, 0.0)
      put(new T.BoxGeometry(0.04, 1, 0.046), 0.601 * s, 0.0, 0.009)
      put(new T.BoxGeometry(0.195, 0.12, 0.14), 0.698 * s, 0.448, 0.014)
    }
    put(new T.BoxGeometry(1.65, 0.064, 0.19), 0, -0.504, 0.037)
    put(new T.BoxGeometry(1.49, 0.056, 0.118), 0, 0.494, 0.021)
    put(new T.BoxGeometry(1.582, 0.034, 0.158), 0, 0.525, 0.045)
    put(new T.BoxGeometry(0.178, 0.103, 0.19), 0, 0.502, 0.064)
  })
  const casement = casting((put) => {
    put(new T.BoxGeometry(0.042, 0.92, 0.038), 0, 0, 0)
    for (const y of [-0.18, 0.14]) put(new T.BoxGeometry(1.186, 0.013, 0.037), 0, y, 0)
  })
  const shutters = casting((put) => {
    for (const s of [-1, 1]) {
      put(new T.BoxGeometry(0.44, 0.98, 0.068), s * 0.968, 0, 0)
      for (let j = 0; j < 9; j++)
        put(new T.BoxGeometry(0.399, 0.036, 0.04), s * 0.968, j * 0.106 - 0.429, 0.048, 0.24)
    }
  })
  const lyre = casting((put) => {
    for (const x of [-0.19, 0.19]) {
      put(new T.TorusGeometry(0.211, 0.017, 4, 14).scale(0.65, 1, 1), x, 0, 0)
      put(new T.BoxGeometry(0.019, 0.65, 0.026), x * 1.83, 0, 0)
    }
    put(new T.TorusGeometry(0.076, 0.016, 4, 10), 0, 0.01, 0)
  })
  const cone = new T.ConeGeometry(1, 1, 12)
  const bead = new T.SphereGeometry(1, 12, 8)
  const roof = new T.LatheGeometry(
    [
      [0.02, 0],
      [1, 0],
      [1.045, 0.06],
      [1, 0.107],
      [0.95, 0.115],
      [0.969, 0.36],
      [0.886, 0.57],
      [0.75, 0.73],
      [0.49, 0.893],
      [0.182, 0.976],
      [0.147, 1],
    ].map((p) => new T.Vector2(...p)),
    24,
  )
  const drum = new T.CylinderGeometry(1, 1, 1, 24)
  const clock = picture(512, 512, (c) => {
    c.fillStyle = '#25332f'
    c.fillRect(0, 0, 512, 512)
    c.translate(256, 256)
    c.lineWidth = 5
    c.strokeStyle = '#c49a55'
    for (let r of [247, 226, 150, 138, 37]) {
      c.beginPath()
      c.arc(0, 0, r, 0, tau)
      c.stroke()
    }
    c.fillStyle = '#f8daa0'
    c.font = 'bold 47px Georgia'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < 60; i++) {
      c.rotate(tau / 60)
      if (i % 5 === 4)
        c.fillText(
          ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][(i - 4) / 5],
          0,
          -183,
        )
      c.fillRect(-1, -243, 3, i % 5 === 4 ? 15 : 6)
    }
    for (const [a, h] of [
      [1.08, 212],
      [-0.94, 141],
    ]) {
      c.save()
      c.rotate(a)
      c.beginPath()
      c.moveTo(0, 59)
      c.lineTo(-10, -h * 0.6)
      c.lineTo(0, -h)
      c.lineTo(10, -h * 0.6)
      c.fill()
      c.restore()
    }
  })
  const clockFace = new T.MeshStandardMaterial({
    map: clock,
    roughness: 0.48,
    metalness: 0.27,
    emissive: 0xffd68c,
    emissiveMap: clock,
    emissiveIntensity: 0.38,
  })
  const dial = new T.CircleGeometry(1, 48)
  const ring = new T.TorusGeometry(1, 0.062, 6, 36)
  const ribs = casting((put) => {
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      const path = new T.CatmullRomCurve3(
        [
          [0.969, 0.11],
          [0.984, 0.36],
          [0.902, 0.57],
          [0.765, 0.73],
          [0.504, 0.893],
          [0.15, 1],
        ].map(([r, y]) => new T.Vector3(Math.sin(a) * r, y, Math.cos(a) * r)),
      )
      put(new T.TubeGeometry(path, 11, 0.009, 4), 0, 0, 0)
    }
  })
  function clockhouse(x, z, y, r, show) {
    add(drum, stone, x, y - 0.55, z, r, 3.54, r, ecru)
    for (const [height, sz, d, col] of [
      [-1.9, 1.059, 0.148, edge],
      [-1.68, 1.08, 0.154, ecru],
      [0.73, 1.01, 0.093, edge],
      [1.07, 1.08, 0.22, ecru],
      [1.28, 1.11, 0.13, zinc],
    ]) {
      add(drum, stone, x, y + height, z, r * sz, d, r * sz, col)
    }
    for (let j = 0; j < 12; j++) {
      const a = ((j + 0.5) * tau) / 12
      add(
        pole,
        stone,
        x + Math.sin(a) * r * 0.977,
        y - 0.44,
        z + Math.cos(a) * r * 0.977,
        0.106,
        2.32,
        0.106,
        edge,
      )
    }
    const apex = y + 1.36 + r * 1.14
    add(roof, iron, x, y + 1.36, z, r, r * 1.14, r, patina)
    add(ribs, iron, x, y + 1.36, z, r, r * 1.14, r, 0x96a697)
    add(drum, iron, x, apex + 0.16, z, 0.4, 0.36, 0.4, zinc)
    add(cone, iron, x, apex + 0.79, z, 0.421, 1.02, 0.421, patina)
    add(bead, iron, x, apex + 1.42, z, 0.172, 0.172, 0.172, 0xc9a05c)
    add(pole, iron, x, apex + 1.79, z, 0.041, 1.39, 0.041, zinc)
    if (show)
      for (const a of [-Math.PI / 2, 0, Math.PI / 2, Math.PI]) {
        const px = x + Math.sin(a) * (r + 0.095),
          pz = z + Math.cos(a) * (r + 0.095)
        add(dial, clockFace, px, y - 0.45, pz, 1.026, 1.026, 1, 0xffffff, a)
        add(ring, iron, px, y - 0.45, pz, 1.053, 1.053, 1.044, bronze, a)
      }
  }
  function skyline(bx, bz, h) {
    const x = bx - Math.sign(bx) * 19.97,
      z = bz - Math.sign(bz) * 19.97
    if (bx === 32 && bz === -32) clockhouse(x, z, h + 6.9, 2.72, true)
    if (bx === -32 && bz === 32) clockhouse(x, z, h + 6.7, 2.39, false)
    if (bx === -32 && bz === -96) clockhouse(x, z, h + 7.7, 2.9, true)
    for (let i = 0; i < 10; i++) {
      const px = bx + rand() * 36 - 18,
        pz = bz + rand() * 35 - 17
      const base = 7 + h,
        height = 1.05 + rand() * 2.04
      box(px, base + height / 2, pz, 1.16, height, 0.65, rand() > 0.5 ? 0x9c6f58 : 0xbaab95)
      box(px, base + height, pz, 1.27, 0.158, 0.755, 0x745b47)
      for (let j = -1; j <= 1; j++) {
        const k = rand() * 0.35 + 0.22
        add(pole, stone, px + j * 0.37, base + height + k * 0.5, pz, 0.13, k, 0.13, 0xa26647)
        add(pole, stone, px + j * 0.37, base + height + k, pz, 0.146, 0.069, 0.146, zinc)
      }
    }
  }
  const panelColours = [0x414c52, 0x38605b, 0x485361, 0x69413c, 0x5c6157]
  const sashColours = [0x303a41, 0xe4d7c2, 0x384338, 0x735246, 0x302d25]
  function bay({ k, h, detail, face, x, z }) {
    const level = h / 4
    const close = Math.min(Math.abs(x), Math.abs(z)) < 12
    const hue = panelColours[k % 5]
    for (let floor = 0; floor < 4; floor++) {
      const y = 4.2 + (floor + 0.44) * level
      for (const [i, u] of [-3.76, -1.137, 1.36, 3.917].entries()) {
        const ht = level * 0.643
        if (!close && floor > 1) continue
        const dark = rand() < 0.27
        detail(u, 0.046, y, 1.08, ht, 1, 0xffffff, glass, plane)
        detail(u, 0.091, y, 1, ht, 1, floor === 3 ? 0xb8ab97 : ecru, stone, window)
        detail(u, 0.077, y, 1, ht, 1, dark ? 0x282728 : sashColours[k % 5], iron, casement)
        if ((k === 3 || k === 4 || floor === 1) && rand() < 0.61)
          detail(u, 0.093, y, 1, ht, 1, hue, stone, shutters)
        if (close && floor % 2 === 0)
          detail(u, 0.943, 4.84 + level * floor, 1.66, 1, 1, 0x2f2c29, iron, lyre)
        if (close && floor === 0 && i < 3) {
          detail(u + 1.25, 0.17, y - 0.22, 0.176, level - 0.36, 0.28, 0xbdb29f, stone)
          detail(u + 1.25, 0.2, y + level * 0.336, 0.292, 0.167, 0.33, ecru)
        }
      }
    }
    for (const side of [-1, 1]) {
      detail(5.36 * side, 0.147, 4.21 + h * 0.5, 0.19, h, 0.21, hue, iron)
      detail(5.36 * side, 0.197, 5.0, 0.22, 0.153, 0.19, bronze, iron)
    }
    face(0.04, 4.11 + h, 11, 0.22, 0.95, 0xc9b7a1)
    face(0.05, h + 4.35, 11, 0.093, 1.01, zinc)
    for (let i = -5; i <= 5; i++) detail(i, 0.304, h + 3.9, 0.215, 0.29, 0.34, ecru)
  }
  function blade(x, z, label, col, height) {
    const h = height / label.length
    const tex = picture(192, 192 * label.length, (c) => {
      c.fillStyle = col
      c.fillRect(0, 0, 192, label.length * 192)
      c.lineWidth = 5
      c.strokeStyle = '#dcc28b'
      c.strokeRect(10, 10, 172, label.length * 192 - 20)
      c.lineWidth = 2
      c.strokeRect(16, 16, 160, label.length * 192 - 32)
      c.font = 'bold 122px Georgia'
      c.fillStyle = '#fff2c2'
      c.textAlign = 'center'
      for (let i = 0; i < label.length; i++) c.fillText(label[i], 96, 142 + i * 192)
    })
    const paint = new T.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffd5aa,
      emissiveIntensity: 0.43,
      roughness: 0.63,
    })
    box(x, 8.5, z, h + 0.074, height + 0.084, 0.22, 0x642320, iron)
    for (const sign of [-1, 1]) {
      add(plane, paint, x, 8.5, z + sign * 0.114, h, height, 1, 0xffffff, sign < 0 ? Math.PI : 0)
      const yy = 8.5 + sign * height * 0.359
      box((x + 10 * Math.sign(x)) / 2, yy, z, 10 - Math.abs(x), 0.105, 0.114, zinc, iron)
      beam(new T.Vector3(x, yy, z), new T.Vector3(10 * Math.sign(x), yy + 0.66, z), 0.046, zinc, iron)
      for (let j = 0; j <= label.length * 4; j++)
        add(
          bead,
          iron,
          x + sign * (h / 2 + 0.015),
          8.5 + height * (j / (label.length * 4) - 0.5),
          z + 0.113,
          0.034,
          0.034,
          0.034,
          0xd8b064,
        )
    }
  }
  blade(8.59, -10.66, 'HÔTEL', '#8c231d', 6.1)
  blade(-8.69, 32.19, 'CINÉMA', '#193539', 6.19)
  return { bay, skyline, dial, clockFace, ring }
}
