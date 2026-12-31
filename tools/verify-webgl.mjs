// Graphics capability checks only. No engine startup, game script, simulation,
// rendering of the game, recorded media or input is used by this check.
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {chromium} from 'playwright-core'
import {shaders} from '../dist/webgl-shaders.js'

import {chooseDevice} from '../dist/renderer-choice.js'

// Driver negotiation is pure, and must never strand a user at a null adapter.
const hardware={features:new Set()},adapter={requestDevice:async()=>hardware}
assert.equal(await chooseDevice(undefined),null)
assert.equal(await chooseDevice({requestAdapter:async()=>null}),null)
assert.equal(await chooseDevice({requestAdapter:async()=>{throw Error('denied')}}),null)
assert.equal(await chooseDevice({requestAdapter:async()=>({requestDevice:async()=>{throw Error('device lost')}})}),null)
assert.equal(await chooseDevice({requestAdapter:async()=>adapter},true),null)
assert.equal((await chooseDevice({requestAdapter:async opt=>opt?null:adapter})).device,hardware)
let destroy=false
assert.equal(await chooseDevice({requestAdapter:async()=>({requestDevice:async()=>{
  await new Promise(r=>setTimeout(r,20))
  return {destroy:()=>{destroy=true}}
}})},false,2),null)
await new Promise(r=>setTimeout(r,35))
assert(destroy,'late device was retained')
console.log('Verified device selection, rejected requests and late GPU disposal')

const channels=process.argv.slice(2)
for(const channel of channels.length?channels:['chrome']){
 const browser=await chromium.launch({channel,headless:true})
 try{
   const page=await browser.newPage()
   // Isolate the browser test from the site. Only graphic modules and the
   // five material maps can be loaded. No game WASM or application HTML.
   const allowed=/^\/(?:webgl-renderer\.js|webgl-shaders\.js|renderer-choice\.js|loading\.js|materials-gl\.js|assets\/(?:stock\.webp|bounce\.png|grain\.webp|terrazzo\.webp|radiance\.png))$/
   const rejected=[]
   await page.route('**/*',route=>{
     const url=new URL(route.request().url())
     if(url.origin==='https://materials.invalid'){
       if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Material compiler</title>'})
       if(allowed.test(url.pathname))return route.fulfill({body:readFileSync('dist'+url.pathname),contentType:url.pathname.endsWith('.js')?'text/javascript':url.pathname.endsWith('.png')?'image/png':'image/webp'})
     }
     rejected.push(url.pathname)
     return route.abort()
   })
   await page.goto('https://materials.invalid/')
   const result=await page.evaluate(shaderPairs=>{
     const gl=document.createElement('canvas').getContext('webgl2')
     if(!gl)throw Error('WebGL 2 is unavailable')
     const errors=new Set()
     for(const [name,pair]of Object.entries(shaderPairs)){
       const prog=gl.createProgram()
       for(const [n,code] of pair.entries()){
          const shader=gl.createShader(n===0?gl.VERTEX_SHADER:gl.FRAGMENT_SHADER)
          gl.shaderSource(shader,code)
          gl.compileShader(shader)
          if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
             for(const error of gl.getShaderInfoLog(shader).split('\n')){
               const line=Number(error.match(/0:(\d+):/)?.[1])
               if(line)errors.add(error+' '+code.split('\n')[line-1])
               else if(error.trim())errors.add(error)
             }
          }
          gl.attachShader(prog,shader)
          gl.deleteShader(shader)
       }
       gl.linkProgram(prog)
       if(!gl.getProgramParameter(prog,gl.LINK_STATUS))errors.add(name+': '+gl.getProgramInfoLog(prog))
       gl.deleteProgram(prog)
     }
     return {errors:[...errors],textures:gl.getParameter(gl.MAX_TEXTURE_SIZE),hdr:!!gl.getExtension('EXT_color_buffer_float')}
   },shaders)
   if(result.errors.length)console.error(result.errors.join('\n'))
   assert.equal(result.errors.length,0)
   console.log(channel,'linked',Object.keys(shaders).length,'WebGL 2 programs. Max texture',result.textures,'HDR',result.hdr)
   const check=await page.evaluate(async()=>{
     const {glContext,createWorld}=await import('./webgl-renderer.js')
     const {chooseDevice}=await import('./renderer-choice.js')
     const choice=await chooseDevice(navigator.gpu)
     choice?.device.destroy()
     const canvas=document.createElement('canvas'),gl=glContext(canvas)
     // Isolated emissive material swatches with one instance transform.
     // No model, scene, character, clock advancement or simulation involved.
     const data=new Float32Array([
       -1,-1,0, 0,0,1, 0,0, 1,.33,.07,22,
        1,-1,0, 0,0,1, 1,0, 1,.33,.07,22,
        0, 1,0, 0,0,1,.5,1, 1,.33,.07,22,
        0,1,2, 1,0,0,0, 0,1,0,0, 0,0,1,0
     ])
     const parts=[0,4,1,2,16,17,8].map((role,id)=>({
       role,id,v:3,t:3,c:id===0?1:0,src:new Uint8Array(data.buffer,0,(id===0?51:39)*4)
     }))
     const params=new Float32Array(80+17*parts.length)
     const unit=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
     params.set(unit);params[14]=2
     params.set([56,1,.075,132],16)
     params.set([0,0,0,8],20)
     params.set([0,0,2,0,0,0,0,0,10,10,0,0],36)
     params.fill(26,48,80)
     for(let i=0;i<parts.length;i++){
       const off=80+17*i
       params.set(unit,off)
       if(i)params[off+12]=i%2===0?1.34:-1.34
       params[off+16]=1
     }
     const test=await createWorld(gl,parts,new AbortController().signal,()=>{})
     try{
       for(const mode of [0,1,2,0]){
          test.size(96,96,mode)
          test.draw(params)
          const rgb=new Uint8Array(4)
          gl.readPixels(48,48,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgb)
          const error=gl.getError()
          if(error!==gl.NO_ERROR||rgb[0]<60)throw Error('Material target '+mode+' GL error '+error+' sample '+rgb)
          test.due()
       }
       return choice?'WebGPU with explicit WebGL option':'WebGL 2 automatic'
     }finally{test.close()}
   })
   assert.deepEqual(rejected,[])
   console.log(channel,check,'passed drawing, instancing, texture loading and all quality targets')
 }finally{await browser.close()}
}
