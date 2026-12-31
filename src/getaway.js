import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, PI } = Math
// Bake the separate metal fittings and lamps into two draws per assembly.
// Both landmarks are repositioned between contracts and never rebuilt.
function construction() {
  const root = new T.Group()
  const surfaces = [
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.411,
      metalness: 0.48,
      envMapIntensity: 0.81,
    }),
    new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  ]
  const parts = [[], []]
  function add(g, x, y, z, shade, lamp = 0) {
    const color = new T.Color(shade)
    if (lamp) color.multiplyScalar(lamp)
    const piece = g.index ? g.toNonIndexed() : g
    piece.translate(x, y, z)
    const rgb = new Float32Array(3 * piece.attributes.position.count)
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i)
    piece.setAttribute('color', new T.BufferAttribute(rgb, 3))
    parts[lamp ? 1 : 0].push(piece)
  }
  const box = (x, y, z, w, h, d, color, light = 0, angle = 0) =>
    add(new T.BoxGeometry(w, h, d).rotateZ(angle), x, y, z, color, light)
  const post = (x, y, z, r, h, color, light = 0) =>
    add(new T.CylinderGeometry(r, r, h, 12), x, y, z, color, light)
  const bulb = (x, y, z, r, color, light = 0) => add(new T.SphereGeometry(r, 10, 7), x, y, z, color, light)
  function finish() {
    parts.forEach((group, i) => {
      const mesh = new T.Mesh(mergeGeometries(group), surfaces[i])
      mesh.receiveShadow = !i
      group.forEach((g) => g.dispose())
      root.add(mesh)
    })
    return root
  }
  return { root, add, box, post, bulb, finish }
}

function signs(root, w, h, y, depth, art) {
  const material = new T.MeshStandardMaterial({
    map: art,
    emissiveMap: art,
    emissive: 0xfff1cc,
    emissiveIntensity: 0.61,
    roughness: 0.53,
  })
  art.anisotropy = 4
  const face = new T.PlaneGeometry(w, h)
  for (const side of [-1, 1]) {
    const text = new T.Mesh(face, material)
    text.position.set(0, y, depth * side)
    text.rotation.y = side === 1 ? 0 : PI
    root.add(text)
  }
}

function archway(picture) {
  const { root, add, box, post, bulb, finish } = construction()
  const jade = 0x173832,
    gold = 0xb99148,
    bronze = 0x694626
  const lamps = 0xffc454
  for (const s of [-1, 1]) {
    const x = s * 6.16
    box(x, 0.39, 0, 0.627, 0.774, 0.751, jade)
    post(x, 2.63, 0, 0.195, 3.83, jade)
    for (const y of [0.75, 0.89, 1.19, 4.17, 4.51, 4.719]) post(x, y, 0, 0.288, 0.103, gold)
    for (let i = 0; i < 8; i++) {
      post(x + 0.191 * sin((i * PI) / 4), 2.676, 0.191 * cos((i * PI) / 4), 0.017, 2.936, gold)
    }
    post(x, 4.373, 0, 0.226, 0.255, bronze)
    bulb(x, 4.966, 0, 0.273, 0xffdda1, 2.9)
    for (let y of [1.755, 2.75, 3.745]) {
      for (const a of [-1, 1])
        box(x, y + a * 0.091, 0.269, 0.071, 0.297, 0.037, lamps, 2.7, (s * a * PI) / 4)
    }
  }
  const path = (x) => 4.304 + 1.12 * (1 - (x / 6.16) ** 2)
  const line = Array.from({ length: 25 }, (_, i) => {
    const x = (i / 12 - 1) * 6.16
    return new T.Vector3(x, path(x), 0)
  })
  for (const [h, r, m] of [
    [0, 0.083, jade],
    [0.36, 0.067, gold],
    [-0.104, 0.042, gold],
  ]) {
    add(new T.TubeGeometry(new T.CatmullRomCurve3(line), 36, r, 8), 0, h, 0, m)
  }
  for (let i = -19; i <= 19; i++) {
    if (Math.abs(i) < 9) continue
    const x = i * 0.31,
      y = path(x)
    add(new T.TorusGeometry(0.143, 0.016, 5, 12), x, y + 0.175, 0, gold)
    bulb(x, y - 0.119, 0.052, 0.055, lamps, 3.96)
  }
  box(0, 5.39, 0, 5.56, 1.014, 0.294, gold)
  box(0, 5.39, 0, 5.467, 0.926, 0.331, jade)
  box(0, 6.253, 0, 0.62, 0.62, 0.176, gold, 0, PI / 4)
  for (const side of [-1, 1]) {
    box(0, 6.253, 0.101 * side, 0.451, 0.451, 0.041, lamps, 2.8, PI / 4)
  }
  const plate = picture(1536, 256, () => {})
  signs(root, 5.446, 0.905, 5.39, 0.17, plate)
  finish()
  return {
    root,
    update(route) {
      const ctx = plate.image.getContext('2d')
      ctx.fillStyle = '#10362d'
      ctx.fillRect(0, 0, 1536, 256)
      ctx.strokeStyle = '#bf9c5d'
      ctx.lineWidth = 5
      ctx.strokeRect(14, 14, 1508, 228)
      ctx.fillStyle = '#ffd882'
      ctx.font = 'bold 50px Georgia'
      ctx.textAlign = 'center'
      ctx.fillText('S  O  R  T  I  E', 768, 78)
      ctx.fillStyle = '#fff2cc'
      ctx.font = 'bold 103px Georgia'
      ctx.fillText(route.name.toUpperCase(), 768, 193, 1334)
      plate.needsUpdate = true
      root.position.set(route.x, 0, route.z)
      root.rotation.y = Math.atan2(-route.x, -route.z)
    },
  }
}

export function escapeRoutes(scene, picture) {
  const gate = archway(picture)
  const { root, box, post, bulb, finish } = construction()
  const black = 0x1c262e
  for (const s of [-1, 1]) {
    box(s * 0.708, 0.711, 0, 0.073, 1.24, 0.092, black)
    for (let j = 0; j < 4; j++) {
      const x = s * (1.19 + j * 2.16)
      post(x, 0.996, 0, 0.086, 0.11, black)
      bulb(x, 1.084, 0, 0.094, 0xf82712, 2.36)
    }
  }
  box(0, 1.382, 0, 2.168, 0.621, 0.123, 0xe2dfd2)
  const barrier = picture(768, 200, (c) => {
    c.fillStyle = '#182740'
    c.fillRect(0, 0, 768, 200)
    c.fillStyle = '#fcf7eb'
    c.font = 'bold 118px sans-serif'
    c.textAlign = 'center'
    c.fillText('P O L I C E', 384, 134)
    c.fillStyle = '#4388e3'
    c.fillRect(20, 164, 364, 16)
    c.fillStyle = '#ec3a25'
    c.fillRect(384, 164, 364, 16)
  })
  signs(root, 2.104, 0.554, 1.382, 0.066, barrier)
  finish()
  scene.add(gate.root, root)
  return {
    setup(job) {
      gate.update(job.exit)
      root.position.set(job.block.x, 0, job.block.z)
      root.rotation.y = job.block.x ? PI / 2 : 0
    },
    show(active) {
      gate.root.visible = active
    },
  }
}
