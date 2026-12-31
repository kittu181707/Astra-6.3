import { type Point, type Job, type Block, type Laser, p } from './jobs.ts'

export const HZ = 60
export const STEP = 1 / HZ
export const HALF_X = 11.4, HALF_Z = 6.3
export const DASH_CD = 1.65, DASH_TIME = .183, SPEED = 4.85
export const PLATE = 1.06, CHARGE = .56, TAKE = 1.32, EXIT = 1.26
export const FOV = Math.PI * .36, RANGE = 4.75
export const MAX_TRACKS = 4
export const MAX_ARCHIVE_TICKS = 18000
export const clamp = (v:number,l:number,h:number) => Math.max(l,Math.min(h,v))
export const strideRate = (speed:number) => 4.92-1.42*clamp((speed-1.2)/3.6,0,1)
export const dist = (a:Point,b:Point) => Math.hypot(a.x-b.x,a.z-b.z)
export const bearing = (a:Point,b:Point) => Math.atan2(b.x-a.x,b.z-a.z)
export const angleDiff = (n:number) => Math.atan2(Math.sin(n),Math.cos(n))

export type Input = Point & { dash?:boolean, rewind?:boolean }
export type Pose = Point & { yaw:number, stride:number, speed:number, dashing:boolean }
export type Guard = Pose & { waypoint:number, aggro:number, stun:number, lure:number, focus:number, seen:Set<number>, target:Point }
export type Trigger = 'captured' | 'laser' | 'timeout' | 'record' | 'plate'
export type Cue = 'open'|'loot'|'dash'|'gem'|'escape'|'distract'|'alert'|'reset'|'charge'|Trigger
export type Track = { frames:Pose[], plate:number, reason:Trigger, id:number }
export type Actor = { pose:Pose, alpha:number, track:Track }
export const pose = (q:Point,yaw=Math.PI):Pose => ({...q,yaw,stride:0,speed:0,dashing:false})
export const stopped:Input = {x:0,z:0}

export function ray(origin:Point, dx:number, dz:number, max:number, blocks:Block[],pad=0) {
  let nearest = max
  const ix=1/(dx || 1e-9), iz=1/(dz || 1e-9)
  for (const b of blocks) {
    const x=b.x-origin.x, z=b.z-origin.z, w=b.w/2+pad,d=b.d/2+pad
    const a=(x-w)*ix,c=(x+w)*ix,e=(z-d)*iz,f=(z+d)*iz
    const enter=Math.max(Math.min(a,c),Math.min(e,f))
    if (enter>=0 && enter<nearest && enter<=Math.min(Math.max(a,c),Math.max(e,f))) nearest=enter
  }
  return nearest
}
export function move(a:Pose, dx:number, dz:number, blocks:Block[], r=.32) {
  const x=a.x, z=a.z
  a.x=clamp(x+dx,-HALF_X+r,HALF_X-r)
  a.z=clamp(z+dz,-HALF_Z+r,HALF_Z-r)
  for(const b of blocks) {
    const px=a.x-clamp(a.x,b.x-b.w/2,b.x+b.w/2), pz=a.z-clamp(a.z,b.z-b.d/2,b.z+b.d/2)
    const sq=px*px+pz*pz
    if(sq>=r*r || sq<1e-12) continue
    const push=r/Math.sqrt(sq)-1
    a.x+=push*px
    a.z+=push*pz
  }
  const d=Math.hypot(a.x-x,a.z-z)
  a.speed=d*HZ
  a.stride+=d*strideRate(a.speed)
}
export const STAND_RADIUS=1.21
function keepOffStand(a:Point,gem:Point){
  const d=dist(a,gem)
  if(d<STAND_RADIUS && d>0){
    a.x=gem.x+(a.x-gem.x)*STAND_RADIUS/d
    a.z=gem.z+(a.z-gem.z)*STAND_RADIUS/d
  }
}
export function laserPhase(l:Laser, time:number) {
  return ((time+l.shift)%l.period)/l.period
}
export function onBeam(a:Point,b:Laser) {
  const x=b.end.x-b.start.x,z=b.end.z-b.start.z
  const u=clamp(((a.x-b.start.x)*x+(a.z-b.start.z)*z)/(x*x+z*z),0,1)
  return Math.hypot(a.x-b.start.x-u*x,a.z-b.start.z-u*z)<.22
}
function createGuards(job:Job):Guard[]{
  return job.routes.map(r=>({...pose(r[0],bearing(r[0],r[1])),waypoint:1,aggro:0,lure:-1,stun:0,focus:0,seen:new Set(),target:p(0,0)}))
}
export function visible(guard:Guard,obj:Point,blocks:Block[],range=RANGE) {
  const d=dist(guard,obj)
  if(d>range || (d>.78 && Math.abs(angleDiff(bearing(guard,obj)-guard.yaw))>FOV*.5)) return false
  return ray(guard,(obj.x-guard.x)/d,(obj.z-guard.z)/d,d,blocks)>=d-.01
}

export class Heist {
  job:Job
  tick=0
  totalTicks=0
  phase:'ready'|'live'|'rewind'|'won'='ready'
  cause:Trigger='record'
  travel=0
  player:Pose
  guards:Guard[]
  frames:Pose[]=[]
  inputs:Input[]=[]
  earlier:Input[][]=[]
  tracks:Track[]=[]
  echoes:Actor[]=[]
  plates:boolean[]=[]
  onPlate=-1
  charge=0
  take=1
  carrying=false
  open=false
  picked:boolean[]=[]
  catches=0
  diversions=0
  dashTime=0
  cooldown=0
  dashDir=p(0,0)
  seen=0
  cue:(kind:Cue,where:Point)=>void = ()=>{}
  constructor(job:Job) {
    this.job=job
    this.player=pose(job.start)
    this.guards=createGuards(job)
    this.resetTake()
  }
  get time(){ return this.tick*STEP }
  get elapsed(){ return this.totalTicks*STEP }
  get remaining(){ return Math.max(0,this.job.seconds-this.time) }
  get secured(){ return this.picked.filter(Boolean).length }
  get medals(){ return [this.phase==='won',this.secured===3,this.elapsed<=this.job.par && this.catches===0] }
  get score(){return Math.max(100,Math.round(10000+2000*this.secured-85*this.elapsed-300*this.catches+Math.min(this.diversions,3)*100))}
  get unassigned(){return this.job.plates.findIndex((_,i)=>!this.tracks.some(t=>t.plate===i))}
  get goal(){
    if (this.phase==='won') return 'Escaped with '+this.job.stone
    if (this.carrying) return 'Escape through the green exit'
    if (this.open) return 'Steal the diamond'
    if (this.charge>0) return 'Stay on the plate to rewind'
    if (this.unassigned===-1) return 'Head to the diamond'
    return this.job.plates.length>1?'Stand on a free blue plate':'Stand on the blue plate'
  }
  private resetTake(){
    this.tick=this.charge=this.cooldown=this.dashTime=this.seen=0
    this.onPlate=-1
    this.player=pose(this.job.start)
    this.frames=[{...this.player}]
    this.inputs=[]
    this.guards=createGuards(this.job)
    this.plates=this.job.plates.map(()=>false)
    this.carrying=this.open=false
    this.picked=this.job.loot.map(()=>false)
    this.echoes=this.tracks.map(track=>({pose:track.frames[0],alpha:1,track}))
    this.phase='ready'
  }
  // Re-simulate a winning take against the exact crew it started with.
  // Inputs are small, deterministic and never leave the current browser tab.
  playback(){
    const copy=new Heist(this.job)
    copy.tracks=[...this.tracks]
    copy.take=this.take
    copy.resetTake()
    return copy
  }
  private rewind(reason:Trigger){
    const plate=reason==='plate'?this.onPlate:-1
    if(reason==='captured' || reason==='laser' || reason==='timeout') this.catches++
    this.cause=reason
    this.phase='rewind'
    this.travel=0
    // Keep plate workers, recycling only the oldest spare distraction.
    if(this.tracks.length>=MAX_TRACKS) this.tracks.splice(this.tracks.findIndex(t=>t.plate<0),1)
    this.tracks.push({frames:this.frames,plate,reason,id:this.take})
    if(this.totalTicks<=MAX_ARCHIVE_TICKS)this.earlier.push(this.inputs)
    else this.earlier=[]
    this.cue(reason,this.player)
  }
  private updateEchoes(){
    for(const a of this.echoes) {
      const fr=a.track.frames
      const t=this.tick-fr.length+1
      const last=fr[fr.length-1]
      if(t>0 && a.pose.speed!==0) a.pose={...last,speed:0,dashing:false}
      else if(t<=0) a.pose=fr[this.tick]
      if(t>0 && a.track.plate<0) a.alpha=clamp((150-t)/40,0,1)
    }
  }
  private updateGuards(){
    let spotted=false
    for(let i=0;i<this.guards.length;i++){
      const g=this.guards[i], route=this.job.routes[i]
      g.speed=0
      if(g.stun>0){g.stun-=STEP; continue}
      if(g.lure<0){
        // Echoes deliberately compete for attention before the real thief.
        for(const {pose,alpha,track} of this.echoes){
          if(alpha<.25 || g.seen.has(track.id)) continue
          if(visible(g,pose,this.job.blocks) || (dist(g,pose)<2.4 && pose.dashing)){
            g.lure=track.id; g.seen.add(track.id); g.aggro=2.6; g.focus=0
            this.diversions++
            this.cue('distract',g)
            break
          }
        }
      }
      if(g.lure>=0) {
        const a=this.echoes.find(e=>e.track.id===g.lure)
        if(a) g.target=a.pose
        if(!a || !a.alpha || dist(g,g.target)<.72 || g.aggro<=0){
          g.stun=1.85;g.aggro=0;g.lure=-1
          continue
        }
      }else{
        const inSight=visible(g,this.player,this.job.blocks)
        if(!this.player.dashing && inSight){
          g.target=p(this.player.x,this.player.z)
          g.focus=Math.min(1,g.focus+STEP*2.6)
          if(g.focus>=1) {
            if(g.aggro<=0)this.cue('alert',g)
            g.aggro=1.9
          }
          spotted=true
        }else g.focus=Math.max(0,g.focus-STEP*1.7)
        if(!this.player.dashing && dist(g,this.player)<.72) {
          this.rewind('captured')
          return
        }
      }
      let target=route[g.waypoint]
      const active=g.aggro>0
      if(active) {
        g.aggro-=STEP
        target=g.target
        if(g.aggro<=0 && g.lure<0) {
          // Rejoin at a visible corner after a pursuit.
          let shortest=Infinity
          route.forEach((pt,k)=>{
            const d=dist(g,pt), a=bearing(g,pt)
            if(d<shortest && ray(g,Math.sin(a),Math.cos(a),d,this.job.blocks,.27)>=d){
              shortest=d;g.waypoint=k
            }
          })
        }
      } else if(dist(g,target)<.12) {
        g.waypoint=(g.waypoint+1)%route.length
        target=route[g.waypoint]
      }
      const yaw=bearing(g,target)
      g.yaw+=clamp(angleDiff(yaw-g.yaw),-STEP*6.4,STEP*6.4)
      const v=active ? (g.lure>=0?3.7:4.4) : (1.66+i*.18+(this.carrying?.38:0))
      const d=Math.min(v*STEP,dist(g,target))
      move(g,Math.sin(yaw)*d,Math.cos(yaw)*d,this.job.blocks,.28)
      keepOffStand(g,this.job.gem)
    }
    this.seen=spotted?Math.min(1,this.seen+STEP*4):Math.max(0,this.seen-STEP*2)
  }
  step(input:Input=stopped){
    if(this.phase==='won')return
    if(this.phase==='rewind'){
      this.travel=Math.min(1,this.travel+STEP/.92)
      const frame=Math.round((1-this.travel*this.travel)*(this.frames.length-1))
      this.player=this.frames[frame]
      if(this.travel>=1) {
        this.take++
        this.resetTake()
        this.cue('reset',this.player)
      }
      return
    }
    const mag=Math.hypot(input.x,input.z)
    if(this.phase==='ready' && mag<.05 && !input.dash) return
    this.phase='live'
    this.inputs.push({...input})
    this.tick++
    this.totalTicks++
    this.cooldown=Math.max(0,this.cooldown-STEP)
    this.dashTime=Math.max(0,this.dashTime-STEP)
    const a=this.player
    if(input.dash && !this.cooldown) {
      this.cooldown=DASH_CD
      this.dashTime=DASH_TIME
      this.dashDir=mag>.05?p(input.x/mag,input.z/mag):p(Math.sin(a.yaw),Math.cos(a.yaw))
      this.cue('dash',a)
    }
    a.dashing=this.dashTime>0
    const dir=a.dashing?this.dashDir:input
    if(mag>.05 || a.dashing) {
      const turn=angleDiff(Math.atan2(dir.x,dir.z)-a.yaw)
      a.yaw+=turn*(a.dashing?1:.39)
    }
    const d=STEP*(a.dashing?15.5:SPEED/Math.max(1,mag))
    const prevX=a.x,prevZ=a.z
    move(a,dir.x*d,dir.z*d,this.job.blocks)
    keepOffStand(a,this.job.gem)
    a.speed=HZ*Math.hypot(a.x-prevX,a.z-prevZ)
    this.frames.push({...a})
    this.updateEchoes()
    this.onPlate=this.job.plates.findIndex((pt,i)=>dist(pt,a)<=PLATE && !this.tracks.some(t=>t.plate===i))
    if(this.onPlate>=0 && !this.carrying) {
      if(!this.charge) this.cue('charge',a)
      this.charge+=STEP
      if(this.charge>=CHARGE || input.rewind) return this.rewind('plate')
    }else this.charge=0
    if(input.rewind && this.tick>=9) return this.rewind('record')
    for(let i=0;i<this.plates.length;i++){
      this.plates[i]=this.echoes.some(({track,pose})=>track.plate===i && dist(pose,this.job.plates[i])<=PLATE)
    }
    if(!this.open && this.plates.every(Boolean)){this.open=true;this.cue('open',this.job.gem)}
    if(!a.dashing){
      for(const b of this.job.lasers) if(laserPhase(b,this.time)<.58 && onBeam(a,b)) return this.rewind('laser')
    }
    this.updateGuards()
    if(this.phase!=='live')return
    this.job.loot.forEach((pt,i)=>{
      if(!this.picked[i] && dist(a,pt)<.95){this.picked[i]=true;this.cue('loot',pt)}
    })
    if(!this.carrying && this.open && dist(a,this.job.gem)<TAKE) {
      this.carrying=true
      this.cue('gem',a)
    }
    if(this.carrying && dist(a,this.job.start)<EXIT) {
      this.phase='won'
      this.cue('escape',a)
    }else if(this.remaining<=0)this.rewind('timeout')
  }
}
