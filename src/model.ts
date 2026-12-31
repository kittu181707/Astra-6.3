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
import {vertexPBR as shaderVertex,fragmentPBR as shaderFragment} from './surface.ts'
export function paint(bones?:T.Matrix4[],echo=false){
  return new T.ShaderMaterial({
    name:'Interior PBR',defines:{...(bones?{RIG:1}:{}),...(echo?{ECHO:1}:{})},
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
    b.tri(a,[x,y-r,z],d,color,3.01)
    b.tri(a,d,e,color,brilliant?3.51:3.24)
    b.tri(e,d,f,color,3.19)
    b.tri([x,y+r*.59,z],e,f,color,3.36)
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
