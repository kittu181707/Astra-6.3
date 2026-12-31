import { open, featureBits } from './app.js?v=140dee1d0bde'
import {chooseDevice} from './renderer-choice.js?v=140dee1d0bde'
import { adapterRecord } from './adapter.js?v=140dee1d0bde'
import { executor } from './exec.js?v=140dee1d0bde'
import { assets } from './assets/index.js?v=140dee1d0bde'
import { marketBytes, lcm } from './market-format.js?v=140dee1d0bde'
import { prepareMaterials, PixelBudget } from './loading.js?v=140dee1d0bde'

const nextPaint = () => new Promise(resolve => requestAnimationFrame(resolve))
export async function unpack(raw) {
  const model=await marketBytes(raw)
  const data = new Uint32Array(model)
  if(data[0]!==lcm || data[1]<1 || data[1]>512)throw Error('Incomplete market file')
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

async function market(signal){
  const response=await fetch('./assets/bell.lcm?v=140dee1d0bde',{signal})
  if(!response.ok)throw Error('Could not download the store')
  return unpack(await response.arrayBuffer())
}

async function upload(app,parts,progress){
  const bytes=Math.max(...parts.map(part=>part.src.byteLength))
  const wasm=app.wasm
  const ptr=wasm.blood_alloc(bytes,16)>>>0
  if(!ptr)throw Error('The browser ran out of space for the store')
  let last=performance.now()
  try{
    for(const [index,{role,id,v,t,c,src}]of parts.entries()){
      new Uint8Array(app.memory.buffer,ptr,src.length).set(src)
      wasm.load_part(app.handle,role,id,v,t,c,ptr,src.length/4)
      if(performance.now()-last>17){
        progress('Filling the shelves…',32+36*index/parts.length)
        await nextPaint()
        last=performance.now()
      }
    }
  }finally{wasm.blood_free(ptr,bytes)}
}

export async function createEngine(canvas,quality,progress,failure){
  progress('Switching on the lights…',5)
  const forceGL=new URLSearchParams(location.search).get('renderer')==='webgl'
  const gpu=await chooseDevice(navigator.gpu,forceGL)
  if(!gpu){
    canvas.dataset.renderer='webgl'
    const {createWebGL}=await import('./webgl.js?v=140dee1d0bde')
    return createWebGL(canvas,quality,progress,failure,market)
  }
  canvas.dataset.renderer='webgpu'
  const {adapter,device}=gpu
  let disposed=false,problem=null
  const fatal=msg=>{
    if(disposed||problem)return
    problem=msg instanceof Error?msg:new Error(String(msg))
    console.error(problem)
    failure(problem)
  }
  const budget=new PixelBudget()
  const physical=()=> {
    const scale=budget.scale
    const cap=[1280*800,1920*1080,2560*1440][quality]
    const resolution=Math.min(devicePixelRatio, Math.sqrt(cap/(innerWidth*innerHeight)), device.limits.maxTextureDimension2D / Math.max(innerWidth,innerHeight))
    return [Math.max(32,Math.round(innerWidth*resolution*scale)), Math.max(32,Math.round(innerHeight*resolution*scale))]
  }
  let size=physical(),changed=false
  const onResize=()=>{changed=true}
  progress('Loading the night shift…',14)
  const controller=new AbortController()
  const signal=controller.signal
  const timeout=setTimeout(()=>controller.abort(),60000)
  let app,parts,fetchMaterial
  try{
    const module=open(...size,0,performance.now(),featureBits(device))
    const geometry=market(signal).catch(error=>({error}))
    fetchMaterial=prepareMaterials(signal)
    app=await module
    progress('Unpacking the market…',26)
    parts=await geometry
    if(parts.error)throw parts.error
  }catch(error){
    clearTimeout(timeout)
    controller.abort()
    app?.dispose()
    device.destroy()
    throw error
  }
  const {wasm,handle}=app
  app.push(30,adapterRecord(adapter,device))
  let pending=0,loaded=0
  const loader=assets((kind,words,bytes)=>{
    if(disposed)return
    if(kind===32||kind===34) {loaded++;pending--}
    if(kind===33||kind===35)fatal('A material failed to load. Check your connection and try again.')
    app.push(kind,words,bytes)
  },app.memory,device,fetchMaterial)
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
  if(!uiPtr){
    clearTimeout(timeout)
    controller.abort()
    app.dispose()
    exec.dispose()
    device.destroy()
    throw Error('Cannot allocate the HUD')
  }
  const hud=new Float32Array(64)
  const close=()=>{
    if(disposed)return
    disposed=true
    clearTimeout(timeout)
    controller.abort()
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
    progress('Filling the shelves…',31)
    await upload(app,parts,progress)
    parts=null
    // Skip the initial reflective material pass on the low-power preset too.
    if(quality!==1)wasm.new_shift(handle,1,1,quality)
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
    clearTimeout(timeout)
    if(problem)throw problem
  }catch(error){close();throw error}
  addEventListener('resize',onResize)
  return {
    backend:'WebGPU',close,
    start(code,night,settings){
      budget.reset()
      quality=settings.quality
      changed=true
      wasm.new_shift(handle,code,night,quality+(settings.calm?4:0))
    },
    due: now=>exec.due(now),
    async frame(now,delta,input){
      if(disposed)throw Error('Renderer closed')
      const {drive,turn,brake,take,flash,pan,lift,command}=input
      wasm.controls(handle,delta,drive,turn,Number(brake),Number(take),Number(flash),pan,lift,command,uiPtr,64)
      hud.set(new Float32Array(app.memory.buffer,uiPtr,64))
      await draw(now)
      // Adjust the number of shaded pixels slowly, only during live play.
      if((hud[0]===1||hud[0]===5)&&budget.step(delta))changed=true
      return hud
    }
  }
}
