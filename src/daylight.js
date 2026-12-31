import * as T from 'three'

// Keep scene-referred light values until the very last pass. Scattering and
// highlight spread share one reduced-resolution buffer, RGB + shaft intensity.
const vertexShader = `
varying vec2 coord;
void main(){
  coord=uv;
  gl_Position=vec4(position.xy,0.,1.);
}`
const common = `
varying vec2 coord;
uniform sampler2D frame, sceneZ;
uniform vec2 texel;
uniform float zNear,zFar;
uniform mat4 inverseProjection, viewToWorld;
uniform vec3 toSun;
float eyeDepth(vec2 uv){
  float z=texture2D(sceneZ,uv).r;
  return zNear*zFar / (zFar-z*(zFar-zNear));
}
vec3 worldRay(){
  vec3 p=(inverseProjection*vec4(2.*coord-1.,1.,1.)).xyz;
  return mat3(viewToWorld)*p;
}
float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float grain(vec2 p){
  return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
}
`
const shafts =
  common +
  `
uniform highp sampler2DShadow sunDepth;
uniform mat4 sunMatrix;
uniform float threshold;
void main(){
 vec3 ray=worldRay();
 float farPoint=min(64.,length(ray)*eyeDepth(coord));
 vec3 base=(sunMatrix*vec4(viewToWorld[3].xyz,1.)).xyz;
 vec3 stepDir=mat3(sunMatrix)*normalize(ray);
 float offset=grain(gl_FragCoord.xy);
 float scatter=0.;
 // Integrate the lit segments of this ray up to the FIRST opaque surface.
 // The same light-space depth comparison casts both leaf shadows and rays.
 for(int i=0;i<20;i++){
    float t=(float(i)+offset)*farPoint*.05;
    vec3 q=base+t*stepDir;
    vec3 bounds=abs(q-.5);
    float fade=1.-smoothstep(.44,.5,max(bounds.x,max(bounds.y,bounds.z)));
    scatter+=fade*texture(sunDepth,q)*exp(-.026*t);
 }
 vec3 bright=vec3(0.);
 for(int j=0;j<9;j++){
   vec2 shift=vec2(float(j%3)-1.,float(j/3)-1.);
   vec3 value=min(vec3(7.),texture2D(frame,coord+shift*texel*1.3).rgb);
   bright+=value*smoothstep(threshold*.65,threshold*1.85,luma(value));
 }
 gl_FragColor=vec4(bright/9.,scatter*farPoint/680.);
}`
const diffuseLight = `
varying vec2 coord;
uniform sampler2D source;
uniform vec2 spacing;
void main(){
 vec4 centre=texture2D(source,coord);
 vec3 total=centre.rgb*2.;
 float rays=centre.a*4.;
 for(int i=0;i<8;i++){
   float a=6.2831853*float(i)/8.;
   vec2 delta=vec2(cos(a),sin(a))*spacing;
   vec4 tap=texture2D(source,coord+1.27*delta);
   rays+=tap.a;
   total+=tap.rgb+.64*texture2D(source,coord+3.75*delta).rgb
                 +.33*texture2D(source,coord+7.1*delta).rgb;
 }
 gl_FragColor=vec4(total/17.76,rays/12.);
}`
const composite =
  common +
  `
uniform sampler2D air;
uniform float quality;
float contact(float d,vec2 delta){
  float a=d-eyeDepth(coord+delta),b=d-eyeDepth(coord-delta);
  // Symmetric taps reject smooth slopes on the street and building faces.
  float scale=.024+d*.007;
  float crease=smoothstep(.28*scale,scale*2.,a+b);
  float horizon=max(a,b);
  return crease*smoothstep(.13*scale,scale,horizon)*(1.-smoothstep(.28,1.55,horizon));
}
void main(){
 vec3 rgb=texture2D(frame,coord).rgb;
 float d=eyeDepth(coord);
 vec3 ray=worldRay();
 vec3 dir=normalize(ray);
 float range=length(ray)*d;
 vec4 haze=texture2D(air,coord);
 float sunward=max(0.,dot(dir,toSun));
 vec2 span=texel*clamp(135./max(.1,d),2.,17.);
 float ao=contact(d,vec2(span.x,0.))+contact(d,vec2(0.,span.y));
 if(quality>.71){
   ao+=contact(d,span*.39)+contact(d,span*vec2(-.39,.39));
 }
 rgb*=1.-.115*ao*(1.-smoothstep(18.,52.,d));
 // Subpixel edge softening. Clamp very bright neighbors before mixing.
 vec3 edges=texture2D(frame,coord+texel*vec2(.6,.6)).rgb+
            texture2D(frame,coord+texel*vec2(-.6,.6)).rgb+
            texture2D(frame,coord+texel*vec2(.6,-.6)).rgb+
            texture2D(frame,coord-texel*vec2(.6,.6)).rgb;
 rgb=mix(rgb,min(edges*.25,rgb+vec3(.32)),.29);
 float veil=1.-exp(-.0068*min(range,156.));
 vec3 skylight=mix(vec3(.166,.207,.269),vec3(.56,.393,.228),pow(sunward,4.));
 rgb=mix(rgb,skylight,veil*.66*(1.-smoothstep(360.,500.,d)));
 float forwardLobe=.042+.16*pow(sunward,5.)+.78*pow(sunward,29.);
 rgb+=vec3(1.,.644,.309)*forwardLobe*haze.a*min(1.,range*.149);
 rgb+=haze.rgb*vec3(.166,.139,.119);
 // A soft optical falloff and a cooler toe, keeping the sunlit stone warm.
 vec2 xy=coord*2.-1.;
 rgb*=1.-.18*smoothstep(.23,1.73,dot(xy,xy));
 float value=luma(rgb);
 rgb=mix(vec3(value),rgb,.94);
 rgb*=mix(vec3(.90,.992,1.125),vec3(1.036,1.,.951),smoothstep(.02,.42,value));
 gl_FragColor=vec4(max(rgb,vec3(0.)),1.);
 #include <tonemapping_fragment>
 gl_FragColor.rgb=gl_FragColor.rgb*.988+vec3(.0035,.004,.006);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(grain(gl_FragCoord.xy+11.)-.5)*.009;
}`
export function daylight(renderer, camera, sun) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType
  const depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType)
  const colour = new T.WebGLRenderTarget(1, 1, { type, depthTexture })
  const scatter = new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false })
  const glow = new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false })
  const full = new T.PlaneGeometry(2, 2)
  const camera2D = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const wrap = (value) => ({ value })
  const uniforms = {
    frame: wrap(colour.texture),
    sceneZ: wrap(depthTexture),
    quality: wrap(1),
    threshold: wrap(hdr ? 1.02 : 0.67),
    texel: wrap(new T.Vector2()),
    spacing: wrap(new T.Vector2()),
    zNear: wrap(camera.near),
    zFar: wrap(camera.far),
    inverseProjection: wrap(camera.projectionMatrixInverse),
    viewToWorld: wrap(camera.matrixWorld),
    toSun: wrap(sun.position.clone().normalize()),
    sunMatrix: wrap(sun.shadow.matrix),
    sunDepth: wrap(null),
    source: wrap(scatter.texture),
    air: wrap(glow.texture),
  }
  function pass(fragmentShader, final = false) {
    const mat = new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      depthWrite: false,
      depthTest: false,
      toneMapped: final,
    })
    const quad = new T.Mesh(full, mat)
    quad.frustumCulled = false
    return quad
  }
  const light = pass(shafts),
    spread = pass(diffuseLight),
    finish = pass(composite, true)
  function resize(w, h, quality) {
    const ratio = quality > 0.74 ? 0.34 : 0.23
    const x = Math.max(1, Math.floor(w * ratio)),
      y = Math.max(1, Math.floor(h * ratio))
    colour.setSize(w, h)
    scatter.setSize(x, y)
    glow.setSize(x, y)
    uniforms.texel.value.set(1 / w, 1 / h)
    uniforms.spacing.value.set(1 / x, 1 / y)
    uniforms.quality.value = quality
  }
  function draw(scene) {
    renderer.setRenderTarget(colour)
    renderer.render(scene, camera)
    const map = sun.shadow.map?.depthTexture
    if (!map || !map.compareFunction) {
      renderer.setRenderTarget(null)
      renderer.render(scene, camera)
      return
    }
    uniforms.sunDepth.value = map
    renderer.setRenderTarget(scatter)
    renderer.render(light, camera2D)
    renderer.setRenderTarget(glow)
    renderer.render(spread, camera2D)
    renderer.setRenderTarget(null)
    renderer.render(finish, camera2D)
  }
  return { resize, draw }
}
