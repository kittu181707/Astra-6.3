import * as T from 'three'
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
  renderer.toneMappingExposure = 0.93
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
  const [portrait, sky, ...textures] = await Promise.all([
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
  scene.backgroundRotation.y = scene.environmentRotation.y = 2.295
  scene.backgroundIntensity = 0.3
  scene.environmentIntensity = 0.23
  scene.fog = new T.FogExp2(0xe7aa77, 0.00348)
  scene.add(new T.HemisphereLight(0xffecd6, 0x9a8076, 0.51))
  const sun = new T.DirectionalLight(0xffbf79, 4.2)
  sun.position.set(-17, 29, -86)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -68, right: 68, bottom: -60, top: 60, near: 0.2, far: 210 })
  sun.shadow.normalBias = 0.035
  sun.shadow.bias = -0.00018
  sun.shadow.radius = 2
  scene.add(sun)
  const basic = (p) => new T.MeshBasicMaterial(p),
    mat = (p) => new T.MeshStandardMaterial(p)
  const cube = new T.BoxGeometry(),
    plane = new T.PlaneGeometry(),
    pole = new T.CylinderGeometry(1, 1, 1, 9)
  const stone = mat({ roughness: 0.78 }),
    iron = mat({ roughness: 0.33, metalness: 0.48 })
  const facade = mat({ map: textures[0], roughness: 0.83 })
  const glow = basic({ color: 0xffe7af, toneMapped: false })
  const shopsMat = [0, 1, 2].map((i) => {
    let map = textures[1].clone()
    map.repeat.y = 0.327
    map.offset.y = (2 - i) / 3 + 0.003
    map.needsUpdate = true
    return mat({
      map,
      emissiveMap: map,
      emissive: 0xffcf96,
      emissiveIntensity: 0.34,
      roughness: 0.84,
      envMapIntensity: 0.07,
    })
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
      obj.castShadow = !m.isMeshBasicMaterial && m !== facade && m !== paving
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
  const paving = surface(5, 10, 0xaaa39c, 0.87)
  const asphalt = surface(2, 38, 0x646874, 0.61)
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
  asphalt.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { mirrorTex: { value: target.texture }, screen, wet })
    s.fragmentShader =
      'uniform sampler2D mirrorTex; uniform vec2 screen; uniform float wet;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec2 coords=gl_FragCoord.xy/screen;
    coords.y=1.-coords.y;
    vec2 ripple=texture2D(normalMap,vNormalMapUv).rg-.5;
    float puddle=1.-smoothstep(.32,.76,texture2D(roughnessMap,vRoughnessMapUv*.37).g);
    coords+=ripple*vec2(.032,.115)*(1.15-puddle*.72);
    vec3 reflection=texture2D(mirrorTex,coords).rgb;
    float fres=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
    outgoingLight=mix(outgoingLight,reflection,wet*(.065+.24*puddle+.26*fres));
    #include <opaque_fragment>`,
      )
  }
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
        const k = cafe ? 0 : rand() > 0.53 ? 1 : 2
        if (s) vault(x, z, a, s)
        else {
          face(-0.28, 2.1, 11, 4.2, 0.54, ink)
          add(plane, shopsMat[k], x + sx * 0.022, 2.12, z + sz * 0.022, 10.92, 3.98, 1, 0xffffff, a)
          if (k === 0 || rand() < 0.32) {
            let tint = [0x93201d, 0x163428, 0x34313a][k]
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
        if (Math.abs(x) < 55 && Math.abs(z) < 55) {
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
  const leaf = picture(256, 256, (c) => {
    for (let i = 0; i < 820; i++) {
      const a = rand() * PI * 2,
        r = Math.sqrt(rand()) * 116
      c.fillStyle = ['#657039', '#a89842', '#7b8531', '#3c4b26', '#ca9243'][Math.floor(rand() * 5)]
      c.beginPath()
      c.ellipse(128 + r * Math.sin(a), 128 + r * Math.cos(a), 2 + rand() * 4, 1.5 + rand() * 2, a, 0, 7)
      c.fill()
    }
  })
  const leaves = new T.MeshLambertMaterial({ map: leaf, alphaTest: 0.45, side: T.DoubleSide })
  const wind = { value: 0 }
  leaves.onBeforeCompile = (s) => {
    s.uniforms.seconds = wind
    s.vertexShader =
      'uniform float seconds;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    transformed.x+=.035*uv.y*sin(seconds*1.3+instanceMatrix[3].x+uv.y*2.);
   `,
      )
  }
  function tree(x, z) {
    streetFurniture.push({ x, z })
    add(pole, stone, x, 2.5, z, 0.16, 5, 0.16, 0x48382b)
    for (let k = 0; k < 7; k++) {
      const dx = Math.cos(k * 2.4) * 1.46,
        dz = Math.sin(k * 2.4) * 1.46,
        y = 4.3 + rand() * 3.1
      beam(v(x, 2.45, z), v(x + dx, y, z + dz), 0.099, 0x493c30, stone)
      for (let j = 0; j < 5; j++)
        add(
          plane,
          leaves,
          x + dx + rand() - 0.5,
          y + rand() * 1.8,
          z + dz + rand() - 0.5,
          3.68,
          4.1,
          1,
          0xffffff,
          rand() * PI,
          rand() * 2 - 1,
          rand() * 3,
        )
    }
    add(plane, shadow, x, 0.144, z, 4, 4, 1, 0xffffff, 0, -PI / 2)
  }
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
    add(pole, glow, x, 4.1, z, 0.207, 0.62, 0.207)
    for (let a of [-1, 1])
      for (let b of [-1, 1]) box(x + 0.152 * a, 4.1, z + 0.152 * b, 0.038, 0.62, 0.038, ink)
    for (let i = 0; i < 2; i++) add(plane, aureole, x, 4.1, z, 2.8, 2.8, 1, 0xffffff, (i * PI) / 2)
    add(plane, shadow, x, 0.143, z, 1.6, 1.6, 1, 0xffffff, 0, -PI / 2)
  }
  for (let a of [0, PI / 2])
    for (let j of [-64, 0, 64]) {
      const place = (x, z, fn) => (a ? fn(z, j + x) : fn(j + x, z))
      for (let i = -100; i < 104; i += 4) {
        if (Math.abs(i % 64) < 11 || Math.abs(i % 64) > 53) continue
        place(0, i, (x, z) => box(x, 0.004, z, 0.105, 0.008, 1.7, 0xc7bb9c, stone, a))
      }
      for (let s of [-1, 1])
        for (let i of [-64, 0, 64]) {
          for (let k = -5; k <= 5; k++)
            place(k, i + s * 8, (x, z) => box(x, 0.006, z, 0.46, 0.009, 2.43, 0xd2c9b1, stone, a))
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
  const disk = new T.Sprite(
    new T.SpriteMaterial({
      map: radial,
      color: 0xffb556,
      blending: T.AdditiveBlending,
      transparent: true,
      opacity: 0.93,
      fog: false,
      depthWrite: false,
    }),
  )
  disk.position.set(-17, 24, -211)
  disk.scale.set(107, 98, 1)
  scene.add(disk)
  const sunCore = disk.clone()
  sunCore.material = disk.material.clone()
  sunCore.material.color.set(0xfff3c4)
  sunCore.scale.set(13, 13, 1)
  scene.add(sunCore)
  batch()
  const hero = createThief(portrait)
  scene.add(hero.root)
  const wander = pedestrians(scene, portrait, shadow)
  const cast = walkingShadow(scene, renderer, hero.root)
  const contact = new T.Mesh(plane, shadow)
  contact.rotation.x = -PI / 2
  contact.scale.set(1.31, 1.03, 1)
  scene.add(contact)
  const car = grandTourer()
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
  const board = new T.BoxGeometry(2.14, 0.22, 0.095),
    leg = new T.BoxGeometry(0.105, 0.86, 0.13)
  const stripes = picture(256, 32, (c) => {
    c.fillStyle = '#fff5dd'
    c.fillRect(0, 0, 256, 32)
    c.fillStyle = '#c53820'
    c.transform(1, 0, -0.55, 1, 0, 0)
    for (let i = 0; i < 300; i += 54) c.fillRect(i, 0, 27, 32)
  })
  const warning = mat({ map: stripes })
  function barrier(x, z, yaw, solid = false) {
    const r = new T.Group()
    for (let i of [-1, 1]) {
      const top = new T.Mesh(board, warning)
      top.position.y = 0.68 + i * 0.14
      r.add(top)
      const p = new T.Mesh(leg, stone)
      p.position.set(i * 0.79, 0.43, -0.11)
      r.add(p)
    }
    r.position.set(x, 0, z)
    r.rotation.y = yaw
    scene.add(r)
    props.push({ r, x, z, yaw, solid, active: true })
  }
  for (let s of [-1, 1]) {
    barrier(s * 4.5, -28, 0)
    barrier(s * 4.5, 38, 0)
    barrier(s * 32, 4, PI / 2)
  }
  for (let i = -4; i <= 4; i++) barrier(0, 0, 0, true)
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
      p.r.visible = p.active = true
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
    car.back.color.set(state.brake ? 0xff7b42 : 0xff2810)
    car.wheels.forEach((w) => (w.rotation.x -= (state.speed * dt) / 0.352))
    traffic.forEach((r, i) => {
      const dir = i % 2 ? 1 : -1
      const u = (((t * (6 + i) + i * 73) % 218) - 109) * dir
      r.position.set(u, 0, (i < 2 ? -64 : 64) + dir * 2.5)
      r.rotation.y = (-dir * PI) / 2
    })
    for (let p of props)
      if (p.flying) {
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
  }
  let quality = 1,
    reflect = true
  function resize(scale = quality) {
    quality = scale
    let w = innerWidth,
      h = innerHeight
    const ratio = Math.min(devicePixelRatio, 1.6, Math.sqrt(1600000 / (w * h))) * scale
    renderer.setSize(Math.floor(w * ratio), Math.floor(h * ratio), false)
    renderer.getDrawingBufferSize(screen.value)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    target.setSize(Math.floor(w * ratio * 0.45), Math.floor(h * ratio * 0.45))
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
    renderer.render(scene, camera)
  }
  return { camera, render, setup, tick, props, traffic, streetFurniture, resize, renderer, hero }
}
