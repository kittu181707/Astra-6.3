// Static asset and renderer data checks. No app, event loop, input, or play session.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { flock } from '../src/square.js'
import { market } from '../src/market.js'
import { runner } from '../src/double.js'
import { motorPool } from '../src/convoy.js'
import { salon } from '../src/salon.js'
import { collection } from '../src/collection.js'
import { passage } from '../src/passage.js'
import * as T from 'three'
import { unpack } from '../src/wardrobe.js'
import { prepareCitizen } from '../src/passersby.js'
import { createThief } from '../src/thief.js'
import { vaultArt } from '../src/vault.js'
import { escapeRoutes } from '../src/getaway.js'
import { grandTourer } from '../src/car.js'
import { motion } from '../src/motion.js'
import { staticBatches } from '../src/sectors.js'
import { resolution, adaptiveResolution } from '../src/profiles.js'
{
  const picture = () => new T.Texture()
  const pieces = collection(picture, new T.CubeTexture())
  assert.equal(pieces.length, 5)
  for (const item of pieces) {
    const bounds = new T.Box3().setFromObject(item)
    const size = bounds.getSize(new T.Vector3())
    assert.ok(size.x > 0.2 && size.x < 1 && size.y > 0.2 && size.y < 0.8 && size.z < 0.9)
    item.traverse((mesh) => {
      if (!mesh.isMesh) return
      const g = mesh.geometry
      assert.ok(!g.index && g.attributes.position.count % 3 === 0)
      for (const att of Object.values(g.attributes)) assert.ok(att.array.every(Number.isFinite))
    })
  }
  let count = 0
  const add = (g, m, ...values) => {
    assert.ok(g && m && values.every(Number.isFinite))
    assert.ok(values.slice(3, 6).every((x) => x > 0))
    count++
  }
  const dummy = new T.MeshStandardMaterial()
  const base = new T.BoxGeometry()
  const assets = {
    add,
    box: (...args) => add(base, dummy, ...args.slice(0, 7)),
    beam: (a, b, r) => {
      assert.ok(a.distanceTo(b) > 0 && r > 0)
    },
    pole: base,
    plane: base,
    iron: dummy,
    stone: dummy,
    glass: dummy,
    glow: dummy,
    streetFurniture: [],
    avenue: { dial: base, ring: base, clockFace: dummy },
    shadow: dummy,
    wind: { value: 0 },
    rand: () => 0.5,
    planterLeaf: dummy,
    blossoms: base,
    picture,
  }
  passage(assets)
  assert.ok(count > 500)
  const start = count
  market(assets)
  assert.ok(count > start + 500)
  const birds = new T.Group()
  flock(birds, dummy, assets.rand)
  assert.equal(birds.children.length, 3)
  for (const mesh of birds.children) {
    assert.ok(mesh.isInstancedMesh)
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
  }
  console.log('Jewels, arcade, market and bird geometry checked')
}
function bytes(name) {
  const file = readFileSync(new URL('../public/' + name, import.meta.url))
  return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)
}
function checkMesh(g, label) {
  const { position, normal, uv } = g.attributes
  assert.ok(position.count > 0 && position.count === normal.count && normal.count === uv.count, label)
  assert.ok(g.index.count > 0 && g.index.count % 3 === 0, label)
  assert.ok(
    g.index.array.every((i) => i < position.count),
    label + ' index',
  )
  for (const [key, att] of Object.entries(g.attributes)) {
    assert.equal(att.count, position.count)
    assert.ok(att.array.every(Number.isFinite), label + ' ' + key)
  }
  for (let j = 0; j < position.count; j++) {
    const length = Math.hypot(normal.getX(j), normal.getY(j), normal.getZ(j))
    assert.ok(Math.abs(length - 1) < 0.001, label + ' normal ' + j + ' length ' + length)
  }
  g.computeBoundingBox()
  return g.index.count / 3
}
for (const name of ['tailor', 'person0', 'person1', 'person2', 'person3']) {
  const buf = bytes(name + '.bin')
  const { rest, parts } = name === 'tailor' ? unpack(buf) : prepareCitizen(buf)
  assert.equal(rest.length, 13)
  assert.ok(rest.every((v) => v.toArray().every(Number.isFinite)))
  assert.ok(rest[0].y > 0.75 && rest[0].y < 1.1)
  const bounds = new T.Box3()
  let triangles = 0
  for (const [part, g] of Object.entries(parts)) {
    const label = name + ' ' + part
    triangles += checkMesh(g, label)
    bounds.union(g.boundingBox)
    const { skinWeight, skinIndex, uv, color } = g.attributes
    assert.ok(
      color.array.every((x) => x >= 0 && x <= 1),
      label + ' ambient',
    )
    assert.ok(
      uv.array.every((x) => x >= 0 && x <= 1),
      label + ' UV',
    )
    assert.ok(
      skinIndex.array.every((i) => i < rest.length),
      label + ' bone index',
    )
    for (let i = 0; i < skinWeight.count; i++) {
      const w = skinWeight.array,
        n = i * 4
      assert.ok(Math.abs(w[n] + w[n + 1] + w[n + 2] + w[n + 3] - 1) < 1e-6, label + ' skin weights')
    }
  }
  assert.ok(triangles < (name === 'tailor' ? 42000 : 5500))
  assert.ok(Math.abs(bounds.min.y) < 0.02 && bounds.max.y > 1.43 && bounds.max.y < 2.16, name)
  console.log(name, triangles, 'triangles', Math.round(bounds.max.y * 100) + ' cm')
}
{
  const packed = bytes('stride.bin')
  assert.throws(() => motion(packed.slice(0, -2)))
  const sample = motion(packed)
  const table = new Int16Array(packed)
  for (let i = 0; i < table.length; i += 54) {
    for (let k = i + 2; k < i + 54; k += 4)
      assert.ok(Math.abs(Math.hypot(...table.subarray(k, k + 4)) - 30000) < 2, 'unit quaternion')
  }
  const rest = unpack(bytes('tailor.bin')).rest
  const actor = { rest, bones: rest.map(() => new T.Bone()) }
  let maxChange = 0
  for (const pace of [1.3, 2.5, 3.55, 5, 7.1]) {
    const last = actor.bones.map(() => new T.Quaternion())
    for (let frame = 0; frame <= 48; frame++) {
      sample(actor, frame / 48, pace)
      const hip = actor.bones[0].position
      assert.ok(hip.y > 0.8 && hip.y < 1.08 && Math.abs(hip.x) < 0.08)
      actor.bones.forEach((bone, i) => {
        assert.ok(Math.abs(bone.quaternion.length() - 1) < 1e-5)
        if (frame) maxChange = Math.max(maxChange, last[i].angleTo(bone.quaternion))
        last[i].copy(bone.quaternion)
      })
    }
  }
  assert.ok(maxChange < 0.33, 'joint discontinuity')
  console.log('Gaits validated, largest rotation step', T.MathUtils.radToDeg(maxChange).toFixed(1) + '°')
}
{
  // Check the assembled meshes in bind pose. Placeholder maps keep the
  // asset check independent of browser texture uploads and canvas APIs.
  const placeholder = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
  const maps = Object.fromEntries(
    ['quiff', 'quiff-n', 'oxford', 'tailoring', 'portrait', 'tweed', 'tweed-n', 'marble', 'patina'].map(
      (k) => [k, placeholder],
    ),
  )
  const { root } = createThief(bytes('tailor.bin'), maps)
  const picture = () => placeholder
  const library = new T.Group()
  runner(library, { root }, () => {})
  assert.equal(root.getObjectByName('suit').geometry, library.getObjectByName('suit').geometry)
  assert.notEqual(root.getObjectByName('suit').skeleton, library.getObjectByName('suit').skeleton)
  assert.ok(salon({ picture, maps, radial: placeholder, shadow: new T.MeshBasicMaterial() }).draw)
  const garage = new T.Group()
  const coupe = grandTourer()
  const controls = motorPool(
    garage,
    coupe,
    { root },
    new T.CubeTexture(),
    new T.MeshBasicMaterial(),
    picture,
    placeholder,
    new T.PointLight(),
  )
  assert.ok(controls.outfit && controls.frame)
  assert.ok(
    root.getObjectByName('suit').material.userData.dye.value.isColor ||
      root.getObjectByName('suit').material.userData.dye.value.isVector3,
  )
  assert.equal(garage.children.filter((child) => child.isGroup && child.visible === false).length, 3)
  const fixtures = new T.Group()
  const lock = vaultArt({ picture, maps, steel: new T.MeshStandardMaterial() })
  lock.equip(fixtures)
  escapeRoutes(fixtures, picture)
  for (const [collection, label] of [
    [root, 'Outfit'],
    [fixtures, 'Fittings'],
    [garage, 'Patrol and crew cars'],
  ]) {
    let triangles = 0
    collection.updateMatrixWorld(true)
    collection.traverse((item) => {
      assert.ok(item.matrixWorld.elements.every(Number.isFinite))
      if (!item.isMesh) return
      const g = item.geometry
      if (item.isSkinnedMesh) {
        const point = new T.Vector3()
        assert.ok(item.frustumCulled && item.boundingSphere)
        for (let n = 0; n < g.attributes.position.count; n++) {
          item.getVertexPosition(n, point)
          assert.ok(item.boundingSphere.containsPoint(point), item.name + ' exceeds rig envelope')
        }
      }
      assert.ok(item.material && g.attributes.position.count > 0)
      if (g.index) assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
      for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite), label)
      triangles += (g.index?.count ?? g.attributes.position.count) / 3
    })
    console.log(label, 'with accessories', triangles, 'triangles')
  }
}
for (const detailed of [false, true]) {
  const { root } = grandTourer(undefined, detailed)
  let n = 0
  root.traverse((part) => {
    if (part.isMesh) n += checkMesh(part.geometry, 'coachwork')
  })
  const box = new T.Box3().setFromObject(root, true)
  assert.ok(Math.abs(box.min.y) < 0.0001 && box.max.y > 1.3 && box.max.y < 1.45)
  assert.ok(box.max.x < 1.14 && box.min.x > -1.14 && box.max.z < 2.29 && box.min.z > -2.29)
  assert.ok(n < (detailed ? 34000 : 8000))
  console.log(detailed ? 'Coupe' : 'Traffic', n, 'triangles')
}
{
  const scene = new T.Scene(),
    batches = staticBatches(scene)
  const cam = new T.PerspectiveCamera(64, 1, 0.1, 100)
  const cells = []
  for (let i = 0; i < 100; i++)
    cells.push([new T.Matrix4().makeTranslation(0, 0, i < 50 ? -30 : 30), i < 50 ? 0xff0000 : 0x00ff00])
  batches.register(new T.BoxGeometry(), new T.MeshBasicMaterial(), cells, false)
  const mesh = scene.children[0]
  assert.equal(mesh.count, 100)
  const back = cam.clone()
  back.rotation.y = Math.PI
  batches.frame(cam, null)
  assert.equal(mesh.count, 50)
  assert.equal(mesh.instanceColor.getX(0), 1)
  batches.frame(back, null)
  assert.equal(mesh.count, 50)
  assert.equal(mesh.instanceColor.getY(0), 1)
  batches.frame(cam, back)
  assert.equal(mesh.count, 100)
  cam.rotation.y = Math.PI / 2
  batches.frame(cam, null)
  assert.equal(mesh.count, 0)
  batches.frame(back, null)
  assert.equal(mesh.count, 50)
}
{
  // Model subpixel trim and a wall sharing the same geometry and cell.
  const scene = new T.Scene(),
    batches = staticBatches(scene)
  const cam = new T.PerspectiveCamera(60, 1, 0.1, 250)
  const items = Array.from({ length: 80 }, (_, i) => {
    const k = i % 2 ? 0.03 : 1
    return [new T.Matrix4().makeScale(k, k, k).setPosition(0, 0, -42), i % 2 ? 0x0055ff : 0xff0000]
  })
  batches.register(new T.BoxGeometry(), new T.MeshBasicMaterial(), items, true)
  const mesh = scene.children[0]
  batches.frame(cam, null, 1080)
  assert.equal(mesh.count, 40)
  assert.equal(mesh.instanceColor.getX(0), 1)
  batches.frame(cam, null, 2160)
  assert.equal(mesh.count, 80)
  assert.equal(mesh.instanceColor.getZ(40), 1)
  cam.position.z = -38
  batches.frame(cam, null, 720)
  assert.equal(mesh.count, 80)
}
{
  const shift = adaptiveResolution()
  for (let i = 0; i < 41; i++) assert.equal(shift.observe(0.05), undefined)
  assert.ok(shift.observe(0.05) < 1)
  shift.reset()
  assert.equal(shift.observe(0.8), undefined)
  shift.reset()
  let quality = 1
  for (let i = 0; i < 12; i++) quality = shift.observe(0.24) ?? quality
  assert.equal(quality, 0.68)
  assert.equal(resolution(1920, 1080, 1, 0, quality).reflection, 0)
  for (let i = 0; i < 210; i++) quality = shift.observe(0.012) ?? quality
  assert.ok(quality > 0.68)
  for (const [mode, budget] of [2600000, 4210000, 1260000].entries()) {
    for (const [x, y] of [
      [3840, 2160],
      [2560, 1440],
      [375, 812],
      [1, 1],
    ]) {
      const { w, h, reflection } = resolution(x, y, 3, mode, 1)
      assert.ok(w * h <= budget && w > 0 && h > 0)
      assert.equal(reflection === 0, mode === 2)
    }
  }
}
console.log('Draw batches and pixel ceilings validated')
