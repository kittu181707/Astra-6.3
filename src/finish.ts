import * as T from 'three'
import type { Lighting } from './lighting.ts'
import type { Job } from './jobs.ts'

const screen=`
  varying vec2 st;
  void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const scatter=`
  precision highp sampler2DShadow;
  varying vec2 st;
  uniform sampler2D zMap,relief;
  uniform sampler2DShadow depthSun;
  uniform mat4 fromClip,sunProjection;
  uniform vec3 eye,daylight,keyLight;
  uniform float clock,water,stepCount;
  void main(){
    float depth=texture2D(zMap,st).r;
    vec4 pos=fromClip*vec4(st*2.-1.,2.*depth-1.,1.);
    vec3 end=pos.xyz/pos.w;
    vec3 dir=normalize(eye-end);
    float lengthToEye=distance(end,eye);
    float start=max(0.,(0.-end.y)/max(.02,dir.y));
    float span=min(min(10.,lengthToEye),(6.3-end.y)/max(.02,dir.y))-start;
    if(depth>=1. || span<.002 || end.z< -10.){
      gl_FragColor=vec4(0.);return;
    }
    float dt=span/stepCount;
    float offset=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    vec3 w=end+(start+dt*offset)*dir;
    vec3 d=dir*dt;
    vec3 sc=(sunProjection*vec4(w,1.)).xyz*.5+.5;
    vec3 ds=(sunProjection*vec4(d,0.)).xyz*.5;
    float optical=0.,lit=0.;
    #pragma unroll_loop_start
    for ( int i = 0; i < 14; i ++ ) {
      if(float(UNROLLED_LOOP_INDEX)<stepCount){
      float free=textureLod(depthSun,sc,0.);
      float fog=textureLod(relief,w.xz*.066+vec2(.009,-.006)*clock+w.y*.063,2.).b;
      float smoke=smoothstep(.25,.83,fog)*.28+.39;
      float density=smoke*exp(-.23*w.y)*(1.-smoothstep(5.4,7.,w.z))*dt;
      optical+=density;
      lit+=free*density;
      w+=d;
      sc+=ds;
      }
    }
    #pragma unroll_loop_end
    float cosTheta=max(0.,dot(-dir,keyLight));
    float phase=.00256+.0078*pow(cosTheta,2.);
    vec3 cloud=daylight*lit*phase*(.65+.35*water);
    gl_FragColor=vec4(cloud,1.-exp(-.013*optical));
  }
`
const reduce=`
  varying vec2 st;
  uniform sampler2D image;
  uniform vec2 delta;
  uniform float first;
  vec3 gather(vec2 uv){
    vec3 rgb=texture2D(image,uv).rgb;
    float l=max(rgb.r,max(rgb.g,rgb.b));
    float bright=smoothstep(.68,1.91,l)*.94;
    return rgb*mix(1.,bright,first);
  }
  void main(){
    vec2 s=delta;
    vec3 d=gather(st)*4.;
    d+=gather(st+s)+gather(st-s)+gather(st+vec2(s.x,-s.y))+gather(st+vec2(-s.x,s.y));
    d+=2.*(gather(st+vec2(s.x,0.))+gather(st-vec2(s.x,0.))+gather(st+vec2(0.,s.y))+gather(st-vec2(0.,s.y)));
    gl_FragColor=vec4(d*.0625,1.);
  }
`
const composite=`
  varying vec2 st;
  uniform sampler2D frame,zMap,glow0,glow1,glow2,haze;
  uniform vec3 balance,accent;
  uniform vec2 inverse;
  uniform float cinema,focus,nearClip,farClip,grade,bloom,exposure,grit;
  float saturate1(float x){return clamp(x,0.,1.);}
  float zDist(vec2 p){
    return nearClip*farClip/(farClip-(farClip-nearClip)*textureLod(zMap,p,0.).r);
  }
  vec3 aces(vec3 x){
    // Fitted ACES film response. Compress high luminance before display output.
    x=max(vec3(0.),x*exposure);
    return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);
  }
  vec3 lens(vec3 c,float depth){
    float coc=abs(depth-focus)/max(.7,depth);
    float radius=clamp(10.*coc-.58,.0,4.66);
    if(radius<=.3)return c;
    vec3 col=c;
    float total=1.;
    vec2 rot=vec2(1.,0.);
    for(int i=0;i<22;i++){
      vec2 coord=st+inverse*rot*(radius*sqrt((float(i)+.5)/22.));
      vec3 sampleColor=textureLod(frame,coord,0.).rgb;
      float w=1.+.24*min(luminance(sampleColor),1.85);
      w*=mix(.19,1.,step(focus-.52,zDist(coord))+step(depth,focus)-step(focus-.52,zDist(coord))*step(depth,focus));
      col+=sampleColor*w;total+=w;
      rot=mat2(-.73737,.67549,-.67549,-.73737)*rot;
    }
    return col/total;
  }
  // Contrast-limited edge filtering. Never filter the HTML controls.
  vec3 edge(vec3 c){
    vec3 l=texture2D(frame,st-vec2(inverse.x,0.)).rgb;
    vec3 r=texture2D(frame,st+vec2(inverse.x,0.)).rgb;
    vec3 a=texture2D(frame,st-vec2(0.,inverse.y)).rgb;
    vec3 b=texture2D(frame,st+vec2(0.,inverse.y)).rgb;
    float dx=luminance(abs(r-l)),dy=luminance(abs(a-b));
    float strength=smoothstep(.044,.21,max(dx,dy));
    vec2 axis=normalize(vec2(-luminance(a-b),luminance(r-l))+vec2(.000001))*inverse*.59;
    vec3 across=.5*(texture2D(frame,st+axis).rgb+texture2D(frame,st-axis).rgb);
    return mix(c,across,strength*.77);
  }
  void main(){
    vec3 c=texture2D(frame,st).rgb;
    c=edge(c);
    if(cinema>.5)c=lens(c,zDist(st));
    vec4 fog=texture2D(haze,st);
    c=c*(1.-fog.a)+fog.rgb;
    vec3 glow=texture2D(glow0,st).rgb*.23+texture2D(glow1,st).rgb*.37+texture2D(glow2,st).rgb*.66;
    c+=glow*bloom;
    float l=luminance(c);
    vec3 mapped=aces(c*balance);
    vec3 graded=mix(vec3(luminance(mapped)),mapped,1.086);
    graded*=mix(vec3(.85,.969,1.097),accent,smoothstep(.015,.65,l));
    vec2 q=st*2.-1.;
    graded*=1.-.16*dot(q,q)*.61;
    graded+=vec3(.0028,.004,.009)*(1.-smoothstep(.0,.09,l));
    vec3 display=pow(max(mix(mapped,graded,grade),vec3(0.)),vec3(.454545));
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
    gl_FragColor=vec4(display+vec3(grain*.011*grit),1.);
  }
`
type Uniforms=Record<string,T.IUniform>
function pass(shader:string,uniforms:Uniforms){
  return new T.ShaderMaterial({vertexShader:screen,fragmentShader:shader,uniforms,depthWrite:false,depthTest:false})
}

export class Finish {
  private quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial())
  private camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  private color:T.WebGLRenderTarget
  private fog:T.WebGLRenderTarget
  private samples?:number
  private autoSamples=0
  private glow:T.WebGLRenderTarget[]
  private blur:T.ShaderMaterial
  private merge:T.ShaderMaterial
  private fogShader:T.ShaderMaterial
  private inverse=new T.Matrix4()
  private pixel=new T.Vector2()
  private eye=new T.Vector3()
  constructor(hdr:boolean,lighting:Lighting,job:Job){
    const type=hdr?T.HalfFloatType:T.UnsignedByteType
    const create=()=>new T.WebGLRenderTarget(2,2,{type,depthBuffer:false})
    const color=this.color=new T.WebGLRenderTarget(2,2,{type,depthBuffer:true})
    color.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType)
    this.fog=create()
    this.glow=[create(),create(),create()]
    this.quad.frustumCulled=false
    this.quad.material.dispose()
    this.blur=pass(reduce,{image:{value:null},delta:{value:new T.Vector2()},first:{value:1}})
    this.fogShader=pass(scatter,{...lighting.common,fromClip:{value:this.inverse},eye:{value:this.eye},zMap:{value:color.depthTexture},stepCount:{value:9}})
    const reef=job.sky==='reef',royal=job.sky==='royal'
    this.merge=pass(composite,{
      frame:{value:color.texture},zMap:{value:color.depthTexture},glow0:{value:this.glow[0].texture},
      glow1:{value:this.glow[1].texture},glow2:{value:this.glow[2].texture},haze:{value:this.fog.texture},
      nearClip:{value:0},farClip:{value:0},inverse:{value:this.pixel},grade:{value:1},cinema:{value:0},grit:{value:1},
      focus:{value:0},bloom:{value:hdr?.172:.29},exposure:{value:hdr?.704:.92},
      balance:{value:reef?new T.Vector3(.91,1.1,1.06):royal?new T.Vector3(1.1,.92,1.09):new T.Vector3(1,.98,1.034)},
      accent:{value:reef?new T.Vector3(.965,1.05,1.098):royal?new T.Vector3(1.08,.96,1.027):new T.Vector3(1.053,1,.92)}
    })
  }
  render(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,detail:number,dof:number){
    const w=renderer.domElement.width,h=renderer.domElement.height
    const draw=(target:T.WebGLRenderTarget|null,mat:T.ShaderMaterial)=>{
      this.quad.material=mat
      renderer.setRenderTarget(target)
      renderer.render(this.quad,this.camera)
    }
    // Only allocate a multisample buffer when both the color and depth
    // attachment support it. Some WebGL 2 drivers expose multisampled RGBA8
    // but do not offer a resolve path for floating point color.
    if(this.samples===undefined){
      const gl=renderer.getContext() as WebGL2RenderingContext
      const choices=(format:number)=>gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES) as Int32Array|null
      const rgba=choices(this.color.texture.type===T.HalfFloatType?gl.RGBA16F:gl.RGBA8)
      const depth=choices(gl.DEPTH_COMPONENT24)
      this.samples=[4,2].find(n=>rgba?.includes(n)&&depth?.includes(n))??0
      if(!matchMedia('(pointer: coarse)').matches && rgba?.includes(2) && depth?.includes(2))this.autoSamples=2
    }
    const native=w>=window.innerWidth*.99 && w*h<=2100000
    const samples=detail===2?this.samples:detail===1&&native?this.autoSamples:0
    if(this.color.samples!==samples){
      this.color.dispose()
      this.color.samples=samples
    }
    this.color.setSize(w,h)
    renderer.setRenderTarget(this.color)
    renderer.render(scene,camera)
    this.eye.copy(camera.position)
    this.inverse.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
    this.fogShader.uniforms.stepCount.value=detail===2?14:detail===1?9:5
    const k=detail===2?3:detail===1?4:6
    this.fog.setSize(Math.ceil(w/k),Math.ceil(h/k))
    draw(this.fog,this.fogShader)
    let src=this.color
    const s=this.blur.uniforms
    for(let i=0;i<3;i++){
      const dst=this.glow[i],ratio=i===0?(detail===2?2:3):3
      dst.setSize(Math.ceil(src.width/ratio),Math.ceil(src.height/ratio))
      s.image.value=src.texture
      s.first.value=+(i===0)
      s.delta.value.set((i>0?1.56:1.03)/src.width,(i>0?1.56:1.03)/src.height)
      this.blur.uniformsNeedUpdate=true
      draw(dst,this.blur)
      src=dst
    }
    const u=this.merge.uniforms
    this.pixel.set(1/w,1/h)
    u.cinema.value=+(dof>0&&detail>0);u.focus.value=dof
    u.nearClip.value=camera.near;u.farClip.value=camera.far
    draw(null,this.merge)
  }
  destroy(){
    for(const target of [...this.glow,this.fog,this.color])target.dispose()
    this.quad.geometry.dispose()
    this.merge.dispose();this.fogShader.dispose();this.blur.dispose()
  }
}
