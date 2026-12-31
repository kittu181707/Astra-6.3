import * as T from 'three'
import { shops } from './rules.js'
const { sin, cos, PI } = Math
const v = (x, y, z) => new T.Vector3(x, y, z)
const bronze = 0xc49650,
  ox = 0x31504c,
  sable = 0x172526,
  cream = 0xe3cfaa

export function tapestryMaterial(map, wind) {
  const cloth = new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.78 })
  cloth.onBeforeCompile = (s) => {
    s.uniforms.wind = wind
    s.vertexShader =
      'uniform float wind;\n' +
      s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
    #include <beginnormal_vertex>
    float freeEdge=1.-uv.y;
    float wave=2.3*wind+instanceMatrix[3].z+freeEdge*5.7+uv.x*1.8;
    float ribs=uv.x*18.85+sin(wave)*freeEdge*.7;
    objectNormal=normalize(vec3(-.46*cos(ribs)-.13*cos(wave)*freeEdge,.21*freeEdge*cos(wave),1.));`,
        )
        .replace(
          '#include <begin_vertex>',
          `
    #include <begin_vertex>
    transformed.z+=.031*sin(ribs)+freeEdge*freeEdge*(.15*sin(wave)+.109);
    transformed.y+=freeEdge*.016*sin(ribs+wave);
    transformed.x+=.039*sin(wave*1.5)*freeEdge;`,
        )
  }
  return cloth
}
function heraldry(g) {
  // Fine gold stitching, opposing palms and the four points of the house mark.
  g.scale(1, 1)
  const grad = g.createLinearGradient(0, 0, 0, 768)
  grad.addColorStop(0, '#6d1731')
  grad.addColorStop(0.37, '#94203a')
  grad.addColorStop(1, '#500d29')
  g.fillStyle = grad
  g.fillRect(0, 0, 384, 768)
  for (let i = 0; i < 768; i += 2) {
    g.fillStyle = i % 6 ? '#19091820' : '#ffe3a60c'
    g.fillRect(0, i, 384, 1)
  }
  g.translate(192, 0)
  g.strokeStyle = g.fillStyle = '#e9be6e'
  for (const k of [155, 166, 171]) {
    g.lineWidth = k === 166 ? 8 : 2
    g.beginPath()
    g.moveTo(-k, 3)
    g.lineTo(-k, 691 + k * 0.03)
    g.lineTo(0, 719 + k * 0.08)
    g.lineTo(k, 691 + k * 0.03)
    g.lineTo(k, 3)
    g.stroke()
  }
  for (const sign of [-1, 1]) {
    g.save()
    g.scale(sign, 1)
    g.lineWidth = 4
    g.beginPath()
    g.moveTo(-14, 508)
    g.quadraticCurveTo(118, 445, 123, 273)
    g.stroke()
    for (let i = 0; i < 10; i++) {
      const t = i / 10,
        x = (1 - t) ** 2 * -14 + 2 * (1 - t) * t * 118 + t * t * 123,
        y = (1 - t) ** 2 * 508 + 2 * (1 - t) * t * 445 + t * t * 273
      g.save()
      g.translate(x, y)
      g.rotate(0.93 - t * 0.97)
      for (const k of [-1, 1]) {
        g.save()
        g.rotate(0.39 * k)
        g.beginPath()
        g.moveTo(0, -4)
        g.quadraticCurveTo(14, -21, 0, -57)
        g.quadraticCurveTo(-14, -21, 0, -4)
        g.fill()
        g.restore()
      }
      g.restore()
    }
    g.restore()
  }
  g.save()
  g.translate(0, 282)
  for (let i = 0; i < 8; i++) {
    g.beginPath()
    g.moveTo(-13, -20)
    g.lineTo(0, i % 2 ? -68 : -111)
    g.lineTo(13, -20)
    g.lineTo(0, -32)
    g.fill()
    g.rotate(PI / 4)
  }
  g.beginPath()
  g.arc(0, 0, 17, 0, PI * 2)
  g.fill()
  g.restore()
  g.font = 'italic 118px Georgia'
  g.textAlign = 'center'
  g.fillText('R', 0, 636)
  g.font = 'bold 27px Georgia'
  g.fillText('M D C C C', 0, 90)
}
export function passage({
  add,
  box,
  beam,
  pole,
  plane,
  iron,
  stone,
  glass,
  glow,
  streetFurniture,
  avenue,
  shadow,
  wind,
  rand,
  planterLeaf,
  blossoms,
  picture,
}) {
  const textile = tapestryMaterial(picture(384, 768, heraldry), wind)
  const silk = new T.PlaneGeometry(1, 1, 18, 19)
  const pos = silk.attributes.position
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, pos.getY(i) + 0.097 * Math.abs(pos.getX(i)) * (0.5 - pos.getY(i)))
  const { dial, clockFace, ring } = avenue
  const round = new T.CylinderGeometry(1, 1, 1, 36)
  const knob = new T.IcosahedronGeometry(1, 1)
  const finial = (x, y, z, r) => add(knob, iron, x, y, z, r, r * 1.21, r, bronze)
  function clock(x, y, z, r, a) {
    add(round, iron, x, y, z, r * 1.08, r * 0.34, r * 1.08, sable, a, PI / 2)
    for (const b of [a, a + PI]) {
      const xx = x + 0.178 * r * sin(b),
        zz = z + 0.178 * r * cos(b)
      add(dial, clockFace, xx, y, zz, r, r, 1, 0xffffff, b)
      add(ring, iron, xx, y, zz, r, r, r, bronze, b)
    }
    finial(x, y - r * 1.09, z, 0.121 * r)
  }
  function ivy(x, y, z, span, count, depth) {
    for (let j = 0; j < count; j++) {
      const offset = (rand() - 0.5) * span
      const n = 2 + Math.floor(rand() * depth)
      const drift = rand() * 0.069 - 0.035
      for (let i = 0; i < n; i++) {
        const xx = x + rand() * 0.118 - 0.059,
          yy = y - i * 0.109 + rand() * 0.088,
          zz = z + offset + drift * i
        const size = (0.34 + rand() * 0.34) * (1 - (i / n) * 0.49)
        add(
          plane,
          planterLeaf,
          xx,
          yy,
          zz,
          size,
          size,
          1,
          i % 4 ? 0x708748 : 0x938d4a,
          (-Math.sign(x) * PI) / 2 + rand() - 0.5,
          0.12,
          rand() * 5,
        )
        if (rand() < 0.32) {
          const col = [0x9c1236, 0xf2ab84, 0xf04e52, 0xf4ded2][j % 4]
          for (let k = 0; k < 3; k++)
            add(
              blossoms,
              stone,
              xx - Math.sign(x) * 0.116,
              yy + 0.045 * (rand() - 0.5),
              zz + 0.09 * (rand() - 0.5),
              0.042,
              0.036,
              0.038,
              col,
            )
        }
      }
    }
  }
  // Each jeweller has its own enamel, canopy and cast-stone entrance.
  for (const [index, shop] of shops.entries()) {
    const s = Math.sign(shop.x),
      z = shop.z,
      face = (-s * PI) / 2
    const color = [0x1d3933, 0x552329, 0x1e364f, 0x493522][index]
    for (const side of [-1, 1]) {
      const u = z + side * 4.02
      box(s * 9.787, 1.756, u, 0.108, 2.91, 2.469, color, iron)
      box(s * 9.694, 1.873, u, 0.058, 2.466, 2.028, 0x142328, iron)
      for (let j = -1; j < 2; j++) {
        box(s * 9.632, 1.886, u + j * 0.63, 0.055, 2.351, 0.023, bronze, iron)
        box(s * 9.539, 1.408, u + j * 0.64, 0.192, 0.083, 0.574, bronze, iron)
        const a = 1.481 + 0.05 * (j + 1)
        add(pole, stone, s * 9.561, a, u + j * 0.64, 0.186, (a - 1.45) * 2, 0.186, 0x352026)
        add(knob, iron, s * 9.54, 2 * a - 1.36, u + j * 0.64, 0.108, 0.106, 0.108, j ? bronze : 0xdac6a4)
      }
      for (let h of [0.66, 2.53, 3.06]) box(s * 9.592, h, u, 0.072, 0.038, 2.146, bronze, iron)
      for (let k of [-1, 1]) box(s * 9.592, 1.863, u + k * 1.052, 0.078, 2.411, 0.068, bronze, iron)
      add(plane, glass, s * 9.369, 1.852, u, 2.07, 2.43, 1, 0xffffff, face)
      box(s * 9.555, 2.982, u, 0.06, 0.047, 1.83, 0xffcb7a, glow)
      const zz = z + side * 2.83
      streetFurniture.push({ x: s * 9.489, z: zz })
      for (let n = 0; n < 9; n++) {
        box(s * 9.56, 0.322 + n * 0.346, zz, 0.598, 0.34, 0.443, n % 3 ? cream : 0xc4ab8a, stone)
      }
      for (const h of [0.247, 0.501, 2.94, 3.16])
        box(s * 9.537, h, zz, 0.731, 0.095, 0.621, 0xe3d2ac, stone)
      box(s * 9.231, 1.756, zz, 0.071, 2.26, 0.31, color, iron)
      for (const k of [-1, 0, 1]) box(s * 9.182, 1.756, zz + k * 0.096, 0.034, 2.21, 0.019, bronze, iron)
      // A hanging standard hangs clear of pedestrians.
      const poleZ = z + side * 3.62
      box(s * 8.56, 6.384, poleZ, 2.83, 0.069, 0.069, bronze, iron)
      finial(s * 7.11, 6.384, poleZ, 0.099)
      beam(v(s * 7.96, 6.38, poleZ), v(s * 9.96, 7.3, poleZ), 0.048, sable)
      add(silk, textile, s * 7.987, 4.817, poleZ, 1.393, 3.15, 1, 0xffffff)
      ivy(s * 8.867, 4.418, zz, 1.35, 10, 10)
    }
    for (const [h, w, d, col] of [
      [3.213, 0.075, 1.18, bronze],
      [4.03, 0.08, 1.28, bronze],
      [4.13, 0.093, 1.5, cream],
    ]) {
      box(s * (10 - d / 2), h, z, d, w, 10.62, col, iron)
    }
    for (let i = -12; i <= 12; i++) {
      const zz = z + 0.404 * i
      box(8.979 * s, 3.158, zz, 0.054, 0.044, 0.197, color, iron)
      add(knob, glow, 8.941 * s, 3.155, zz, 0.046, 0.05, 0.046, 0xffcf7a)
    }
    // A projecting two-sided watch sign visible from the centre of the road.
    const at = z + s * 1.944
    box(8.769 * s, 4.365, at, 2.41, 0.085, 0.084, sable, iron)
    beam(v(s * 9.87, 4.98, at), v(s * 7.786, 4.37, at), 0.05, bronze)
    finial(7.524 * s, 4.365, at, 0.088)
    add(pole, iron, s * 7.98, 4.17, at, 0.043, 0.42, 0.043, bronze)
    clock(7.98 * s, 3.559, at, 0.56, 0)
  }
  // The eastern boulevard is covered by an iron-and-glass barrel vault.
  // Cross-braces are real geometry, casting a lattice on the paving below.
  const ribs = 22,
    base = 5.72
  const profile = (x, i, drop = 0) =>
    v(x, base + 4.482 * sin((i * PI) / ribs) - drop, -8.682 * cos((i * PI) / ribs))
  const roof = glass.clone()
  roof.side = T.DoubleSide
  roof.opacity = 0.28
  roof.roughness = 0.183
  for (let j = 0; j <= 8; j++) {
    const x = 12 + j * 5,
      major = j === 0 || j === 8
    for (let i = 0; i < ribs; i++) {
      const a = profile(x, i),
        b = profile(x, i + 1)
      beam(a, b, major ? 0.257 : 0.144, ox)
      beam(profile(x, i, 0.441), profile(x, i + 1, 0.441), major ? 0.143 : 0.086, major ? bronze : ox)
      beam(profile(x, i, j % 2 ? 0.44 : 0), profile(x, i + 1, j % 2 ? 0 : 0.44), 0.061, ox)
      if (!j) {
        const tilt = Math.atan2(b.y - a.y, b.z - a.z)
        add(
          plane,
          roof,
          32,
          (a.y + b.y) / 2,
          (a.z + b.z) / 2,
          40,
          a.distanceTo(b),
          1,
          0xedf6ea,
          0,
          PI / 2 - tilt,
        )
        box(32, a.y, a.z, 40, 0.061, 0.058, ox, iron)
      }
    }
    for (const sign of [-1, 1]) {
      const z = sign * 8.68
      streetFurniture.push({ x, z, radius: 0.33 })
      add(plane, shadow, x, 0.143, z, 2.6, 2.5, 1, 0xffffff, 0, -PI / 2)
      box(x, 0.46, z, 0.765, 0.67, 0.765, 0xa9987a)
      add(pole, iron, x, 3.15, z, 0.214, 4.75, 0.214, ox)
      for (const [y, r, h] of [
        [0.81, 0.43, 0.168],
        [0.96, 0.302, 0.167],
        [1.102, 0.262, 0.07],
        [4.36, 0.25, 0.094],
        [4.63, 0.31, 0.277],
        [4.88, 0.381, 0.146],
        [5.15, 0.423, 0.158],
      ]) {
        add(pole, iron, x, y, z, r, h, r, y < 1 || y > 4.7 ? ox : bronze)
      }
      for (const side of [-1, 1]) {
        if (j + side >= 0 && j + side <= 8) beam(v(x, 3.91, z), v(x + side * 1.371, 5.21, z), 0.132, ox)
      }
      beam(v(x, 4.067, z), v(x, 6.877, z * 0.846), 0.153, ox)
      if (major) {
        for (let i = 0; i < 6; i++) {
          const arch = profile(x, sign === 1 ? ribs - i - 2 : i + 2)
          const lower = arch.clone()
          lower.y = 5.346
          beam(arch, lower, 0.064, bronze)
          const r = 0.154 + i * 0.051
          add(ring, iron, x, 5.45 + r, arch.z, r, r, r * 1.2, bronze, PI / 2)
        }
      }
    }
    if (major) {
      box(x, 5.34, 0, 0.224, 0.216, 17.6, ox, iron)
      for (const z of [-1.38, 1.38]) box(x, 7.566, z, 0.207, 4.364, 0.091, bronze, iron)
      clock(x, 7.431, 0, 1.62, PI / 2)
      for (const k of [-1, 1]) {
        beam(v(x, 5.36, k * 1.38), profile(x, k < 0 ? 5 : 17), 0.109, ox)
        beam(v(x, 8.781, k * 1.38), v(x, 5.38, k * 7.865), 0.112, ox)
      }
    } else if (j % 2 === 1) {
      add(pole, iron, x, 8.154, 0, 0.029, 3.21, 0.029, bronze)
      add(knob, glow, x, 6.453, 0, 0.301, 0.362, 0.301)
      for (const h of [6.16, 6.748]) add(pole, iron, x, h, 0, 0.239, 0.142, 0.239, ox)
    }
  }
  for (const sign of [-1, 1]) {
    box(32, 5.376, sign * 8.68, 40.4, 0.38, 0.513, ox, iron)
    for (const h of [5.207, 5.569]) box(32, h, sign * 8.68, 40.4, 0.061, 0.547, bronze, iron)
  }
  return roof
}
