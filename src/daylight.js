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
uniform float quality, focus, twilight;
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
 // Derive an edge tangent from the same four diagonals used for sharpening.
 // Compress luminance for the decision only. A bright window cannot drown
 // out dark trim, and there is no extra buffer or full-screen pass.
 vec2 stepUV=texel*.63;
 vec3 nw=texture2D(frame,coord+vec2(-stepUV.x, stepUV.y)).rgb;
 vec3 ne=texture2D(frame,coord+stepUV).rgb;
 vec3 sw=texture2D(frame,coord-stepUV).rgb;
 vec3 se=texture2D(frame,coord+vec2( stepUV.x,-stepUV.y)).rgb;
 vec3 neighborhood=(nw+ne+sw+se)*.25;
 vec4 gray=vec4(luma(nw),luma(ne),luma(sw),luma(se));
 gray=gray/(.32+gray);
 float center=luma(rgb)/(.32+luma(rgb));
 float low=min(center,min(min(gray.x,gray.y),min(gray.z,gray.w)));
 float high=max(center,max(max(gray.x,gray.y),max(gray.z,gray.w)));
 float spanY=high-low;
 float contrast=abs(center-dot(gray,vec4(.25)));
 vec3 detail=rgb+.15*clamp(rgb-neighborhood,vec3(-.13),vec3(.13));
 float weight=.49*smoothstep(.028,.174,contrast);
 if(quality>.71&&spanY>max(.047,high*.111)){
    vec2 axis=vec2(gray.z+gray.w-gray.x-gray.y,gray.y+gray.w-gray.x-gray.z);
    float magnitude=max(abs(axis.x),abs(axis.y));
    vec2 along=texel*axis/max(.045,magnitude);
    vec3 nearEdge=.5*(texture2D(frame,coord+along*.51).rgb+
                      texture2D(frame,coord-along*.51).rgb);
    vec3 farEdge=.5*(texture2D(frame,coord+along*1.46).rgb+
                     texture2D(frame,coord-along*1.46).rgb);
    float checkY=luma(farEdge)/(.32+luma(farEdge));
    vec3 tangent=(checkY<low||checkY>high)?nearEdge:mix(nearEdge,farEdge,.37);
    float edge=smoothstep(.026,.105,magnitude);
    neighborhood=mix(neighborhood,tangent,.82*edge);
    weight=max(weight,edge*.712*smoothstep(.051,.239,spanY));
 }
 rgb=max(vec3(0.),mix(detail,min(neighborhood,rgb+vec3(.33)),weight));
 // Preserve occlusion through the filter, particularly around shoes and wheels.
 rgb*=1.-.125*ao*(1.-smoothstep(18.,52.,d));
 // Only rack focus for the brief close view of the handle and gold.
 if(focus>.01&&quality>.71){
    float coc=focus*smoothstep(.12,.72,abs(1.-3.05/max(.05,d)))*min(5.,.003/texel.y);
    if(coc>.42){
      vec3 total=rgb;
      for(int i=0;i<8;i++){
        float angle=float(i)*2.39996;
        vec2 delta=vec2(cos(angle),sin(angle))*texel*coc*sqrt((float(i)+.5)/8.);
        total+=texture2D(frame,coord+delta).rgb;
      }
      rgb=total/9.;
    }
 }
 float veil=1.-exp(-.0042*min(range,156.));
 vec3 skylight=mix(vec3(.278,.367,.457),vec3(.68,.664,.612),pow(sunward,4.));
 skylight=mix(skylight,vec3(.157,.203,.386),.74*twilight);
 rgb=mix(rgb,skylight,veil*.44*(1.-smoothstep(360.,500.,d)));
 float forwardLobe=(.009+.083*pow(sunward,5.)+.28*pow(sunward,29.))*(1.-.5*twilight);
 // Only the sky receives a solar disc, so roofs naturally occlude it.
 float sky=step(zFar*.994,d);
 rgb+=sky*(1.-twilight)*vec3(1.,.81,.51)*(smoothstep(.9993,.99994,sunward)*6.+.45*pow(sunward,33.));
 rgb+=vec3(1.,.833,.668)*forwardLobe*haze.a*min(1.,range*.149);
 rgb+=haze.rgb*vec3(.056,.051,.048)*(1.+.48*twilight);
 // A soft optical falloff and a cooler toe, keeping the sunlit stone warm.
 vec2 xy=coord*2.-1.;
 rgb*=1.-.26*smoothstep(.23,1.73,dot(xy,xy));
 float value=luma(rgb);
 rgb=mix(vec3(value),rgb,1.035);
 rgb*=mix(vec3(.98,1.,1.045),vec3(1.014,1.,.99),smoothstep(.02,.42,value));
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
    twilight: wrap(0),
    focus: wrap(0),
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
  function draw(scene, focus = 0) {
    uniforms.focus.value = focus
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
  return { resize, draw, twilight: uniforms.twilight }
}
