import * as T from 'three'

export type XYZ=[number,number,number]
export const PI=Math.PI, TAU=2*PI
export const gold=0xe3a050,lightGold=0xffdb87, bronze=0x91502a, iron=0x1e3246, slate=0x34485a
export const black=0x0d1524, ivory=0xffebc1, lamp=0xffe1a3, orange=0xff4a17
export const rad = (seed:number) => () => ((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const vec=new T.Vector3(), normal=new T.Vector3(), normMat=new T.Matrix3(), mat=new T.Matrix4()
const quat=new T.Quaternion(), angle=new T.Euler(), scale=new T.Vector3(), up=new T.Vector3(0,1,0)
const cache=new Map<string,T.BufferGeometry>()
function geo(key:string,make:()=>T.BufferGeometry) {
  if(!cache.has(key))cache.set(key,make())
  return cache.get(key)!
}
const shaderVertex=`
  attribute vec4 pigment;
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying vec4 vPaint;
  #ifdef RIG
  attribute float joint;
  uniform mat4 bones[18];
  #endif
  void main(){
    vec4 pos=vec4(position,1.);
    vec3 n=normal;
    #ifdef RIG
    mat4 b=bones[int(joint)];
    pos=b*pos;
    n=mat3(b)*n;
    #endif
    vec4 world=modelMatrix*pos;
    vWorld=world.xyz;
    vNormal=mat3(modelMatrix)*n;
    vPaint=pigment;
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`
// Art-directed, display-space lighting. The fourth pigment channel selects satin,
// brushed brass or a self-lit surface. One material can draw an entire building.
const shaderFragment=`
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying vec4 vPaint;
  uniform float clock;
  uniform float opacity;
  uniform float alarm;
  void main(){
    vec3 n=normalize(vNormal);
    vec3 view=normalize(cameraPosition-vWorld);
    if (vWorld.y<-.001) {n.y=-n.y;view.y=-view.y;}
    vec3 key=normalize(vec3(-.56,.84,-.47));
    vec3 warm=normalize(vec3(.8,.6,.34));
    float top=max(n.y,0.);
    float rim=pow(1.-abs(dot(n,view)),2.);
    float metal=min(1.,vPaint.w);
    vec3 albedo=vPaint.rgb;
    float y=abs(vWorld.y);
    vec3 light=vec3(.36,.41,.54)+vec3(.51,.68,.88)*max(0.,dot(n,key))
              +vec3(.57,.40,.25)*max(0.,dot(n,warm))+.12*top;
    float k=pow(max(dot(n,normalize(view+key)),0.),20.);
    float w=pow(max(dot(n,normalize(view+warm)),0.),28.);
    vec3 ref=reflect(-view,n);
    float strip=smoothstep(.72,.98,sin(ref.x*8.+ref.z*4.+vWorld.x*.38));
    vec3 col=albedo*light;
    col+=metal*(vec3(.18,.38,.5)*k+vec3(.65,.45,.24)*w+strip*albedo*.24);
    col+=vec3(.12,.35,.53)*rim*(.33+.67*top);
    #ifdef RIG
    col+=vec3(.18,.45,.63)*rim;
    col+=vec3(.3,.07,.02)*max(n.x,0.)*alarm;
    #else
    float s=mod(vWorld.x+2.08,4.16)-2.08;
    vec2 q=vec2(s,y-2.18);
    float a=1.-smoothstep(-6.,-4.,vWorld.z);
    col+=vec3(.96,.44,.08)*a/(.85+dot(q,q)*2.6)*(.18+albedo*.88);
    col*=.6+.4*smoothstep(0.,.48,y);
    col+=vec3(.1,.018,.0)*alarm*top;
    #endif
    col=clamp(col,0.,.69)+.27*(1.-exp(-max(vec3(0.),col-.69)*2.9));
    col=mix(col,albedo,step(1.5,vPaint.w));
    #ifdef ECHO
    float scan=.5+.5*cos(155.*vWorld.y-clock*11.);
    col=vec3(.018,.43,.61)+col*vec3(.34,.6,.69)+vec3(.18,.69,.81)*rim+vec3(.0,.10,.1)*scan;
    if(fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.54) > opacity) discard;
    #endif
    gl_FragColor=vec4(col,1.);
  }
`
export function paint(bones?:T.Matrix4[],echo=false){
  return new T.ShaderMaterial({
    defines:{...(bones?{RIG:1}:{}),...(echo?{ECHO:1}:{})},
    uniforms:{bones:{value:bones},alarm:{value:0},clock:{value:0},opacity:{value:1}},
    vertexShader:shaderVertex,fragmentShader:shaderFragment,side:T.DoubleSide
  })
}

// Assemble indexed primitives into a single draw, optionally attached to rigid bones.
export class Kit {
  private v:number[]=[]
  private n:number[]=[]
  private c:number[]=[]
  private j:number[]=[]
  private idx:number[]=[]
  bone=0
  private vertex(x:number,y:number,z:number,nx:number,ny:number,nz:number,c:number,m:number){
    this.v.push(x,y,z)
    this.n.push(nx,ny,nz)
    this.c.push(((c>>16)&255)/255,((c>>8)&255)/255,(c&255)/255,m)
    this.j.push(this.bone)
  }
  private copy(g:T.BufferGeometry,c:number,m:number) {
    const pos=g.getAttribute('position'),norm=g.getAttribute('normal'),ind=g.index
    const start=this.v.length/3
    normMat.getNormalMatrix(mat)
    for(let i=0;i<pos.count;i++){
      vec.fromBufferAttribute(pos,i).applyMatrix4(mat)
      normal.fromBufferAttribute(norm,i).applyMatrix3(normMat).normalize()
      this.vertex(vec.x,vec.y,vec.z,normal.x,normal.y,normal.z,c,m)
    }
    if(ind)for(let i=0;i<ind.count;i++)this.idx.push(start+ind.getX(i))
    else for(let i=0;i<pos.count;i++)this.idx.push(start+i)
  }
  add(g:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,c:number,m=0,rx=0,ry=0,rz=0) {
    quat.setFromEuler(angle.set(rx,ry,rz,'YXZ'))
    mat.compose(vec.set(x,y,z),quat,scale.set(w,h,d))
    this.copy(g,c,m)
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,m=0,rx=0,ry=0,rz=0) {
    this.add(geo('box',()=>new T.BoxGeometry()),x,y,z,w,h,d,c,m,rx,ry,rz)
  }
  cyl(x:number,y:number,z:number,top:number,base:number,h:number,c:number,m=0,sides=12,rx=0,ry=0,rz=0) {
    const k=top/base
    this.add(geo('c'+k+'_'+sides,()=>new T.CylinderGeometry(k,1,1,sides)),x,y,z,base,h,base,c,m,rx,ry,rz)
  }
  orb(x:number,y:number,z:number,w:number,h:number,d:number,c:number,m=0,rx=0,ry=0,rz=0,detail=1) {
    this.add(geo('ball'+detail,()=>new T.IcosahedronGeometry(1,detail)),x,y,z,w,h,d,c,m,rx,ry,rz)
  }
  ring(x:number,y:number,z:number,r:number,t:number,c:number,m=0,rx=PI/2,ry=0,rz=0,sides=32){
    this.add(geo('ring'+r+'_'+t+'_'+sides,()=>new T.TorusGeometry(r,t,5,sides)),x,y,z,1,1,1,c,m,rx,ry,rz)
  }
  pole(a:XYZ,b:XYZ,r:number,c:number,m=0,end=r,sides=7) {
    const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z
    const h=Math.hypot(dx,dy,dz)
    if(h<1e-6)return
    quat.setFromUnitVectors(up,vec.set(dx/h,dy/h,dz/h))
    mat.compose(vec.set(x+dx/2,y+dy/2,z+dz/2),quat,scale.set(r,h,r))
    const k=end/r
    this.copy(geo('c'+k+'_'+sides,()=>new T.CylinderGeometry(k,1,1,sides)),c,m)
  }
  tri(a:XYZ,b:XYZ,d:XYZ,c:number,m=0){
    const start=this.v.length/3
    vec.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    normal.set(d[0]-a[0],d[1]-a[1],d[2]-a[2])
    normal.crossVectors(vec,normal).normalize()
    for(const pt of [a,b,d])this.vertex(...pt,normal.x,normal.y,normal.z,c,m)
    this.idx.push(start,start+1,start+2)
  }
  quad(a:XYZ,b:XYZ,c:XYZ,d:XYZ,col:number,m=0){
    this.tri(a,b,c,col,m)
    this.tri(c,d,a,col,m)
  }
  geometry(rig=false){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.v,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
    g.setAttribute('pigment',new T.Float32BufferAttribute(this.c,4))
    if(rig)g.setAttribute('joint',new T.Float32BufferAttribute(this.j,1))
    g.setIndex(this.idx)
    return g
  }
  mesh(){return new T.Mesh(this.geometry(),paint())}
}

export function diamond(b:Kit,x:number,y:number,z:number,r:number,color:number,brilliant=false){
  const point=(i:number,radius:number,dy:number):XYZ=>[x+Math.cos(i*PI/4)*radius*r,y+dy*r,z+Math.sin(i*PI/4)*radius*r]
  for(let i=0;i<8;i++){
    const a=point(i,1,.16),d=point(i+1,1,.16),e=point(i+.5,.58,.59),f=point(i+1.5,.58,.59)
    b.tri(a,[x,y-r,z],d,i%3===1?0xffffff:color,i%3===2?2:1)
    b.tri(a,d,e,brilliant && i%2===0?0xeeffff:color,2)
    b.tri(e,d,f,i%2===0?color:0xffffff,1)
    b.tri([x,y+r*.59,z],e,f,0xfffbee,2)
  }
}

export function texCanvas(w:number,h:number){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')!
}
export function gradientTex(){
  const c=texCanvas(128,128),g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [i,a] of [[0,1],[.09,.87],[.24,.52],[.53,.17],[.85,.024],[1,0]])g.addColorStop(i,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
  return new T.CanvasTexture(c.canvas)
}
