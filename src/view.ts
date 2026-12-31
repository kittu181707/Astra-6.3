import * as T from 'three'
import type { Job, Point } from './jobs.ts'
import { marble } from './floor.ts'
import { palace } from './palace.ts'
import { clamp, type Heist } from './sim.ts'
import { gradientTex } from './model.ts'
import { Stage } from './stage.ts'
import { Lighting, Mirror } from './lighting.ts'
import { Finish } from './finish.ts'

export type Quality='auto'|'high'|'eco'
const offset=new T.Vector3()
export const camDistance=30
function poseCamera(camera:T.PerspectiveCamera,w:number,h:number) {
  const a=w/h
  camera.aspect=a
  const height=Math.max(15.9,26.53/Math.max(a,1.29))
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(height/(2*camDistance)))
  camera.position.set(0,.64+camDistance*.7518,-.1+camDistance*.6594)
  camera.lookAt(0,.64,-.1)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
function dispose(root:T.Object3D){
  const resources=new Set<T.BufferGeometry | T.Material>()
  root.traverse(node=>{
    if(node instanceof T.Mesh || node instanceof T.Points || node instanceof T.LineSegments){
      if(node instanceof T.InstancedMesh)node.dispose()
      resources.add(node.geometry)
      for(const mat of [node.material].flat())resources.add(mat)
    }else if(node instanceof T.Sprite)resources.add(node.material)
  })
  resources.forEach(r=>r.dispose())
  root.clear()
}

export class View {
  renderer:T.WebGLRenderer
  scene=new T.Scene()
  camera=new T.PerspectiveCamera(30,1,.4,82)
  art=new T.Group()
  bay:T.Texture
  halo=gradientTex()
  hdr:boolean
  mirror:Mirror
  lighting?:Lighting
  finish?:Finish
  lastFilm=-10
  follow=false
  intro=0
  finale=0
  motion=true
  cameraMix=0
  private current=new T.Vector3()
  private base=new T.PerspectiveCamera()
  private direction=new T.Vector3()
  private lastCameraX=0
  frame=0
  look=new T.Vector3()
  ground?:ReturnType<typeof marble>
  stage?:Stage
  width=0
  height=0
  dpr=1
  quality:Quality='auto'
  maxDpr=1
  constructor(canvas:HTMLCanvasElement,bay:T.Texture){
    this.bay=bay
    bay.colorSpace=T.SRGBColorSpace
    this.renderer=new T.WebGLRenderer({canvas, powerPreference:'high-performance',antialias:false,alpha:false})
    this.renderer.info.autoReset=false
    this.hdr=this.renderer.extensions.has('EXT_color_buffer_float')||this.renderer.extensions.has('EXT_color_buffer_half_float')
    this.mirror=new Mirror(this.hdr)
    this.renderer.setClearColor(0x080f1d)
    this.resize()
  }
  resize(){
    const w=this.width=window.innerWidth,h=this.height=window.innerHeight
    poseCamera(this.camera,w,h)
    poseCamera(this.base,w,h)
    this.setQuality(this.quality)
  }
  setQuality(q:Quality){
    this.quality=q
    this.maxDpr=Math.min(window.devicePixelRatio,2,Math.sqrt(3180000/(this.width*this.height)))
    this.resolution(q==='high'?this.maxDpr:q==='eco'?Math.min(1,this.maxDpr*.76):Math.min(1.4,this.maxDpr))
  }
  resolution(ratio:number){
    this.dpr=clamp(ratio,Math.min(this.maxDpr,.62),this.maxDpr)
    this.renderer.setDrawingBufferSize(this.width,this.height,this.dpr)
  }
  setup(job:Job){
    this.ground?.material.uniforms.stone.value.dispose()
    this.stage?.treads.texture.dispose()
    dispose(this.scene)
    this.art=palace(job,this.bay)
    this.lighting?.destroy()
    this.finish?.destroy()
    this.lighting=new Lighting(this.renderer,job,this.bay,this.hdr)
    this.finish=new Finish(this.hdr,this.lighting,job)
    this.ground=marble(job,this.mirror.target.texture,this.mirror.projection)
    this.scene.add(this.art,this.ground)
    this.stage=new Stage(this.scene,job,this.halo)
    this.lighting.bind(this.scene)
    this.frame=0
    this.camera.position.x=0
  }
  project(p:Point,y=0){
    offset.set(p.x,y,p.z).project(this.camera)
    return {x:(offset.x+1)*this.width*.5,y:(1-offset.y)*this.height*.5}
  }
  resetCamera(){
    this.intro=this.finale=0
    this.cameraMix=this.follow?1:0
    this.look.set(0,.64,-.1)
    this.current.set(0,0,5)
    this.lastCameraX=0
    this.lastFilm=-10
    poseCamera(this.camera,this.width,this.height)
    this.camera.position.x=0
  }
  private chase(sim:Heist,turn:number,dt:number){
    const a=sim.player, cam=this.camera
    const narrow=Math.max(0,1.24-cam.aspect)
    const easing=this.motion?1-Math.exp(-dt*9.5):1
    const followStep=!this.motion?1:1-Math.exp(-dt*6.2)
    this.current.lerp(offset.set(a.x,0,a.z),easing)
    this.cameraMix+=((this.follow?1:0)-this.cameraMix)*followStep
    if(this.cameraMix<.0005)this.cameraMix=0
    if(this.cameraMix>.9995)this.cameraMix=1
    this.lastCameraX+=(turn-this.lastCameraX)*easing
    const f=this.cameraMix
    const h=clamp(.46-this.current.z*.122,0,1)
    const distance=7.15+1.58*h+narrow*3.94
    const height=5.18+2.94*h+narrow*2.35
    const x=this.current.x*.818
    // Maintain a screen-aligned movement plane and widen the angle near the
    // vault. A horizontal follow motion never makes the arrow keys reverse.
    cam.position.copy(this.base.position)
    cam.position.x=this.lastCameraX
    cam.position.lerp(offset.set(x,height,this.current.z+distance),f)
    this.direction.set(this.lastCameraX,.64,-.1)
    this.direction.lerp(offset.set(x,.5,this.current.z-1.1+h*.86),f)
    const fov=this.base.fov+(46+narrow*9-this.base.fov)*f
    const opening=this.intro>0
    const push=this.motion && sim.phase==='rewind'?Math.sin(Math.PI*sim.travel):0
    if(opening){
      const t=clamp(this.intro/1.72,0,1)
      const blend=t*t*(3-2*t)
      cam.position.lerp(offset.set(.57+1.26*t,2.22,9.64+narrow*3),blend)
      this.direction.lerp(offset.set(0,1.1,4.59),blend)
      cam.fov=fov+(36+narrow*20-fov)*blend
      this.intro=Math.max(0,this.intro-dt)
    }else{
      cam.fov=fov
      if(push>0){
        cam.position.lerp(offset.set(x,6.8,this.current.z+8),push*.43)
        this.direction.lerp(offset.set(x,1,this.current.z),push*.49)
      }
    }
    if(this.finale>0){
      const q=clamp(this.finale/.68,0,1),ease=q*q*(3-2*q)
      cam.position.lerp(offset.set(a.x+1.07,2.14,a.z+4.58+narrow*.91),ease)
      this.direction.lerp(offset.set(a.x-.077,1.14,a.z+.17),ease)
      cam.fov+=(33+14*narrow-cam.fov)*ease
    }
    cam.lookAt(this.direction)
    cam.updateProjectionMatrix()
  }
  render(sim:Heist,clock:number,dt:number,film=false){
    if(!this.ground || !this.finish || !this.lighting)return
    this.renderer.info.reset()
    this.finale=sim.phase==='won'&&this.motion&&!film?Math.min(1,this.finale+dt):0
    const u=this.ground.material.uniforms
    u.thief.value.set(sim.player.x,0,sim.player.z)
    u.exitGlow.value=sim.carrying?1:0
    u.siren.value=sim.phase==='won'?0:sim.seen*(.7+.3*Math.sin(clock*12))
    const max=Math.max(0,12.65-9.12*this.camera.aspect)
    const target=clamp(sim.player.x,-max,max)
    if(film){
      // Dolly along the actual escape route. Keep the camera on the exit side
      // of the room so the player never loses orientation during a cut.
      const a=sim.player, cam=this.camera
      const pan=Math.sin(clock*.51-.64)
      const zoom=clamp((cam.aspect-.58)/1.1,0,1)
      const width=1-zoom
      const lift=1-clamp((a.z+3)*.25,0,1)
      const distance=6.2+width*3.3+lift*2.8
      const dx=clamp(a.x*.88+pan*3.9,-9.52,9.52)
      const f=Math.abs(clock-this.lastFilm)>.1 || clock<=this.lastFilm?1:1-Math.exp(-dt*8.7)
      cam.position.lerp(offset.set(dx,3.45+lift*2.36+width*2.3,a.z+distance),f)
      this.look.lerp(offset.set(a.x*.87,1.06,a.z-.88),Math.min(1,f*1.55))
      cam.lookAt(this.look)
      this.lastFilm=clock
      cam.fov=39+width*14
      cam.updateProjectionMatrix()
    }else this.chase(sim,target,dt)
    const detail=this.quality==='high'?2:this.quality==='eco'?0:1
    this.camera.updateMatrixWorld()
    if(this.stage)this.stage.motes.material.uniforms.height.value=this.renderer.domElement.height
    const raise=clamp(this.finale/.48,0,1)
    this.stage?.draw(sim,this.camera,clock,detail===0,raise*raise*(3-2*raise))
    this.scene.updateMatrixWorld()
    this.lighting.update(this.renderer,clock,detail===0,detail===2?2048:detail===1?1280:768)
    if(detail>0 || this.frame%3===0 || film){
      this.lighting.reflecting(true)
      const frac=detail===2?.63:detail===1?.418:.31
      const w=Math.max(128,Math.floor(this.renderer.domElement.width*frac))
      this.mirror.draw(this.renderer,this.camera,this.scene,w,Math.max(96,Math.floor(w/this.camera.aspect)))
      this.lighting.reflecting(false)
    }
    this.frame++
    const focus=film||this.intro>.43||this.finale>.39?offset.set(sim.player.x,1.16,sim.player.z).distanceTo(this.camera.position):0
    this.finish.render(this.renderer,this.scene,this.camera,detail,focus)
  }
  destroy(){
    this.stage?.treads.texture.dispose()
    this.ground?.material.uniforms.stone.value.dispose()
    dispose(this.scene)
    this.bay.dispose()
    this.halo.dispose()
    this.mirror.destroy()
    this.lighting?.destroy()
    this.finish?.destroy()
    this.renderer.dispose()
  }
}
