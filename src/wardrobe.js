import * as T from 'three'

// Fitted MakeHuman clothing and skin share one skeleton. The pack stores
// metres at 0.1 mm precision, with normalized normals, UV, AO and 4 weights.
export function unpack(data) {
  const stream = new DataView(data)
  let at = 0
  const take = (C, n) => {
    const a = new C(data, at, n)
    at += C.BYTES_PER_ELEMENT * n
    return a
  }
  const rest = Array.from({ length: 13 }, () => new T.Vector3().fromArray(take(Float32Array, 3)))
  const parts = {}
  for (const name of ['face', 'gloves', 'suit', 'shoes', 'hair']) {
    const n = stream.getUint32(at, true),
      count = stream.getUint32(at + 4, true)
    at += 8
    const vertex = take(Int16Array, n * 9)
    const pos = new Float32Array(n * 3),
      normal = new Float32Array(n * 3),
      uv = new Float32Array(n * 2),
      colour = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 3; j++) {
        pos[i * 3 + j] = vertex[i * 9 + j] * 0.0001
        normal[i * 3 + j] = vertex[i * 9 + 3 + j] / 30000
        colour[i * 3 + j] = vertex[i * 9 + 8] / 30000
      }
      uv[2 * i] = vertex[i * 9 + 6] / 30000
      uv[2 * i + 1] = vertex[i * 9 + 7] / 30000
    }
    const g = new T.BufferGeometry()
    const set = (label, a, size, norm = false) =>
      g.setAttribute(label, new T.BufferAttribute(a, size, norm))
    set('position', pos, 3)
    set('normal', normal, 3)
    set('uv', uv, 2)
    set('color', colour, 3)
    set('skinIndex', take(Uint8Array, 4 * n), 4)
    // Re-normalize after quantization. Otherwise a small error also scales
    // the skeleton's global translation as characters move away from origin.
    const weights = new Float32Array(take(Uint8Array, 4 * n))
    for (let k = 0; k < weights.length; k += 4) {
      const sum = weights[k] + weights[k + 1] + weights[k + 2] + weights[k + 3]
      if (!sum) throw Error('Unweighted wardrobe vertex')
      for (let j = 0; j < 4; j++) weights[k + j] /= sum
    }
    set('skinWeight', weights, 4)
    g.setIndex(new T.BufferAttribute(take(Uint16Array, count), 1))
    parts[name] = g
  }
  if (at !== data.byteLength) throw Error('Unexpected wardrobe data')
  return { parts, rest }
}

export function wardrobeMaterials(maps, skin) {
  const material = (p) => new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, ...p })
  skin.map = maps.portrait
  skin.color.set(0xffe2ce)
  const suit = material({ map: maps.tailoring, roughness: 0.82, normalMap: maps['tweed-n'] })
  suit.userData.dye = { value: new T.Vector3(1.41, 1.91, 2.65) }
  suit.onBeforeCompile = (s) => {
    s.uniforms.dye = suit.userData.dye
    s.uniforms.weave = { value: maps.tweed }
    s.fragmentShader =
      'uniform vec3 dye; uniform sampler2D weave;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      #include <map_fragment>
      float dark=1.-smoothstep(.052,.31,diffuseColor.g);
      vec2 grainUV=vMapUv*6.25;
      float wool=texture2D(weave,grainUV).r;
      diffuseColor.rgb=mix(diffuseColor.rgb, (diffuseColor.rgb+.007)*dye,dark);
      diffuseColor.rgb*=clamp(.37+1.34*wool,.68,1.23);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      vec3 threads=texture2D(normalMap,grainUV).rgb*2.-1.;
      threads.xy*=.36;
      normal=normalize(tbn*threads);
      roughnessFactor=clamp(roughnessFactor+(wool-.46)*1.45,.39,.97);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      outgoingLight+=diffuseColor.rgb*(.21+grazing*.48)+grazing*vec3(.013,.019,.026);
      #include <opaque_fragment>`,
        )
  }
  return {
    face: skin,
    gloves: material({ color: 0x382824, roughness: 0.46 }),
    suit,
    shoes: material({ map: maps.oxford, roughness: 0.34 }),
    hair: material({
      map: maps.quiff,
      normalMap: maps['quiff-n'],
      normalScale: new T.Vector2(0.52, 0.52),
      color: 0x8d766b,
      alphaTest: 0.32,
      roughness: 0.66,
    }),
  }
}

export function rig(root, { rest, parts }, materials) {
  const bones = rest.map(() => new T.Bone())
  const parents = [-1, 0, 1, 0, 3, 4, 1, 6, 0, 8, 9, 1, 11]
  bones.forEach((bone, i) => {
    const j = parents[i]
    bone.position.copy(rest[i])
    if (j !== -1) bone.position.sub(rest[j])
    ;(j === -1 ? root : bones[j]).add(bone)
  })
  root.updateMatrixWorld(true)
  const skeleton = new T.Skeleton(bones)
  for (const [name, g] of Object.entries(parts)) {
    const item = new T.SkinnedMesh(g, materials[name])
    item.name = name
    item.bind(skeleton, new T.Matrix4())
    item.receiveShadow = true
    if (name !== 'outfit') item.layers.enable(2)
    // A fixed local envelope covers the full stride, including arm swing.
    // The main view, puddles and shadow pass can now cull bones independently
    // without reskinning vertices on the CPU to rebuild bounds each frame.
    item.boundingSphere = new T.Sphere(new T.Vector3(0, 0.96, 0), 1.55)
    root.add(item)
  }
  const limbs = [3, 8].map((i, k) => {
    const [thigh, shin, foot, shoulder, elbow] = bones.slice(i, i + 5)
    return { thigh, shin, foot, shoulder, elbow, side: k === 0 ? -1 : 1 }
  })
  return { bones, rest, hips: bones[0], body: bones[1], head: bones[2], limbs }
}
