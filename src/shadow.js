import * as T from 'three'

// Project the moving silhouettes along the same direction as the baked
// street shadow. A single R8 texture covers nearby people and the coupe.
// Snap its centre to texels so planted feet stay stable while orbiting.
export function movingShadows(scene, renderer, sun) {
  const size = 34,
    dx = -sun.position.x / sun.position.y,
    dz = -sun.position.z / sun.position.y
  const target = new T.WebGLRenderTarget(1024, 1024, { format: T.RedFormat, depthBuffer: false })
  const silhouette = new T.MeshBasicMaterial({
    color: 0xffffff,
    side: T.DoubleSide,
    depthTest: false,
    fog: false,
    toneMapped: false,
  })
  const camera = new T.OrthographicCamera(-size / 2, size / 2, size / 2, -size / 2, 0.1, 9)
  camera.rotation.x = -Math.PI / 2
  camera.layers.set(2)
  // With the camera five metres up, shear Y onto the ground along sunlight.
  camera.projectionMatrix.elements[8] = (2 * dx) / size
  camera.projectionMatrix.elements[9] = (-2 * dz) / size
  camera.projectionMatrix.elements[12] = (2 * dx * 5) / size
  camera.projectionMatrix.elements[13] = (-2 * dz * 5) / size
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  const uniforms = {
    maskMap: { value: target.texture },
    sunDepth: { value: null },
    sunMatrix: { value: sun.shadow.matrix },
    comparison: { value: false },
    levels: { value: new T.Vector2(dx / size, -dz / size) },
  }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec2 st;
      varying vec3 worldPos;
      void main(){
        st=uv;
        worldPos=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(worldPos,1.);
      }`,
    fragmentShader: `
      uniform sampler2D maskMap;
      uniform highp sampler2DShadow sunDepth;
      uniform mat4 sunMatrix;
      uniform vec2 levels;
      uniform bool comparison;
      varying vec2 st;
      varying vec3 worldPos;
      void main(){
        vec2 lane=abs(mod(worldPos.xz+32.,64.)-32.);
        bool sidewalk=min(lane.x,lane.y)>6.;
        if(sidewalk!=(worldPos.y>.1))discard;
        vec2 p=st+levels*worldPos.y;
        float mask=texture2D(maskMap,p).r*3.;
        const vec2 k=vec2(.00128,.00052);
        mask+=texture2D(maskMap,p+k).r+texture2D(maskMap,p-k).r;
        mask+=texture2D(maskMap,p+vec2(k.y,-k.x)).r+texture2D(maskMap,p+vec2(-k.y,k.x)).r;
        if(mask<.002)discard;
        float fade=1.-smoothstep(.38,.495,max(abs(st.x-.5),abs(st.y-.5)));
        vec3 at=(sunMatrix*vec4(worldPos+vec3(0.,.061,0.),1.)).xyz;
        float direct=1.;
        if(comparison&&all(lessThan(abs(at-.5),vec3(.49))))direct=texture(sunDepth,at);
        gl_FragColor=vec4(.008,.012,.02,(.184+.455*direct)*mask*fade/7.);
      }`,
  })
  const plane = new T.PlaneGeometry(size, size)
  const road = new T.Mesh(plane, mat)
  road.rotation.x = -Math.PI / 2
  const pavement = road.clone()
  scene.add(road, pavement)
  // Also exposed to the isolated WebGL material check, using only cubes.
  function render(origin, mode) {
    const resolution = mode === 1 ? 1536 : mode === 2 ? 640 : 1024
    if (target.width !== resolution) target.setSize(resolution, resolution)
    const pixel = size / resolution
    const x = Math.round(origin.x / pixel) * pixel,
      z = Math.round(origin.z / pixel) * pixel
    camera.position.set(x, 5, z)
    road.position.set(x, 0.014, z)
    pavement.position.set(x, 0.139, z)
    const prev = scene.background,
      override = scene.overrideMaterial,
      output = renderer.getRenderTarget()
    scene.background = null
    scene.overrideMaterial = silhouette
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    scene.overrideMaterial = override
    scene.background = prev
    renderer.setRenderTarget(output)
    const depth = sun.shadow.map?.depthTexture
    uniforms.sunDepth.value = depth
    uniforms.comparison.value = !!depth?.compareFunction
  }
  return render
}
