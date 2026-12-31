import { open, featureBits } from './app.js?v=5b4d58cac5f9'
import { adapterRecord } from './adapter.js?v=5b4d58cac5f9'
import { executor } from './exec.js?v=5b4d58cac5f9'
import { assets } from './assets/index.js?v=5b4d58cac5f9'

const nextPaint = () => new Promise(resolve => requestAnimationFrame(resolve))
const maxBytes = 32 * 1024 * 1024
export async function unpack(raw) {
  let model = raw
  if (new Uint8Array(raw)[0] === 31) {
    const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))
    model = await new Response(stream).arrayBuffer()
  }
  if (model.byteLength > maxBytes || model.byteLength < 8 || model.byteLength%4) throw Error('Invalid market file')
  const data = new Uint32Array(model)
  if(data[0]!==0x4c434d31 || data[1]<1 || data[1]>512)throw Error('Incomplete market file')
  const parts = []
  let i=2
  for(let n=0;n<data[1];n++){
    const [role,id,v,t,c,words]=data.subarray(i,i+6)
    i+=6
    if(words!==v*12+t+c*12 || t%3 || i+words>data.length || v<3)throw Error('Bad model section '+n)
    parts.push({role,id,v,t,c,src:new Uint8Array(model,i*4,words*4)})
    i+=words
  }
  if(i!==data.length)throw Error('Unexpected market footer')
  return parts
}

async function upload(app,progress){
  const response=await fetch('./assets/bell.lcm?v=5b4d58cac5f9')
  if(!response.ok)throw Error('Could not download the store')
  const parts=await unpack(await response.arrayBuffer())
  const bytes=Math.max(...parts.map(part=>part.src.byteLength))
  const wasm=app.wasm
  const ptr=wasm.blood_alloc(bytes,16)>>>0
  if(!ptr)throw Error('The browser ran out of space for the store')
  let last=performance.now()
  try{
    for(const [index,{role,id,v,t,c,src}]of parts.entries()){
      new Uint8Array(app.memory.buffer,ptr,src.length).set(src)
      wasm.load_part(app.handle,role,id,v,t,c,ptr,src.length/4)
      if(performance.now()-last>30){
        progress('Filling the shelves…',32+36*index/parts.length)
        await nextPaint()
        last=performance.now()
      }
    }
  }finally{wasm.blood_free(ptr,bytes)}
}

export async function createEngine(canvas,quality,progress,failure){
  if(!navigator.gpu)throw Error('WebGPU is unavailable. Try a recent Chrome, Edge or Safari browser with hardware acceleration enabled.')
  progress('Switching on the lights…',5)
  const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'}) || await navigator.gpu.requestAdapter()
  if(!adapter)throw Error('WebGPU could not find an adapter. Enable hardware acceleration and reopen this page.')
  const device=await adapter.requestDevice()
  let disposed=false,problem=null
  const fatal=msg=>{
    if(disposed||problem)return
    problem=msg instanceof Error?msg:new Error(String(msg))
    console.error(problem)
    failure(problem)
  }
  const physical=()=> {
    const cap=[920000,1710000,3140000][quality]
    const resolution=Math.min(devicePixelRatio, Math.sqrt(cap/(innerWidth*innerHeight)), device.limits.maxTextureDimension2D / Math.max(innerWidth,innerHeight))
    return [Math.max(32,Math.round(innerWidth*resolution*scale)), Math.max(32,Math.round(innerHeight*resolution*scale))]
  }
  let scale=1,size=physical(),changed=false,avg=16.7,history=0
  const onResize=()=>{changed=true}
  progress('Loading the night shift…',14)
  const app=await open(...size,0,performance.now(),featureBits(device))
  const {wasm,handle}=app
  app.push(30,adapterRecord(adapter,device))
  let pending=0,loaded=0
  const loader=assets((kind,words,bytes)=>{
    if(kind===32||kind===34) {loaded++;pending--}
    if(kind===33||kind===35)fatal('A material failed to load. Check your connection and try again.')
    app.push(kind,words,bytes)
  },app.memory,device)
  const requests=(ptr,count)=>{
    const words=new Uint32Array(app.memory.buffer,ptr,count)
    let offset=0
    while(offset+6<=count){
      if(words[offset]===1||words[offset]===2)pending++
      offset+=6+words[offset+4]+words[offset+5]
    }
    loader.request(ptr,count)
  }
  const exec=executor(device,canvas,app.memory,app.push,fatal,undefined,requests)
  device.onuncapturederror=e=>exec.fault(e.error)
  device.lost.then(info=>{if(!disposed && info.reason!=='destroyed')fatal('The graphics device disconnected. Reload to reopen the market.')})
  const uiPtr=wasm.blood_alloc(256,16)>>>0
  if(!uiPtr)throw Error('Cannot allocate the HUD')
  const hud=new Float32Array(64)
  const close=()=>{
    if(disposed)return
    disposed=true
    removeEventListener('resize',onResize)
    wasm.blood_free(uiPtr,256)
    app.dispose()
    exec.dispose()
    device.destroy()
  }
  const resize=()=>{
    if(!changed)return
    changed=false
    size=physical()
    app.resize(...size)
  }
  const draw=async(now)=>{
    if(problem)throw problem
    resize()
    const wait=exec.execute(app.frame(now))
    if(wait)await wait
    if(problem)throw problem
  }
  try{
    progress('Unpacking the market…',30)
    await upload(app,progress)
    // Skip the initial reflective material pass on the low-power preset too.
    if(quality===0)wasm.new_shift(handle,1,1,0)
    progress('Warming the lamps…',70)
    // Ask the texture loader for its tickets before starting the countdown.
    await draw(performance.now())
    const until=performance.now()+45000
    while(pending>0){
      if(problem)throw problem
      if(performance.now()>until)throw Error('The store textures took too long to load')
      progress('Focusing the lenses…',72+Math.min(loaded,5)*3.2)
      await nextPaint()
    }
    progress('Unlocking checkout…',94)
    await draw(performance.now())
    await device.queue.onSubmittedWorkDone()
  }catch(error){close();throw error}
  addEventListener('resize',onResize)
  return {
    close,
    start(code,night,settings){
      scale=1
      quality=settings.quality
      changed=true
      history=0
      avg=16.7
      wasm.new_shift(handle,code,night,quality+(settings.calm?4:0))
    },
    async frame(now,delta,input){
      if(disposed)throw Error('Renderer closed')
      if(!exec.due(now))return null
      const {drive,turn,brake,take,flash,pan,lift,command}=input
      wasm.controls(handle,delta,drive,turn,Number(brake),Number(take),Number(flash),pan,lift,command,uiPtr,64)
      hud.set(new Float32Array(app.memory.buffer,uiPtr,64))
      await draw(now)
      // Adjust the number of shaded pixels slowly, only during live play.
      if(delta>0.002 && delta<0.10 && (hud[0]===1||hud[0]===5)){
        avg=avg*.93+delta*70
        if(++history>=90){
          history=0
          const previous=scale
          if(avg>24)scale=Math.max(.67,scale-.09)
          if(avg<17.9)scale=Math.min(1,scale+.045)
          if(scale!==previous)changed=true
        }
      }
      return hud
    }
  }
}
