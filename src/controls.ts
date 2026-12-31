import {Plane,Raycaster,Vector2,Vector3} from 'three'
import {p,type Point} from './jobs.ts'
import {route} from './path.ts'
import {clamp,dist,STAND_RADIUS,type Heist, type Input} from './sim.ts'
function pathTo(sim:Heist,goal:Point){
  const {blocks,gem}=sim.job
  if(dist(goal,gem)<STAND_RADIUS+.15)return route(sim.player,gem,blocks)
  return route(sim.player,goal,[...blocks,{...gem,w:1.74,d:1.74,type:'island'}])
}
import type {View} from './view.ts'

const y0=new Plane(new Vector3(0,1,0),0), raycaster=new Raycaster(), dest=new Vector3()
const keys=new Set(['KeyW','KeyA','KeyS','KeyD','Space','KeyR','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'])
export class Controls {
  enabled=false
  keys=new Set<string>()
  dash=false
  rewind=false
  path:Point[]=[]
  touch?:{x:number,y:number,id:number,moved:boolean}
  stick=p(0,0)
  past?:Point
  stuck=0
  constructor(canvas:HTMLCanvasElement, current:()=>Heist, camera:()=>View){
    window.addEventListener('keydown',e=>{
      if(!this.enabled || !keys.has(e.code) || e.altKey || e.ctrlKey || e.metaKey)return
      e.preventDefault()
      if(e.repeat)return
      if(e.code==='Space')this.dash=true
      else if(e.code==='KeyR')this.rewind=true
      else {this.path=[];this.keys.add(e.code)}
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.code))
    const aim=(x:number,y:number)=>{
      const view=camera(), sim=current()
      if(sim.phase==='rewind')return
      if(view.intro>0){
        view.intro=0
        view.render(sim,0,0)
      }
      const cursor=new Vector2(x/view.width*2-1,1-y/view.height*2)
      raycaster.setFromCamera(cursor,view.camera)
      if(!raycaster.ray.intersectPlane(y0,dest))return
      let goal=p(dest.x,dest.z)
      const near=(pt:Point,h:number)=>{
        const pos=view.project(pt,h),width=Math.abs(view.project(p(pt.x+1,pt.z),h).x-pos.x)
        return Math.abs(x-pos.x)<Math.max(width*1.14,20) && y>pos.y-width-28 && y<pos.y+width
      }
      const points=sim.job.plates
      if(!sim.carrying && near(sim.job.gem,1.61))goal=sim.job.gem
      else if(sim.carrying && near(sim.job.start,.53))goal=sim.job.start
      else {
        for(let i=0;i<points.length;i++)if(near(points[i],.22))goal=points[i]
        for(let i=0;i<sim.job.loot.length;i++)if(!sim.picked[i] && near(sim.job.loot[i],.53))goal=sim.job.loot[i]
      }
      this.path=pathTo(sim,goal)
      this.stuck=0
    }
    canvas.addEventListener('pointerdown',e=>{
      if(!this.enabled || e.button!==0)return
      e.preventDefault()
      if(e.pointerType==='mouse'){aim(e.clientX,e.clientY);return}
      if(this.touch)return
      canvas.setPointerCapture(e.pointerId)
      this.touch={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false}
    })
    canvas.addEventListener('pointermove',e=>{
      const touch=this.touch
      if(!this.enabled || touch?.id!==e.pointerId || !touch)return
      const dx=e.clientX-touch.x,dz=e.clientY-touch.y,d=Math.hypot(dx,dz)
      if(!touch.moved && d<7)return
      touch.moved=true
      const f=d>4?clamp((d-4)/31,0,1)/d:0
      this.stick=p(dx*f,dz*f)
      this.path=[]
      const pad=document.querySelector<HTMLElement>('.stick')!
      pad.style.cssText=`display:block;left:${touch.x-50}px;top:${touch.y-50}px`
      pad.firstElementChild!.setAttribute('style',`transform:translate(${this.stick.x*35}px,${this.stick.z*35}px)`)
    })
    const up=(e:PointerEvent)=>{
      const t=this.touch
      if(!t || t.id!==e.pointerId)return
      if(this.enabled && !t.moved && e.type==='pointerup')aim(e.clientX,e.clientY)
      this.release()
    }
    canvas.addEventListener('pointerup',up)
    canvas.addEventListener('pointercancel',up)
    canvas.addEventListener('lostpointercapture',up)
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
  }
  objective(sim:Heist){
    if(!this.enabled||sim.phase==='rewind')return
    const plate=sim.unassigned
    const dest=sim.carrying?sim.job.start:plate===-1?sim.job.gem:sim.job.plates[plate]
    this.path=pathTo(sim,dest)
    this.stuck=0
  }
  release(){
    this.touch=undefined;this.stick=p(0,0)
    document.querySelector<HTMLElement>('.stick')?.style.setProperty('display','none')
  }
  clear(){
    this.release()
    this.keys.clear()
    this.path=[]
    this.rewind=this.dash=false
    this.stuck=0;this.past=undefined
  }
  read(sim:Heist):Input{
    const held=(a:string,b:string)=>+(this.keys.has(a)||this.keys.has(b))
    let x=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+this.stick.x
    let z=held('KeyS','ArrowDown')-held('KeyW','ArrowUp')+this.stick.z
    if(x!==0||z!==0)this.path=[]
    if(this.path.length){
      const a=sim.player
      while(this.path.length && dist(a,this.path[0])<.092)this.path.shift()
      if(this.path.length===1 && dist(a,sim.job.gem)<=STAND_RADIUS+.03 && dist(this.path[0],sim.job.gem)<.1)this.path=[]
      if(this.path.length){
        const goal=this.path[0],d=dist(goal,a)
        x=(goal.x-a.x)/d;z=(goal.z-a.z)/d
        if(this.past && dist(this.past,a)<.002)this.stuck++
        else this.stuck=0
        this.past=p(a.x,a.z)
        if(this.stuck>12)this.path=[]
      }
    }
    const input={x,z,dash:this.dash,rewind:this.rewind}
    this.dash=this.rewind=false
    return input
  }
}
