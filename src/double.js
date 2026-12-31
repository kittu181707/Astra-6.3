import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { stepLength } from './motion.js'
import { ground } from './follow.js'

// Reuse the wardrobe mesh and the authored gait, with an independent skeleton.
// A double just has a job and a destination, no history of player inputs.
export function echoMaterial() {
  const tint = new T.MeshStandardMaterial({
    color: 0x11485a,
    emissive: 0x086b7a,
    roughness: 0.35,
    transparent: true,
    opacity: 0.67,
  })
  tint.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
   float profile=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   outgoingLight+=vec3(.16,.88,1.)*profile*profile;
   #include <opaque_fragment>`,
    )
  }
  return tint
}
export function runner(scene, hero, animate) {
  const twin = clone(hero.root)
  const bones = twin.getObjectByName('suit').skeleton.bones
  const rest = bones.map((b) => b.position.clone())
  const tint = echoMaterial()
  twin.traverse((p) => {
    if (!p.isMesh) return
    p.layers.disable(2)
    p.material = tint
    p.castShadow = false
  })
  const pin = new T.Mesh(
    new T.OctahedronGeometry(0.126),
    new T.MeshBasicMaterial({ color: 0x84f4ff, transparent: true }),
  )
  pin.position.y = 2.12
  twin.add(pin)
  scene.add(twin)
  twin.visible = false
  return (scout) => {
    twin.visible = !!scout
    if (!scout) return
    const { x, z, elapsed } = scout
    const run = scout.guide ? elapsed : Math.min(elapsed, 2.9)
    twin.position.set(x, ground(x, z), z)
    twin.rotation.y = scout.angle ?? -2.026 + 0.461 * T.MathUtils.smoothstep(elapsed, 2.6, 3.13)
    animate({ bones, rest }, (run * 3.59) / stepLength(3.59), 3.59)
    const settle = scout.guide ? 0 : T.MathUtils.smoothstep(elapsed, 2.67, 2.98)
    if (settle > 0) {
      for (const b of bones) b.quaternion.slerp(unit, settle * 0.96)
      bones[1].rotateX(0.226 * settle)
      bones[7].rotateX(-0.85 * settle)
      bones[12].rotateX(-0.65 * settle)
    }
    const opacity =
      T.MathUtils.smoothstep(elapsed, 0, 0.22) *
      (1 -
        (scout.guide
          ? T.MathUtils.smoothstep(elapsed, 2.78, 3.23)
          : T.MathUtils.smoothstep(elapsed, 4.38, 5)))
    tint.opacity = opacity * 0.69
    pin.material.opacity = opacity
    pin.rotation.y = elapsed * 3
  }
}
const unit = new T.Quaternion()
