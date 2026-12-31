import { flock } from './square.js'
import { market } from './market.js'
import { runner } from './double.js'
import { salon } from './salon.js'
import { passage } from './passage.js'
import { showcases } from './collection.js'
import { motorPool } from './convoy.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { staticBatches } from './sectors.js'
import { resolution } from './profiles.js'
import { architecture } from './avenue.js'
import { daylight } from './daylight.js'
import { details, weather, wetStreet } from './surfaces.js'
import { makeTrees } from './canopy.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { vaultArt } from './vault.js'
import { terrace } from './terrace.js'
import { furnish } from './street.js'
import { movingShadows } from './shadow.js'
import { boulevardAir } from './air.js'
import { motion } from './motion.js'
import { createThief } from './thief.js'
import { pedestrians, cityWardrobe } from './passersby.js'
import { escapeRoutes } from './getaway.js'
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
export async function createWorld(canvas, progress = () => {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.01
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(68, 1, 0.055, 610)
  camera.rotation.order = 'YXZ'
  const manager = new T.LoadingManager()
  manager.onProgress = (_, loaded, total) =>
    progress(loaded === total ? 'Building the boulevard…' : 'Loading Paris · ' + loaded + ' / ' + total)
  const tex = new T.TextureLoader(manager)
  const names = [
    'paris',
    'shops',
    'granite',
    'granite-n',
    'granite-orm',
    ...['concrete_pavement'].flatMap((a) => ['Diffuse', 'nor_gl', 'Rough'].map((b) => a + '_' + b)),
  ]
  const [maps, crowd, tailoring, tracks, sky, ...textures] = await Promise.all([
    details(tex),
    cityWardrobe(tex),
    new T.FileLoader(manager).setResponseType('arraybuffer').loadAsync('./tailor.bin'),
    new T.FileLoader(manager).setResponseType('arraybuffer').loadAsync('./stride.bin'),
    new HDRLoader(manager).loadAsync('./clouds.hdr'),
    ...names.map((n) => tex.loadAsync('./' + n + '.webp')),
    tex.loadAsync('./safe.webp'),
  ])
  maps.twilight = { value: 0 }
  textures.forEach((t, i) => {
    t.anisotropy = 4
    if (i <= 2 || i === 8 || names[i].endsWith('Diffuse')) t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
  })
  sky.mapping = T.EquirectangularReflectionMapping
  scene.background = scene.environment = sky
  scene.backgroundRotation.set(0, -0.46, 0)
  scene.environmentRotation.copy(scene.backgroundRotation)
  scene.backgroundIntensity = 0.94
  scene.environmentIntensity = 0.36
  scene.fog = new T.FogExp2(0x9eafbe, 0.00233)
  const hemi = new T.HemisphereLight(0xd2e6ff, 0xd4b5a1, 1.08)
  scene.add(hemi)
  const sun = new T.DirectionalLight(0xffe3ba, 4.71)
  sun.position.set(-42, 110, -127)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -74, right: 74, bottom: -73, top: 84, near: 0.2, far: 290 })
  sun.shadow.normalBias = 0.035
  sun.shadow.bias = -0.00018
  sun.shadow.radius = 1.16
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
  const glow = basic({ color: new T.Color(0xffd88d).multiplyScalar(2.31), toneMapped: false })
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
        emissiveIntensity: 0.21,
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
    opacity: 0.205,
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
  const batches = staticBatches(scene)
  const batch = () => {
    for (let { g, m, list } of sets.values())
      batches.register(g, m, list, !m.isMeshBasicMaterial && !m.transparent && m !== facade && m !== paving)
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
  const asphalt = surface(2, 146, 0x999f9f, 0.72)
  asphalt.normalScale.set(0.91, 0.91)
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

  const steel = mat({ color: 0x253033, roughness: 0.39, metalness: 0.58 })
  const safeFace = mat({
    map: textures[8],
    emissiveMap: textures[8],
    emissive: 0xffedc2,
    emissiveIntensity: 0.285,
    roughness: 0.52,
    bumpMap: textures[8],
    bumpScale: 0.003,
    metalness: 0.23,
  })
  const lampInside = new T.PointLight(0xffce8d, 10, 6, 1.5)
  scene.add(lampInside)
  const interior = vaultArt({ add, plane, pole, stone, iron, picture, glow, steel, maps })
  function vault(x, z, a, s) {
    const sx = Math.sin(a),
      sz = Math.cos(a)
    function part(u, y, f, w, h, d, c, m) {
      box(x + u * sz + sx * f, y, z - u * sx + sz * f, w, h, d, c, m, a)
    }
    interior.room(part, x, z, a)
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
    const lever = interior.equip(door)
    vaults.push({ door, lever, a, s, current: false })
    part(0, 3.699, -3, 2, 0.04, 0.55, 0xffe1ae, glow)
  }
  const trim = new RoundedBoxGeometry(1, 1, 1, 1, 0.048)
  const blossoms = new T.IcosahedronGeometry(1, 0)
  const planterLeaf = new T.MeshLambertMaterial({
    map: maps['plane-tree'],
    alphaTest: 0.3,
    side: T.DoubleSide,
  })
  const glass = new T.MeshStandardMaterial({
    color: 0x6f7f89,
    metalness: 0.68,
    roughness: 0.15,
    transparent: true,
    opacity: 0.235,
    depthWrite: false,
    envMapIntensity: 1.72,
  })
  const avenue = architecture({ add, box, beam, plane, pole, stone, iron, glass, picture, rand })
  function building(bx, bz) {
    add(plane, paving, bx, 0.13, bz, 52, 52, 1, 0xffffff, 0, -PI / 2)
    box(bx, 0.025, bz, 52, 0.2, 52, 0x908980)
    box(bx, 2, bz, 31, 4, 31, ink)
    const h = 12.15 + rand() * 3.55 + (bx === 32 && bz === -32 ? 0.51 : 0)
    avenue.skyline(bx, bz, h)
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
        const k = cafe
          ? 0
          : x === 10 && Math.abs(z - 15.5) < 0.1
            ? 5
            : 1 + ((i + Math.abs(block * 3) + Math.round((2 * a) / PI) + 6) % 5)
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
        const tint = [0xffe5c8, 0xebded3, 0xd7dbdc, 0xf0c4ac, 0xdcc4a4, 0xfff7ec][k]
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
          avenue.bay({ k, h, detail, face, x, z })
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

  // Tapered iron lattice. Keep the observation deck and antenna inside
  // the opening camera's vertical field, even on a wide desktop display.
  const landmarkZ = -319
  const frames = [
    [0, 21.8, 8.1],
    [8, 18.9, 6.6],
    [14.6, 16.52, 5.75],
    [20.7, 14.39, 5.23],
    [23.6, 13.37, 4.9],
    [33.8, 9.23, 4.05],
    [42.0, 6.97, 3.58],
    [50, 5.83, 3.39],
    [63, 4.19, 3.02],
    [78, 3, 2.58],
    [96, 1.94, 2.18],
    [105, 1.58, 1.97],
  ]
  // Only the four outward faces of each leg need diagonal braces.
  for (const sign of [-1, 1])
    for (const side of [-1, 1]) {
      const node = (i, a, b) => {
        const [y, r, w] = frames[i]
        return v(sign * (r + (a * w) / 2), y, landmarkZ + side * (r + (b * w) / 2))
      }
      for (let i = 1; i < frames.length; i++) {
        const n = i > 7 ? 5 : 3
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            const p = node(i - 1, a, b),
              q = node(i, a, b)
            beam(p, q, i > 6 ? 0.47 : 0.81, 0x453833)
            const alt = node(i - 1, -a, b),
              end = node(i, -a, b)
            for (let j = 0; j < n; j++) {
              const low = p.clone().lerp(q, j / n),
                high = alt.clone().lerp(end, (j + 1) / n)
              beam(low, high, 0.235, 0x3c3331)
              if (b === 1 && a === 1) beam(low, alt.clone().lerp(end, j / n), 0.26, 0x50413c)
            }
          }
      }
    }
  for (const [h, w] of [
    [20.78, 36.2],
    [41.85, 19.84],
    [104.85, 7.53],
  ]) {
    for (const [level, ratio, depth, tint] of [
      [-0.67, 0.968, 0.68, 0x3d3735],
      [0.07, 1, 0.74, 0x514640],
      [0.79, 0.962, 0.49, 0x382e2d],
    ]) {
      box(0, h + level, landmarkZ, w * ratio, depth, w * ratio, tint, iron)
    }
    for (let i = -4; i <= 4; i++)
      box(i * w * 0.102, h + 1.57, landmarkZ + w * 0.433, w * 0.081, 1.16, 0.63, 0x5e5951, iron)
  }
  for (const sign of [-1, 1]) {
    const path = (a) =>
      v(15.13 * Math.cos(a), 4.4 + 14.95 * Math.sin(a), landmarkZ + sign * (15.3 - 0.76 * Math.sin(a)))
    for (let k = 0; k < 24; k++) {
      const p = path((k * PI) / 24)
      beam(p, path(((k + 1) * PI) / 24), 0.91, 0x42322b)
      if (k > 4 && k < 20) beam(p, v(p.x, 19.98, p.z), 0.184, 0x513828)
    }
  }
  for (const [y, sz, h] of [
    [106.64, 4.56, 2.72],
    [108.6, 3.22, 1.29],
    [111.48, 1.16, 5.4],
    [116.53, 0.55, 6.23],
  ])
    box(0, y, landmarkZ, sz, h, sz, 0x4b403b, iron)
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
        place(0, i, (x, z) => box(x, 0.004, z, 0.105, 0.008, 1.7, 0xa29678, roadPaint, a))
      }
      for (let s of [-1, 1])
        for (let i of [-64, 0, 64]) {
          for (let k = -5; k <= 5; k++)
            place(k, i + s * 8, (x, z) => box(x, 0.006, z, 0.46, 0.009, 2.43, 0xd2c9b1, roadPaint, a))
          for (let side of [-1, 1]) {
            place(side * 6.54, i + s * 10.93, lamp)
            place(side * 7.16, i + s * 20, (x, z) => {
              if (x < 12 || x > 52 || Math.abs(z) > 9) tree(x, z)
            })
            if (s > 0) place(side * 6.56, i + s * 32, lamp)
          }
        }
    }
  for (const [x, z] of [
    [6.73, 24.38],
    [-6.73, 36.9],
    [6.97, -27.8],
    [-6.8, -35],
    [-6.72, 46.5],
    [6.72, -49.8],
    [-6.71, 7.36],
    [6.72, -7.24],
  ])
    tree(x, z)
  const tip = terrace({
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
  })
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
  market({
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
  })
  const roof = passage({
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
  progress('Lighting the street…')
  await new Promise((resolve) => requestAnimationFrame(resolve))
  const probe = new T.WebGLCubeRenderTarget(128, { type: target.texture.type })
  const probeCamera = new T.CubeCamera(0.25, 92, probe)
  probeCamera.position.set(coupe.x * 0.4, 1.82, coupe.z - 1)
  const baseRoad = new T.MeshBasicMaterial({ map: textures[2], color: 0x919296 })
  road.material = baseRoad
  probeCamera.update(renderer, scene)
  road.material = asphalt
  baseRoad.dispose()
  roof.envMap = glass.envMap = iron.envMap = asphalt.envMap = probe.texture
  roof.needsUpdate = glass.needsUpdate = iron.needsUpdate = true
  const animate = motion(tracks)
  const hero = createThief(tailoring, maps, animate)
  scene.add(hero.root)
  const double = runner(scene, hero, animate)
  const wander = pedestrians(scene, crowd, shadow, animate)
  const cast = movingShadows(scene, renderer, sun)
  const contact = new T.Mesh(plane, shadow)
  contact.rotation.x = -PI / 2
  contact.scale.set(1.31, 1.03, 1)
  scene.add(contact)
  const car = grandTourer()
  car.root.traverse((part) => {
    if (part.isMesh) part.layers.enable(2)
    if (part.material?.metalness > 0.38) part.material.envMap = probe.texture
  })
  scene.add(car.root)
  const birds = flock(scene, shadow, rand)
  const air = boulevardAir(scene, car.root, wind, screen, rand)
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
  const traffic = Array.from({ length: 4 }, () => new T.Object3D())
  const template = grandTourer(0xffffff, false)
  const fleet = template.body.children.map(({ geometry, material }) => {
    if (material.metalness > 0.38) material.envMap = probe.texture
    const m = new T.InstancedMesh(geometry, material, traffic.length)
    m.receiveShadow = true
    m.frustumCulled = false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    if (material.isMeshPhysicalMaterial) {
      for (const [i, tint] of [0x63372a, 0x334660, 0x665744, 0xbcae9a].entries())
        m.setColorAt(i, new T.Color(tint))
    }
    scene.add(m)
    return m
  })
  const trafficShadows = new T.InstancedMesh(plane, shadow, traffic.length)
  trafficShadows.frustumCulled = false
  scene.add(trafficShadows)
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
  const routes = escapeRoutes(scene, picture)
  const prizes = showcases(scene, picture, probe.texture, radial)
  const pool = motorPool(scene, car, hero, probe.texture, shadow, picture, radial, lampInside)
  function select(job) {
    prizes.select(job)
    lampInside.intensity = 10
    lampInside.color.set(0xffce8d)
    lampInside.position.set(Math.sign(job.target.x) * 11.9, 2.82, job.target.z)
    for (let room of vaults) {
      room.door.rotation.y = room.a
      room.lever.rotation.z = 0
      room.current = room.s === job.target
    }
  }
  function setup(job, career) {
    select(job)
    pool.outfit(career)
    birds.reset()
    // Keep sun direction fixed for the shared shadow map. Shift the ratio
    // of sky, warm direct light and practical lights between contracts.
    const dusk = job.dusk
    hemi.color.set(dusk ? 0x94b6ff : 0xd5e6ff)
    hemi.groundColor.set(dusk ? 0xb88f89 : 0xceaf94)
    hemi.intensity = dusk ? 0.85 : 1.11
    sun.color.set(dusk ? 0xffac78 : 0xffdfaf)
    sun.intensity = dusk ? 1.36 : 5.19
    scene.fog.color.set(dusk ? 0x626d91 : 0xacc1d1)
    scene.fog.density = dusk ? 0.00265 : 0.00218
    scene.backgroundIntensity = dusk ? 0.22 : 1.02
    scene.environmentIntensity = dusk ? 0.185 : 0.344
    for (const m of shopsMat) m.emissiveIntensity = dusk ? 0.69 : 0.24
    for (const m of [glass, iron, asphalt, car.panel, roof]) {
      m.userData.noon ??= m.envMapIntensity
      m.envMapIntensity = m.userData.noon * (dusk ? 0.46 : 1)
    }
    aureole.opacity = dusk ? 0.455 : 0.189
    maps.twilight.value = Number(dusk)
    lens.twilight.value = Number(dusk)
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
    routes.setup(job)
  }
  function tick(t, dt, state) {
    focus = state.stage === 2 ? 1 - T.MathUtils.smoothstep(state.opened, 0.95, 1.45) : 0
    wind.value = t
    air(state.auto, state.speed, profile === 2)
    tip.visible = state.stage === 0
    prizes.frame(t, state)
    pool.frame(t, state)
    double(state.scout || state.guide)
    birds.update(t, dt, state.driving ? state.auto : hero.root.position)
    wander(dt, state.driving ? state.auto : hero.root.position)
    contact.visible = hero.root.visible
    contact.position.copy(hero.root.position)
    contact.position.y += 0.018
    for (let room of vaults)
      if (room.current && state.stage >= 2) {
        const unlatch = T.MathUtils.smoothstep(state.opened, 0, 0.31)
        room.lever.rotation.z = ((-2 * PI) / 3) * unlatch
        room.door.rotation.y = room.a - 1.92 * T.MathUtils.smootherstep(state.opened, 0.19, 0.88)
      }
    routes.show(state.stage === 3)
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
    car.body.rotation.x = T.MathUtils.damp(car.body.rotation.x, state.accel * 0.034, 7, dt)
    car.body.rotation.z = T.MathUtils.damp(car.body.rotation.z, state.steer * state.speed * 0.003, 6, dt)
    car.back.color.set(state.brake ? 0xff6135 : 0xff2810).multiplyScalar(state.brake ? 5.4 : 1.41)
    car.wheels.forEach((w) => {
      w.rotation.order = 'YXZ'
      w.rotation.x -= (state.speed * dt) / 0.352
      if (w.position.z < 0) w.rotation.y = -state.steer * 0.379
    })
    traffic.forEach((r, i) => {
      const dir = i % 2 ? 1 : -1
      const u = (((t * (6 + i) + i * 73) % 218) - 109) * dir
      r.position.set(u, 0, (i < 2 ? -64 : 64) + dir * 2.5)
      r.rotation.y = (-dir * PI) / 2
      r.updateMatrix()
      for (const mesh of fleet) mesh.setMatrixAt(i, r.matrix)
      o.position.set(u, 0.021, r.position.z)
      o.rotation.set(-PI / 2, r.rotation.y, 0, 'YXZ')
      o.scale.set(3.9, 7.4, 1)
      o.updateMatrix()
      trafficShadows.setMatrixAt(i, o.matrix)
    })
    for (const mesh of fleet) mesh.instanceMatrix.needsUpdate = true
    trafficShadows.instanceMatrix.needsUpdate = true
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
    profile = 0,
    reflect = true,
    focus = 0
  function resize(scale = quality, mode = profile) {
    quality = scale
    profile = mode
    const { w, h, reflection, optical } = resolution(
      Math.max(1, innerWidth),
      Math.max(1, innerHeight),
      devicePixelRatio,
      mode,
      scale,
    )
    renderer.setSize(w, h, false)
    renderer.getDrawingBufferSize(screen.value)
    lens.resize(w, h, optical)
    camera.aspect = Math.max(1, innerWidth) / Math.max(1, innerHeight)
    camera.updateProjectionMatrix()
    target.setSize(Math.max(1, Math.floor(w * reflection)), Math.max(1, Math.floor(h * reflection)))
    reflect = reflection > 0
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
    }
    batches.frame(camera, reflect ? mirror : null, screen.value.y)
    // Supply the shadow samplers before either colour view draws the scene.
    cast(hero.root.visible ? hero.root.position : car.root.position, profile)
    if (reflect) {
      // Only the street samples this view. Skip rows beyond the mirrored
      // horizon, allowing for the maximum puddle distortion and filtering.
      const horizon = 0.5 + 0.5 * Math.tan(camera.rotation.x) * camera.projectionMatrix.elements[5]
      const firstRow = Math.max(
        0,
        Math.min(target.height - 1, Math.floor((horizon - 0.066) * target.height) - 2),
      )
      target.scissor.set(0, firstRow, target.width, target.height - firstRow)
      target.scissorTest = firstRow > 0
      road.visible = false
      renderer.setRenderTarget(target)
      renderer.render(scene, mirror)
      road.visible = true
      renderer.setRenderTarget(null)
    }
    lens.draw(scene, focus)
  }
  let gallery
  function display(rect, subject, c, dt) {
    gallery ??= salon({
      renderer,
      hero,
      car,
      prizes,
      pool,
      probe: probe.texture,
      shadow,
      radial,
      maps,
      picture,
    })
    if (subject.type === 'car') {
      air(car.root.position, 0, true)
      car.back.color.set(0xff2810).multiplyScalar(1.41)
    }
    gallery.draw(rect, subject, c, dt)
  }
  return {
    camera,
    render,
    display,
    setup,
    select,
    retarget: (job) => routes.setup(job),
    impulse: v,
    tick,
    props,
    traffic,
    streetFurniture,
    resize,
    renderer,
    hero,
  }
}
