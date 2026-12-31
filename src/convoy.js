import * as T from 'three'
import { grandTourer } from './car.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A decal in body space follows the original fender curvature with no depth fighting.
export function coachwork(panel) {
  const livery = { value: 0 }
  panel.onBeforeCompile = (shader) => {
    shader.uniforms.livery = livery
    shader.vertexShader =
      'varying vec3 carPos;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncarPos=position;')
    shader.fragmentShader =
      'uniform float livery;varying vec3 carPos;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec3 body=abs(carPos);
    float seam=max(.001,fwidth(body.x));
    float stripes=abs(body.x-.155);
    float pinstripe=1.-smoothstep(.006,.006+seam,abs(stripes-.132));
    float decal=1.-smoothstep(.109,.109+seam,stripes);
    if(livery>1.5&&body.y>.59){
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.023,.056,.085),decal);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.29,.042),pinstripe);
    }
    if(livery>.5&&livery<1.5&&body.x>.73){
      float line=abs(carPos.y-.345-.008*carPos.z);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.945,.627,.154),1.-smoothstep(.028,.037,line));
    }`,
      )
  }
  return livery
}
function wing(body) {
  const parts = []
  const piece = (w, h, d, x, y, z, angle) => {
    const g = new RoundedBoxGeometry(w, h, d, 2, 0.011)
    g.rotateX(angle).translate(x, y, z)
    parts.push(g)
  }
  for (const s of [-1, 1]) {
    piece(0.04, 0.189, 0.084, s * 0.53, 0.922, 1.89, 0.41)
    piece(0.019, 0.117, 0.269, s * 0.866, 1.023, 1.927, 0.16)
  }
  piece(1.737, 0.049, 0.234, 0, 1.016, 1.931, -0.116)
  const fin = new T.Mesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({ color: 0x20232b, roughness: 0.29, metalness: 0.37 }),
  )
  body.add(fin)
  fin.layers.enable(2)
  fin.receiveShadow = true
  return fin
}

export function motorPool(scene, car, hero, probe, shadow, picture, radial, pulse) {
  const stripes = coachwork(car.panel),
    fin = wing(car.body)
  const suit = hero.root.getObjectByName('suit').material
  const variants = { navy: [1.41, 1.91, 2.65], velvet: [4.85, 0.62, 0.89], silk: [0.63, 2.31, 1.69] }
  function outfit(c) {
    suit.userData.dye.value.fromArray(variants[c.suit] || variants.navy)
    suit.roughness = c.suit === 'silk' ? 0.49 : c.suit === 'velvet' ? 0.92 : 0.82
    car.panel.color.set({ vert: 0x154138, rosso: 0x96121a, ivory: 0xf9e7c9 }[c.car])
    stripes.value = { vert: 0, rosso: 1, ivory: 2 }[c.car]
    fin.visible = c.car !== 'vert'
    car.body.position.y = c.car === 'rosso' ? -0.035 : 0
    car.body.rotation.set(0, 0, 0)
  }
  const badge = picture(512, 128, (g) => {
    g.fillStyle = '#10284c'
    g.fillRect(0, 0, 512, 128)
    g.fillStyle = '#faf7ea'
    g.textAlign = 'center'
    g.font = 'bold 68px Arial'
    g.fillText('P O L I C E', 256, 85)
    g.fillStyle = '#387ddb'
    g.fillRect(0, 105, 255, 14)
    g.fillStyle = '#eb4f3c'
    g.fillRect(255, 105, 257, 14)
  })
  const doors = new T.MeshBasicMaterial({ map: badge })
  const dark = new T.MeshStandardMaterial({ color: 0x1d252c, roughness: 0.32, metalness: 0.57 })
  const colors = [0x3399ff, 0xff3418]
  const flares = colors.map(
    (color) =>
      new T.SpriteMaterial({
        map: radial,
        color,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
  )
  const markers = colors.map((color) => new T.MeshBasicMaterial({ color }))
  const bar = new RoundedBoxGeometry(0.438, 0.104, 0.24, 1, 0.024)
  const plane = new T.PlaneGeometry()
  const make = (ghost) => {
    const vehicle = grandTourer(ghost ? 0x128485 : 0xebe9df, false)
    const root = vehicle.root
    root.traverse((part) => {
      if (!part.isMesh) return
      if (part.material.metalness > 0.38) part.material.envMap = probe
      part.layers.enable(2)
      if (ghost) {
        const m = new T.MeshBasicMaterial({
          color: part.material === vehicle.panel ? 0x41deda : 0x09212f,
          transparent: true,
          opacity: 0.59,
          depthWrite: false,
        })
        part.material = m
        part.layers.disable(2)
      }
    })
    const shade = new T.Mesh(plane, shadow)
    shade.rotation.x = -Math.PI / 2
    shade.position.y = 0.025
    shade.scale.set(4, 8, 1)
    root.add(shade)
    if (!ghost) {
      root.scale.set(1, 1.06, 1.04)
      const bridge = new T.Mesh(new T.BoxGeometry(1.02, 0.08, 0.249), dark)
      bridge.position.set(0, 1.381, 0.21)
      root.add(bridge)
      for (let i = 0; i < 2; i++) {
        const k = 2 * i - 1
        const light = new T.Mesh(bar, markers[i])
        light.position.set(0.244 * k, 1.469, 0.21)
        root.add(light)
        const halo = new T.Sprite(flares[i])
        halo.position.copy(light.position)
        halo.position.y += 0.08
        halo.scale.set(1.8, 1.42, 1)
        root.add(halo)
        const logo = new T.Mesh(plane, doors)
        logo.position.set(0.919 * k, 0.563, 0.05)
        logo.scale.set(1.18, 0.269, 1)
        logo.rotation.y = (k * Math.PI) / 2
        root.add(logo)
      }
      const hood = new T.Mesh(plane, doors)
      hood.position.set(0, 0.78, -1.48)
      hood.rotation.set(-Math.PI / 2 + 0.092, 0, Math.PI)
      hood.scale.set(1.15, 0.28, 1)
      root.add(hood)
    }
    scene.add(root)
    root.visible = false
    return root
  }
  const one = make(false),
    two = one.clone(),
    echo = make(true)
  scene.add(two)
  const chase = [one, two]

  const ring = new T.Mesh(
    new T.TorusGeometry(2.65, 0.085, 6, 52),
    new T.MeshBasicMaterial({ color: 0xffce55 }),
  )
  ring.material.color.multiplyScalar(1.76)
  ring.rotation.x = Math.PI / 2
  scene.add(ring)
  const marker = new T.Group()
  for (const side of [-1, 1]) {
    const glint = new T.Mesh(
      new T.OctahedronGeometry(0.54),
      new T.MeshStandardMaterial({
        color: 0xffc74e,
        roughness: 0.21,
        metalness: 0.64,
        envMap: probe,
        emissive: 0xff9c23,
        emissiveIntensity: 0.64,
      }),
    )
    glint.position.x = side * 2.66
    glint.scale.set(0.65, 1.55, 0.65)
    marker.add(glint)
  }
  scene.add(marker)
  function set(mesh, p) {
    mesh.visible = !!p
    if (p) {
      mesh.position.set(p.x, 0, p.z)
      mesh.rotation.y = -p.yaw
    }
  }
  function frame(t, s) {
    const actors = s.pursuit.cars
    let nearest = Infinity
    const phase = Math.sin(t * 9.5) * 0.5 + 0.5
    for (let i = 0; i < 2; i++) {
      set(chase[i], actors[i])
      if (!actors[i]) continue
      const d = Math.hypot(actors[i].x - s.auto.x, actors[i].z - s.auto.z)
      if (d < nearest) {
        nearest = d
        pulse.position.copy(chase[i].position)
        pulse.position.y = 1.98
      }
      const a = i === 0 ? phase : 1 - phase
      markers[i].color.set(colors[i]).multiplyScalar(0.62 + 4.4 * a)
      flares[i].opacity = 0.24 + 0.69 * a
    }
    if (actors.length) {
      pulse.intensity = nearest < 29 ? 11.4 * (1 - 0.7 * T.MathUtils.smoothstep(nearest, 18, 29)) : 0
      pulse.color.set(colors[1]).lerp(markers[0].color, phase * 0.46)
    }
    set(echo, s.pursuit.decoys[0])
    marker.visible = ring.visible = !!s.waypoint && s.stage === 3
    if (marker.visible) {
      ring.position.set(s.waypoint.x, 0.057, s.waypoint.z)
      marker.position.set(s.waypoint.x, 1.36 + 0.17 * Math.sin(t * 2.8), s.waypoint.z)
      marker.rotation.y = s.waypoint.x === s.waypoint.z ? -0.785 : 0.785
      marker.children.forEach((g) => (g.rotation.y = t * 2))
    }
  }
  return { outfit, frame }
}
