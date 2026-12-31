import { type Cue, type Heist, DASH_CD, dist, clamp } from './sim.ts'
import type { View } from './view.ts'
import type { Controls } from './controls.ts'
import { number } from './interface.ts'
import { icon } from './icons.ts'

const el=(id:string)=>document.getElementById(id)!
function change(node:HTMLElement,s:string){if(node.textContent!==s)node.textContent=s}
function place(e:HTMLElement,x:number,y:number){
  e.style.left=Math.round(x)+'px';e.style.top=Math.round(y)+'px'
}
export class Display {
  goal=el('goal')
  timer=el('time')
  take=el('take')
  ghosts=el('ghosts')
  coins=el('coins')
  target=el('target')
  self=el('you')
  note=el('notice')
  pin=el('pin')
  rewind=el('reversal')
  stats=el('performance')
  meter=document.querySelector<HTMLElement>('.dash-meter')!
  active=''
  expires=0
  startTime=0
  hint=false
  say(s:string,duration=2.4,warn=false) {
    change(this.note,s)
    this.note.classList.toggle('warn',warn)
    this.expires=duration
  }
  cue(c:Cue,sim:Heist){
    switch(c){
      case 'reset': {
        this.startTime=0
        const msg=sim.cause==='plate'?
          (sim.unassigned===-1?'Your echo will hold the plate. Go for the diamond.':'One echo ready. Head to the next plate.'):
          sim.cause==='laser'?'Dash through a red beam, or wait for green.':
          sim.cause==='timeout'?'Time ran out. Your echo will repeat that route.':
          'Your last run can distract the guards. Try a new route.'
        this.say(msg,2.8)
        break
      }
      case 'loot': this.say('Gold secured  +2,000',.94);break
      case 'charge': this.say('Hold still…',.68);break
      case 'open': if(!sim.carrying)this.say('Vault open',.91);break
      case 'gem': this.say('Diamond secured. Get out!',1.55);break
      case 'alert': this.say('Spotted! Dash past the guard.',1.18,true);break
      case 'distract': if(sim.time>1.35 && !sim.carrying && this.expires<.3)this.say('Echo distracted a guard',1);break
      case 'dash':break
      case 'escape':this.say('');break
      default:{
        const words=c==='plate'?'Echo ready':c==='timeout'?'Time’s up':c==='record'?'Rewinding':c==='laser'?'Laser tripped':'Caught'
        change(this.rewind.querySelector('b')!,words)
        change(this.rewind.querySelector('p')!,c==='plate'?'Your past self will hold this plate.':'Your last route is now a decoy.')
        this.say('')
      }
    }
  }
  update(s:Heist,v:View,controls:Controls,dt:number){
    const rewinding=s.phase==='rewind'
    this.rewind.parentElement!.classList.toggle('reversing',rewinding)
    if(s.phase==='live'){
      this.expires-=dt;this.startTime+=dt
      if(this.expires<=0)change(this.note,'')
      if(!s.open && !s.charge && !this.hint && dist(s.player,s.job.gem)<1.4 && s.unassigned>=0){
        this.hint=true
        this.say('Locked. Leave an echo on each blue plate.',2.8,true)
      }
    }
    change(this.goal,s.goal)
    change(this.timer,'00:'+number(Math.ceil(s.remaining)))
    this.timer.parentElement!.classList.toggle('urgent',s.remaining<6)
    change(this.take,number(s.take))
    change(this.coins,''+s.secured)
    const n=s.echoes.length
    change(this.ghosts,n+(n===1?' echo':' echoes'))
    const hero=v.project(s.player,2.03)
    this.self.hidden=s.phase!=='ready'||s.take>1
    if(!this.self.hidden)place(this.self,hero.x,hero.y)
    const plate=s.unassigned
    const target=s.carrying?s.job.start:plate===-1?s.job.gem:s.job.plates[plate]
    const label=s.carrying?'Exit':plate>=0?'Hold':s.open?'Steal':'Vault'
    const height=s.carrying?.47:plate<0?2.61:.62
    const pt=v.project(target,height)
    const pad=Math.min(64,v.width*.113)
    const tx=clamp(pt.x,pad,v.width-pad)
    this.target.hidden=dist(s.player,target)<1.31 && (s.carrying||plate>=0)
    if(label!==this.active){
      this.active=label
      this.target.innerHTML=`<button data-do="objective" aria-label="Move to ${label==='Hold'?'plate':label==='Exit'?'exit':'diamond'}">${label}</button>${icon('down')}`
      this.target.classList.toggle('locked',label==='Vault')
      this.target.classList.toggle('green',s.carrying)
    }
    this.target.classList.toggle('left',pt.x<pad)
    this.target.classList.toggle('right',pt.x>v.width-pad)
    change(this.target.querySelector('button')!,pt.x!==tx && plate>=0 && !s.carrying?'Plate':label)
    // The projected exit can land below the screen in the close view.
    // Keep the entire tap target between the timer and temporary messages.
    const compact=v.width<=720 && v.height>v.width
    const center=Math.abs(tx-v.width*.5)<112
    const minY=compact?Math.max(210,v.height*.28):
      center?Math.max(105,v.height*.219):Math.max(99,v.height*.177)
    const maxY=v.height*(compact?.76:.805)
    this.target.classList.toggle('above',pt.y<minY-9 && tx===pt.x)
    place(this.target,tx,clamp(pt.y,Math.min(minY,maxY),maxY))
    const dest=controls.path.at(-1)
    this.pin.hidden=!dest||dist(dest,target)<1.1
    if(!this.pin.hidden){
      const pos=v.project(dest!,0)
      place(this.pin,pos.x,pos.y)
    }
    const foot=v.project(s.player,-.03)
    this.meter.style.display=s.cooldown>0?'block':'none'
    if(s.cooldown>0){
      place(this.meter,foot.x,foot.y+11)
      this.meter.children[0].setAttribute('style','transform:scaleX('+(1-s.cooldown/DASH_CD)+')')
    }
  }
}

// Ignore first frames (driver warm-up) and visibility gaps. Change only after
// a sustained run of slow frames, and increase resolution more cautiously.
export class Pacing {
  age=0
  rolling:number[]=[]
  good=0
  sample(dt:number,v:View,readout:HTMLElement){
    this.age++
    if(this.age<12 || dt>.24 || dt<=0)return
    this.rolling.push(dt)
    if(this.rolling.length<45)return
    const a=this.rolling.sort((x,y)=>x-y),avg=a.reduce((s,x)=>s+x,0)/a.length
    const p90=a[Math.floor(.90*a.length)]
    if(!readout.hidden){
      const r=v.renderer.info.render
      change(readout,`${Math.round(1/avg)} FPS · ${(avg*1000).toFixed(1)} ms · ${r.calls} draws · ${Math.round(r.triangles/1000)}k tris · ${v.dpr.toFixed(2)}×`)
    }
    if(v.quality==='auto'){
      const low=Math.min(v.maxDpr,Math.max(.7,v.maxDpr*.55))
      if(avg>.0208 && p90>.022 && v.dpr>low+.03){
        v.resolution(Math.max(low,v.dpr*.85));this.good=0
      }else if(avg<.01775 && p90<.019 && v.dpr<v.maxDpr-.04){
        if(++this.good>=6){v.resolution(v.dpr+.08);this.good=0}
      }else this.good=0
    }
    this.rolling=[]
  }
}
