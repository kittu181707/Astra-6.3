// Playback only. The listener follows the trolley, but its ears follow the camera.
// One world bus for continuous sources, one for short cues, one shared station tail.
const clips=['intercom','closing','casters','hollow','cold','impact','drawer','breaker','skid','parcel','roof','storm','call','snarl','warning','arrival','details']
const buffers=new Map(), loops=new Map()
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n))
const random=(a,b)=>a+Math.random()*(b-a)
let ctx,master,world,transient,roomSend,air,rub,hiss,enabled=true,active=false,facilities=[]
let beatAt=0,clockAt=-1,drifting=false,skidAt=-1,updateAt=0,rumbleAt=0
let stormIndex=-1,stormSource=null,callSource=null
let lastPower=0,duckUntil=0,level=.8,ambience=1,scare=.88,quiet=false,idleTimer
const tune=(param,value,t=.066)=>param.setTargetAtTime(value,ctx.currentTime,t)
const gain=(v=1)=>{
 const node=ctx.createGain()
 node.gain.value=v
 return node
}
const biquad=(type,frequency,q=.65)=>{
 const node=ctx.createBiquadFilter()
 node.type=type
 node.frequency.value=frequency
 node.Q.value=q
 return node
}
function soundField(input,out,pan=0,wet=0){
 let end=input
 if(pan && ctx.createStereoPanner){
   const node=ctx.createStereoPanner()
   node.pan.value=clamp(pan,-1,1)
   end=input.connect(node)
 }
 if(wet>0)end.connect(gain(wet)).connect(roomSend)
 end.connect(out)
}

// A sparse train of early reflections with a diffuse decaying tail. The
// two channels share the same room dimensions but different reflection times.
function stationTail(){
 const sr=ctx.sampleRate,len=Math.ceil(sr*1.46),impulse=ctx.createBuffer(2,len,sr)
 let state=91807
 for(let c=0;c<2;c++){
   const d=impulse.getChannelData(c)
   for(let i=Math.ceil(.035*sr);i<len;i++){
      state=(Math.imul(state,1664525)+1013904223)>>>0
      d[i]=((state/2147483648)-1)*.015*Math.exp(-5.3*i/sr)
   }
   for(const [t,a]of [[.026,.46],[.079,-.27],[.106,.21],[.158,-.14],[.242,.067]]){
     d[Math.floor(sr*(t+c*.0053))]=a
   }
 }
 const reverb=ctx.createConvolver()
 reverb.normalize=false
 reverb.buffer=impulse
 const cut=biquad('highpass',145)
 cut.connect(biquad('lowpass',4600)).connect(reverb).connect(master)
 return cut
}
function noise(){
 const b=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
 const data=b.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 return b
}
function bed(id,buffer,options={}){
 const src=ctx.createBufferSource(),f=biquad('lowpass',15000),amp=gain(0)
 src.loop=true
 src.buffer=buffer
 src.connect(f).connect(amp)
 const space=options.space && ctx.createPanner ? ctx.createPanner() : null
 const stereo=!space && options.stereo && ctx.createStereoPanner ? ctx.createStereoPanner() : null
 if(space){
    space.panningModel='HRTF'
    space.rolloffFactor=0
    space.positionZ.value=-1
 }
 const node=space||stereo
 if(node)amp.connect(node)
 soundField(node||amp,world,0,options.wet||0)
 src.playbackRate.value=options.rate||1
 src.start(0,options.offset||0)
 const l={src,f,amp,space,stereo}
 loops.set(id,l)
 return l
}
async function load(name){
 const response=await fetch('./assets/'+name+'.mp3')
 if(!response.ok)throw Error('Missing '+name)
 const buf=await ctx.decodeAudioData(await response.arrayBuffer())
 if(ctx.state==='closed')return
 buffers.set(name,buf)
 switch(name){
   case 'closing': bed('hall',buf,{rate:.984});break
   case 'roof': bed('rain',buf,{stereo:true,rate:.993});break
   case 'casters': bed('cart',buf,{wet:.15});break
   case 'hollow': bed('clerk',buf,{space:true,stereo:true,wet:.33,rate:.89});break
   case 'cold':
    bed('freezer',buf,{stereo:true,rate:.94,wet:.08})
    bed('dairy',buf,{stereo:true,rate:1.03,wet:.085,offset:buf.duration*.61})
    break
 }
}
function setup(){
 ctx=new AudioContext({latencyHint:'interactive'})
 const guard=ctx.createDynamicsCompressor()
 guard.threshold.value=-10
 guard.knee.value=8
 guard.ratio.value=9
 guard.attack.value=.003
 guard.release.value=.22
 master=gain(0)
 master.connect(biquad('highpass',29)).connect(guard).connect(ctx.destination)
 world=gain(0)
 world.connect(master)
 transient=gain()
 transient.connect(master)
 roomSend=stationTail()
 hiss=noise()
 air=bed('air',hiss)
 const dock=bed('dock',hiss,{stereo:true,wet:.32,offset:1.26,rate:.73})
 dock.f.type='bandpass'
 dock.f.Q.value=3.2
 rub=bed('rub',hiss,{wet:.12,offset:.63})
 rub.f.type='bandpass'
 rub.f.Q.value=2.1
 for(const name of clips)load(name).catch(()=>console.warn('Audio unavailable:',name))
}
export function mix(settings){
 level=Number.isFinite(settings.volume)?clamp(settings.volume/100):.8
 // Reserve a little headroom for people who want the distant details louder.
 ambience=Number.isFinite(settings.ambience)?clamp(settings.ambience/100)*1.25:1
 scare=Number.isFinite(settings.clerkVolume)?clamp(settings.clerkVolume/100):.88
 quiet=settings.nightAudio===true
 announcements=settings.announcements!==false
 if(!announcements)stopSpeaker()
 if(ctx)tune(master.gain,enabled?level:0,.019)
}
function idle(afterMs){
 clearTimeout(idleTimer)
 if(ctx)idleTimer=setTimeout(()=>{
   if((!enabled||!active)&&ctx.state==='running')void ctx.suspend().catch(()=>{})
 },afterMs)
}
function resume(){
 clearTimeout(idleTimer)
 if(enabled && ctx.state!=='running')void ctx.resume().catch(()=>{})
}
export function unlock(value){
 enabled=!!value
 if(!window.AudioContext||!enabled&&!ctx)return
 if(!ctx){
   try{setup()}catch{void ctx?.close();ctx=null;return}
 }
 if(enabled)resume()
 else{stopSpeaker();stopCall();cancelHaunt();stopDefeat();stopDetail();idle(130)}
 tune(master.gain,enabled?level:0,.018)
 tune(world.gain,active&&enabled?1:0,.04)
}
export function audioLayout(data){
 stock=data.goods
 acoustics(data)
 lamps=data.refuges?.rows.flatMap(z=>[[-data.refuges.x,z],[data.refuges.x,z]])||[]
 facilities=data.props.filter(q=>q[4]>=1.7 && q[5]!=='wall')
}
export function ambient(play,reset=false){
 active=play
 if(!play||reset){
   stopSpeaker()
   stopCall()
   cancelHaunt()
   stopDetail()
   if(relay)tune(relay.amp.gain,0,.018)
   if(stormSource){
     const node=stormSource
     stormSource=null
     tune(node.amp.gain,0,.03)
     node.src.stop(ctx.currentTime+.18)
   }
 }
 if(reset){
    stopDefeat()
    opening=true;visits++
    stormIndex=-1
    duckUntil=0
    nextDetail=rumbleAt=updateAt=0
    previousSlot=-1
    manifest=false
    lastPower=0
    clockAt=skidAt=-1
    drifting=false
 }
 if(!ctx)return
 tune(world.gain,enabled&&play?1:0,.045)
 if(play)resume()
 else{
   idle(3400)
   for(const loop of loops.values())tune(loop.amp.gain,0,.036)
   drifting=false
 }
}
export function disposeSound(){
 clearTimeout(idleTimer)
 active=false
 if(ctx)void ctx.close().catch(()=>{})
}
function sample(name,vol,rate=1,pan=0,wet=.19,offset=0,delay=0,duration=0,destination=transient){
 const buffer=buffers.get(name)
 if(!buffer)return false
 const src=ctx.createBufferSource()
 src.buffer=buffer
 src.playbackRate.value=rate
 const level=gain(vol)
 soundField(src.connect(level),destination,pan,wet)
 const start=ctx.currentTime+delay
 src.start(start,offset)
 if(duration>0){
    level.gain.setValueAtTime(vol,start+duration*.68)
    level.gain.exponentialRampToValueAtTime(.00001,start+duration)
    src.stop(start+duration+.012)
 }
 return true
}
function envelope(src,dur,vol,delay,pan,wet,dest,attack){
 const t=ctx.currentTime+delay,node=gain(0)
 soundField(src.connect(node),dest,pan,wet)
 node.gain.setValueAtTime(.00001,t)
 node.gain.linearRampToValueAtTime(Math.max(.00001,vol),t+attack)
 node.gain.exponentialRampToValueAtTime(.00001,t+dur)
 return t
}
function tone(f,end,dur,volume,wave='sine',delay=0,pan=0,dest=transient,wet=.13){
 const src=ctx.createOscillator()
 src.type=wave
 const t=envelope(src,dur,volume,delay,pan,wet,dest,.005)
 src.frequency.setValueAtTime(f,t)
 src.frequency.exponentialRampToValueAtTime(end,t+dur)
 src.start(t);src.stop(t+dur+.01)
}
function rush(hz,end,dur,amount,type='bandpass',delay=0,pan=0,dest=transient,wet=.16){
 const src=ctx.createBufferSource(),f=biquad(type,hz)
 src.buffer=hiss
 src.loop=true
 const t=envelope(src.connect(f),dur,amount,delay,pan,wet,dest,.013)
 f.frequency.setValueAtTime(hz,t)
 f.frequency.exponentialRampToValueAtTime(end,t+dur)
 src.start(t,random(0,1.55));src.stop(t+dur+.01)
}
// Five three-second slots on one reel. Retries stay quiet and pressing
// restart always cuts the previous message, including its scheduled audio.
const lines=[
 'For your safety, stay in the light.',
 'The Clerk is now on the floor.',
 'All departments are now closed.',
 'Thank you for shopping at Bell’s.',
 'Oh. It’s you again.'
]
let announcements=true,pa=null,paStamp=-Infinity,welcome=false,visits=0,stock=[]
let nextWarning=-Infinity,opening=false
function stopSpeaker(){
 if(!pa)return
 const {src,amp}=pa
 pa=null
 tune(amp.gain,0,.008)
 src.stop(ctx.currentTime+.052)
}
function speak(line,delay=0){
 const buffer=buffers.get('intercom')
 if(!ctx||!enabled||!announcements||!buffer||pa)return false
 const start=ctx.currentTime+delay
 const src=ctx.createBufferSource(),amp=gain(quiet?.53:.68)
 src.buffer=buffer
 soundField(src.connect(amp),transient,-.055,.43)
 src.onended=()=>{if(pa?.src===src)pa=null}
 pa={src,amp,line,start}
 src.start(start,line*3,2.995)
 paStamp=performance.now()
 return true
}
export function announcement(){
 if(!pa||!enabled||ctx.currentTime<pa.start||ctx.currentTime>pa.start+2.86)return ''
 return lines[pa.line]
}
export function farewell(){speak(3,.3)}
function introduction(h){
 if(!opening)return
 if(h[0]!==0||h[1]<2.53){opening=false;return}
 if(!enabled||!announcements||!buffers.has('intercom'))return
 opening=false
 if(!welcome)welcome=speak(0)
 else if(visits%3===0&&performance.now()-paStamp>45000)speak(4)
}
// The service bell belongs to the till. Its position and the high-frequency
// roll-off follow the listener even during its long metallic decay.
function stopCall(){
 if(!callSource)return
 const {src,amp}=callSource
 callSource=null
 tune(amp.gain,0,.012)
 src.stop(ctx.currentTime+.062)
}
function aimCall(x,z,co,si){
 if(!callSource)return
 const dx=-x,dz=23.75-z
 const back=position(callSource,dx,dz,co,si)
 const behind=blocked(x,z,dx,dz)
 const distance=Math.hypot(dx,dz)
 tune(callSource.f.frequency,(behind?3600:10400)*(1-.40*Math.max(0,back)),.053)
 tune(callSource.amp.gain,(quiet?.32:.49)*(behind?.84:1)*clamp(1.08-distance*.008,.63,1),.044)
}
function callLane(x,z,yaw,delay=.57){
 const buffer=buffers.get('call')
 if(!buffer||!enabled)return
 stopCall()
 const src=ctx.createBufferSource(),amp=gain(0),f=biquad('lowpass',9900)
 const stereo=ctx.createStereoPanner?.()
 src.buffer=buffer
 src.connect(f).connect(amp)
 soundField(stereo?amp.connect(stereo):amp,world,0,.38)
 const node=callSource={src,amp,f,stereo}
 src.onended=()=>{if(callSource===node)callSource=null}
 aimCall(x,z,Math.cos(yaw),Math.sin(yaw))
 src.start(ctx.currentTime+delay)
}
// The simulation owns the countdown. Never schedule the slam on an audio
// timer. A cart that reaches light on the last frame must hear it fall away.
let tension=null,impact=null,manifest=false,lastAge=0
function voice(wet,dest=world){
 const amp=gain(0)
 soundField(amp,dest,0,wet)
 return {amp,sources:[]}
}
function fadeVoice(v){
 if(!v)return
 const now=ctx.currentTime
 tune(v.amp.gain,0,.009)
 for(const src of v.sources)src.stop(now+.065)
}
function cancelHaunt(){
 fadeVoice(tension)
 fadeVoice(impact)
 tension=impact=null
 lastAge=beatAt=0
}
function feed(v,name,vol,rate,offset=0,delay=0,pan=0){
 const buffer=buffers.get(name)
 if(!buffer||offset>=buffer.duration)return false
 const src=ctx.createBufferSource()
 src.buffer=buffer
 src.playbackRate.value=rate
 soundField(src.connect(gain(vol)),v.amp,pan)
 src.start(ctx.currentTime+delay,offset)
 v.sources.push(src)
 return true
}
function heartbeat(out,amount,interval){
 if(ctx.currentTime<beatAt)return
 // A midrange knock carries the pulse on speakers that cut the sub bass.
 tone(93,39,.29,.265*amount,'sine',0,0,out,.0)
 tone(196,84,.123,.082*amount,'triangle',.002,0,out,.0)
 tone(76,43,.24,.198*amount,'sine',.135,0,out,.0)
 beatAt=ctx.currentTime+interval
}
function swell(blackout){
 const v=voice(.16)
 // Independent of decoding, so even a cold audio cache has a warning.
 const pressure=ctx.createOscillator()
 pressure.type='triangle'
 pressure.frequency.value=44
 pressure.connect(gain(.081)).connect(v.amp)
 pressure.start()
 const breath=ctx.createBufferSource(),filter=biquad('bandpass',490,2)
 breath.buffer=hiss
 breath.loop=true
 const stereo=ctx.createStereoPanner?.()
 breath.connect(filter).connect(gain(.105)).connect(stereo||v.amp)
 if(stereo)stereo.connect(v.amp)
 breath.start(0,random(0,1.6))
 v.sources.push(pressure,breath)
 // In the last dark run a second, slower intake seems to cross behind
 // you. It shares the cancellable warning bus and never starts a reveal.
 if(blackout){
   const back=biquad('lowpass',1190)
   back.connect(gain(.19)).connect(v.amp)
   const echo={amp:back,sources:v.sources}
   feed(echo,'hollow',1,.78,.43,0,random(0,1)<.5?-.82:.82)
 }
 return Object.assign(v,{pressure,filter,stereo,loaded:false})
}
function reveal(h){
 stopSpeaker()
 const v=voice(.36)
 const blackout=h[0]===5
 const dx=h[12]-h[4],dz=h[13]-h[5]
 const pan=.84*(dx*Math.cos(h[7])+dz*Math.sin(h[7]))/Math.max(1,Math.hypot(dx,dz))
 // Pull the passing air from the aisle to the listener. Save the full
 // snarl for contact so it doesn't restart a fraction of a second later.
 const flight=blackout?.20:.26
 if(!feed(v,'arrival',1.14,blackout?.71:.81))feed(v,'impact',.82,.66)
 const sweep=ctx.createStereoPanner?.()
 if(sweep){
   sweep.pan.setValueAtTime(pan,ctx.currentTime)
   sweep.pan.linearRampToValueAtTime(0,ctx.currentTime+flight)
   sweep.connect(v.amp)
 }
 tone(112,31,1.18,.45,'sine',.012,0,v.amp,0)
 tone(252,67,.81,.16,'triangle',.024,pan,v.amp,0)
 rush(194,4200,flight,.55,'bandpass',0,0,sweep||v.amp,0)
 beatAt=ctx.currentTime+.28
 return v
}
function haunt(h){
 const visible=h[66]===1,age=h[64],lead=h[65]
 const amount=scare*(quiet?.54:1)
 if(visible){
   if(!manifest){
     fadeVoice(tension)
     tension=null
     impact=reveal(h)
     duckUntil=ctx.currentTime+.52
   }
   // Pausing mid-strike must not retrigger the slam.
   impact??=voice(.14)
   tune(impact.amp.gain,amount,.005)
   heartbeat(impact.amp,.84,.46+.033*Math.min(9,Math.hypot(h[12]-h[4],h[13]-h[5])))
 }else if(age>0&&lead>0){
   if(manifest||age<lastAge)cancelHaunt()
   const p=clamp(age/lead)
   const v=tension??=swell(h[0]===5)
   // Seek into the rise on resume or late decode. Leave a short drop to
   // near-silence just before the reveal, and keep a pulse if it is delayed.
   const span=lead-.135
   if(!v.loaded&&buffers.has('warning')&&age<span){
     const rate=buffers.get('warning').duration/span
     v.loaded=feed(v,'warning',.63,rate,age*rate)
   }
   const gap=lead-age<.13&&age<lead-.003
   tune(v.amp.gain,amount*(gap?.035:.53+.47*p),gap?.013:.044)
   tune(v.pressure.frequency,44+39*p*p)
   tune(v.filter.frequency,455+1930*p*p)
   if(v.stereo)tune(v.stereo.pan,Math.sin(9*p-1)*.56)
   if(!gap)heartbeat(v.amp,.66+.38*p,.81-.47*p)
 }else if(impact||tension){
   const escaped=manifest||lastAge>.72
   cancelHaunt()
   // Relay click and a short falling breath when a real light saves you.
   if(escaped&&!h[28]){
     tone(634,326,.127,.049*amount,'triangle',.018,0,world,.06)
     rush(1240,115,.63,.118*amount,'lowpass',0,0,world,.11)
   }
 }
 manifest=visible
 lastAge=age
}
let defeat=null
function stopDefeat(){
 fadeVoice(defeat)
 defeat=null
}
function attack(accent){
 stopSpeaker()
 stopCall()
 stopDefeat()
 // The caught cue may decay on the result screen, but never into a retry.
 defeat=voice(.39,transient)
 const out=defeat.amp
 tune(out.gain,scare*accent,.003)
 if(!feed(defeat,'snarl',.82,.905))sample('hollow',.91,.755,0,0,.68,0,2.91,out)
 rush(95,2850,.83,.308,'bandpass',0,0,out,0)
 tone(94,33,1.55,.31,'sine',0,0,out,0)
 tone(220,63,.78,.108,'triangle',0,0,out,0)
}
function pickup(h){
 const id=h[23],item=stock[id]
 const dx=item.x-h[4],dz=item.z-h[5]
 const side=.63*(dx*Math.cos(h[7])+dz*Math.sin(h[7]))/Math.max(.37,Math.hypot(dx,dz))
 const rate=random(.93,1.11)
 // Start at the shelf and finish in the basket. A heavy tin lands differently
 // from a wrapped loaf, even before the common scanner beep.
 switch(item.pack){
  case 'Tin':case 'Can':
    sample('impact',.23,1.32*rate,side,.26,0,0,.19)
    sample('impact',.28,1.17*rate,side*.08,.135,0,.31,.32)
    tone(785*rate,749*rate,.224,.071,'sine',.071,side*.26)
    tone(1530*rate,1504*rate,.154,.034,'sine',.067,side*.26)
    break
  case 'Fruit':
    sample('parcel',.34,.87*rate,side,.13)
    tone(174,69,.182,.14,'sine',.009,side)
    tone(131,88,.126,.092,'sine',.31,side*.14)
    tone(141,98,.089,.046,'sine',.437,side*.07)
    break
  default:
    sample('parcel',.39,rate,side)
    sample('parcel',.28,.834*rate,side*.07,.15,0,.30,.36)
    rush(913,4210,.146,.095,'bandpass',.016,side*.4)
 }
 tone(1740+Math.min(4,h[19])*46,1780,.158,.102,'sine',.05)
 const zone=Math.floor(id/2)
 if(zone<9 && !(lastPower&(1<<zone)))cutPower(side*.7,.149)
 if(h[17]===19)callLane(h[4],h[5],h[7])
 if(zone===9)tone(1313,1307,1.14,.12,'sine',.13)
 if(!h[28]&&lastPower===0&&performance.now()>=nextWarning && speak(1,.46)){
   nextWarning=performance.now()+100000
 }
}
function cutPower(pan,delay=0){
 sample('breaker',.66,random(.87,1.05),pan,.39,0,delay)
 tone(133,31,.64,.289,'sine',delay+.019,pan)
 rush(1740,98,.46,.23,'lowpass',delay+.023,pan)
}
export function cue(id,h){
 if(!ctx||!enabled)return
 const now=ctx.currentTime
 const accent=quiet?.61:1
 if([3,4,5,6,7,11,13,14].includes(id))duckUntil=now+.54
 switch(id){
   case 0:tone(972,886,.11,.09);rush(4180,1200,.08,.12);break
   case 1:case 15:tone(307,162,.12,.105,'triangle');break
   case 2:tone(144,117,.24,.113,'triangle');tone(153,118,.18,.07,'triangle',.046);break
   case 3:pickup(h);break
   case 4:case 5:case 6:
     stopCall()
     sample('drawer',.62,1,0,.23)
     tone(1612,1606,.77,.136,'sine',.146)
     tone(3445,3436,.47,.045,'sine',.151)
     for(let i=0;i<5;i++)rush(1020+i*194,642,.09,.079,'highpass',.39+i*.041)
     break
   case 7:{
     const force=clamp((h?.[15]||.13)*3.7,.4,1)
     sample('impact',.72*force*accent,random(.78,1.02),random(-.25,.25),.34)
     tone(128,43,.22,.312*force*accent)
     break
   }
   case 8:
     if(h?.[23]===1)sample('impact',.38,1.3,random(-.42,.42))
     else if(h?.[23]===2)sample('parcel',.47,1.21,random(-.42,.42))
     else tone(153,80,.131,.18)
     break
   case 9:rush(210,2550,.7,.46);tone(65,172,.48,.165,'triangle');break
   case 10:tone(1130,1130,.37,.143);break
   case 11:attack(accent);break
   case 12:stopCall();tone(160,89,1.21,.188,'triangle');rush(1360,86,.66,.205);break
   case 13:rush(8170,1410,.45,.217,'highpass');tone(1649,95,.31,.16,'triangle');break
   case 14:speak(2,.49);cutPower(-.65);cutPower(.53,.24);tone(90,35,1.34,.26,'triangle',.18);break
   case 16:tone(628,637,.169,pa?.061:.105,'triangle');break
 }
}

// Intersect a finite sound path with the tall fixtures. The source goes dull,
// never completely silent, while there's a shelf between you and the Clerk.
function blocked(x,z,dx,dz){
 for(const [cx,cz,w,d] of facilities){
   const x0=(cx-w-x)/(dx||1e-8),x1=(cx+w-x)/(dx||1e-8)
   const z0=(cz-d-z)/(dz||1e-8),z1=(cz+d-z)/(dz||1e-8)
   if(Math.max(.01,Math.min(x0,x1),Math.min(z0,z1))<Math.min(.99,Math.max(x0,x1),Math.max(z0,z1)))return true
 }
 return false
}
function position(loop,dx,dz,co,si){
 const n=Math.max(.1,Math.hypot(dx,dz))
 const right=(dx*co+dz*si)/n,back=(dz*co-dx*si)/n
 if(loop.space){
   tune(loop.space.positionX,right,.041)
   tune(loop.space.positionY,.22,.066)
   tune(loop.space.positionZ,back,.041)
 }else if(loop.stereo)tune(loop.stereo.pan,clamp(right*.86,-1,1))
 return back
}
// A single dry mono reel contains eight three-second slots. Choose a real
// fixture as each sound's source, then keep it in the room as the view turns.
let emitters=[],detail=null,nextDetail=0,previousSlot=-1
// Match short transients by their busiest 200 ms, not the silence between steps.
const detailGain=[.51,.36,.089,.28,.30,.47,.52,.50,.22]
function acoustics({floor,props}){
 emitters=[]
 if(!floor)return
 for(const [x,z,w,d,,kind]of props){
   if(kind==='shelf'||kind==='pallet'){
     const side=Math.sign(x)
     emitters.push({x:x-side*(w+.28),z:z+d-.4,slots:kind==='pallet'?[1,2,4]:[0,1,4]})
     emitters.push({x:x+side*(w+.31),z:z-d+.6,slots:[5,6,7]})
   }else if(kind==='pier'){
     emitters.push({x:x-Math.sign(x),z,slots:[0,2,7]})
   }else if(kind==='till'){
     emitters.push({x,z:z-d,slots:[0,1,3]})
   }
 }
 for(const z of [-7.4,2.6,9.7,17.1])emitters.push({x:19.08,z,slots:[8]})
 for(const side of [-1,1]){
   for(let z=floor.north+5;z< -25;z+=8.36)emitters.push({x:19.28*side,z,slots:[1,3]})
   emitters.push({x:18.94*side,z:14.3,slots:side===1?[2,3]:[1,3]})
   emitters.push({x:6.3*side,z:15,slots:[5,6,7]})
   emitters.push({x:3.8*side,z:floor.north+5,slots:[5,6,7]})
 }
}
function stopDetail(){
 if(!detail)return
 tune(detail.amp.gain,0,.014)
 detail.src.stop(ctx.currentTime+.08)
 detail=null
}
// A fridge drain makes a short splash and a rising, damped air bubble.
// Synthesize the return drop separately so spacing varies on each visit.
function condensate(){
 const sr=ctx.sampleRate,buf=ctx.createBuffer(1,Math.ceil(sr*2.32),sr)
 const a=buf.getChannelData(0)
 for(const [when,strength] of [[.09,1],[random(.56,1.66),random(.26,.63)]]){
   const pitch=random(714,1118)
   const first=Math.round(when*sr)
   for(let j=0;j<sr*.36;j++){
     const t=j/sr
     const phase=6.2831853*pitch*(t+.64*t*t)
     const cavity=Math.sin(phase)*Math.exp(-57*t)+.28*Math.sin(phase*1.78)*Math.exp(-108*t)
     const splash=random(-1,1)*.26*Math.exp(-264*t)
     a[first+j]=strength*(1-Math.exp(-910*t))*(.71*cavity+splash)
   }
 }
 return buf
}
function playDetail(slot,x,z){
 const buffer=slot===8?condensate():buffers.get('details')
 if(!buffer)return
 const src=ctx.createBufferSource(),amp=gain(0),f=biquad('lowpass',5700)
 const stereo=ctx.createStereoPanner?.()
 src.buffer=buffer
 src.playbackRate.value=random(.83,1.08)
 src.connect(f).connect(amp)
 soundField(stereo?amp.connect(stereo):amp,world,0,slot>=5?.36:.26)
 const node=detail={src,amp,f,stereo,slot,x,z,start:ctx.currentTime}
 src.onended=()=>{if(detail===node)detail=null}
 src.start(ctx.currentTime,slot===8?0:slot*3,Math.min(2.955,buffer.duration))
 previousSlot=slot
}
function aimDetail(x,z,co,si,duck){
 if(!detail)return
 const {slot,start}=detail
 const along=clamp((ctx.currentTime-start)*.485)
 const dx=detail.x-x-(slot===4?Math.sign(detail.x)*along*2.24:0)
 const dz=detail.z-z+(slot===5?2.45:slot===6?-2.63:0)*along
 const rear=Math.max(0,position(detail,dx,dz,co,si))
 const d=Math.hypot(dx,dz),behind=blocked(x,z,dx,dz)
 const falloff=1/(1+.083*Math.max(0,d-2))
 const level=ambience*detailGain[slot]*falloff*duck*(behind?.63:1)*(quiet?.72:1)
 tune(detail.f.frequency,(behind?1800:12500)*(1-.48*rear)*falloff,.055)
 tune(detail.amp.gain,level,.027)
}
function afterHours(h,co,si,duck,danger){
 const now=ctx.currentTime,x=h[4],z=h[5]
 if(!nextDetail)nextDetail=now+random(3.9,5.7)
 if(!ambience||danger||pa||h[0]===0){
   nextDetail=Math.max(nextDetail,now+2.65)
   if(detail)stopDetail()
   return
 }
 if(now>=nextDetail&&!detail&&emitters.length){
   const choices=[]
   for(const source of emitters){
     const range=Math.hypot(source.x-x,source.z-z)
     if(range<3.2||range>16.6)continue
     for(const slot of source.slots){
       if(slot===previousSlot||slot>=5&&slot<=7&&previousSlot>=5&&previousSlot<=7)continue
       choices.push([slot,source.x,source.z])
     }
   }
   if(choices.length)playDetail(...choices[Math.floor(Math.random()*choices.length)])
   nextDetail=now+random(5.4,11.5)
 }
 aimDetail(x,z,co,si,duck)
}
// Each green lamp hums on a separate emergency supply. Only the nearest
// lamp needs a voice. The spacing between lamps exceeds its audible range.
let lamps=[],relay=null
function lampRelay(){
 const amp=gain(0),stereo=ctx.createStereoPanner?.()
 for(const [frequency,weight] of [[50,1],[100,.58],[151,.24],[300,.07]]){
   const osc=ctx.createOscillator()
   osc.frequency.value=frequency
   osc.connect(gain(weight)).connect(amp)
   osc.start()
 }
 soundField(stereo?amp.connect(stereo):amp,world,0,.08)
 return {amp,stereo}
}
function lightSound(h,co,si){
 if(!lamps.length)return
 let min=64,dx=0,dz=0
 for(const [x,z] of lamps){
   const u=x-h[4],v=z-h[5],d=u*u+v*v
   if(d<min){dx=u;dz=v;min=d}
 }
 if(!relay&&min===64)return
 relay??=lampRelay()
 position(relay,dx,dz,co,si)
 const approach=clamp(1-Math.sqrt(min)/8)
 const voltage=clamp(1.24-min*.063)
 tune(relay.amp.gain,ambience*(.012*approach+.026*voltage)*(h[28]?1:.72)*(quiet?.76:1),.12)
}
// In receiving, the dock shutter admits a narrow band of wind. The pitch
// and loudness move together with each gust, independent of the chase.
function freightDraft(h,co,si,duck){
 const dock=loops.get('dock'),t=h[2],x=h[4],z=h[5]
 const exposure=clamp((-z-23)/12)
 const gust=.5+.31*Math.sin(.51*t)+.19*Math.sin(1.43*t+.8)
 const dx=(x<0?-19.4:19.4)-x,dz=clamp(z,-48,-31)-z
 position(dock,dx,dz,co,si)
 const amount=exposure*(.056+.14*gust*gust)*duck/(1+.076*Math.abs(dx))
 tune(dock.amp.gain,amount*(quiet?.65:1),.16)
 tune(dock.f.frequency,162+gust*187,.23)
}
function fridge(id,x,z,co,si,from,to,off,duck){
 const loop=loops.get(id)
 if(!loop)return
 const dx=19.56-x,dz=clamp(z,from,to)-z,d=Math.hypot(dx,dz)
 position(loop,dx,dz,co,si)
 const amount=off?0:.31*duck/(1+.043*d*d)
 tune(loop.amp.gain,amount,off?.075:.23)
 tune(loop.f.frequency,off?130:420+6300/(1+d*.4),.12)
 tune(loop.src.playbackRate,(id==='dairy'?1.025:.945)*(off?.36:1),.122)
}
function creature(h,co,si){
 const loop=loops.get('clerk')
 if(!loop)return
 if(!h[66]){tune(loop.amp.gain,0,.015);return}
 const dx=h[12]-h[4],dz=h[13]-h[5],r=Math.hypot(dx,dz)
 const back=position(loop,dx,dz,co,si)
 const occluded=blocked(h[4],h[5],dx,dz)
 const proximity=clamp(1-r/16)
 const level=(.18+.94*proximity**1.43)*(h[28]?1:.79)*clamp((22-r)/6)
 const muffled=occluded?.39:1
 tune(loop.src.playbackRate,.83+.42*proximity+(h[3]===3?.08:0),.035)
 tune(loop.amp.gain,scare*level*muffled*(quiet?.78:1),.032)
 tune(loop.f.frequency,occluded?626:1210+8850*proximity*(1-.54*Math.max(0,back)),.035)
}
function drive(h,duck){
 const speed=clamp(h[8]/10,0,1.27)
 const charge=h[11],cart=loops.get('cart'),now=ctx.currentTime
 if(cart){
    tune(cart.amp.gain,(.073*clamp(speed*5)+.488*speed)*duck)
    tune(cart.src.playbackRate,.418+.824*speed,.048)
    tune(cart.f.frequency,1140+8220*speed,.081)
 }
 tune(air.amp.gain,(.057*speed+.075*charge+h[10]*.143)*duck)
 tune(air.f.frequency,230+speed*344+charge*892)
 tune(rub.amp.gain,.148*charge*speed*duck)
 tune(rub.f.frequency,707+speed*506+charge*1803)
 if(!drifting&&charge>=.12&&now>skidAt){
   const side=clamp(Math.sin(h[6]-h[7])*2.12,-.45,.45)
   sample('skid',(.107+.116*speed)*duck*(quiet?.71:1),random(.65,.91),side,.19,0,0,.77,world)
   skidAt=now+1.24
 }
 if(charge>=.12)drifting=true
 else if(charge<.035)drifting=false
 // Two axles clack over the same tile joint, in succession.
 if(speed>.22 && now>rumbleAt){
   const n=.023*speed*duck
   tone(211,116,.074,n,'triangle',0,-.26,world,.045)
   tone(179,96,.068,n*.84,'triangle',.091/speed,.22,world,.05)
   rumbleAt=now+.1712/speed
 }
}
// The clock is the same one used for the glint across the station roof.
function weather(elapsed,x,z,cosYaw,duck,danger){
 const rain=loops.get('rain')
 const atWindow=Math.max(clamp((Math.abs(x)-11)*.128),clamp((z-21)*.14))
 const level=duck*(danger?.46:1)*(quiet?.74:1)
 if(rain){
   tune(rain.amp.gain,level*(.116+.162*atWindow),.31)
   tune(rain.f.frequency,2900+atWindow*7390,.3)
   if(rain.stereo)tune(rain.stereo.pan,clamp(x*.019*cosYaw,-.4,.4),.17)
 }
 const onset=13.5+.44
 const index=Math.floor((elapsed-onset)/33.7)
 if(index<=stormIndex)return
 stormIndex=index
 // Discard stale cues after muting or an interrupted AudioContext.
 if(elapsed-onset-index*33.7>.65)return
 const buffer=buffers.get('storm')
 if(!buffer)return
 const amp=gain((quiet?.17:.532)*duck*(danger?.56:1))
 const src=ctx.createBufferSource()
 src.buffer=buffer
 src.playbackRate.value=[.944,1.07,.826][index%3]
 const dir=index%2===0?-.58:.41
 soundField(src.connect(amp),world,dir*cosYaw,.18)
 const node=stormSource={src,amp}
 src.onended=()=>{if(stormSource===node)stormSource=null}
 src.start()
}
export function soundState(h,threat){
 let power=0
 for(let k=0;k<9;k++)power|=h[55+k]<<k
 lastPower=power
 if(!ctx||!active||!enabled){manifest=h[66]===1;return}
 const now=ctx.currentTime
 // Do not quantize the reveal or escape to the slower room update.
 haunt(h)
 if(now<updateAt)return
 updateAt=now+.031
 const angle=h[7],co=Math.cos(angle),si=Math.sin(angle)
 introduction(h)
 const hall=loops.get('hall')
 const p=h[65]>0?clamp(h[64]/h[65]):0
 const danger=!!(p||h[66])
 const duck=(now<duckUntil?.48:pa?.61:1)*(1-.77*p*p)
 afterHours(h,co,si,duck,danger)
 const room=ambience*duck*(detail?.66:1)
 if(pa)tune(pa.amp.gain,(quiet?.53:.68)*(1-.92*p),.065)
 if(hall){
   tune(hall.amp.gain,(threat?.174:h[28]?.24:.359)*room,.168)
   tune(hall.f.frequency,h[28]?790:9700,.165)
 }
 weather(h[2],h[4],h[5],co,room,danger)
 freightDraft(h,co,si,room)
 lightSound(h,co,si)
 drive(h,duck)
 fridge('freezer',h[4],h[5],co,si,7.7,19.5,h[57],room)
 fridge('dairy',h[4],h[5],co,si,-8.8,4.6,h[60],room)
 creature(h,co,si)
 aimCall(h[4],h[5],co,si)
 const sec=Math.ceil(h[1])
 if((h[0]===1||h[0]===5)&&sec>0&&sec<=10&&clockAt!==sec){
   tone(sec%2?934:776,438,.078,.093,'triangle',0,0,world)
   clockAt=sec
 }
}
