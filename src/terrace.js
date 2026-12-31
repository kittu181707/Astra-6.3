import * as T from 'three'
const { sin, cos, PI } = Math
const v = (...xyz) => new T.Vector3(...xyz)

// Surface profiles for the bentwood terrace chairs, bicycle rims and pots.
export function terrace({
  scene,
  box,
  beam,
  add,
  plane,
  pole,
  iron,
  stone,
  shadow,
  glow,
  wind,
  rand,
  picture,
  streetFurniture,
  maps,
}) {
  const ink = 0x202528,
    brass = 0xbe985e,
    rattan = 0x9f663e
  const marble = 0xf2ebd9
  const ring = new T.TorusGeometry(1, 0.064, 6, 32)
  const tinyRing = new T.TorusGeometry(1, 0.034, 5, 26)
  const nut = new T.SphereGeometry(1, 12, 7)
  const petal = new T.IcosahedronGeometry(1, 0)
  const foliage = new T.MeshLambertMaterial({
    map: maps['plane-tree'],
    alphaTest: 0.29,
    side: T.DoubleSide,
  })
  const sheet = new T.PlaneGeometry(1, 1, 3, 3)
  const at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, 0.23 - 0.92 * at.getX(i) ** 2)
  sheet.computeVertexNormals()
  const basket = picture(128, 128, (c) => {
    c.fillStyle = '#e8d1a3'
    c.fillRect(0, 0, 128, 128)
    for (let j = -2; j < 18; j++)
      for (let i = -2; i < 18; i++) {
        c.fillStyle = j % 2 === 0 ? '#943629' : '#48322b'
        if ((i % 2 === 0) === (j % 2 === 0)) c.fillRect(i * 8 + 1, j * 8, 7, 8)
        c.fillStyle = '#ffffff4d'
        c.fillRect(i * 8 + 2, j * 8 + 1, 6, 2)
        c.fillStyle = '#2b20163b'
        c.fillRect(i * 8, j * 8 + 7, 8, 1)
      }
  })
  basket.wrapS = basket.wrapT = T.RepeatWrapping
  basket.repeat.set(2.5, 2.5)
  const cane = new T.MeshStandardMaterial({ map: basket, roughness: 0.61, side: T.DoubleSide })
  const back = new T.CylinderGeometry(0.276, 0.273, 0.217, 24, 1, true, -1.09, 2.18)
  for (const z of [12.8, 15.8, 18]) {
    for (const [y, r, h, color, m] of [
      [0.151, 0.236, 0.031, ink, iron],
      [0.225, 0.112, 0.081, ink, iron],
      [0.309, 0.072, 0.068, ink, iron],
      [0.541, 0.041, 0.46, ink, iron],
      [0.804, 0.073, 0.166, ink, iron],
      [0.923, 0.21, 0.057, ink, iron],
      [0.968, 0.486, 0.032, brass, iron],
      [0.994, 0.484, 0.036, marble, stone],
    ]) {
      add(pole, m, -8.4, y, z, r, h, r, color)
    }
    add(plane, shadow, -8.4, 0.141, z, 1.63, 1.46, 1, 0xffffff, 0, -PI / 2)
    for (let s of [-1, 1]) {
      const center = z + s * 0.684
      add(pole, cane, -8.39, 0.574, center, 0.219, 0.039, 0.219, 0xffffff)
      add(ring, stone, -8.39, 0.555, center, 0.226, 0.226, 0.226, rattan, 0, PI / 2)
      add(tinyRing, stone, -8.39, 0.377, center, 0.236, 0.236, 0.236, rattan, 0, PI / 2)
      add(back, cane, -8.39, 0.927, center, 1, 1, 1, 0xffffff, s < 0 ? PI : 0)
      for (let y of [0.81, 1.043])
        for (let i = 0; i < 9; i++) {
          const edge = (j) =>
            v(-8.39 + 0.28 * sin(-1.08 + j * 0.24), y, center + s * 0.28 * cos(-1.08 + j * 0.24))
          beam(edge(i), edge(i + 1), 0.024, rattan, stone)
        }
      for (let u of [-1, 1])
        for (let k of [-1, 1]) {
          beam(
            v(-8.39 + u * 0.187, 0.139, center + s * k * 0.175),
            v(-8.39 + u * 0.155, 0.558, center + s * k * 0.148),
            0.032,
            rattan,
            stone,
          )
          add(nut, iron, -8.39 + u * 0.187, 0.166, center + s * k * 0.175, 0.021, 0.031, 0.021, brass)
          if (k > 0)
            beam(
              v(-8.39 + u * 0.155, 0.542, center + s * k * 0.148),
              v(-8.39 + u * 0.245, 1.056, center + s * 0.132),
              0.031,
              rattan,
              stone,
            )
        }
      add(plane, shadow, -8.39, 0.144, center, 1.12, 1.13, 1, 0xffffff, 0, -PI / 2)
    }
  }
  const letter = picture(512, 324, (c) => {
    c.fillStyle = '#ebd9b7'
    c.fillRect(0, 0, 512, 324)
    c.strokeStyle = '#ab9579'
    c.lineWidth = 3
    for (const y of [0, 324]) {
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(251, 176)
      c.lineTo(512, y)
      c.stroke()
    }
    c.fillStyle = '#912f24'
    c.beginPath()
    c.arc(251, 176, 47, 0, 2 * PI)
    c.fill()
    c.fillStyle = '#f3c574'
    c.font = 'italic bold 53px Georgia'
    c.textAlign = 'center'
    c.fillText('M', 251, 192)
  })
  const paper = new T.MeshStandardMaterial({ map: letter })
  const tip = new T.Group()
  tip.position.set(-8.31, 1.022, 12.85)
  tip.rotation.y = 0.314
  const stock = new T.Mesh(
    new T.BoxGeometry(0.297, 0.014, 0.188),
    new T.MeshStandardMaterial({ color: 0xc2ad8a }),
  )
  const flap = new T.Mesh(new T.PlaneGeometry(0.299, 0.19), paper)
  flap.rotation.x = -PI / 2
  flap.position.y = 0.009
  stock.receiveShadow = flap.receiveShadow = true
  tip.add(stock, flap)
  scene.add(tip)
  const newspaper = picture(768, 482, (c) => {
    c.fillStyle = '#ddcfad'
    c.fillRect(0, 0, 768, 482)
    c.fillStyle = '#383830'
    c.textAlign = 'center'
    c.font = 'italic bold 59px Georgia'
    c.fillText('Le Matin', 191, 73)
    c.fillText('Paris', 571, 73)
    c.fillRect(22, 85, 724, 4)
    c.font = 'bold 22px Georgia'
    c.fillText('UN MYSTÈRE AU MUSÉE', 191, 122)
    c.fillText('LA NUIT DES ARTS', 571, 122)
    for (let j = 0; j < 6; j++) {
      for (let i = 0; i < 44; i++) {
        const x = 22 + j * 124,
          y = 141 + 7 * i
        if (i < 20 && (j === 1 || j === 2)) continue
        c.fillStyle = i % 13 === 0 ? '#433c2f' : '#807967'
        c.fillRect(x, y, i % 7 === 5 ? 76 : 108, 3)
      }
    }
    c.fillStyle = '#665f52'
    c.fillRect(146, 139, 232, 127)
    c.fillStyle = '#b5aa8d'
    c.beginPath()
    c.moveTo(168, 202)
    c.lineTo(258, 154)
    c.lineTo(350, 202)
    c.fill()
    for (let i = 0; i < 6; i++) c.fillRect(184 + i * 29, 207, 12, 48)
    c.fillStyle = '#716f60'
    c.fillRect(382, 0, 3, 482)
  })
  const news = new T.MeshLambertMaterial({ map: newspaper, side: T.DoubleSide })
  const pages = new T.PlaneGeometry(0.525, 0.346, 10, 1)
  for (let i = 0; i < pages.attributes.position.count; i++)
    pages.attributes.position.setZ(i, -0.053 * Math.abs(Math.sin(pages.attributes.position.getX(i) * 6.8)))
  pages.computeVertexNormals()
  add(pages, news, -8.39, 1.114, 18.323, 1, 1, 1, 0xffffff, PI, 0.326)
  const chalk = picture(384, 512, (c) => {
    c.fillStyle = '#1a2828'
    c.fillRect(0, 0, 384, 512)
    c.strokeStyle = '#cdbd91'
    c.lineWidth = 2
    c.strokeRect(15, 15, 354, 482)
    c.textAlign = 'center'
    c.fillStyle = '#efdaa7'
    c.font = 'italic 52px Georgia'
    c.fillText('Le Marais', 192, 89)
    c.fillRect(96, 112, 192, 2)
    c.fillStyle = '#fff9df'
    for (const [text, y] of [
      ['MENU DU JOUR', 164],
      ['Café crème    4 €', 231],
      ['Croissant    3 €', 283],
      ['Tarte tatin    7 €', 335],
      ['—   ✦   —', 397],
      ['BON APPÉTIT', 451],
    ]) {
      c.font = y === 164 || y === 451 ? 'bold 28px Georgia' : 'italic 36px Georgia'
      c.fillText(text, 192, y)
    }
  })
  const board = new T.MeshStandardMaterial({ map: chalk, roughness: 0.87 })
  for (const s of [-1, 1]) {
    const angle = s > 0 ? 0.59 : PI + 0.59
    box(-7.97, 0.754, 19.61, 0.603, 0.794, 0.071, 0x935333, stone, angle)
    add(
      plane,
      board,
      -7.97 + 0.041 * sin(angle),
      0.754,
      19.61 + 0.041 * cos(angle),
      0.54,
      0.72,
      1,
      0xffffff,
      angle,
    )
    for (let k of [-1, 1])
      beam(
        v(-7.97 + 0.22 * s + 0.09 * k, 0.143, 19.61 - 0.15 * s + 0.147 * k),
        v(-7.97 + 0.22 * s, 1.124, 19.61 - 0.15 * s),
        0.045,
        rattan,
        stone,
      )
  }
  streetFurniture.push({ x: -7.97, z: 19.61 })
  // Scalloped canvas valance and ribs above the red café.
  for (let j = 0; j < 39; j++) {
    const z = 10.299 + j * 0.274
    add(nut, stone, -8.266, 2.976, z, 0.029, 0.112, 0.146, 0x781f25)
    if (j % 3 === 0) beam(v(-9.99, 3.766, z), v(-8.265, 3.193, z), 0.037, brass)
  }
  function flowers(x, y, z, size, count, colour) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996,
        dist = Math.sqrt((i + 0.5) / count) * size
      const xx = x + sin(a) * dist,
        zz = z + cos(a) * dist,
        yy = y + size * (1.46 - (dist / size) * 0.45 + rand() * 0.24)
      const r = size * (0.17 + rand() * 0.11)
      add(petal, stone, xx, yy, zz, r, r * 0.92, r, colour, a, rand() * PI)
      add(petal, stone, xx, yy + r * 0.62, zz, r * 0.72, r * 0.46, r * 0.72, i % 3 ? colour : 0xffdfac, a)
      if (i % 3 === 1) beam(v(x, y, z), v(xx, yy, zz), 0.009, 0x53633b, stone)
    }
    for (let i = 0; i < 9; i++) {
      add(
        sheet,
        foliage,
        x,
        y + 0.82 * size,
        z,
        size * 2.94,
        size * 2.95,
        size * 1.38,
        0x95c578,
        i * 2.39,
        rand() - 0.58,
        rand() * 1.1 - 0.55,
      )
    }
  }
  for (let z of [11.42, 19.62]) {
    for (let j = 0; j < 5; j++) {
      add(sheet, foliage, -8.6, 0.947, z, 0.91, 1.32, 0.56, 0x78a358, j * PI * 0.4, rand() * 0.4)
    }
    flowers(-8.6, 0.985, z, 0.32, 25, 0xc63f4b)
  }
  const pot = new T.CylinderGeometry(1, 0.7, 1, 14)
  const bunches = [0xf1d9c3, 0xffbc4a, 0x96233d, 0xcd4635, 0xe49caa, 0xcdb5eb]
  for (const [x, z] of [
    [8.96, 18.43],
    [-9.1, -42.48],
    [9.01, -22.54],
  ]) {
    const side = Math.sign(x)
    box(x, 0.392, z, 0.89, 0.515, 2.49, 0x364a38)
    for (let j = 0; j < 4; j++) box(x, 0.236 + j * 0.129, z, 0.944, 0.1, 2.52, 0x907054)
    for (let k of [-1, 1]) box(x, 0.403, z + k * 1.19, 0.966, 0.522, 0.054, 0x525a50, iron)
    for (let j = 0; j < 3; j++) streetFurniture.push({ x, z: z + (j - 1) * 0.877 })
    add(plane, shadow, x, 0.147, z, 2.13, 4.65, 1, 0xffffff, 0, -PI / 2)
    for (let j = 0; j < 5; j++) {
      for (let k of [-1, 1]) {
        const xx = x + side * k * 0.221,
          zz = z + j * 0.477 - 0.957
        const h = k < 0 ? 0.31 : 0.578
        add(pot, iron, xx, 0.661 + h * 0.5, zz, 0.192, h, 0.192, j % 3 ? 0x8e928e : 0xac5e3b)
        add(tinyRing, iron, xx, 0.656 + h, zz, 0.196, 0.196, 0.21, 0xc1b69d, 0, PI / 2)
        flowers(xx, 0.645 + h, zz, 0.232, 19, bunches[(j + (k + 1) * 2) % 6])
      }
    }
  }
  // Parked bicycles with separate spokes, chain rings and swept handlebars.
  for (const [x, z, frame] of [
    [-6.39, 25.45, 0x8b2624],
    [6.41, 15.31, 0x486a5b],
    [-6.33, -18.69, 0x213d5f],
    [6.34, -31.65, 0x312329],
  ]) {
    const pt = (y, u, r = 0) => v(x + r, y + 0.137, z + u)
    for (const k of [-1, 1]) {
      const zz = z + k * 0.53
      streetFurniture.push({ x, z: zz })
      add(ring, stone, x, 0.484, zz, 0.334, 0.334, 0.416, 0x1d1d1a, PI * 0.5, 0)
      add(tinyRing, iron, x, 0.484, zz, 0.308, 0.308, 0.343, 0xb3bdb4, PI * 0.5)
      for (let j = 0; j < 12; j++) {
        let a = (j * PI) / 12
        beam(
          pt(0.347 + 0.308 * cos(a), 0.53 * k + 0.308 * sin(a)),
          pt(0.347 - 0.308 * cos(a), 0.53 * k - 0.308 * sin(a)),
          0.004,
          0x736d63,
        )
      }
      add(pole, iron, x, 0.484, zz, 0.047, 0.146, 0.047, 0x84807a, 0, 0, PI * 0.5)
      add(nut, stone, x + 0.14 * k, 1.118, z + 0.483, 0.091, 0.022, 0.028, 0x493328)
    }
    const draw = (y, z, a, b, w, c = frame) => beam(pt(y, z), pt(a, b), w, c)
    draw(0.35, -0.53, 0.284, -0.076, 0.03)
    draw(0.35, -0.53, 0.826, -0.19, 0.031)
    draw(0.293, -0.076, 0.91, -0.208, 0.041)
    draw(0.828, -0.19, 0.794, 0.362, 0.039)
    draw(0.308, -0.075, 0.721, 0.388, 0.042)
    for (let k of [-1, 1]) beam(pt(0.348, 0.53, 0.052 * k), pt(0.948, 0.345), 0.029, frame)
    draw(0.933, 0.34, 0.977, 0.482, 0.029, brass)
    beam(pt(0.978, 0.48, 0.213), pt(0.978, 0.48, -0.213), 0.024, brass)
    add(nut, stone, x, 1.058, z - 0.225, 0.093, 0.038, 0.144, 0x4c3424)
    add(ring, iron, x + 0.059, 0.428, z - 0.069, 0.103, 0.103, 0.1, 0x494038, PI / 2)
    beam(pt(0.284, -0.064, 0.071), pt(0.14, 0.045, 0.071), 0.02, 0xc3b08a)
    box(x + 0.111, 0.28, z + 0.045, 0.11, 0.021, 0.054, ink, iron)
    add(plane, shadow, x, 0.143, z, 0.783, 2.67, 1, 0xffffff, 0, -PI / 2)
  }
  strands({ wind, add, beam, iron, glow, nut, rand })
  return tip
}

export function pennantMaterial(wind) {
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide })
  m.onBeforeCompile = (s) => {
    s.uniforms.seconds = wind
    s.vertexShader =
      'uniform float seconds;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     float flutter=sin(2.37*seconds+instanceMatrix[3].x*1.2+uv.y*4.);
     transformed.z+=uv.y*(.27+.184*flutter);
     transformed.y+=uv.y*.071*flutter;
   `,
      )
  }
  return m
}
function strands({ wind, add, beam, iron, glow, nut, rand }) {
  const flags = new T.BufferGeometry()
  flags.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.3, -0.46, 0.01, 0.3, -0.46, 0.01, 0, -1, 0], 3),
  )
  flags.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 0.46, 1, 0.46, 0.5, 1], 2))
  flags.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3])
  flags.computeVertexNormals()
  const linen = pennantMaterial(wind)
  for (const [depth, rise, skew, sag] of [
    [12.9, 6.87, -2.39, 1.65],
    [6.42, 7.33, 4.41, 1.78],
    [-12.5, 7.1, -3.73, 1.77],
    [-18.26, 8.12, 2.28, 2.07],
    [43.9, 7.16, -4.96, 1.88],
  ]) {
    const count = 36
    function pos(i) {
      const t = i / count
      return v((t - 0.5) * 19.96, rise - sag * 4 * t * (1 - t) + 0.38 * t, depth + (t - 0.5) * skew)
    }
    for (let i = 0; i < count; i++) {
      const p = pos(i),
        q = pos(i + 1),
        mid = p.clone().lerp(q, 0.5)
      beam(p, q, 0.016, 0x3d3833, iron)
      if (i % 3 === 0) {
        add(nut, glow, mid.x, mid.y - 0.092, mid.z, 0.051, 0.063, 0.051, 0xffe1a6)
        beam(mid, v(mid.x, mid.y - 0.06, mid.z), 0.037, 0x292623, iron)
      } else {
        add(
          flags,
          linen,
          mid.x,
          mid.y,
          mid.z,
          0.4,
          0.55 + rand() * 0.084,
          0.76,
          [0x99333a, 0xe5ce9e, 0x2c495f, 0xc39152, 0x466150][i % 5],
          -Math.atan2(skew, 19.96),
          rand() * 0.21,
          Math.atan2(q.y - p.y, q.x - p.x),
        )
      }
    }
  }
}
