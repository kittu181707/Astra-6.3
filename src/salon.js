import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A private room sharing the existing WebGL context and the actual inventory meshes.
// Nothing in the salon is part of the street's shadow or reflection passes.
function interior(maps, picture, shadow, radial) {
  const room = new T.Group()
  const wall = new T.MeshStandardMaterial({ color: 0x3e3129, roughness: 0.8 })
  const trim = new T.MeshStandardMaterial({ color: 0xd79e4c, roughness: 0.33, metalness: 0.75 })
  const wood = new T.MeshStandardMaterial({ color: 0x361f1b, roughness: 0.42, map: maps.patina })
  const joinery = new T.MeshStandardMaterial({ color: 0x172529, roughness: 0.41, metalness: 0.33 })
  const ivory = new T.MeshStandardMaterial({ color: 0xebcea0, roughness: 0.73 })
  const lamp = new T.MeshBasicMaterial({ color: 0xffd38b })
  const glass = new T.MeshBasicMaterial({
    color: 0xc8e7ff,
    transparent: true,
    opacity: 0.069,
    depthWrite: false,
  })
  const stone = new T.MeshStandardMaterial({
    color: 0x343539,
    map: maps.marble,
    roughness: 0.28,
    metalness: 0.19,
  })
  const floor = new T.MeshStandardMaterial({ color: 0x756353, map: maps.marble, roughness: 0.38 })
  const tint = new T.MeshBasicMaterial({
    map: radial,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    color: 0xffaf52,
    opacity: 0.37,
  })
  const addGlow = (x, y, z, size) => {
    const halo = new T.Mesh(new T.PlaneGeometry(size, size), tint)
    halo.position.set(x, y, z)
    room.add(halo)
  }
  const dusk = picture(32, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h)
    for (const [a, b] of [
      [0, '#142238'],
      [0.38, '#536282'],
      [0.57, '#ba8481'],
      [0.69, '#f7be8f'],
      [1, '#d9a889'],
    ])
      sky.addColorStop(a, b)
    g.fillStyle = sky
    g.fillRect(0, 0, w, h)
  })
  const pieces = new Map()
  function place(mat, g, x, y, z, rx = 0, ry = 0, rz = 0) {
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
    if (!pieces.has(mat)) pieces.set(mat, [])
    pieces.get(mat).push(g.index ? g.toNonIndexed() : g)
  }
  function box(m, x, y, z, w, h, d, rz = 0) {
    place(m, new T.BoxGeometry(w, h, d), x, y, z, 0, 0, rz)
  }
  function stump(m, y, r, h) {
    place(m, new T.CylinderGeometry(r, r, h, 64), 0, y, 0)
  }
  const panes = new T.MeshBasicMaterial({ map: dusk, fog: false })
  place(panes, new T.PlaneGeometry(65, 24), 0, 5.2, -21)
  // Sculpted roofline in successive tonal planes behind tall glazed doors.
  for (let i = 0; i < 3; i++) {
    const tile = new T.MeshBasicMaterial({ color: [0x726477, 0x3d3a50, 0x1e2937][i] })
    for (let j = -12; j <= 12; j++) {
      const x = j * 1.373 + 0.31 * i,
        z = -17 + i * 3.5
      const peak = 0.475 + Math.sin(4.82 * j + 2 * i) * 0.411 - i * 0.241
      box(tile, x, peak - 2.26, z, 1.44, 4.52, 1.3)
      place(tile, new T.CylinderGeometry(0.69, 1, 0.6, 4).rotateY(Math.PI / 4), x, peak + 0.29, z)
      box(tile, x + 0.26, peak + 0.591, z, 0.18, 0.82, 0.29)
      for (let k = 0; k < 3; k++)
        if ((k + j + 2 * i) % 3 !== 0)
          box(lamp, x + 0.435 * (k - 1), peak - 0.43, z + 0.657, 0.146, 0.259, 0.025)
    }
  }
  const silhouette = new T.MeshBasicMaterial({ color: 0x323342 })
  for (const s of [-1, 1]) {
    const section = [
      [0, 1.086],
      [1.1, 0.616],
      [2.19, 0.351],
      [3.41, 0.157],
      [4.96, 0.063],
    ]
    for (let i = 1; i < section.length; i++) {
      const [y, r] = section[i - 1],
        [h, k] = section[i]
      box(
        silhouette,
        3.49 + (s * (r + k)) / 2,
        (y + h) / 2,
        -14.72,
        0.051 + r * 0.182,
        Math.hypot(h - y, k - r),
        0.08,
        s * Math.atan2(r - k, h - y),
      )
    }
  }
  for (const [y, w] of [
    [1.05, 1.57],
    [2.16, 0.98],
    [4.91, 0.31],
    [5.07, 0.213],
  ])
    box(silhouette, 3.49, y, -14.69, w, 0.107, 0.1)
  box(silhouette, 3.49, 5.232, -14.7, 0.042, 0.39, 0.08)
  box(wall, 0, 0.347, -2.49, 15, 0.706, 0.266)
  box(wall, 0, 4.9, -2.49, 15, 2.3, 0.266)
  for (const x of [-5.85, -3.51, -1.17, 1.17, 3.51, 5.85]) {
    box(wall, x, 2.26, -2.49, 0.572, 3.42, 0.26)
    box(wood, x, 2.28, -2.292, 0.443, 3.35, 0.14)
    for (const d of [-1, 1]) box(trim, x + 0.143 * d, 2.26, -2.205, 0.016, 3.23, 0.017)
    for (const h of [0.16, 0.58, 3.8, 3.93]) box(trim, x, h, -2.231, 0.623, 0.054, 0.21)
    if (Math.abs(x) > 4) continue
    box(joinery, x, 2.18, -2.087, 0.161, 0.361, 0.252)
    place(lamp, new T.SphereGeometry(0.103, 14, 11), x, 2.449, -1.994)
    place(trim, new T.CylinderGeometry(0.144, 0.22, 0.259, 16, 1, true), x, 2.566, -1.994)
    addGlow(x, 2.453, -1.773, 1.32)
  }
  for (const x of [-4.68, -2.34, 0, 2.34, 4.68]) {
    box(glass, x, 2.177, -2.477, 1.777, 3.121, 0.04)
    for (const dx of [-0.85, -0.412, 0, 0.412, 0.85]) box(joinery, x + dx, 2.16, -2.387, 0.044, 3.23, 0.092)
    for (const y of [0.73, 1.49, 2.26, 2.976, 3.714]) box(joinery, x, y, -2.393, 1.74, 0.049, 0.096)
    place(trim, new T.TorusGeometry(0.809, 0.026, 6, 32, Math.PI), x, 2.921, -2.309)
    for (let j = -2; j <= 2; j++)
      box(
        trim,
        x + 0.391 * Math.sin(j * 0.521),
        2.94 + 0.391 * Math.cos(j * 0.521),
        -2.31,
        0.018,
        0.806,
        0.026,
        -j * 0.521,
      )
    for (const direction of [-1, 1]) {
      const xx = x + 0.934 * direction
      for (let j = 0; j < 5; j++) box(wood, xx + direction * (j * 0.053), 2.215, -2.311, 0.072, 3.112, 0.13)
    }
  }
  for (const [y, d, h, m] of [
    [0.488, 0.26, 0.123, wood],
    [0.58, 0.29, 0.061, trim],
    [0.633, 0.29, 0.048, ivory],
    [3.86, 0.383, 0.104, ivory],
    [4, 0.517, 0.186, wood],
    [4.15, 0.565, 0.084, trim],
  ])
    box(m, 0, y, -2.334, 15, h, d)
  for (let x = -7; x <= 7; x++)
    for (let z = -3; z <= 5; z++) box((x + z) % 2 ? floor : stone, x, -0.057, z, 0.997, 0.11, 0.997)
  for (const [y, r, h, m] of [
    [0.075, 1.391, 0.139, joinery],
    [0.14, 1.378, 0.025, trim],
    [0.17, 1.34, 0.038, stone],
    [0.192, 1.171, 0.006, trim],
    [0.198, 1.156, 0.006, stone],
  ])
    stump(m, y, r, h)
  for (const [material, parts] of pieces) {
    room.add(new T.Mesh(mergeGeometries(parts), material))
    for (const p of parts) p.dispose()
  }
  const under = new T.Mesh(new T.PlaneGeometry(), shadow)
  under.rotation.x = -Math.PI / 2
  under.position.y = 0.207
  room.add(under)
  const plinth = new T.Group()
  for (const [y, r, h, material] of [
    [0.244, 0.506, 0.087, trim],
    [0.547, 0.477, 0.562, stone],
    [0.828, 0.497, 0.042, trim],
    [0.871, 0.516, 0.062, wood],
    [0.904, 0.478, 0.012, trim],
    [0.913, 0.467, 0.008, joinery],
  ]) {
    const mesh = new T.Mesh(new T.CylinderGeometry(r, r, h, 48), material)
    mesh.position.y = y
    plinth.add(mesh)
  }
  const glimmer = new T.Mesh(new T.PlaneGeometry(1.34, 1.34), tint)
  glimmer.position.set(0, 1.368, -0.399)
  plinth.add(glimmer)
  room.add(plinth)
  function style(kind, jewel, vehicle) {
    wall.color.set({ flat: 0x51332c, loft: 0x1a4741, penthouse: 0x173057 }[kind])
    wood.color.set({ flat: 0x6f4b37, loft: 0x5f2e1d, penthouse: 0xa78b6d }[kind])
    trim.color.set(kind === 'penthouse' ? 0xf3d493 : 0xc99756)
    plinth.visible = jewel
    under.scale.set(vehicle ? 2 : 1.66, vehicle ? 3.16 : 1.38, 1)
  }
  return { room, style }
}
export function salon({ renderer, hero, car, prizes, pool, probe, shadow, radial, maps, picture }) {
  const { room, style } = interior(maps, picture, shadow, radial)
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(33, 1, 0.06, 50)
  scene.background = new T.Color(0x131822)
  scene.environment = probe
  scene.environmentIntensity = 0.58
  const edge = new T.DirectionalLight(0xa5cfff, 3.66)
  edge.position.set(2.55, 3.18, -1.19)
  const gold = new T.PointLight(0xffd6a5, 32, 10, 2)
  gold.position.set(-1.653, 2.76, 1.574)
  const platform = new T.Group()
  scene.add(room, platform, gold, edge, new T.HemisphereLight(0xffe6ca, 0x92735d, 1.13))
  const viewport = new T.Vector4(),
    scissor = new T.Vector4()
  let last = null,
    turn = 0
  const player = { x: 0, z: 0 }
  function draw(rect, subject, c, dt) {
    if (!rect.width || !rect.height) return
    const jewel = subject.type === 'loot',
      vehicle = subject.type === 'car'
    const piece = jewel ? prizes.jewels[subject.index] : vehicle ? car.root : hero.root
    if (last !== subject) {
      last = subject
      turn = vehicle ? -0.98 : jewel ? 0 : 0.16
      pool.outfit(subject.slot ? { ...c, [subject.slot]: subject.id } : c)
      style(subject.slot === 'home' ? subject.id : c.home, jewel, vehicle)
      hero.reset(Math.PI)
    }
    turn += dt * (jewel ? 0.225 : vehicle ? 0.19 : 0.074) + subject.delta
    subject.delta = 0
    platform.rotation.y = jewel && subject.index === 0 ? 0.536 * Math.sin(turn) + subject.manual : turn
    platform.scale.setScalar(vehicle ? 0.49 : jewel ? 1.247 : 1)
    platform.position.y = jewel ? 1.365 : 0.221
    if (!vehicle && !jewel) hero.move(dt, player, 0, 0, 0, true)
    if (vehicle) {
      car.root.position.set(0, 0, 0)
      car.root.rotation.set(0, 0, 0)
      for (const wheel of car.wheels) wheel.rotation.set(0, 0, 0)
    }
    if (jewel) {
      piece.position.set(0, 0, 0)
      piece.rotation.set(0, 0, 0)
    }
    const parent = piece.parent,
      visible = piece.visible
    platform.add(piece)
    piece.visible = true
    eye.aspect = rect.width / rect.height
    const dist = (jewel ? 3.16 : vehicle ? 4.46 : 4.88) * Math.max(1, (vehicle ? 1.03 : 0.68) / eye.aspect)
    const center = jewel ? 1.26 : vehicle ? 0.635 : 1.13
    eye.position.set(0, center + (vehicle ? 1.17 : jewel ? 0.318 : 0.292), dist)
    eye.lookAt(0, center, 0)
    eye.updateProjectionMatrix()
    const sx = renderer.domElement.width / innerWidth,
      sy = renderer.domElement.height / innerHeight
    renderer.getViewport(viewport)
    renderer.getScissor(scissor)
    const test = renderer.getScissorTest()
    const x = Math.floor(rect.left * sx),
      y = Math.floor((innerHeight - rect.bottom) * sy)
    const w = Math.ceil(rect.width * sx),
      h = Math.ceil(rect.height * sy)
    try {
      renderer.setViewport(x, y, w, h)
      renderer.setScissor(x, y, w, h)
      renderer.setScissorTest(true)
      renderer.render(scene, eye)
    } finally {
      renderer.setViewport(viewport)
      renderer.setScissor(scissor)
      renderer.setScissorTest(test)
      parent.add(piece)
      piece.visible = visible
    }
  }
  return { draw }
}
