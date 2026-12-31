import * as T from 'three'
import type { Point } from './jobs.ts'
import type { XYZ } from './model.ts'
import { TAU } from './model.ts'
import { FOV, RANGE, ray, HALF_X, HALF_Z, type Guard } from './sim.ts'
import type { Block } from './jobs.ts'

const temp=new T.Matrix4(), scale=new T.Vector3(), q=new T.Quaternion(), where=new T.Vector3()
const col=new T.Color()

// Ground contact, luminous spill and lamp halos share the same radial texture.
export class Spots {
  mesh:T.InstancedMesh<T.PlaneGeometry,T.MeshBasicMaterial>
  upright:boolean
  constructor(tex:T.Texture,shadows=false,upright=false){
    this.upright=upright
    const material=new T.MeshBasicMaterial({map:tex,transparent:true,blending:shadows?T.NormalBlending:T.AdditiveBlending,depthWrite:false,opacity:shadows?.73:1,side:T.DoubleSide})
    this.mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,200)
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=shadows?1:upright?5:2
    this.mesh.count=0
  }
  start(camera:T.Camera){
    this.mesh.count=0
    if(this.upright)q.copy(camera.quaternion)
    else q.setFromAxisAngle(where.set(1,0,0),-Math.PI/2)
    // Each collection has a different basis. Store it in its own matrix.
    this.orientation.copy(q)
  }
  private orientation=new T.Quaternion()
  put(x:number,y:number,z:number,w:number,h:number,c:number,strength=1){
    const i=this.mesh.count++
    temp.compose(where.set(x,y,z),this.orientation,scale.set(w,h,1))
    this.mesh.setMatrixAt(i,temp)
    this.mesh.setColorAt(i,col.setHex(c).multiplyScalar(strength*strength))
  }
  finish(){
    this.mesh.instanceMatrix.needsUpdate=true
    if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true
  }
}
const v=new T.Vector3()
const capacity=36000

// One streaming vertex buffer for cones, beams, rings, trails, rain and glints.
export class Light {
  private pos=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
  private rgba=new T.BufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
  private index=0
  mesh:T.Mesh
  constructor(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',this.pos)
    g.setAttribute('color',this.rgba)
    const material=new T.ShaderMaterial({
      side:T.DoubleSide,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
      vertexShader:`
        attribute vec4 color;
        varying vec4 rgba;
        void main(){rgba=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
      `,
      fragmentShader:`
        varying vec4 rgba;
        void main(){gl_FragColor=rgba;}
      `
    })
    material.forceSinglePass=true
    this.mesh=new T.Mesh(g,material)
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=4
  }
  start(){this.index=0}
  end(){
    this.mesh.geometry.setDrawRange(0,this.index)
    this.pos.clearUpdateRanges();this.rgba.clearUpdateRanges()
    this.pos.addUpdateRange(0,this.index*3);this.rgba.addUpdateRange(0,this.index*4)
    this.pos.needsUpdate=true;this.rgba.needsUpdate=true
  }
  vert(x:number,y:number,z:number,c:number,a:number){
    const i=this.index++
    this.pos.setXYZ(i,x,y,z)
    this.rgba.setXYZW(i,((c>>16)&255)/255,((c>>8)&255)/255,(c&255)/255,a)
  }
  quad(a:XYZ,b:XYZ,d:XYZ,e:XYZ,c:number,opacity:number,fade=opacity) {
    this.vert(...a,c,opacity);this.vert(...b,c,opacity);this.vert(...d,c,fade)
    this.vert(...d,c,fade);this.vert(...e,c,fade);this.vert(...a,c,opacity)
  }
  line(a:XYZ,b:XYZ,w:number,c:number,alpha:number,end=alpha) {
    // The camera always faces towards -Z. Cross the segment with the camera ray.
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    v.set(dy*.66-dz*.75,-dx*.66,dx*.75).normalize().multiplyScalar(w/2)
    const {x,y,z}=v
    this.quad([a[0]-x,a[1]-y,a[2]-z],[a[0]+x,a[1]+y,a[2]+z],
      [b[0]+x,b[1]+y,b[2]+z],[b[0]-x,b[1]-y,b[2]-z],c,alpha,end)
  }
  ring(p:Point,y:number,r:number,t:number,c:number,a=1,angle=0,len=TAU,count=44) {
    let s=Math.sin(angle),k=Math.cos(angle)
    for(let i=1;i<=count;i++){
      const h=angle+len*i/count,ss=Math.sin(h),kk=Math.cos(h)
      this.quad([p.x+r*s,y,p.z+r*k],[p.x+(r+t)*s,y,p.z+(r+t)*k],
        [p.x+(r+t)*ss,y,p.z+(r+t)*kk],[p.x+r*ss,y,p.z+r*kk],c,a)
      s=ss;k=kk
    }
  }
  spark(x:number,y:number,z:number,r:number,c:number,a:number) {
    this.line([x-r,y,z],[x,y,z],r*.087,c,0,a)
    this.line([x+r,y,z],[x,y,z],r*.087,c,0,a)
    this.line([x,y+r*.63,z-r*.38],[x,y,z],r*.11,c,0,a)
    this.line([x,y-r*.63,z+r*.38],[x,y,z],r*.11,c,0,a)
  }
  sight(g:Guard,blocks:Block[]){
    if(g.stun>0)return
    const c=g.lure>=0?0x27cdff:g.aggro>0?0xff1a0d:0xff4823
    const a=g.lure>=0?.17:g.aggro>0?.47:.29
    const segments=52
    let x=0,z=0
    for(let i=0;i<=segments;i++){
      const theta=g.yaw+(i/segments-.5)*FOV,s=Math.sin(theta),k=Math.cos(theta)
      const edge=Math.min((HALF_X-Math.sign(s)*g.x)/Math.abs(s||1e-8),(HALF_Z-Math.sign(k)*g.z)/Math.abs(k||1e-8))
      const d=ray(g,s,k,Math.min(RANGE,edge),blocks)
      const nx=g.x+s*d,nz=g.z+k*d
      if(i>0){
        this.vert(g.x,.035,g.z,c,a*1.72)
        this.vert(x,.035,z,c,a*.55)
        this.vert(nx,.035,nz,c,a*.55)
        this.line([x,.05,z],[nx,.05,nz],.036,c,a*1.91)
        this.vert(g.x,.996,g.z,c,a*.15)
        this.vert(x,.057,z,c,.009)
        this.vert(nx,.057,nz,c,.009)
      }
      if(i===0 || i===segments)this.line([g.x,.05,g.z],[nx,.05,nz],.036,c,.88,a*1.61)
      x=nx;z=nz
    }
  }
}
