import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Silversmith's collection. Each piece is built once, then joined by finish.
export function collection(picture, env) {
  const { sin, cos, PI } = Math,
    turn = PI * 2
  const metal = (color, metalness, roughness, emissive = 0) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, emissive, envMap: env, envMapIntensity: 1.1 })
  const gold = metal(0xffc25d, 0.79, 0.226, 0x492207)
  const rim = metal(0xffebc0, 0.69, 0.174, 0x634019)
  const velvet = metal(0x590e29, 0.07, 0.81)
  const enamel = metal(0x0e5347, 0.48, 0.184, 0x012723)
  const ruby = metal(0xf8344b, 0.41, 0.146, 0x630412)
  const diamond = new T.MeshPhysicalMaterial({
    color: 0xadefff,
    metalness: 0.47,
    roughness: 0.09,
    clearcoat: 1,
    flatShading: true,
    emissive: 0x19607d,
    envMap: env,
    envMapIntensity: 2.9,
  })
  const items = []
  let meshes = new Map()
  function put(g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
    if (!meshes.has(m)) meshes.set(m, [])
    meshes.get(m).push(g.index ? g.toNonIndexed() : g)
  }
  const loop = (r, t, m, y = 0, z = 0, rx = PI / 2) => put(new T.TorusGeometry(r, t, 6, 48), m, 0, y, z, rx)
  function bead(x, y, z, r, m) {
    put(new T.IcosahedronGeometry(r, 0), m, x, y, z)
  }
  function complete() {
    const group = new T.Group()
    for (const [m, parts] of meshes) {
      const mesh = new T.Mesh(mergeGeometries(parts), m)
      mesh.receiveShadow = true
      group.add(mesh)
    }
    items.push(group)
    meshes = new Map()
  }
  const dial = picture(512, 512, (c) => {
    c.translate(256, 256)
    c.fillStyle = '#0e2832'
    c.fillRect(-256, -256, 512, 512)
    c.textAlign = 'center'
    c.fillStyle = '#ffdf9e'
    const hours = 'XII I II III IV V VI VII VIII IX X XI'.split(' ')
    for (let i = 0; i < 60; i++) {
      c.fillRect(-2, -250, 4, i % 5 ? 14 : 26)
      c.rotate(turn / 60)
    }
    c.font = 'bold 33px Georgia'
    hours.forEach((s, i) => c.fillText(s, sin((turn * i) / 12) * 186, 11 - cos((turn * i) / 12) * 186))
    c.font = 'italic 29px Georgia'
    c.fillText('Rue d’Or', 0, 92)
  })
  put(new T.CylinderGeometry(0.245, 0.245, 0.061, 48), gold, 0, -0.032, 0, PI / 2)
  put(new T.CircleGeometry(0.224, 48), new T.MeshBasicMaterial({ map: dial }), 0, -0.032, 0.033)
  loop(0.229, 0.014, rim, -0.032, 0.034, 0)
  loop(0.049, 0.009, gold, 0.26, 0, 0)
  for (const a of [-0.88, 1.05]) {
    const d = a < 0 ? 0.112 : 0.151
    put(
      new T.BoxGeometry(0.011, d, 0.012),
      rim,
      0.5 * d * sin(a),
      -0.032 + 0.5 * d * cos(a),
      0.044,
      0,
      0,
      -a,
    )
  }
  bead(0, -0.032, 0.053, 0.021, ruby)
  complete()
  // Brilliant cut with a stagger between the two facet bands.
  for (const [a, b, h, y] of [
    [0.172, 0.295, 0.106, 0.118],
    [0.295, 0.294, 0.021, 0.054],
    [0.294, 0.007, 0.251, -0.082],
  ]) {
    put(new T.CylinderGeometry(a, b, h, 12, 1, false, PI / 12), diamond, 0, y, 0)
  }
  loop(0.299, 0.007, rim, 0.053)
  complete()
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3 - j; i++) {
      const x = (i - (2 - j) / 2) * 0.24,
        y = -0.141 + j * 0.123
      put(new RoundedBoxGeometry(0.234, 0.117, 0.35, 2, 0.017), gold, x, y, 0)
      put(new T.BoxGeometry(0.137, 0.018, 0.006), rim, x, y, 0.176)
    }
  complete()
  put(new T.SphereGeometry(0.216, 32, 20).scale(1, 1.28, 1), enamel, 0, 0.022, 0)
  for (let j = -3; j < 4; j++) {
    const t = j * 0.323,
      r = 0.216 * cos(t),
      y = 0.022 + 0.277 * sin(t)
    loop(r, 0.007, gold, y)
    for (let i = 0; i < 12; i++) {
      const angle = (turn * (i + (j % 2) * 0.5)) / 12
      bead(r * sin(angle), y, r * cos(angle), 0.015, j % 2 ? diamond : ruby)
    }
  }
  for (let i = 0; i < 6; i++)
    put(new T.TorusGeometry(0.218, 0.005, 5, 40).scale(1, 1.28, 1), rim, 0, 0.022, 0, 0, (i * PI) / 6)
  put(new T.CylinderGeometry(0.079, 0.143, 0.071, 24), gold, 0, -0.258, 0)
  bead(0, 0.308, 0, 0.037, ruby)
  complete()
  put(new T.SphereGeometry(0.223, 24, 12, 0, turn, 0, PI / 2).scale(1, 1.07, 1), velvet, 0, -0.079, 0)
  put(new T.CylinderGeometry(0.26, 0.246, 0.099, 36), gold, 0, -0.108, 0)
  for (const y of [-0.157, -0.06]) loop(0.256, 0.014, rim, y)
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6
    bead(0.26 * sin(a), -0.109, 0.26 * cos(a), 0.039, j % 2 ? diamond : ruby)
    put(new T.ConeGeometry(0.057, j % 2 ? 0.16 : 0.25, 5), gold, 0.253 * sin(a), 0.012, 0.253 * cos(a))
    bead(0.253 * sin(a), j % 2 ? 0.103 : 0.143, 0.253 * cos(a), 0.022, rim)
  }
  for (let i = 0; i < 3; i++)
    put(new T.TorusGeometry(0.251, 0.018, 7, 24, PI), gold, 0, -0.044, 0, 0, (i * PI) / 3)
  bead(0, 0.245, 0, 0.061, diamond)
  complete()
  return items
}
export function showcases(scene, picture, env, radial) {
  const jewels = collection(picture, env),
    root = new T.Group()
  const light = new T.Sprite(
    new T.SpriteMaterial({
      map: radial,
      color: 0xffbc60,
      transparent: true,
      opacity: 0.63,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  light.scale.set(2.4, 1.58, 1)
  light.position.z = -0.25
  root.add(light, ...jewels)
  scene.add(root)
  let selected = -1
  function select(job) {
    selected = job.kind
    for (const [i, m] of jewels.entries()) m.visible = i === selected
    const side = Math.sign(job.target.x)
    root.rotation.y = (-side * Math.PI) / 2
    root.position.set(side * 14.64, 1.758, job.target.z)
    root.visible = true
  }
  function frame(t, state) {
    if (selected < 0) return
    const gone = state.stage >= 2 ? T.MathUtils.smoothstep(state.opened, 1.02, 1.59) : 0
    root.visible = gone < 1
    root.scale.setScalar((1 - gone) * 1.24)
    root.position.y = 1.777 + Math.sin(t * 2.1) * 0.026 + gone * 0.193
    const m = jewels[selected]
    m.rotation.y = selected === 0 ? 0.46 * Math.sin(2.35 * t) : t * 1.02
    m.rotation.z = selected === 0 ? 0.15 * Math.sin(t) : 0
    m.position.z = gone * 0.96
  }
  return { select, frame, jewels }
}
