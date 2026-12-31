import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { stepLength } from './motion.js'
import { unpack, rig } from './wardrobe.js'

const { sin, cos, PI } = Math
const wrap = T.MathUtils.euclideanModulo
const damp = T.MathUtils.damp

// Four joint-weighted wardrobes, each drawn from a single atlas. All
// pedestrians with a given wardrobe share the mesh and texture.
export function prepareCitizen(data) {
  const { parts, rest } = unpack(data)
  for (const [name, g] of Object.entries(parts)) {
    const { uv, position, color } = g.attributes
    const column = Number(name === 'suit' || name === 'shoes'),
      top = Number(name !== 'shoes' && name !== 'hair')
    for (let i = 0; i < uv.count; i++) {
      // Keep UVs inside their quadrant, including the quiff's overhanging edge.
      uv.setXY(
        i,
        0.5 * (column + T.MathUtils.clamp(uv.getX(i), 0.002, 0.998)),
        0.5 * (top + T.MathUtils.clamp(uv.getY(i), 0.002, 0.998)),
      )
      if (name === 'gloves' && position.getY(i) < rest[4].y + 0.13) color.setXYZ(i, 0.119, 0.105, 0.133)
    }
  }
  return { parts: { outfit: mergeGeometries(Object.values(parts)) }, rest }
}
export async function cityWardrobe(loader) {
  return Promise.all(
    Array.from({ length: 4 }, async (_, i) => {
      const [img, data] = await Promise.all([
        loader.loadAsync('./person' + i + '.webp'),
        new T.FileLoader(loader.manager).setResponseType('arraybuffer').loadAsync('./person' + i + '.bin'),
      ])
      img.colorSpace = T.SRGBColorSpace
      return { model: prepareCitizen(data), img }
    }),
  )
}
export function citizenMaterial(map, coat) {
  const m = new T.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.22, side: T.DoubleSide })
  m.onBeforeCompile = (s) => {
    s.uniforms.jacket = { value: new T.Color(coat) }
    s.fragmentShader =
      'uniform vec3 jacket;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      if(vMapUv.x>.5&&vMapUv.y>.5){
        float fabric=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
        diffuseColor.rgb=mix(diffuseColor.rgb,jacket*(.024+fabric*3.26),.84);
      }
    `,
      )
  }
  return m
}

export function pedestrians(scene, wardrobes, shadow, animate) {
  const people = []
  const coats = [
    0x344e43, 0x9a3433, 0x3f5876, 0x9e6c54, 0x87634b, 0x253f40, 0x8e7557, 0x402d45, 0x252930, 0x925738,
    0x54798e, 0x34485b,
  ]
  const { smoothstep } = T.MathUtils
  const fixed = [
    // Three pairs converse outside the shops, clear of the doorways.
    [-8.85, 23.85, 2.83],
    [-8.56, 22.75, -0.31],
    [8.91, 12.57, 0.18],
    [8.97, 13.74, 3.42],
    [-8.91, -25.03, 0.24],
    [-8.57, -23.81, -2.79],
    // A local reading the folded paper at the back of the café.
    [-8.39, 18.66, PI, true],
  ]
  const count = 16 + fixed.length
  const shadows = new T.InstancedMesh(new T.PlaneGeometry(1.21, 1.02), shadow, count)
  shadows.frustumCulled = false
  scene.add(shadows)
  const o = new T.Object3D()
  for (let i = 0; i < count; i++) {
    const type = [2, 1, 0, 3, 1, 2, 3, 0, 2, 3, 0, 1, 3, 0, 1, 2, 3, 0, 2, 1, 0, 1, 2][i]
    const { model, img } = wardrobes[type]
    const root = new T.Group()
    const bones = rig(root, model, { outfit: citizenMaterial(img, coats[i % coats.length]) })
    const outfit = root.getObjectByName('outfit')
    const scale = 1.004 + 0.034 * sin(i * 34.4) - (type === 0 ? 0.047 : 0) + (type === 3 ? 0.041 : 0)
    root.scale.setScalar(scale)
    scene.add(root)
    const stop = fixed[i - 16]
    const travel = [11, 33, 6, 26, 14, 59, 43, 17, 24, 63, 2, 46, 3, 32, 21, 46][i] ?? 0
    people.push({
      root,
      outfit,
      ...bones,
      scale,
      stop,
      travel,
      pace: 1.02 + 0.23 * cos(i * 9),
      phi: i * 5.77,
      side: i % 2 ? 1 : -1,
      corner: i % 4 < 2 ? 1 : -1,
      cross: i >= 8 && i < 16,
      restY: model.rest[0].y,
      offset: 0,
      turn: 0,
    })
  }
  return (dt, player) => {
    let n = 0
    for (const actor of people) {
      const { root, hips, body, head, limbs, stop, pace, side, corner, cross, restY, scale } = actor
      const seat = stop?.[3]
      actor.phi +=
        dt * (stop ? 1.33 : (pace * PI * 2) / ((stepLength(1) * scale * actor.rest[0].y) / 0.982))
      const phase = actor.phi,
        step = cos(phase)
      let x, z, yaw
      if (stop) [x, z, yaw] = stop
      else {
        actor.travel = wrap(actor.travel + pace * dt, 78)
        const u = actor.travel,
          dir = u < 39 ? 1 : -1
        const along = corner * (12.4 + Math.min(u, 78 - u))
        const turn = Math.min(Math.abs(39 - u), u, 78 - u)
        const offset = side * (dir > 0 ? 7.59 : 8.25)
        x = cross ? along : offset
        z = cross ? offset : along
        // Keep the moving lanes inside the line of colonnade posts and
        // flower stalls. Ease out around the trees at the end of each terrace.
        if (cross && along > 0) z = side * (dir > 0 ? 7.23 : 7.81)
        if (!cross && along > 0) {
          const terrace = 1 - smoothstep(along, 17.75, 19.73)
          const open = side < 0 ? 7.15 : 7.33
          x = side * (open * terrace + Math.abs(offset) * (1 - terrace))
        }
        if (!(cross && along > 0)) {
          const trees = Math.max(
            1 - smoothstep(Math.abs(Math.abs(along) - 20), 0.36, 1.78),
            1 - smoothstep(Math.abs(Math.abs(along) - 44), 0.36, 1.78),
          )
          if (cross) z += side * trees * 0.54
          else x += side * trees * 0.54
        }
        yaw =
          (cross ? PI / 2 : 0) +
          (dir * corner < 0 ? PI : 0) +
          dir * PI * 0.5 * (1 - smoothstep(turn, 0, 0.83))
      }
      const d = Math.hypot(player.x - x, player.z - z)
      const avoid = 1 - smoothstep(d, 0.2, 2.44)
      actor.offset = damp(actor.offset, avoid * (stop ? 0.27 : 0.54), 6, dt)
      if (!seat) {
        const gap = cross ? z - player.z : x - player.x
        const away = gap > 0 ? 1 : -1
        if (cross) z += away * actor.offset
        else x += away * actor.offset
      }
      if (d < 24) actor.outfit.layers.enable(2)
      else actor.outfit.layers.disable(2)
      root.visible = d < 59
      if (!root.visible) continue
      root.position.set(x, 0.138, z)
      root.rotation.y = yaw
      o.position.set(x, 0.144, z)
      o.rotation.x = -PI / 2
      o.updateMatrix()
      shadows.setMatrixAt(n++, o.matrix)
      const attention =
        avoid *
        Math.atan2(
          sin(Math.atan2(player.x - x, player.z - z) - yaw),
          cos(Math.atan2(player.x - x, player.z - z) - yaw),
        )
      actor.turn = damp(actor.turn, T.MathUtils.clamp(attention, -0.72, 0.72), 4, dt)
      if (!stop) {
        animate(actor, phase / (PI * 2), 1)
        head.rotateY(actor.turn + 0.051 * sin(0.39 * phase))
        continue
      }
      hips.position.y = seat ? 0.59 / scale : restY
      hips.rotation.y = 0.032 * step
      body.rotation.set(seat ? 0.155 : 0.02 + 0.014 * sin(phase), 0.092 * step, 0.025 * sin(phase * 0.5))
      head.rotation.set(
        seat ? 0.205 : -0.014 + 0.039 * sin(phase * 0.77),
        actor.turn + 0.097 * sin(0.39 * phase),
        0.029 * step,
      )
      for (const limb of limbs) {
        const { side: s, thigh, shin, foot, shoulder, elbow } = limb
        const a = s * step
        const bend = 0.052
        thigh.rotation.set(seat ? -1.43 : -0.052 * s, 0, s * 0.048)
        shin.rotation.x = seat ? 1.54 : bend
        foot.rotation.set(-thigh.rotation.x - shin.rotation.x, 0.102 * s, 0)
        shoulder.rotation.set(seat ? -0.27 : 0.057 + a * 0.096, -s * 0.18, 0.173 * s)
        elbow.rotation.set(seat ? -1.15 : -0.437 - 0.289 * sin(phase + s), 0, -s * 0.104)
      }
    }
    shadows.count = n
    shadows.instanceMatrix.needsUpdate = true
  }
}
