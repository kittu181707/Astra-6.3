import * as T from 'three'
import { type Point, type Job } from './jobs.ts'
import { type Heist, MAX_TRACKS, CHARGE, laserPhase, type Cue, clamp, type Pose } from './sim.ts'
import { Kit, diamond, type XYZ, PI, TAU, rad } from './model.ts'
import { Light, Spots } from './light.ts'
import { Figure, figure } from './actors.ts'

const cyan=0x32ddff, orange=0xff5221, green=0x4dffc1, yellow=0xffbf4a, ruby=0xff311a
const floorY=.024
const noise=rad(33)
const dust=Array.from({length:160},()=>[noise()*25-12.5,noise()*4.7,noise()*13-6.9,noise()])
type Burst=Point & {y:number,birth:number,color:number}
const tone=(cue:Cue):number=>{
  if(cue==='loot'||cue==='gem'||cue==='escape')return yellow
  if(cue==='captured'||cue==='laser'||cue==='timeout')return ruby
  if(cue==='dash')return orange
  return cyan
}

export class Stage {
  hero:Figure
  guard:Figure[]
  ghosts:Figure[]
  gem:T.Mesh
  loot:T.Mesh[]
  light=new Light()
  spill:Spots
  aura:Spots
  shadow:Spots
  bursts:Burst[]=[]
  constructor(root:T.Scene,job:Job,texture:T.Texture){
    const thief=figure(),officer=figure(true)
    this.hero=new Figure(thief)
    this.guard=job.routes.map(()=>new Figure(officer,true))
    this.ghosts=Array.from({length:MAX_TRACKS},()=>new Figure(thief,false,true))
    this.spill=new Spots(texture)
    this.aura=new Spots(texture,false,true)
    this.shadow=new Spots(texture,true)
    root.add(this.hero.mesh,...this.guard.map(a=>a.mesh),...this.ghosts.map(a=>a.mesh),
      this.light.mesh,this.spill.mesh,this.aura.mesh,this.shadow.mesh)
    const item=new Kit()
    diamond(item,0,0,0,.579,job.color,true)
    this.gem=item.mesh()
    const trinket=new Kit()
    trinket.cyl(0,0,0,.27,.27,.116,0xf59a22,1,12,PI/2)
    trinket.ring(0,0,0,.252,.032,0xffdf68,2,0,0,0,12)
    for(const s of [-1,1]){
      trinket.box(0,0,.066*s,.191,.191,.032,0xfff393,2,0,0,PI*.25)
    }
    const token=trinket.mesh()
    this.loot=job.loot.map(()=>token.clone())
    root.add(this.gem,...this.loot)
  }
  burst(cue:Cue,pt:Point,time:number){
    if(cue!=='alert' && cue!=='reset')this.bursts.push({x:pt.x,z:pt.z,y:cue==='open'?1.5:.94,birth:time,color:tone(cue)})
  }
  private atmosphere(clock:number,low:boolean,sky:Job['sky']){
    const l=this.light,reef=sky==='reef',royal=sky==='royal'
    const shaft=royal?0xff92d1:reef?0x48ffee:0x4eb8ff
    for(let i=-3;i<=3;i++){
      const x=i*4.16
      this.aura.put(x,2.27,-5.92,2.3,3.84,reef?0x1ccfff:0xff7b22,.43)
      this.aura.put(x,2.29,-5.94,.67,2.21,reef?0x77ffff:0xffbc4c,.72)
      if(i===3)continue
      if(!low){
        // Tapering banks of blue light from the mullions.
        const a=x+.49
        for(let j=0;j<3;j++){
          const p=a+j*1.06
          l.quad([p,3.5,-6.45],[p+.89,3.5,-6.45],[p-1.32,.08,2.5],[p-3.22,.08,2.5],shaft,reef?.146+.044*Math.sin(p+clock):.123,0)
        }
      }
    }
    for(const s of [-1,1])for(const z of [-4.5,0,4.5]){
      this.aura.put(11.72*s,1.89,z,2.9,3.25,0xff852f,.62)
      this.aura.put(11.72*s,1.85,z,1.3,1.45,0xffd389,.77)
    }
    if(low)return
    for(const [x,y,z,f] of dust){
      const p=x+Math.sin(clock*.32+f*119)*.54, h=y+Math.cos(clock*.74+f*22)*.22
      l.line([p,h,z],[p+.01,h+.034,z],.021,f>.5?0xffce86:0x68ebff,.21+.19*Math.sin(f*103+clock*2))
      if(reef){
        const rise=(y*1.42+clock*(.36+f*.31))%5.99
        const u=x+.11*Math.sin(1.25*clock+f*5)
        l.line([u,rise+.04,-6.91],[u,rise,-6.91],.02+f*.04,0x98ffff,.61,.16)
      }else if(!royal){
        const rain=(y*1.42+clock*(4.5+f*3.1))%5.99
        l.line([x,6.2-rain,-6.88],[x-.045,6.01-rain,-6.88],.018,0x93dcff,.26,.028)
      }
    }
  }
  private shadowAt(a:Point,echo=false){
    const y=floorY
    if(!echo){
      this.shadow.put(a.x+.18,y,a.z+.39,1.68,2.35,0x020614)
      this.shadow.put(a.x,y,a.z+.052,1.45,.97,0x000309)
    }else this.spill.put(a.x,y,a.z,1.85,1.62,cyan,.44)
  }
  private trail(frames:Pose[],index:number,color:number,y:number,length:number,alpha:number){
    const l=this.light
    for(let k=index;k>Math.max(0,index-length);k--){
      const a=frames[k],b=frames[k-1],f=(1-(index-k)/length)
      if(a.x===b.x&&a.z===b.z)continue
      l.line([a.x,y,a.z],[b.x,y,b.z],.145*f,color,f*alpha)
      if(k%3===0)l.line([b.x-.23,y+.07,b.z],[a.x+.23,y+.07,a.z],.023,color,f*alpha*.52)
    }
  }
  private vault(sim:Heist,t:number){
    const {gem}=this,job=sim.job,{gem:point,color}=job,{x,z}=point,l=this.light
    const h=1.83+.13*Math.sin(t*2.42)
    gem.position.set(x,h,z)
    gem.rotation.set(.12,t*1.31,.1)
    gem.visible=!sim.carrying
    if(!sim.carrying){
      l.ring(point,.922,.58,.05,color)
      this.aura.put(x,h,z,3.56,3.56,color,.55)
      this.aura.put(x,h,z,1.62,1.62,color,.59)
      this.spill.put(x,.935,z,2.36,2.36,color,.86)
      l.spark(x-.29,h+.186,z+.228,.7,color,.75+.36*Math.sin(t*4))
      for(let i=0;i<6;i++){
        const a=t*.6+TAU*i/6
        const px=x+Math.cos(a)*.86,pz=z+Math.sin(a)*.86
        l.line([px,.95,pz],[px,2.28,pz],.11,color,.17,0)
      }
      if(!sim.open){
        for(let i=0;i<8;i++){
          const a=TAU*i/8,dx=.925*Math.cos(a),dz=.925*Math.sin(a)
          const top:XYZ=[x+dx,2.38,z+dz],bt:XYZ=[x+dx,.216,z+dz]
          l.line(top,bt,.038,ruby,.86)
          l.line(top,bt,.14,ruby,.095)
        }
        l.ring(point,2.38,.904,.05,ruby,.83)
        l.ring(point,.36,.914,.054,ruby,.74)
      }else{
        l.ring(point,.017,1.76,.057,green,.9)
        this.aura.put(x,h,z,4.89,4.89,color,.21)
      }
    }
    for(let i=0;i<this.loot.length;i++){
      const token=this.loot[i], pt=job.loot[i]
      token.visible=!sim.picked[i]
      if(!token.visible)continue
      const y=.625+.115*Math.sin(t*2.45+i*4)
      token.position.set(pt.x,y,pt.z)
      token.rotation.set(-.38,t*2+i*PI/4,0)
      this.aura.put(pt.x,y,pt.z,1.56,1.56,yellow,.53)
      this.spill.put(pt.x,.021,pt.z,1.68,1.36,yellow,.24)
      l.ring(pt,.041,.33,.034,yellow,.58)
      const k=Math.pow(Math.max(0,Math.cos(t*3.8+i)),5)
      if(k>.02)l.spark(pt.x+.174,y+.1,pt.z+.095,.51,yellow,k)
    }
  }
  private locks(sim:Heist,t:number){
    const l=this.light
    sim.job.plates.forEach((pt,i)=>{
      const on=sim.plates[i], c=on?green:cyan
      l.ring(pt,.168,.89,.058,c,.96,PI/8,TAU,8)
      l.ring(pt,.171,.673,.024,c,.79,0,TAU,36)
      l.ring(pt,.174,.397,.058,c,.93,0,TAU,4)
      if(!on)l.ring(pt,.183,1.05+(t*.52)% .54,.044,c,(1-(t*.52)% .54/.54)*.78)
      if(sim.onPlate===i)l.ring(pt,.198,.751,.096,0xffffff,1,PI,TAU*clamp(sim.charge/CHARGE,0,1))
      this.spill.put(pt.x,.192,pt.z,2.66,2.66,c,on?.77:.41)
      if(on || sim.charge>0 && sim.onPlate===i){
        for(let k=0;k<8;k++){
          const a=t+k*PI/4,x=pt.x+Math.sin(a)*.84,z=pt.z+Math.cos(a)*.84
          l.line([x,.16,z],[x,1.3,z],.056,c,.69,0)
        }
      }
    })
    for(const beam of sim.job.lasers){
      const phase=laserPhase(beam,sim.time)
      const a=beam.start,b=beam.end
      const active=phase<.58
      const key=active?ruby:phase>.88?yellow:green
      const opacity=active?.98:.14+.06*Math.sin(t*15)
      const p1:XYZ=[a.x,.64,a.z],p2:XYZ=[b.x,.64,b.z]
      if(active){
        l.line(p1,p2,.055,0xff4e40,1)
        l.line(p1,p2,.214,ruby,.32)
        l.quad(p1,p2,[b.x,.03,b.z],[a.x,.03,a.z],ruby,.116,.03)
      }
      l.line([a.x,.035,a.z],[b.x,.035,b.z],.075,key,opacity)
      for(const pt of [a,b])this.aura.put(pt.x,.68,pt.z,1.06,1.06,key,.62)
    }
    if(sim.carrying){
      const {x,z}=sim.job.start
      for(let i=0;i<3;i++){
        const d=z-.34+i*.51, a=.77+.23*Math.sin(t*5.1-i)
        for(const s of [-1,1])l.line([x+s*.86,.079,d],[x,.079,d+.36],.135,green,a)
      }
      for(const s of [-1,1]) {
        this.aura.put(1.76*s,.72,6.39,2.43,2.43,green,.93)
        l.line([1.76*s,.69,6.41],[1.76*s,3.3,6.41],.18,green,.56,0)
      }
    }
  }
  draw(sim:Heist,camera:T.Camera,t:number,low:boolean){
    const l=this.light,hero=sim.player
    l.start()
    this.shadow.start(camera);this.aura.start(camera);this.spill.start(camera)
    this.atmosphere(t,low,sim.job.sky)
    this.vault(sim,t)
    this.locks(sim,t)
    this.guard.forEach((model,i)=>{
      const g=sim.guards[i]
      model.place(g,t,1,false,g.focus,g.stun>0)
      l.sight(g,sim.job.blocks)
      this.shadowAt(g)
      const c=g.lure>=0?cyan:g.aggro>0?ruby:orange
      this.aura.put(g.x+Math.sin(g.yaw)*.25,1.51,g.z+Math.cos(g.yaw)*.25,.81,.68,c,.41)
      if(g.stun>0){
        for(let j=0;j<3;j++)l.spark(g.x+.41*Math.cos(t*4+j*TAU/3),2.14,g.z+.41*Math.sin(t*4+j*TAU/3),.196,cyan,.9)
      }else if(g.lure>=0){
        l.ring(g,.052,.53,.069,cyan)
        l.line([g.x,1.2,g.z],[g.target.x,1.13,g.target.z],.044,cyan,.51)
      }else if(g.focus>0 || g.aggro>0){
        const h=g.aggro>0?1:Math.max(.09,g.focus)
        l.line([g.x,2.1,g.z],[g.x,2.1+.59*h,g.z],.134,0xff4b20,1)
        this.aura.put(g.x,2.1,g.z,1.48,1.75,ruby,h*.72)
      }
    })
    this.ghosts.forEach((mesh,i)=>{
      const a=sim.echoes[i]
      if(!a || a.alpha<=.01 || sim.tick===0){mesh.mesh.visible=false;return}
      mesh.place(a.pose,t,a.alpha*.93)
      this.shadowAt(a.pose,true)
      this.aura.put(a.pose.x,1.05,a.pose.z,2.72,3.24,cyan,.27*a.alpha)
      this.trail(a.track.frames,Math.min(sim.tick,a.track.frames.length-1),cyan,.65,23,.55*a.alpha)
    })
    this.hero.place(sim.phase==='ready'?{...hero,yaw:-.44}:hero,t,1,sim.carrying,sim.seen*.24)
    this.shadowAt(hero)
    const c=hero.dashing?0xffec87:orange
    l.ring(hero,sim.onPlate>=0?.191:.054,.49,.045,c,.89)
    this.aura.put(hero.x,1.43,hero.z,1.37,1.13,c,.24)
    if(sim.phase==='rewind') {
      this.trail(sim.frames,sim.frames.length-1,cyan,.24,100,.74)
      l.ring(hero,.22,.52+sim.travel*2,.073,cyan,.81)
      this.aura.put(hero.x,1,hero.z,3.16,3.92,cyan,.56)
    }else if(sim.cooldown>1.28)this.trail(sim.frames,sim.tick,c,.74,13,(sim.cooldown-1.28)*2.4)
    for(let i=this.bursts.length-1;i>=0;i--){
      const b=this.bursts[i],q=(t-b.birth)/.71
      if(q>=1){this.bursts.splice(i,1);continue}
      for(let j=0;j<17;j++){
        const a=TAU*j/17,r=(.67+.22*(j%6))*Math.sqrt(q),x=b.x+Math.sin(a)*r,z=b.z+Math.cos(a)*r
        const y=b.y+q*(1.66+j%4)-q*q*3.2
        l.line([x,y,z],[x+Math.sin(a)*.087,y+.142,z+Math.cos(a)*.087],.058,b.color,1-q)
      }
      this.aura.put(b.x,b.y,b.z,3.6,3.6,b.color,.74*(1-q))
    }
    l.end()
    this.shadow.finish();this.aura.finish();this.spill.finish()
  }
}
