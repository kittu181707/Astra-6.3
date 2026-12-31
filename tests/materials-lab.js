import { silk } from '../src/scarf.js'
import { echoMaterial } from '../src/double.js'
import { tapestryMaterial } from '../src/passage.js'
import { coachwork } from '../src/convoy.js'
import * as T from 'three'
import { wardrobeMaterials } from '../src/wardrobe.js'
import { pennantMaterial } from '../src/terrace.js'
import { citizenMaterial } from '../src/passersby.js'
import { leafLitterMaterial, sprayMaterial } from '../src/air.js'
import { movingShadows } from '../src/shadow.js'
import { daylight } from '../src/daylight.js'
import { weather, wetStreet } from '../src/surfaces.js'
import { leafMaterial } from '../src/canopy.js'
import { fabric, complexion } from '../src/thief.js'

export function verify() {
  const renderer = new T.WebGLRenderer()
  renderer.setSize(32, 32, false)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const sun = new T.DirectionalLight()
  sun.position.set(1, 2, 3)
  sun.castShadow = true
  sun.shadow.mapSize.set(32, 32)
  const camera = new T.PerspectiveCamera(62, 1, 0.05, 150)
  camera.position.z = 3
  const scene = new T.Scene()
  scene.fog = new T.FogExp2()
  scene.add(sun, new T.HemisphereLight(), new T.PointLight())
  const t = new T.DataTexture(new Uint8Array([99, 99, 254, 255]), 1, 1)
  t.needsUpdate = true
  const maps = Object.fromEntries(
    ['tweed', 'hide', 'patina', 'plane-tree', 'portrait', 'tailoring', 'quiff', 'oxford'].flatMap((k) => [
      [k, t],
      [k + '-n', t],
    ]),
  )
  const panel = new T.BoxGeometry()
  const white = new Float32Array(3 * panel.attributes.position.count).fill(1)
  panel.setAttribute('color', new T.BufferAttribute(white, 3))
  const standard = () => new T.MeshStandardMaterial({ map: t, normalMap: t, roughnessMap: t })
  const samples = [
    weather(standard(), maps, 0.7, 'facade'),
    weather(new T.MeshStandardMaterial(), maps, 0.8, 'paint'),
    leafMaterial(maps, { value: 0 }),
    pennantMaterial({ value: 0 }),
    fabric(false, maps),
    fabric(true, maps),
    complexion(),
    wetStreetMaterial(),
    ...Object.values(wardrobeMaterials(maps, complexion())),
    citizenMaterial(t, 0x874030),
  ]
  function wetStreetMaterial() {
    const m = standard()
    wetStreet(m, maps, t, { value: new T.Vector2(32, 32) }, { value: 1 })
    return m
  }
  for (const [i, m] of samples.entries()) {
    let obj
    if (i >= 8) {
      const p = panel.clone()
      const indexes = new Uint8Array(4 * p.attributes.position.count)
      const weights = indexes.map((_, j) => (j % 4 === 0 ? 255 : 0))
      p.setAttribute('skinIndex', new T.BufferAttribute(indexes, 4))
      p.setAttribute('skinWeight', new T.BufferAttribute(weights, 4, true))
      obj = new T.SkinnedMesh(p, m)
      const b = new T.Bone()
      obj.add(b)
      obj.bind(new T.Skeleton([b]))
      obj.frustumCulled = false
    } else obj = i < 4 ? new T.InstancedMesh(panel, m, 1) : new T.Mesh(panel, m)
    obj.position.x = (i - 3) * 0.39
    if (i >= 8) obj.layers.enable(2)
    obj.castShadow = obj.receiveShadow = true
    scene.add(obj)
  }
  const time = { value: 0 },
    vehicle = { value: new T.Vector4() }
  const leaves = new T.InstancedMesh(panel, leafLitterMaterial(time, vehicle), 1)
  leaves.setColorAt(0, new T.Color(0xa77413))
  leaves.receiveShadow = true
  const spray = new T.Points(panel, sprayMaterial(time, { value: 13 }, { value: new T.Vector2(32, 32) }))
  const banner = new T.InstancedMesh(panel, tapestryMaterial(t, time), 1)
  const coach = new T.Mesh(panel, new T.MeshPhysicalMaterial({ clearcoat: 1 }))
  coachwork(coach.material).value = 2
  scene.add(leaves, spray, banner, coach, new T.Mesh(panel, silk(maps)), new T.Mesh(panel, echoMaterial()))
  const probe = new T.WebGLCubeRenderTarget(16)
  new T.CubeCamera(0.1, 12, probe).update(renderer, scene)
  samples[0].envMap = probe.texture
  samples[0].needsUpdate = true
  scene.environment = probe.texture
  const lens = daylight(renderer, camera, sun)
  const cast = movingShadows(scene, renderer, sun)
  cast(new T.Vector3(), 0)
  lens.resize(32, 32, 1)
  lens.draw(scene, 1)
  cast(new T.Vector3(), 2)
  lens.resize(24, 24, 0.6)
  lens.draw(scene)
  const gl = renderer.getContext()
  gl.finish()
  const report = {
    programs: renderer.info.programs.length,
    comparisonDepth: !!sun.shadow.map?.depthTexture?.compareFunction,
    glError: gl.getError(),
  }
  probe.dispose()
  renderer.dispose()
  return report
}
