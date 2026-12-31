import * as T from 'three'

// The city uses one static shadow map. The animated actor gets a small,
// independent silhouette pass with the same sunlight direction.
export function walkingShadow(scene, renderer, hero, sun) {
  const size = 8.6,
    dx = -sun.position.x / sun.position.y,
    dz = -sun.position.z / sun.position.y
  const target = new T.WebGLRenderTarget(256, 256, { depthBuffer: false })
  const silhouette = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, depthTest: false })
  const camera = new T.OrthographicCamera(-size / 2, size / 2, size / 2, -size / 2, 0.1, 9)
  camera.rotation.x = -Math.PI / 2
  camera.layers.set(2)
  // The shear maps height to a displacement on the ground plane.
  camera.projectionMatrix.elements[8] = (2 * dx) / size
  camera.projectionMatrix.elements[9] = (-2 * dz) / size
  camera.projectionMatrix.elements[12] = (2 * dx * 5) / size
  camera.projectionMatrix.elements[13] = (-2 * dz * 5) / size
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { silhouette: { value: null }, level: { value: 0 } },
    vertexShader: `
      varying vec2 st;
      varying vec3 worldPos;
      void main(){
        st=uv;
        worldPos=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(worldPos,1.);
      }`,
    fragmentShader: `
      uniform sampler2D silhouette;
      uniform float level;
      varying vec2 st;
      varying vec3 worldPos;
      void main(){
        vec2 lane=abs(mod(worldPos.xz+32.,64.)-32.);
        float sidewalk=step(6.,min(lane.x,lane.y));
        if(sidewalk!=level)discard;
        float r=mix(.009,.002,smoothstep(.14,.9,st.y));
        float mask=texture2D(silhouette,st).r*4.;
        for(int j=0;j<8;j++){
          float a=float(j)*.785398;
          mask+=texture2D(silhouette,st+r*vec2(sin(a),cos(a))).r;
        }
        gl_FragColor=vec4(.003,.005,.009,.63*mask/12.);
      }`,
  })
  const road = new T.Mesh(new T.PlaneGeometry(size, size), mat)
  road.rotation.x = -Math.PI / 2
  const pavement = road.clone()
  pavement.material = mat.clone()
  mat.uniforms.silhouette.value = target.texture
  pavement.material.uniforms.silhouette.value = target.texture
  pavement.material.uniforms.level.value = 1
  scene.add(road, pavement)
  function render() {
    const { x, y, z } = hero.position
    const visible = hero.visible && Math.abs(x) < 10
    road.visible = pavement.visible = visible
    if (!visible) return
    camera.position.set(x + dx, 5 + y, z + dz)
    road.position.set(camera.position.x, 0.014, camera.position.z)
    pavement.position.set(camera.position.x, 0.137, camera.position.z)
    const prev = scene.background
    scene.background = null
    scene.overrideMaterial = silhouette
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    scene.overrideMaterial = null
    scene.background = prev
    renderer.setRenderTarget(null)
  }
  return render
}
