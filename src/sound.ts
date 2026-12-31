import type { Cue } from './sim.ts'

// Game sounds are local and optional. The audio device opens only after a gesture.
export class Sound {
  private ctx?:AudioContext
  private master?:GainNode
  private score?:GainNode
  private music?:AudioBufferSourceNode
  private cache=new Map<string,AudioBuffer>()
  muted=false
  playing=false
  start(){
    if(this.muted || !window.AudioContext)return
    if(!this.ctx){
      const ctx=this.ctx=new AudioContext()
      this.master=ctx.createGain();this.master.gain.value=.74;this.master.connect(ctx.destination)
      this.score=ctx.createGain();this.score.gain.value=0;this.score.connect(this.master)
      for(const name of ['cues','wind','midnight']){
        fetch('./'+name+'.mp3').then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data)).then(buffer=>{
          this.cache.set(name,buffer)
          if(name==='midnight')this.volume()
        }).catch(()=>{})
      }
    }
    if(this.ctx.state==='suspended')void this.ctx.resume()
    this.volume()
  }
  volume(){
    const ctx=this.ctx,buf=this.cache.get('midnight')
    if(!ctx || !this.score || !this.master)return
    if(!this.music && buf){
      this.music=ctx.createBufferSource()
      this.music.buffer=buf
      this.music.loop=true;this.music.loopEnd=Math.min(48,buf.duration)
      this.music.connect(this.score);this.music.start()
    }
    this.master.gain.setTargetAtTime(this.muted||document.hidden?0:.74,ctx.currentTime,.025)
    this.score.gain.setTargetAtTime(this.playing?.36:.082,ctx.currentTime,.17)
  }
  private play(name:string,offset:number,duration:number,rate:number,volume:number,delay=0) {
    const buf=this.cache.get(name),ctx=this.ctx
    if(!ctx || !this.master || !buf || this.muted)return
    const source=ctx.createBufferSource(),g=ctx.createGain()
    source.buffer=buf;source.playbackRate.value=rate
    source.connect(g);g.connect(this.master)
    const t=ctx.currentTime+delay,end=t+duration/rate
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(volume,t+.012)
    g.gain.setValueAtTime(volume,Math.max(t+.013,end-.085))
    g.gain.linearRampToValueAtTime(0,end)
    source.start(t,offset,duration)
  }
  click(){this.play('cues',.062,.163,1.8,.61)}
  cue(kind:Cue){
    switch(kind) {
      case 'dash':this.play('wind',.49,1.06,2.94,.48);break
      case 'alert':this.play('cues',4.06,.64,1.32,.26);break
      case 'open':this.play('cues',.045,1.59,1.45,.77);break
      case 'distract':this.play('cues',.09,.52,2.18,.27);break
      case 'gem':this.play('cues',2.06,1.85,.96,.83);break
      case 'escape':this.play('cues',.12,1.4,1.23,.86);this.play('cues',2.04,1.93,.81,.84,.28);break
      case 'loot':this.play('cues',2.13,.64,1.75,.68);break
      case 'charge':this.play('cues',.16,.79,1.77,.71);break
      case 'reset':break
      case 'timeout':case 'laser':case 'captured':
        this.play('cues',4.06,1.47,1.54,.43)
        this.play('wind',.33,1.29,1.48,.9)
        break
      default:this.play('wind',.26,1.41,1.55,1)
    }
  }
}
