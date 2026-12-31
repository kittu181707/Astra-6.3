import * as T from 'three'
const { sin, cos } = Math

export function silk(maps) {
  const cloth = new T.MeshPhysicalMaterial({
    color: 0x8d1023,
    side: T.DoubleSide,
    roughness: 0.64,
    sheen: 1,
    sheenColor: 0xe66856,
    sheenRoughness: 0.58,
    normalMap: maps['tweed-n'],
    normalScale: new T.Vector2(0.25, 0.25),
  })
  cloth.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec2 ribbon;\n' +
      s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nribbon=uv;')
    s.fragmentShader =
      'varying vec2 ribbon;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    vec2 warp=ribbon*vec2(1.,3.25);
    float hem=min(min(warp.x,1.-warp.x),warp.y);
    float thread=max(fwidth(hem),.005);
    float band=abs(hem-.075);
    float gold=1.-smoothstep(.016,.016+thread,band);
    gold+=1.-smoothstep(.004,.004+thread,abs(band-.039));
    vec2 yarn=fract(warp*6.)-.5;
    float diamond=abs(yarn.x)+abs(yarn.y);
    float brocade=smoothstep(.097,.21,diamond)*(1.-smoothstep(.27,.38,diamond));
    vec2 leaf=vec2(abs(warp.x-.5),warp.y-.575);
    float tip=length(leaf*vec2(1.,.78));
    float rays=cos(8.*atan(leaf.x,max(.001,abs(leaf.y))));
    float compass=1.-smoothstep(.023,.023+thread,abs(tip-.145-.06*rays));
    gold+=compass+1.-smoothstep(.023,.023+thread,tip);
    diffuseColor.rgb*=.86+.17*brocade;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.51,.166),clamp(gold,0.,1.));
   `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
    #include <roughnessmap_fragment>
    roughnessFactor-=.24*clamp(gold,0.,1.);
   `,
        )
  }
  return cloth
}
// Short damped chain at the centre of the silk. Bends propagate down the
// free end, so the trailing hem keeps moving after a sudden change in pace.
export function silkTail(body, maps) {
  const rows = 30,
    cols = 16
  const g = new T.PlaneGeometry(1, 1, cols, rows)
  const tail = new T.Mesh(g, silk(maps))
  tail.layers.enable(2)
  tail.receiveShadow = true
  tail.position.set(-0.057, 0.572, -0.067)
  body.add(tail)
  const angle = new Float32Array(rows + 1)
  const lean = new Float32Array(rows + 1)
  const position = g.attributes.position
  position.setUsage(T.DynamicDrawUsage)
  g.attributes.normal.setUsage(T.DynamicDrawUsage)
  g.boundingSphere = new T.Sphere(new T.Vector3(0, -0.157, -0.126), 0.526)
  function move(dt, t, walking, run, turn) {
    let x = 0,
      y = 0,
      z = 0
    const drag = 0.26 * walking + 0.56 * run
    const weight = dt > 0 ? 1 - Math.exp(-dt * 58) : 1
    for (let i = 0; i <= rows; i++) {
      const v = i / rows
      const angleGoal =
        0.424 +
        0.446 * Math.exp(-v * 12) +
        drag * (0.22 + v) +
        (0.109 + 0.237 * drag) * sin(5 * t - 7 * v) * v
      const sideGoal =
        -0.22 -
        0.073 * cos(2 * t - 4 * v) +
        Math.min(0.72, Math.max(-0.72, -turn * 0.83)) * v +
        0.128 * v * sin(t * 3.62 - v * 7)
      angle[i] += weight * ((i ? 0.42 * angle[i - 1] + 0.58 * angleGoal : angleGoal) - angle[i])
      lean[i] += weight * ((i ? 0.48 * lean[i - 1] + 0.52 * sideGoal : sideGoal) - lean[i])
      if (i) {
        x += (0.416 / rows) * sin(lean[i])
        y -= (0.416 / rows) * cos(angle[i]) * cos(lean[i])
        z -= (0.416 / rows) * sin(angle[i]) * cos(lean[i])
      }
      const twist = 0.27 * sin(t * 2.21 - 5 * v) * v + 0.18 * v
      for (let j = 0; j <= cols; j++) {
        const u = j / cols - 0.5
        const fold = 0.009 * cos(13 * u - 4 * v + t * 0.68) + 0.0052 * sin(17 * v - 5 * t + 6 * u)
        const width = (0.088 + 0.056 * v) * u
        position.setXYZ(
          i * (cols + 1) + j,
          x + width * cos(twist),
          y + width * 0.23 * v + sin(angle[i]) * fold,
          z + width * sin(twist) - cos(angle[i]) * fold,
        )
      }
    }
    position.needsUpdate = true
    g.computeVertexNormals()
  }
  move(0, 0, 0, 0, 0)
  return move
}
