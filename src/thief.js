import * as T from 'three'
import { stepLength } from './motion.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const { sin, cos, PI } = Math,
  tau = PI * 2
const { clamp, lerp, smoothstep, damp } = T.MathUtils
const vec = (...p) => new T.Vector3(...p)
import { rig, wardrobeMaterials, unpack } from './wardrobe.js'
const leather = 0x281e1a,
  gold = 0xc29657
function group(parent, x = 0, y = 0, z = 0) {
  const bone = new T.Group()
  parent.add(bone)
  bone.position.set(x, y, z)
  return bone
}
function mesh(pos, indices) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
// Each horizontal row describes the pattern at a different height, in metres.
// Small irregular changes to the radius form creases at the seams and joints.
function loft(rows, fold = 0, n = 24) {
  const p = [],
    idx = []
  // Subdivide the hero's patterns only. Bias the creases diagonally so they
  // gather at the elbow, knee and waist instead of forming concentric rings.
  const detailed = n >= 24 && fold > 0
  if (detailed)
    rows = rows.flatMap((row, i) => {
      if (i === rows.length - 1) return [row]
      const b = rows[i + 1],
        steps = Math.ceil((b[0] - row[0]) / 0.011)
      return Array.from({ length: steps }, (_, j) =>
        Array.from({ length: 5 }, (_, k) => lerp(row[k] ?? 0, b[k] ?? 0, j / steps)),
      )
    })
  rows.forEach(([y, w, d, z = 0, x = 0], i) => {
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n
      let wrinkle = fold * (0.31 * sin(5 * a + 12 * y) + 0.24 * cos(a * 3 - 23 * y))
      if (detailed) {
        const drape = y + 0.036 * sin(a * 1.0 + 9 * y) + 0.015 * cos(2 * a - y)
        const tension = 0.5 + 0.5 * cos(a * 2.0 + 24 * y)
        const ridge = Math.pow(0.5 + 0.5 * cos(drape * 107 + 1.1 * sin(a * 3)), 5)
        const gather = n === 40 ? Math.exp(-120 * (y - 0.158) ** 2) : 0.48 + 0.39 * cos(38 * y + 2 * a)
        wrinkle += fold * gather * (1.83 * ridge - 0.68) * (0.57 + tension)
        if (n === 24) wrinkle += 0.045 * Math.pow(Math.abs(cos(a)), 24)
      }
      p.push(x + w * sin(a) * (1 + wrinkle), y, z + d * cos(a) * (1 + wrinkle))
      const k = i * n + j,
        l = i * n + ((j + 1) % n)
      if (i) idx.push(k - n, l - n, k, k, l - n, l)
    }
  })
  const top = (rows.length - 1) * n
  for (let i = 1; i < n - 1; i++) idx.push(0, i + 1, i, top, top + i, top + i + 1)
  return mesh(p, idx)
}
function colorize(g, paint) {
  const pos = g.getAttribute('position')
  const arr = new Float32Array(pos.count * 3),
    c = new T.Color()
  for (let i = 0; i < pos.count; i++) {
    if (typeof paint === 'function') paint(c, pos.getX(i), pos.getY(i), pos.getZ(i), i)
    else c.set(paint)
    c.toArray(arr, 3 * i)
  }
  g.setAttribute('color', new T.BufferAttribute(arr, 3))
}
function tailor(bone, material) {
  const pieces = []
  function put(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
    for (let name in g.attributes) if (!['normal', 'position'].includes(name)) g.deleteAttribute(name)
    colorize(g, color)
    g.rotateX(rx)
    g.rotateY(ry)
    g.rotateZ(rz)
    g.translate(x, y, z)
    pieces.push(g)
  }
  function oval(color, x, y, z, w, h, d, ...angles) {
    put(new T.SphereGeometry(1, 14, 10).scale(w, h, d), color, x, y, z, ...angles)
  }
  function piping(points, r, color, n = 10) {
    put(new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => vec(...p))), n, r, 6), color)
  }
  function finish() {
    const joined = new T.Mesh(mergeGeometries(pieces), material)
    joined.receiveShadow = true
    joined.layers.enable(2)
    bone.add(joined)
    for (const piece of pieces) piece.dispose()
    return joined
  }
  return { put, oval, piping, finish }
}
function accessories(head, body, cloth) {
  const frames = tailor(
    head,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.198,
      metalness: 0.45,
      side: T.DoubleSide,
      envMapIntensity: 1.4,
    }),
  )
  for (const side of [-1, 1]) {
    const rim = new T.Shape()
    rim.moveTo(-0.032, 0.009)
    rim.bezierCurveTo(-0.032, 0.022, 0.03, 0.023, 0.032, 0.01)
    rim.bezierCurveTo(0.031, -0.019, 0.024, -0.022, 0.003, -0.022)
    rim.bezierCurveTo(-0.022, -0.022, -0.029, -0.018, -0.032, 0.009)
    frames.put(
      new T.ExtrudeGeometry(rim, {
        depth: 0.004,
        bevelSize: 0.0018,
        bevelThickness: 0.0016,
        bevelSegments: 2,
        curveSegments: 9,
      }),
      0x14191c,
      side * 0.037,
      0.133,
      0.124,
      -0.087,
      side * 0.271,
    )
    frames.piping(
      [
        [side * 0.067, 0.14, 0.118],
        [side * 0.077, 0.143, 0.094],
        [side * 0.081, 0.141, 0.021],
        [side * 0.078, 0.129, 0.0],
      ],
      0.0028,
      leather,
    )
    frames.oval(gold, side * 0.068, 0.141, 0.12, 0.002, 0.0017, 0.004)
    frames.piping(
      [
        [side * 0.015, 0.153, 0.123],
        [side * 0.034, 0.16, 0.12],
        [side * 0.055, 0.156, 0.1],
      ],
      0.003,
      0x231817,
    )
  }
  frames.piping(
    [
      [-0.01, 0.139, 0.134],
      [0, 0.143, 0.137],
      [0.01, 0.139, 0.134],
    ],
    0.0026,
    0x433428,
  )
  frames.finish()

  // Silk cravat, tucked through the lapels. The short trailing end follows
  // the upper spine and lifts at speed.
  const collar = tailor(body, cloth)
  collar.put(
    loft(
      [
        [0.556, 0.102, 0.102, 0.035],
        [0.569, 0.113, 0.106, 0.035],
        [0.587, 0.088, 0.106, 0.034],
        [0.606, 0.095, 0.095, 0.034],
        [0.614, 0.084, 0.088, 0.035],
      ],
      0.037,
      36,
    ),
    0x98222e,
  )
  collar.oval(0x882029, -0.059, 0.575, -0.039, 0.052, 0.034, 0.046, -0.12, 0.45, 0.39)
  collar.piping(
    [
      [-0.087, 0.59, -0.009],
      [-0.065, 0.591, -0.05],
      [0, 0.584, -0.07],
      [0.078, 0.594, -0.027],
      [0.092, 0.595, 0.03],
    ],
    0.003,
    0xd09b61,
  )
  collar.finish()
  const tail = group(body, -0.057, 0.572, -0.067)
  const scarf = tailor(tail, cloth)
  const p = [],
    idx = []
  for (let i = 0; i <= 24; i++) {
    const t = i / 24
    for (let j = 0; j <= 12; j++) {
      const s = j / 12 - 0.5
      p.push(
        -0.074 * sin(t * 2) + s * (0.08 + 0.024 * t),
        -0.34 * t + 0.038 * s * t * t,
        -0.082 * sin(1.91 * t) - 0.038 * t + 0.013 * sin(12 * s - 4 * t) + 0.006 * sin(t * 17 + s),
      )
      const k = i * 13 + j
      if (i && j) idx.push(k - 14, k - 13, k, k - 14, k, k - 1)
    }
  }
  scarf.put(mesh(p, idx), (c, x, y, z, i) => {
    const u = i % 13,
      v = Math.floor(i / 13)
    c.set(u === 1 || u === 11 || v === 22 ? 0xcb8c52 : v === 21 ? 0x552027 : 0xab2030)
  })
  scarf.finish()
  return tail
}
function carry(bone, material) {
  const b = tailor(bone, material)
  b.put(new RoundedBoxGeometry(0.51, 0.25, 0.208, 4, 0.079), 0x64402e)
  b.put(new RoundedBoxGeometry(0.54, 0.102, 0.22, 3, 0.044), leather, 0, -0.083, 0)
  for (let side of [-1, 1]) {
    const x = side * 0.133
    b.piping(
      [
        [x, -0.114, -0.101],
        [x, 0.04, -0.106],
        [x, 0.123, -0.05],
        [x, 0.128, 0.039],
        [x, 0.073, 0.099],
      ],
      0.014,
      0x382219,
    )
    b.put(new T.BoxGeometry(0.037, 0.033, 0.009), gold, x, 0.062, -0.112)
    b.put(new T.BoxGeometry(0.028, 0.022, 0.012), 0x291b14, x, 0.062, -0.113)
    for (const y of [-0.075, -0.052, 0.014, 0.043, 0.079])
      b.oval(0xb38856, x, y, -0.121, 0.003, 0.003, 0.002)
    b.piping(
      [
        [side * 0.227, -0.054, -0.098],
        [side * 0.251, 0.061, -0.054],
        [side * 0.244, 0.088, 0.035],
      ],
      0.005,
      0x815239,
    )
  }
  b.piping(
    [
      [-0.126, 0.07, -0.111],
      [-0.086, 0.174, -0.056],
      [0.067, 0.174, -0.056],
      [0.13, 0.068, -0.112],
    ],
    0.011,
    leather,
  )
  b.piping(
    [
      [-0.225, 0.106, 0],
      [0, 0.128, 0],
      [0.226, 0.106, 0],
    ],
    0.003,
    gold,
  )
  b.put(new T.BoxGeometry(0.069, 0.028, 0.016), gold, 0, 0.011, -0.103)
  b.finish()
}

// Project each swatch in joint space so the nap follows the garment as it moves.
// Smoothly weight the projections around a sleeve or shoe, avoiding a UV seam.
export function fabric(gloss, maps) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: gloss ? 0.46 : 0.87,
  })
  material.onBeforeCompile = (s) => {
    const swatch = gloss ? 'hide' : 'tweed'
    s.uniforms.grainMap = { value: maps[swatch] }
    s.uniforms.reliefMap = { value: maps[swatch + '-n'] }
    s.uniforms.polish = { value: gloss ? 1 : 0 }
    const vary = 'varying vec3 cut, panelNormal;\n'
    s.vertexShader =
      vary +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      cut=position;
      panelNormal=normal;
    `,
      )
    s.fragmentShader =
      vary +
      'uniform sampler2D grainMap,reliefMap;uniform float polish;uniform mat3 normalMatrix;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 p=cut*mix(1.93,2.6,polish);
      vec3 w=pow(abs(panelNormal),vec3(5.));
      w/=max(dot(w,vec3(1.)),.001);
      float yarn=dot(w,vec3(texture2D(grainMap,p.zy).r,texture2D(grainMap,p.xz).r,texture2D(grainMap,p.xy).r));
      diffuseColor.rgb*=clamp(1.+(yarn-.48)*1.9,.58,1.42);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      vec2 sx=texture2D(reliefMap,p.zy).rg-.5;
      vec2 sy=texture2D(reliefMap,p.xz).rg-.5;
      vec2 sz=texture2D(reliefMap,p.xy).rg-.5;
      vec3 nap=w.x*vec3(0.,sx.yx)+w.y*vec3(sy.x,0.,sy.y)+w.z*vec3(sz,0.);
      normal=normalize(normal+normalMatrix*nap*mix(.79,1.1,polish));
      roughnessFactor=clamp(roughnessFactor+(yarn-.5)*.32,.3,.98);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.1);
      outgoingLight+=edge*(.15+reflectedLight.directDiffuse*1.4)*vec3(.043,.055,.073)*(1.-polish);
      #include <opaque_fragment>`,
        )
  }
  return material
}

export function complexion() {
  const skin = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.74 })
  skin.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float backlight=max(0.,dot(-normal,normalize(mat3(viewMatrix)*vec3(.53,1.21,.9465))));
      float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      outgoingLight+=diffuseColor.rgb*vec3(.17,.071,.035)*(.33+backlight*edge);
      #include <opaque_fragment>`,
    )
  }
  return skin
}
export function createThief(data, maps, animate) {
  const root = new T.Group()
  const skeleton = rig(root, unpack(data), wardrobeMaterials(maps, complexion()))
  const { hips, body, head, limbs } = skeleton
  const shiny = fabric(true, maps)
  const tail = accessories(head, body, fabric(false, maps))
  const bag = group(body, -0.073, 0.073, -0.211)
  carry(bag, shiny)
  const strap = tailor(body, shiny)
  // A continuous curved strip over the right shoulder. Camber and edge
  // stitches follow the width of the leather even around the waist.
  const belt = new T.CatmullRomCurve3(
    [
      [0.049, 0.106, -0.192],
      [0.058, 0.16, -0.128],
      [0.066, 0.217, -0.111],
      [0.084, 0.32, -0.115],
      [0.107, 0.43, -0.119],
      [0.128, 0.482, -0.111],
      [0.139, 0.517, -0.095],
      [0.148, 0.554, -0.048],
      [0.144, 0.562, 0.044],
      [0.122, 0.506, 0.144],
      [0.056, 0.41, 0.184],
      [-0.059, 0.283, 0.187],
      [-0.152, 0.188, 0.146],
      [-0.176, 0.147, 0.095],
      [-0.177, 0.124, 0.021],
      [-0.171, 0.107, -0.092],
      [-0.19, 0.074, -0.187],
    ].map((p) => vec(...p)),
  )
  const points = [],
    triangles = [],
    seams = [[], []]
  const steps = 82
  for (let i = 0; i <= steps; i++) {
    const at = i / steps
    const origin = belt.getPointAt(at),
      along = belt.getTangentAt(at)
    const across = vec(1, 0, 0).addScaledVector(along, -along.x).normalize()
    const out = along.clone().cross(across)
    for (let j = 0; j <= 6; j++) {
      const u = j / 3 - 1
      const p = origin
        .clone()
        .addScaledVector(across, 0.026 * u)
        .addScaledVector(out, 0.0028 * (1 - u * u))
      points.push(...p.toArray())
      if (j === 0 || j === 6) seams[j === 0 ? 0 : 1].push(p)
      const k = i * 7 + j
      if (i && j) triangles.push(k - 8, k - 1, k, k - 8, k, k - 7)
    }
  }
  strap.put(mesh(points, triangles), (c, x, y, z, i) => {
    const edge = Math.abs((i % 7) - 3)
    c.set(edge === 2 && Math.floor(i / 7) % 2 ? 0xb08a5d : edge === 3 ? 0x26170f : 0x57382a)
  })
  for (const seam of seams)
    strap.piping(
      seam.map((p) => p.toArray()),
      0.0024,
      0x80503a,
      steps,
    )
  strap.put(new RoundedBoxGeometry(0.062, 0.053, 0.012, 2, 0.004), gold, 0.093, 0.362, -0.127, 0, 0, -0.207)
  strap.put(new T.BoxGeometry(0.044, 0.035, 0.014), leather, 0.093, 0.362, -0.127, 0, 0, -0.207)
  strap.put(new T.BoxGeometry(0.004, 0.027, 0.005), gold, 0.092, 0.357, -0.138, 0, 0, -0.207)
  strap.finish()
  let cycle = 0,
    weight = 0,
    running = 0,
    time = 0,
    pace = 0,
    facing = 0
  function reset(yaw) {
    facing = yaw
    pace = weight = running = time = cycle = 0
  }
  function move(dt, p, dx, dz, floor, looted) {
    const length = Math.hypot(dx, dz)
    const speed = dt ? Math.min(8, length / dt) : 0
    const angle = length > 0.0001 ? Math.atan2(dx, -dz) : facing
    const difference = Math.atan2(sin(angle - facing), cos(angle - facing))
    facing += difference * (1 - Math.exp(-dt * 18))
    time += dt
    const drive = smoothstep(speed, 0.1, 1.16)
    weight = damp(weight, drive, dt && drive > weight ? 21 : 12, dt)
    running = damp(running, smoothstep(speed, 1.9, 6.5), 16, dt)
    if (speed > 0.1) pace = weight < 0.26 || !pace ? speed : damp(pace, speed, 16, dt)
    const before = cycle
    cycle += length / stepLength(speed)
    const phase = cycle * tau
    const lift = weight * (0.023 + running * 0.022)
    root.position.set(p.x, floor, p.z)
    root.rotation.y = PI - facing
    // Set an asymmetrical resting pose before blending into the fitted tracks.
    // Each joint is reset in full so a previous run cannot leave a residual twist.
    const breath = sin(time * 2.53)
    hips.position.set(0.021 + 0.008 * cos(time * 0.83), 0.973, 0)
    hips.rotation.set(0, 0, 0)
    body.rotation.set(0.04 + breath * 0.008, 0.108 + 0.047 * sin(time * 0.76), 0.044)
    head.rotation.set(-0.012 + 0.018 * sin(time * 1.4), sin(time * 0.84) * 0.145, -0.062)
    for (const { thigh, shin, foot, shoulder, elbow, side } of limbs) {
      const bend = 0.144
      const angle = -0.117 * side - bend * 0.5
      thigh.rotation.set(angle, 0, 0.043 * side)
      shin.rotation.set(bend, 0, 0)
      foot.rotation.set(-angle - bend, 0.115 * side, 0)
      shoulder.rotation.set(
        0.215 + breath * 0.022 + side * 0.129,
        -side * 0.24,
        side * (0.18 + 0.014 * sin(time)),
      )
      elbow.rotation.set(-0.427 - side * 0.098, 0, -side * 0.105)
    }
    animate(skeleton, cycle, pace, weight)
    body.rotateZ(clamp(difference * 0.068, -0.128, 0.128))
    head.rotateY(-clamp(difference * 0.18, -0.24, 0.24))
    tail.rotation.x = 0.13 + 0.41 * weight + 0.32 * running + sin(time * 4.6) * (0.035 + 0.062 * weight)
    tail.rotation.z = 0.017 + 0.079 * sin(time * 3.12 + phase) * weight
    bag.scale.setScalar(looted ? 1 : 0.715)
    bag.position.z = looted ? -0.213 : -0.183
    bag.rotation.z = -0.197 + 0.066 * weight * cos(phase + 0.6)
    bag.position.y = 0.077 - lift * 0.62 * sin(phase * 2)
    bag.rotation.x = 0.088 + 0.13 * weight * cos(phase * 2)
    return Math.floor((cycle - 0.054) * 2) !== Math.floor((before - 0.054) * 2)
  }
  return { root, reset, move }
}
