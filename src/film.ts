import {type Heist,clamp,HZ} from './sim.ts'
import {icon} from './icons.ts'
import type {View} from './view.ts'
import type {Sound} from './sound.ts'
import {number,tool} from './interface.ts'

export class Screening {
  private view:View
  private original:Heist
  private replay:Heist
  private sound:Sound
  private holder:HTMLElement
  private slider:HTMLInputElement
  private status:HTMLElement
  private play:HTMLButtonElement
  private angle:HTMLButtonElement
  private request=0
  private last=0
  private cursor=0
  private stopped=false
  private follow=true
  private wasFollowing:boolean
  constructor(ui:HTMLElement,sim:Heist,view:View,sound:Sound,follow:boolean){
    this.view=view
    this.wasFollowing=view.follow
    view.follow=false
    view.resetCamera()
    this.original=sim
    this.sound=sound
    this.replay=sim.playback()
    this.follow=follow
    ui.insertAdjacentHTML('beforeend',`<div class="screening">
      <div class="film-top"><span><i></i> Escape replay &nbsp; / &nbsp; Take ${number(sim.take)}</span>
        ${tool('finishfilm','close','Back to results')}
      </div>
      <div class="film-bottom">
        ${tool('playfilm','pause','Pause replay')}
        <input aria-label="Replay position" type="range" step="1" min="0" max="${sim.tick}" value="0">
        <small></small>
        <button class="angle" data-do="angle"></button>
      </div></div>`)
    const holder=this.holder=ui.querySelector('.screening')!
    this.slider=holder.querySelector('input')!
    this.status=holder.querySelector('small')!
    this.play=holder.querySelector('[data-do=playfilm]')!
    this.angle=holder.querySelector('.angle')!
    this.slider.addEventListener('input',()=>{
      this.pause()
      this.cursor=Number(this.slider.value)
      this.view.resetCamera()
      this.draw(false)
      this.buttons()
    })
    this.buttons()
    this.clear()
    this.draw(false)
    this.run()
  }
  private clear(){
    if(this.view.stage)this.view.stage.bursts=[]
  }
  private buttons(){
    const ended=this.cursor>=this.original.tick
    this.play.innerHTML=icon(ended?'rotate':this.stopped?'play':'pause')
    this.play.setAttribute('aria-label',this.play.title=ended?'Replay again':this.stopped?'Resume replay':'Pause replay')
    this.angle.textContent=this.follow?'Wide view':'Follow thief'
  }
  switchAngle(){
    this.follow=!this.follow
    this.view.resetCamera()
    this.buttons()
    this.draw(false)
  }
  private draw(audible:boolean,dt=1/60){
    const frame=Math.floor(this.cursor)
    if(frame<this.replay.tick){
      this.replay=this.original.playback()
      this.clear()
    }
    const sim=this.replay
    if(!audible)this.clear()
    sim.cue=(cue,point)=>{
      if(!audible)return
      this.sound.cue(cue)
      this.view.stage?.burst(cue,point,sim.time)
    }
    for(let i=sim.tick;i<frame;i++)sim.step(this.original.inputs[i])
    this.view.render(sim,this.cursor/HZ,dt,this.follow)
    this.slider.value=''+frame
    this.status.textContent=(frame/HZ).toFixed(1)+' / '+this.original.time.toFixed(1)+'s'
  }
  private run=()=>{
    if(this.stopped)return
    const t=performance.now()
    const step=this.last?clamp((t-this.last)/1000,0,.09):0
    this.last=t
    this.cursor=Math.min(this.original.tick,this.cursor+step*HZ*.72)
    this.draw(true,step||1/60)
    if(this.cursor>=this.original.tick)this.pause()
    else this.request=requestAnimationFrame(this.run)
  }
  pause(){
    this.stopped=true
    this.buttons()
    cancelAnimationFrame(this.request)
  }
  toggle(){
    if(!this.stopped){this.pause();return}
    if(this.cursor>=this.original.tick)this.cursor=0
    this.stopped=false;this.last=0
    this.buttons();this.run()
  }
  redraw(){this.draw(false)}
  close(){
    this.pause()
    this.clear()
    this.holder.remove()
    this.view.follow=this.wasFollowing
    this.view.resetCamera()
  }
}
