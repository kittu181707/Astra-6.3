import {open} from './app.js?v=140dee1d0bde'
import {PixelBudget} from './loading.js?v=140dee1d0bde'
import {glContext,createWorld} from './webgl-renderer.js?v=140dee1d0bde'

// Same app.wasm, controls, shift state and 64-value HUD as the WebGPU path.
// No browser WebGPU calls are made here. Only the draw submission changes.
export async function createWebGL(canvas,quality,progress,failure,loadGeometry){
  progress('Switching on WebGL 2…',10)
  const gl=glContext(canvas)
  if(!gl)throw Error('This browser could not start WebGL 2. Turn on graphics acceleration in your desktop browser settings, restart the browser and try again.')
  const budget=new PixelBudget()
  const controller=new AbortController()
  const {signal}=controller
  let disposed=false,changed=true,app,world,hudPtr=0,posePtr=0,words=0
  const resize=()=>{changed=true}
  const lost=e=>{
    e.preventDefault()
    if(!disposed)failure(Error('The browser lost its graphics context. Reload to reconnect.'))
  }
  canvas.addEventListener('webglcontextlost',lost)
  const timeout=setTimeout(()=>controller.abort(),60000)
  function close(){
    if(disposed)return
    disposed=true
    clearTimeout(timeout)
    controller.abort()
    removeEventListener('resize',resize)
    canvas.removeEventListener('webglcontextlost',lost)
    world?.close()
    if(hudPtr)app.wasm.blood_free(hudPtr,256)
    if(posePtr)app.wasm.blood_free(posePtr,words*4)
    app?.dispose()
  }
  function matchSize(){
    if(!changed)return
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
    const pixels=[1280*800,1600*900,2560*1440][quality]
    const scale=Math.min(devicePixelRatio,world.limit/Math.max(w,h),Math.sqrt(pixels/(w*h)))*budget.scale
    const width=Math.max(32,Math.round(w*scale)),height=Math.max(32,Math.round(h*scale))
    world.size(width,height,quality)
    app.resize(width,height)
    changed=false
  }
  try{
    const loading=loadGeometry(signal).catch(error=>({error}))
    progress('Loading the night shift…',14)
    app=await open(Math.max(1,innerWidth),Math.max(1,innerHeight),0,performance.now())
    const {wasm,handle}=app
    progress('Unpacking the market…',26)
    let parts=await loading
    if(parts.error)throw parts.error
    signal.throwIfAborted()
    words=80+17*parts.length
    hudPtr=wasm.blood_alloc(256,16)>>>0
    posePtr=wasm.blood_alloc(words*4,16)>>>0
    if(!hudPtr||!posePtr)throw Error('Could not allocate the market transforms.')
    for(const {role,id} of parts)wasm.view_part(handle,role,id)
    world=await createWorld(gl,parts,signal,progress)
    parts=null
    progress('Unlocking checkout…',94)
    matchSize()
    clearTimeout(timeout)
    addEventListener('resize',resize)
    const hud=new Float32Array(64)
    let pose
    return {
      backend:'WebGL 2',close,
      start(code,night,settings){
        quality=settings.quality
        budget.reset()
        changed=true
        wasm.new_shift(handle,code,night,quality+(settings.calm?4:0))
        matchSize()
      },
      due:world.due,
      frame(now,dt,input){
        if(disposed)throw Error('Renderer closed')
        matchSize()
        const {drive,turn,brake,take,flash,pan,lift,command}=input
        wasm.controls(handle,dt,drive,turn,Number(brake),Number(take),Number(flash),pan,lift,command,hudPtr,64)
        wasm.view_pose(handle,posePtr,words)
        // Allocations in either export can replace the WebAssembly buffer.
        const buffer=app.memory.buffer
        if(pose?.buffer!==buffer)pose=new Float32Array(buffer,posePtr,words)
        hud.set(new Float32Array(buffer,hudPtr,64))
        world.draw(pose)
        if((hud[0]===1||hud[0]===5)&&budget.step(dt))changed=true
        return hud
      }
    }
  }catch(error){close();throw error}
}
