import * as T from 'three'

// The old leaf litter, new canopy fall, and the wake of the coupe share
// one instance buffer. Time and vehicle position are the only frame inputs.
export function leafLitterMaterial(time, car) {
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide })
  m.onBeforeCompile = (s) => {
    s.uniforms.airTime = time
    s.uniforms.coupe = car
    s.vertexShader =
      'uniform float airTime;uniform vec4 coupe;\n' +
      s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
      #include <beginnormal_vertex>
      vec3 base=instanceMatrix[3].xyz;
      float key=fract(base.x*.0134+base.z*.5891);
      float fall=step(4.,base.y);
      float age=fract(key*7.+airTime*(.068+key*.041));
      vec2 delta=base.xz-coupe.xy;
      float kick=(1.-smoothstep(.36,3.45,length(delta)))*smoothstep(3.,18.,abs(coupe.z));
      float spin=key*19.+airTime*(kick*3.+fall*.85);
      float lift=fall*(.35+1.15*sin(13.*age+key*39.))+kick*.85;
      float a=sin(spin),b=cos(spin),c=sin(lift),d=cos(lift);
      mat3 bend=mat3(b,0.,-a,a*c,d,b*c,a*d,-c,b*d);
      objectNormal=bend*objectNormal;
    `,
        )
        .replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      float ramp=smoothstep(.0,.1,age)*(1.-smoothstep(.86,1.,age));
      transformed=bend*transformed*(.52+key*.67)*mix(1.,ramp,fall);
      transformed.xz+=fall*vec2(sin(age*6.28+key*5.)*.87-sign(base.x)*age*3.1,age*2.55);
      transformed.y-=fall*age*(base.y-.15);
      transformed.y+=kick*(.16+.41*key);
      transformed.xz+=kick*delta*(.41+.31*key);
    `,
        )
  }
  return m
}

function planeLeaf() {
  const outline = [
    [-0.04, -0.73],
    [-0.5, -0.52],
    [-0.44, -0.31],
    [-0.83, -0.25],
    [-0.54, 0.0],
    [-0.73, 0.34],
    [-0.28, 0.21],
    [-0.34, 0.54],
    [-0.146, 0.46],
    [0, 1],
    [0.137, 0.46],
    [0.35, 0.58],
    [0.29, 0.2],
    [0.75, 0.33],
    [0.57, -0.03],
    [0.84, -0.24],
    [0.41, -0.32],
    [0.51, -0.54],
    [0.045, -0.73],
  ]
  const v = [0, 0.008, 0],
    idx = []
  for (let i = 0; i < outline.length; i++) {
    const [x, z] = outline[i]
    v.push(x * 0.079, 0.006 * x * x + 0.0025 * Math.cos(i * 3), z * 0.082)
    idx.push(0, i + 1, ((i + 1) % outline.length) + 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
export function sprayMaterial(time, speed, resolution) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { seconds: time, speed, pixels: resolution },
    vertexShader: `
      uniform float seconds,speed;
      uniform vec2 pixels;
      varying float density;
      void main(){
        float fast=smoothstep(5.,20.,abs(speed));
        float age=fract(position.y+seconds*(1.8+position.x));
        float r=position.z-.5;
        float side=position.x<.5?-1.:1.;
        float spread=fract(position.x*2.);
        vec3 p=vec3(side*(.84+r*(age+.17)*.91),.054+4.*age*(1.-age)*(.127+spread*.408)*fast,
           sign(speed)*(1.5+age*abs(speed)*(.104+.138*spread)));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(pixels.y*(.014+.051*age)/max(-eye.z,.1),1.,24.);
        density=fast*(1.-age)*(.15+.16*spread);
      }`,
    fragmentShader: `
     varying float density;
     void main(){
       vec2 uv=gl_PointCoord*2.-1.;
       float surface=max(0.,1.-dot(uv,uv));
       gl_FragColor=vec4(.78,.843,.91,surface*surface*density);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`,
  })
}

export function boulevardAir(scene, vehicle, time, resolution, rand) {
  const car = { value: new T.Vector4() },
    gear = { value: 0 }
  const leaves = new T.InstancedMesh(planeLeaf(), leafLitterMaterial(time, car), 1200)
  const shades = [0x96612d, 0x8d7726, 0xb6953b, 0x8d4422, 0xcc963b, 0x767636]
  const matrix = new T.Matrix4(),
    col = new T.Color()
  for (let i = 0; i < leaves.count; i++) {
    const side = i % 2 ? 1 : -1,
      block = i % 4 < 2 ? -1 : 1
    const falling = i < 64
    const x =
      side * (falling ? 6.58 + rand() * 1.31 : 5.94 + (rand() - 0.5) * (rand() < 0.89 ? 1.27 : 9.81))
    const z = block * (10.86 + rand() * 42.08)
    const y = falling ? 4.14 + rand() * 1.37 : Math.abs(x) > 6 ? 0.154 : 0.013
    leaves.setMatrixAt(i, matrix.makeTranslation(x, y, z))
    leaves.setColorAt(i, col.set(shades[i % shades.length]))
  }
  leaves.receiveShadow = true
  leaves.frustumCulled = false
  scene.add(leaves)
  const spray = new T.BufferGeometry()
  spray.setAttribute('position', new T.BufferAttribute(Float32Array.from({ length: 3 * 180 }, rand), 3))
  const mist = new T.Points(spray, sprayMaterial(time, gear, resolution))
  mist.frustumCulled = false
  vehicle.add(mist)
  return (auto, speed, low) => {
    gear.value = speed
    mist.visible = !low && Math.abs(speed) > 5
    car.value.set(auto.x, auto.z, speed, 0)
  }
}
