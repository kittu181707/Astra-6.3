import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { daylight } from './daylight.js'
import { details, weather, wetStreet } from './surfaces.js'
import { makeTrees } from './canopy.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { furnish } from './street.js'
import { walkingShadow } from './shadow.js'
import { createThief, pedestrians } from './thief.js'
import { grandTourer } from './car.js'
import { shops, coupe } from './rules.js'
const PI = Math.PI
const v = (x, y, z) => new T.Vector3(x, y, z)
let seed = 53
function rand() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
function picture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}
function halo() {
  return picture(128, 128, (c) => {
    let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (let [t, a] of [
      [0, 1],
      [0.14, 0.75],
      [0.45, 0.28],
      [1, 0],
    ])
      g.addColorStop(t, 'rgba(255,255,255,' + a + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}
export async function createWorld(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.01
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(68, 1, 0.055, 610)
  camera.rotation.order = 'YXZ'
  const tex = new T.TextureLoader()
  const names = [
    'paris',
    'shops',
    ...['worn_asphalt', 'concrete_pavement'].flatMap((a) =>
      ['Diffuse', 'nor_gl', 'Rough'].map((b) => a + '_' + b),
    ),
  ]
  const [maps, portrait, sky, ...textures] = await Promise.all([
    details(tex),
    new T.FileLoader().setResponseType('arraybuffer').loadAsync('./portrait.bin'),
    new HDRLoader().loadAsync('./qwantani_sunset_puresky_hdri.hdr'),
    ...names.map((n) => tex.loadAsync('./' + n + '.webp')),
    tex.loadAsync('./safe.webp'),
  ])
  textures.forEach((t, i) => {
    t.anisotropy = 4
    if (i < 2 || i === 8 || names[i].endsWith('Diffuse')) t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
  })
  sky.mapping = T.EquirectangularReflectionMapping
  scene.background = scene.environment = sky
  scene.backgroundRotation.set(0.219, 2.354, 0)
  scene.environmentRotation.copy(scene.backgroundRotation)
  scene.backgroundIntensity = 0.44
  scene.environmentIntensity = 0.184
  scene.fog = new T.FogExp2(0xab9787, 0.00295)
  scene.add(new T.HemisphereLight(0xb7cdee, 0x927b70, 0.375))
  const sun = new T.DirectionalLight(0xffcd8f, 6.85)
  sun.position.set(-22, 46, -135)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -74, right: 74, bottom: -41, top: 48, near: 0.2, far: 290 })
  sun.shadow.normalBias = 0.035
  sun.shadow.bias = -0.00018
  sun.shadow.radius = 1.48
  scene.add(sun)
  const lens = daylight(renderer, camera, sun)
  const basic = (p) => new T.MeshBasicMaterial(p),
    mat = (p) => new T.MeshStandardMaterial(p)
  const cube = new T.BoxGeometry(),
    plane = new T.PlaneGeometry(),
    pole = new T.CylinderGeometry(1, 1, 1, 9)
  const stone = weather(mat({ roughness: 0.78 }), maps, 0.94),
    iron = mat({ roughness: 0.33, metalness: 0.48 })
  const facade = weather(mat({ map: textures[0], roughness: 0.8 }), maps, 0.68, 'facade')
  const glow = basic({ color: new T.Color(0xffd88d).multiplyScalar(4.1), toneMapped: false })
  const shopsMat = [0, 1, 2, 3, 4, 5].map((index) => {
    const i = index % 3
    let map = (index < 3 ? textures[1] : maps.arcade).clone()
    map.repeat.y = 0.327
    map.offset.y = (2 - i) / 3 + 0.003
    map.needsUpdate = true
    return weather(
      mat({
        map,
        emissiveMap: map,
        emissive: 0xffcf96,
        emissiveIntensity: 0.41,
        roughness: 0.48,
        envMapIntensity: 0.09,
      }),
      maps,
      0.36,
    )
  })
  const radial = halo()
  const shadow = basic({
    map: radial,
    color: 0x090605,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
  })
  const aureole = basic({
    map: radial,
    color: 0xff9f43,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  })
  const sets = new Map(),
    o = new T.Object3D()
  function add(g, m, x, y, z, w, h, d, c = 0xffffff, ry = 0, rx = 0, rz = 0) {
    const key = g.id + '-' + m.id
    if (!sets.has(key)) sets.set(key, { g, m, list: [] })
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(rx, ry, rz, 'YXZ')
    o.updateMatrix()
    sets.get(key).list.push([o.matrix.clone(), c])
  }
  const box = (x, y, z, w, h, d, c, m = stone, ry = 0, rx = 0, rz = 0) =>
    add(cube, m, x, y, z, w, h, d, c, ry, rx, rz)
  function beam(a, b, r, c, m = iron) {
    const dv = b.clone().sub(a)
    o.quaternion.setFromUnitVectors(v(0, 1, 0), dv.clone().normalize())
    let p = a.clone().lerp(b, 0.5)
    add(cube, m, p.x, p.y, p.z, r, dv.length(), r, c, o.rotation.y, o.rotation.x, o.rotation.z)
  }
  const batch = () => {
    for (let { g, m, list } of sets.values()) {
      const obj = new T.InstancedMesh(g, m, list.length)
      list.forEach(([a, c], i) => {
        obj.setMatrixAt(i, a)
        obj.setColorAt(i, new T.Color(c))
      })
      obj.castShadow = !m.isMeshBasicMaterial && !m.transparent && m !== facade && m !== paving
      obj.receiveShadow = !m.isMeshBasicMaterial
      scene.add(obj)
    }
    sets.clear()
  }
  function surface(i, repeat, color, roughness) {
    for (let j = i; j < i + 3; j++) textures[j].repeat.setScalar(repeat)
    return mat({
      map: textures[i],
      normalMap: textures[i + 1],
      normalScale: new T.Vector2(0.46, 0.46),
      roughnessMap: textures[i + 2],
      roughness,
      color,
    })
  }
  const paving = weather(surface(5, 11, 0x908e89, 0.78), maps, 0.75, 'pavement')
  const roadPaint = weather(mat({ roughness: 0.81 }), maps, 0.9, 'paint')
  const asphalt = surface(2, 43, 0x999da5, 0.72)
  const road = new T.Mesh(new T.PlaneGeometry(310, 310), asphalt)
  road.rotation.x = -PI / 2
  road.receiveShadow = true
  scene.add(road)
  const mirror = new T.PerspectiveCamera(),
    target = new T.WebGLRenderTarget(640, 360, {
      type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    })
  const screen = { value: new T.Vector2() },
    wet = { value: 1 }
  wetStreet(asphalt, maps, target.texture, screen, wet)
  const ink = 0x282624,
    cream = 0xe0c8a6,
    brass = 0xdb9950
  const vaults = [],
    streetFurniture = []
  const ingot = new RoundedBoxGeometry(1, 1, 1, 2, 0.066)
  const steel = mat({ color: 0x253033, roughness: 0.39, metalness: 0.58 })
  const gold = mat({
    color: 0xfed355,
    metalness: 0.7,
    roughness: 0.21,
    emissive: 0xda7911,
    emissiveIntensity: 0.42,
  })
  const safeFace = mat({
    map: textures[8],
    emissiveMap: textures[8],
    emissive: 0xffedc2,
    emissiveIntensity: 0.57,
    roughness: 0.48,
  })
  const lampInside = new T.PointLight(0xffce8d, 10, 6, 1.5)
  scene.add(lampInside)
  function vault(x, z, a, s) {
    const sx = Math.sin(a),
      sz = Math.cos(a)
    function part(u, y, f, w, h, d, c, m) {
      box(x + u * sz + sx * f, y, z - u * sx + sz * f, w, h, d, c, m, a)
    }
    part(0, 2, -6.1, 11, 4.2, 0.3, 0x34291e)
    part(0, 0.16, -3, 11, 0.09, 6, 0x614132)
    part(0, 3.94, -2.9, 11, 0.2, 6, 0x3d2b20)
    for (let sign of [-1, 1]) {
      part(sign * 4.12, 2, 0, 2.75, 4, 0.36, 0x142923)
      part(sign * 2.77, 2, -3, 0.22, 4, 6, 0x2a302b)
      part(sign * 2.59, 1.9, 0.24, 0.13, 3.6, 0.13, brass, iron)
      for (let i = 0; i < 4; i++) part(sign * 2.63, 2, -i * 1.6, 0.18, 4, 0.09, brass, iron)
      for (let f of [-2, -4]) part(sign * 2.5, 2.55, f, 0.24, 0.52, 0.18, 0xffffff, glow)
    }
    part(0, 3.63, 0.18, 10.8, 0.81, 0.32, 0x13241e)
    part(0, 3.23, 0.22, 10.8, 0.043, 0.46, brass, iron)
    const text = picture(1024, 96, (c) => {
      c.fillStyle = '#f8d9a1'
      c.font = '54px Georgia'
      c.textAlign = 'center'
      c.fillText(s.name.toUpperCase().split('').join(' '), 512, 67)
    })
    add(
      plane,
      basic({ map: text, transparent: true }),
      x + sx * 0.36,
      3.62,
      z + sz * 0.36,
      8,
      0.75,
      1,
      0xffffff,
      a,
    )
    for (let side of [-1, 1]) {
      part(side * 0.92, 1.28, -4.96, 0.145, 2.14, 1.36, ink, iron)
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 9; j++) {
          const u = side * (1.26 + i * 0.52),
            y = 0.43 + j * 0.36
          part(u, y, -5.91, 0.51, 0.35, 0.14, 0x584534, iron)
          part(u, y, -5.816, 0.4, 0.26, 0.07, 0x282426, iron)
          part(u, y, -5.77, 0.14, 0.062, 0.036, brass, iron)
          part(u, y - 0.073, -5.726, 0.18, 0.026, 0.11, brass, iron)
        }
    }
    for (let i = 0; i <= 2; i++) {
      part(0, 0.28 + i * 1, -4.96, 1.98, 0.14, 1.4, 0x423829, iron)
      part(0, 0.32 + i * 1, -4.22, 1.94, 0.032, 0.032, brass, iron)
    }
    part(0, 1.28, -5.64, 1.91, 2.14, 0.14, ink, iron)
    const door = new T.Group()
    door.position.set(x - 0.99 * sz - 4.18 * sx, 1.28, z + 0.99 * sx - 4.18 * sz)
    door.rotation.y = a
    const slab = new T.Mesh(cube, steel)
    slab.scale.set(1.98, 2.14, 0.156)
    slab.position.x = 0.99
    const face = new T.Mesh(plane, safeFace)
    face.scale.set(1.98, 2.14, 1)
    face.position.set(0.99, 0, 0.081)
    door.add(slab, face)
    scene.add(door)
    for (let k of [-1, 0, 1]) {
      const bolt = new T.Mesh(new T.CylinderGeometry(0.077, 0.077, 1.86, 16), gold)
      bolt.rotation.z = Math.PI / 2
      bolt.position.set(1.1, k * 0.65, -0.135)
      door.add(bolt)
    }
    const bars = new T.InstancedMesh(ingot, gold, 18)
    let n = 0
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 4 - i; k++) {
          const u = (k - (3 - i) / 2) * 0.374
          o.rotation.set(0, a + 0.02 * k, 0)
          o.scale.set(0.351, 0.15, 0.67)
          o.position.set(x + sz * u - 4.78 * sx, 0.43 + j + i * 0.16, z - sx * u - 4.78 * sz)
          o.updateMatrix()
          bars.setMatrixAt(n++, o.matrix)
        }
    scene.add(bars)
    vaults.push({ door, bars, a, s })
    part(0, 3.76, -3, 2, 0.04, 0.55, 0xffffff, glow)
  }
  const trim = new RoundedBoxGeometry(1, 1, 1, 1, 0.048)
  const blossoms = new T.IcosahedronGeometry(1, 0)
  const planterLeaf = new T.MeshLambertMaterial({
    map: maps['plane-tree'],
    alphaTest: 0.3,
    side: T.DoubleSide,
  })
  const glass = new T.MeshStandardMaterial({
    color: 0x3e4e52,
    metalness: 0.68,
    roughness: 0.15,
    transparent: true,
    opacity: 0.15,
    depthWrite: false,
    envMapIntensity: 1.72,
  })
  function building(bx, bz) {
    add(plane, paving, bx, 0.13, bz, 52, 52, 1, 0xffffff, 0, -PI / 2)
    box(bx, 0.025, bz, 52, 0.2, 52, 0x908980)
    box(bx, 2, bz, 31, 4, 31, ink)
    let h = 13.6 + rand() * 2
    box(bx, 4.22 + h / 2, bz, 43.94, h, 43.94, cream)
    box(bx, h + 5.6, bz, 42.6, 3, 42.6, 0x373739)
    for (let a of [0, PI / 2, PI, -PI / 2]) {
      const sx = Math.sin(a),
        sz = Math.cos(a)
      const px = bx + 22 * sx,
        pz = bz + 22 * sz
      if (Math.max(Math.abs(px), Math.abs(pz)) > 118) continue
      for (let i = 0; i < 4; i++) {
        const u = i * 11 - 16.5,
          x = px + sz * u,
          z = pz - sx * u
        const face = (f, y, w, hh, d, c, m = stone, tilt = 0) =>
          box(x + sx * f, y, z + sz * f, w, hh, d, c, m, a, tilt)
        const s = shops.find(
          (s) => Math.abs(x - s.x) < 4.1 && Math.abs(z - s.z) < 0.6 && Math.abs(sx) > 0.9,
        )
        const cafe = Math.abs(x + 10) < 0.1 && Math.abs(z - 15.5) < 0.2
        const block = Math.round((bx + bz * 3) / 64)
        const k = cafe ? 0 : 1 + ((i + Math.abs(block * 3) + Math.round((2 * a) / PI) + 6) % 5)
        const close = Math.abs(x) < 55 && Math.abs(z) < 55
        const detail = (lateral, f, y, w, hh, d, col, m = stone, g = cube) =>
          add(g, m, x + sx * f + sz * lateral, y, z + sz * f - sx * lateral, w, hh, d, col, a)
        if (s) vault(x, z, a, s)
        else {
          face(-0.28, 2.1, 11, 4.2, 0.54, ink)
          add(plane, shopsMat[k], x + sx * 0.022, 2.12, z + sz * 0.022, 10.92, 3.98, 1, 0xffffff, a)
          if (close) {
            const frame = [0x672120, 0x192f24, 0x655441, 0x1a2334, 0x4c2c18, 0x536149][k]
            const opening = [1.17, 1.11, 0.95, 0.94, 0.74, 0.85][k]
            for (const side of [-1, 1]) {
              for (const u of [5.31, opening]) {
                detail(u * side, 0.077, 2.12, 0.164, 3.96, 0.23, frame)
                detail(u * side, 0.183, 2.13, 0.053, 3.94, 0.04, 0xa78756, iron)
                detail(u * side, 0.128, 0.366, 0.26, 0.48, 0.217, frame)
                detail(u * side, 0.105, 3.416, 0.29, 0.145, 0.21, frame)
              }
              detail(0.724 * side, 0.077, 1.59, 0.036, 0.43, 0.07, brass, iron)
              detail(
                ((5.3 + opening) * side) / 2,
                0.071,
                2.079,
                5.22 - opening,
                2.55,
                1,
                0xffffff,
                glass,
                plane,
              )
              detail(((5.3 + opening) * side) / 2, 0.123, 0.78, 5.22 - opening, 0.092, 0.27, frame)
            }
            face(0.05, 0.212, 10.97, 0.17, 0.37, 0x756759)
            face(0.12, 3.47, 10.99, 0.065, 0.2, frame)
            face(0.124, 4.008, 10.97, 0.07, 0.24, frame)
            face(0.157, 3.981, 10.95, 0.015, 0.26, brass, iron)
          }
          if (k === 0 || rand() < 0.32) {
            let tint = [0x93201d, 0x163428, 0x34313a, 0x1a2539, 0x78271b, 0x405548][k]
            face(0.83, 3.47, 10.75, 0.09, 1.9, tint, stone, 0.31)
            face(1.72, 3.06, 10.75, 0.27, 0.07, tint)
            face(1.76, 2.96, 10.75, 0.022, 0.018, brass)
          }
        }
        let tint = [0xffffff, 0xf9e4c3, 0xede2d9, 0xead5c2][Math.floor(rand() * 4)]
        add(plane, facade, x, 4.2 + h / 2, z, 11, h, 1, tint, a)
        for (let y of [4.17, 4.23 + h * 0.5, 4.22 + h]) {
          face(0, y, 11, 0.18, 0.87, cream)
          face(0, y - 0.13, 11, 0.09, 0.55, 0xb6a089)
        }
        face(-0.25, 5.48 + h, 11, 0.16, 3.1, 0x363438, stone, -1.08)
        for (let t of [-3.6, 0, 3.6]) {
          box(x + sz * t - sx * 0.16, 5.16 + h, z - sx * t - sz * 0.16, 1.24, 1.8, 1.1, 0x494444, stone, a)
          box(
            x + sz * t + sx * 0.406,
            5.21 + h,
            z - sx * t + sz * 0.406,
            0.84,
            1.25,
            0.03,
            0x141c23,
            iron,
            a,
          )
        }
        if (rand() < 0.52) face(-2, h + 7, 1.27, 2, 0.72, 0x9e765d)
        if (close) {
          for (let side of [-1, 1]) {
            detail(side * 5.395, 0.044, 2.16, 0.23, 4.15, 0.37, cream, stone, trim)
            for (let h of [0.26, 0.55, 3.72, 3.885])
              detail(side * 5.395, 0.074, h, 0.365, 0.109, 0.456, cream)
          }
          // Cast-iron balcony flower boxes break the repeated stone courses.
          if (cafe || rand() > 0.49) {
            const offset = cafe ? -2.44 : rand() * 6 - 3
            detail(offset, 1.018, 4.86, 2.31, 0.238, 0.338, 0x232721, iron)
            detail(offset, 1.04, 4.974, 2.38, 0.046, 0.39, 0x524432, iron)
            for (let j = 0; j < 15; j++) {
              const u = offset + rand() * 2.14 - 1.07
              const y = 5.02 + rand() * 0.218
              add(
                plane,
                planterLeaf,
                x + sx * 1.14 + sz * u,
                y,
                z + sz * 1.14 - sx * u,
                0.65,
                0.65,
                1,
                0x777d42,
                a,
                0.13,
                rand() * PI,
              )
              for (let l = 0; l < 3; l++) {
                const col = l === 0 && j % 5 === 0 ? 0xfff1d9 : [0x932221, 0xc42b34, 0xe35d4d][l]
                detail(
                  u + 0.09 * l,
                  1.22 + rand() * 0.071,
                  y + rand() * 0.134,
                  0.068,
                  0.061,
                  0.055,
                  col,
                  stone,
                  blossoms,
                )
              }
            }
          }
          for (let y of [4.34, 4.34 + h * 0.5]) {
            face(0.51, y, 10.99, 0.12, 0.94, cream)
            face(0.94, y + 0.82, 11, 0.055, 0.062, ink, iron)
            face(0.94, y + 0.15, 11, 0.04, 0.062, ink, iron)
            for (let j = -5.4; j < 5.5; j += 0.32)
              box(x + sx * 0.94 + sz * j, y + 0.49, z + sz * 0.94 - sx * j, 0.028, 0.69, 0.029, ink, iron)
          }
        }
      }
    }
  }
  for (let x of [-96, -32, 32, 96]) for (let z of [-96, -32, 32, 96]) building(x, z)

  // Iron lattice landmark at the far end of the boulevard.
  function tower() {
    const center = -319
    const rows = [
      [0, 30, 8],
      [13, 24, 7],
      [26, 18, 6],
      [43, 12, 5],
      [54, 9, 4],
      [80, 5, 2.9],
      [112, 2.85, 1.77],
      [134, 2, 1.18],
    ]
    const point = (i, s, u, a, b) =>
      v(
        s * (rows[i][1] + (a * rows[i][2]) / 2),
        rows[i][0],
        center + u * (rows[i][1] + (b * rows[i][2]) / 2),
      )
    for (let s of [-1, 1])
      for (let u of [-1, 1]) {
        for (let i = 1; i < rows.length; i++)
          for (let a of [-1, 1])
            for (let b of [-1, 1]) {
              let l = point(i - 1, s, u, a, b),
                h = point(i, s, u, a, b)
              beam(l, h, i > 4 ? 0.45 : 1.02, 0x43322b)
              for (let j = 0; j < 4; j++) {
                let a1 = j / 4,
                  b1 = a1 + 0.25,
                  side1 = point(i - 1, s, u, -a, b),
                  side2 = point(i, s, u, -a, b)
                beam(l.clone().lerp(h, a1), side1.lerp(side2, b1), 0.32, 0x35251c)
              }
            }
      }
    for (let [h, w] of [
      [27, 49],
      [54, 29],
      [132, 9],
    ])
      box(0, h, center, w, 2, w, 0x49352a)
    for (let k = 0; k < 17; k++) {
      let t = (k / 17) * PI,
        t2 = t + PI / 17
      beam(
        v(22 * Math.cos(t), 4 + 21 * Math.sin(t), center + 22),
        v(22 * Math.cos(t2), 4 + 21 * Math.sin(t2), center + 22),
        1.4,
        0x49352a,
      )
    }
    box(0, 139, center, 1.5, 14, 1.5, 0x4e3e34)
  }
  tower()
  const wind = { value: 0 }
  const tree = makeTrees({ maps, wind, add, plane, shadow, rand, streetFurniture })
  const finial = new T.SphereGeometry(1, 10, 6)
  const lantern = new T.CylinderGeometry(1, 0.75, 1, 6)
  const crown = new T.CylinderGeometry(0.26, 1, 1, 6)
  function lamp(x, z) {
    streetFurniture.push({ x, z })
    for (let [y, r, h] of [
      [0.41, 0.152, 0.82],
      [2, 0.067, 3.61],
      [0.95, 0.098, 0.31],
      [3.6, 0.12, 0.28],
      [3.78, 0.244, 0.098],
      [4.47, 0.32, 0.12],
      [4.58, 0.135, 0.145],
      [4.734, 0.061, 0.18],
    ])
      add(pole, iron, x, y, z, r, h, r, 0x24282a)
    add(lantern, glow, x, 4.1, z, 0.224, 0.61, 0.224)
    add(crown, iron, x, 4.58, z, 0.302, 0.23, 0.302, ink)
    add(finial, iron, x, 4.77, z, 0.09, 0.122, 0.09, 0x443623)
    for (let [y, r, h] of [
      [0.178, 0.231, 0.088],
      [0.252, 0.203, 0.076],
      [0.607, 0.172, 0.038],
      [0.785, 0.178, 0.053],
      [0.91, 0.129, 0.07],
      [1.146, 0.102, 0.046],
      [3.35, 0.086, 0.08],
      [4.414, 0.262, 0.039],
    ]) {
      add(pole, iron, x, y, z, r, h, r, 0x302d25)
    }
    for (let i = 0; i < 8; i++) {
      const a = i * PI * 0.25
      add(
        pole,
        iron,
        x + Math.cos(a) * 0.143,
        0.494,
        z + Math.sin(a) * 0.143,
        0.021,
        0.556,
        0.021,
        0x37332d,
      )
    }
    for (let a of [-1, 1])
      for (let b of [-1, 1]) box(x + 0.152 * a, 4.1, z + 0.152 * b, 0.038, 0.62, 0.038, ink)
    for (let i = 0; i < 2; i++) add(plane, aureole, x, 4.1, z, 2.8, 2.8, 1, 0xffffff, (i * PI) / 2)
    add(plane, shadow, x, 0.143, z, 1.84, 1.84, 1, 0xffffff, 0, -PI / 2)
  }
  for (let a of [0, PI / 2])
    for (let j of [-64, 0, 64]) {
      const place = (x, z, fn) => (a ? fn(z, j + x) : fn(j + x, z))
      for (let i = -100; i < 104; i += 4) {
        if (Math.abs(i % 64) < 11 || Math.abs(i % 64) > 53) continue
        place(0, i, (x, z) => box(x, 0.004, z, 0.105, 0.008, 1.7, 0xc7bb9c, roadPaint, a))
      }
      for (let s of [-1, 1])
        for (let i of [-64, 0, 64]) {
          for (let k = -5; k <= 5; k++)
            place(k, i + s * 8, (x, z) => box(x, 0.006, z, 0.46, 0.009, 2.43, 0xd2c9b1, roadPaint, a))
          for (let side of [-1, 1]) {
            place(side * 6.54, i + s * 10.93, lamp)
            place(side * 7.16, i + s * 20, tree)
            place(side * 6.56, i + s * 32, lamp)
          }
        }
    }
  // Terrace and the informant's envelope.
  for (let z of [12.8, 15.8, 18]) {
    add(pole, iron, -8.4, 0.56, z, 0.042, 0.84, 0.042, ink)
    add(pole, iron, -8.4, 0.2, z, 0.25, 0.078, 0.25, ink)
    add(pole, stone, -8.4, 0.98, z, 0.484, 0.07, 0.484, cream)
    for (let s of [-1, 1]) {
      add(pole, stone, -8.35, 0.57, z + s * 0.7, 0.24, 0.065, 0.24, 0xc18545)
      for (let t of [-1, 1])
        beam(v(-8.35 + t * 0.153, 0.14, z + s * 0.84), v(-8.35 + t * 0.153, 0.95, z + s * 0.94), 0.034, ink)
      for (let t of [-1, 1])
        beam(v(-8.35 + t * 0.153, 0.14, z + s * 0.51), v(-8.35 + t * 0.153, 0.57, z + s * 0.61), 0.034, ink)
      add(plane, shadow, -8.36, 0.149, z + s * 0.7, 1.3, 1.3, 1, 0xffffff, 0, -PI / 2)
      box(-8.35, 0.89, z + s * 0.94, 0.34, 0.22, 0.043, 0x955431)
    }
  }
  box(-8.39, 1.026, 12.8, 0.28, 0.02, 0.21, 0xffedbb, stone, 0.3)
  furnish({
    box,
    beam,
    add,
    plane,
    pole,
    iron,
    stone,
    shadow,
    aureole,
    glow,
    wind,
    rand,
    picture,
    streetFurniture,
  })
  batch()
  for (let i = -12; i <= 12; i++) {
    const h = 8 + rand() * 11
    box(i * 12, h / 2, -185, 12, h, 11, 0x75604c)
    add(plane, facade, i * 12, h / 2, -179.42, 12, h, 1, 0xb5a799)
    box(i * 12, h + 0.4, -185, 9, 1.5, 9, ink)
  }
  // Distant roofs close off the cross streets during a full camera orbit.
  for (let angle of [Math.PI / 2, -Math.PI / 2, Math.PI]) {
    const sx = Math.sin(angle),
      sz = Math.cos(angle)
    for (let j = -13; j <= 13; j++) {
      const h = 13 + rand() * 17
      const x = sz * j * 11 - sx * 148,
        z = -sx * j * 11 - sz * 148
      add(plane, facade, x, h * 0.5, z, 11, h, 1, 0xc9b49f, angle)
      box(x - 4 * sx, h + 0.4, z - 4 * sz, 10.5, 2, 7, ink, stone, angle)
      box(x - 4 * sx, h + 1.4, z - 4 * sz, 1.35, 2.8, 2, 0x8e7360, stone, angle)
    }
  }
  batch()

  // The sky supplies ambient light. Polished surfaces should also reflect the
  // windows, trees and opposite side of the road. Build one local light probe
  // from the static street, before any moving objects are added.
  const probe = new T.WebGLCubeRenderTarget(128, { type: target.texture.type })
  const probeCamera = new T.CubeCamera(0.25, 92, probe)
  probeCamera.position.set(coupe.x * 0.4, 1.82, coupe.z - 1)
  const baseRoad = new T.MeshBasicMaterial({ map: textures[2], color: 0x75797d })
  road.material = baseRoad
  probeCamera.update(renderer, scene)
  road.material = asphalt
  baseRoad.dispose()
  glass.envMap = iron.envMap = asphalt.envMap = probe.texture
  glass.needsUpdate = iron.needsUpdate = true
  const hero = createThief(portrait, maps)
  scene.add(hero.root)
  const wander = pedestrians(scene, portrait, shadow)
  const cast = walkingShadow(scene, renderer, hero.root, sun)
  const contact = new T.Mesh(plane, shadow)
  contact.rotation.x = -PI / 2
  contact.scale.set(1.31, 1.03, 1)
  scene.add(contact)
  const car = grandTourer()
  car.root.traverse((part) => {
    if (part.material?.metalness > 0.38) part.material.envMap = probe.texture
  })
  scene.add(car.root)
  const shade = new T.Mesh(plane, shadow)
  shade.scale.set(4.2, 8.6, 1)
  shade.rotation.x = -PI / 2
  car.root.add(shade)
  shade.position.y = 0.018
  // Traffic stays on the outer avenues, leaving the starting street clear for learning controls.
  const bottom = shade.clone()
  bottom.scale.set(3.9, 7.8, 1)
  bottom.position.y = 0.021
  car.root.add(bottom)
  const traffic = []
  for (let i = 0; i < 4; i++) {
    const r = new T.Group()
    for (let part of car.body.children) {
      let mesh = new T.Mesh(part.geometry, part.material)
      if (part.material.color.getHex() === 0x154138) {
        mesh.material = part.material.clone()
        mesh.material.color.set([0x63372a, 0x334660, 0x665744, 0xbcae9a][i])
      }
      r.add(mesh)
    }
    for (let hub of car.wheels) {
      const w = new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 0.23, 14), iron)
      w.position.copy(hub.position)
      w.rotation.z = PI / 2
      r.add(w)
    }
    r.add(shade.clone())
    scene.add(r)
    traffic.push(r)
  }
  const props = []
  const board = new RoundedBoxGeometry(2.14, 0.22, 0.095, 1, 0.014),
    leg = new T.BoxGeometry(0.105, 0.86, 0.13)
  const stripes = picture(256, 32, (c) => {
    c.fillStyle = '#bfb097'
    c.fillRect(0, 0, 256, 32)
    c.fillStyle = '#94291e'
    c.transform(1, 0, -0.55, 1, 0, 0)
    for (let i = 0; i < 300; i += 54) c.fillRect(i, 0, 27, 32)
  })
  const warning = weather(mat({ map: stripes, roughness: 0.73 }), maps, 1.34)
  const foot = new T.BoxGeometry(0.169, 0.091, 0.7)
  const footMaterial = weather(mat({ color: 0x44403a, roughness: 0.68, metalness: 0.45 }), maps)
  const bolt = new T.SphereGeometry(0.033, 6, 4)
  const boards = [],
    supports = []
  for (let i of [-1, 1]) {
    const y = 0.68 + i * 0.14
    boards.push(board.clone().translate(0, y, 0))
    supports.push(
      foot.clone().translate(i * 0.79, 0.053, -0.089),
      leg.clone().translate(i * 0.79, 0.43, -0.11),
    )
    for (let side of [-1, 1]) supports.push(bolt.clone().translate(side * 0.79, y, 0.041))
  }
  function barrier(x, z, yaw, solid = false) {
    props.push({ r: new T.Object3D(), x, z, yaw, solid, active: true })
  }
  for (let s of [-1, 1]) {
    barrier(s * 4.5, -28, 0)
    barrier(s * 4.5, 38, 0)
    barrier(s * 32, 4, PI / 2)
  }
  for (let i = -4; i <= 4; i++) barrier(0, 0, 0, true)
  // Keep independent obstacle motion, with three shared draws for all barricades.
  const blocks = [
    new T.InstancedMesh(mergeGeometries(boards), warning, props.length),
    new T.InstancedMesh(mergeGeometries(supports), footMaterial, props.length),
    new T.InstancedMesh(plane, shadow, props.length),
  ]
  for (const batch of blocks) {
    batch.frustumCulled = false
    batch.receiveShadow = batch.material !== shadow
    scene.add(batch)
  }
  function syncBlocks() {
    props.forEach(({ r }, i) => {
      r.updateMatrix()
      blocks[0].setMatrixAt(i, r.matrix)
      blocks[1].setMatrixAt(i, r.matrix)
      o.position.set(r.position.x, 0.018, r.position.z)
      o.rotation.set(-PI / 2, r.rotation.y, 0, 'YXZ')
      o.scale.set(3.03, 1.34, 1).multiplyScalar(1 / (1 + r.position.y))
      o.updateMatrix()
      blocks[2].setMatrixAt(i, o.matrix)
    })
    for (const mesh of blocks) mesh.instanceMatrix.needsUpdate = true
  }
  const beacon = new T.Group()
  for (let i of [-1, 1]) {
    const post = new T.Mesh(new T.BoxGeometry(0.16, 6, 0.16), basic({ color: 0xffcf70 }))
    post.position.set(i * 5.8, 3, 0)
    beacon.add(post)
  }
  scene.add(beacon)
  function setup(job) {
    lampInside.position.set(Math.sign(job.target.x) * 11.9, 2.82, job.target.z)
    for (let room of vaults) {
      room.door.rotation.y = room.a
      room.bars.visible = room.s === job.target
    }
    let n = -4
    for (let p of props) {
      p.active = true
      p.flying = false
      if (p.solid) {
        const b = job.block
        p.x = b.x || n * 2.16
        p.z = b.z || n * 2.16
        p.yaw = b.x ? PI / 2 : 0
        n++
      }
      p.r.position.set(p.x, 0, p.z)
      p.r.rotation.set(0, p.yaw, 0)
    }
    syncBlocks()
    beacon.position.set(job.exit.x, 0, job.exit.z)
    beacon.rotation.y = job.exit.x ? PI / 2 : 0
  }
  function tick(t, dt, state) {
    wind.value = t
    wander(dt, state.stage === 3 ? state.auto : hero.root.position)
    contact.visible = hero.root.visible
    contact.position.copy(hero.root.position)
    contact.position.y += 0.018
    for (let room of vaults)
      if (room.bars.visible && state.stage >= 2) {
        room.door.rotation.y = room.a - 1.92 * (1 - Math.pow(Math.max(0, 1 - state.opened * 1.35), 3))
        if (state.opened > 1.6) room.bars.visible = false
      }
    beacon.visible = state.stage === 3
    car.root.position.set(
      state.auto.x,
      Math.max(
        0,
        Math.min(
          0.13,
          (Math.min(...[state.auto.x, state.auto.z].map((x) => Math.abs(x - 64 * Math.round(x / 64)))) -
            5.7) *
            0.2,
        ),
      ),
      state.auto.z,
    )
    car.root.rotation.y = -state.auto.yaw
    car.body.rotation.z = T.MathUtils.damp(car.body.rotation.z, state.steer * state.speed * 0.003, 6, dt)
    car.back.color.set(state.brake ? 0xff6135 : 0xff2810).multiplyScalar(state.brake ? 5.4 : 1.41)
    car.wheels.forEach((w) => (w.rotation.x -= (state.speed * dt) / 0.352))
    traffic.forEach((r, i) => {
      const dir = i % 2 ? 1 : -1
      const u = (((t * (6 + i) + i * 73) % 218) - 109) * dir
      r.position.set(u, 0, (i < 2 ? -64 : 64) + dir * 2.5)
      r.rotation.y = (-dir * PI) / 2
    })
    let changed = false
    for (let p of props)
      if (p.flying) {
        changed = true
        p.r.position.addScaledVector(p.velocity, dt)
        p.velocity.y -= 15 * dt
        p.r.rotation.x += dt * 5
        p.r.rotation.z += dt * 2
        if (p.r.position.y < 0) {
          p.r.position.y = 0.062
          p.r.rotation.x = PI / 2
          p.r.rotation.z = 0
          p.flying = false
        }
      }
    if (changed) syncBlocks()
  }
  let quality = 1,
    reflect = true
  function resize(scale = quality) {
    quality = scale
    let w = innerWidth,
      h = innerHeight
    const ratio = Math.min(devicePixelRatio, 1.6, Math.sqrt(1600000 / (w * h))) * scale
    renderer.setSize(Math.max(1, Math.floor(w * ratio)), Math.max(1, Math.floor(h * ratio)), false)
    renderer.getDrawingBufferSize(screen.value)
    lens.resize(screen.value.x, screen.value.y, scale)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    target.setSize(Math.max(1, Math.floor(w * ratio * 0.45)), Math.max(1, Math.floor(h * ratio * 0.45)))
    reflect = scale > 0.66
    wet.value = reflect ? 1 : 0
  }
  resize()
  addEventListener('resize', () => resize())
  function render() {
    if (reflect) {
      mirror.copy(camera)
      mirror.position.y *= -1
      mirror.rotation.x *= -1
      mirror.rotation.z *= -1
      road.visible = false
      renderer.setRenderTarget(target)
      renderer.render(scene, mirror)
      road.visible = true
      renderer.setRenderTarget(null)
    }
    cast()
    lens.draw(scene)
  }
  return { camera, render, setup, tick, props, traffic, streetFurniture, resize, renderer, hero }
}
