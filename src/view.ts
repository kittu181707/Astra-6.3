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
    poseCamera(this.camera,this.width,this.height)
    this.camera.position.x=0
  }
  render(sim:Heist,clock:number,dt:number,film=false){
    if(!this.ground || !this.finish || !this.lighting)return
    this.renderer.info.reset()
    const u=this.ground.material.uniforms
    u.thief.value.set(sim.player.x,0,sim.player.z)
    u.exitGlow.value=sim.carrying?1:0
    u.siren.value=sim.seen*(.7+.3*Math.sin(clock*12))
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
    }else this.camera.position.x+=(target-this.camera.position.x)*(1-Math.exp(-dt*8))
    const detail=this.quality==='high'?2:this.quality==='eco'?0:1
    this.camera.updateMatrixWorld()
    if(this.stage)this.stage.motes.material.uniforms.height.value=this.renderer.domElement.height
    this.stage?.draw(sim,this.camera,clock,detail===0)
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
    const focus=film?offset.set(sim.player.x,1.16,sim.player.z).distanceTo(this.camera.position):0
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
