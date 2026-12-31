// Release audit. Does not instantiate the game, send controls or request any frame.
import {readFileSync as read,statSync,readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {resolve,join,relative,extname,dirname} from 'node:path'
import {strict as assert} from 'node:assert'
import {gunzipSync} from 'node:zlib'
import { expand, marketBytes, deltaLCM } from '../dist/market-format.js'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {checkFloor} from './space-check.mjs'
const base=resolve('dist')
const file=p=>join(base,p)
const source=p=>read(file(p),'utf8')
function urls(text,pattern,context){
 for(const [,url] of text.matchAll(pattern)){
    if(url.startsWith('data:')||url.startsWith('#'))continue
    const path=resolve(dirname(file(context)),url.split('?')[0])
    assert(!relative(base,path).startsWith('..')&&statSync(path).isFile(),context+' -> '+url)
 }
}
const files=readdirSync(base,{recursive:true}).filter(f=>statSync(file(f)).isFile())
const bytes=files.reduce((n,p)=>n+statSync(file(p)).size,0)
console.log('Static distribution',files.length,'files,',bytes,'bytes')
for(const name of files){
 const ext=extname(name)
 if(ext==='.js'){
    const result=spawnSync(process.execPath,['--check',file(name)],{encoding:'utf8'})
    assert.equal(result.status,0,result.stderr)
    assert(!/getUserMedia|MediaRecorder|captureStream|getDisplayMedia/.test(source(name)),'unneeded recording API in '+name)
    urls(source(name),/\bfrom\s+['"]([^'"]+)['"]/g,name)
 }
 if(ext==='.html')urls(source(name),/\b(?:href|src)="([^"]+)"/g,name)
 if(ext==='.css')urls(source(name),/url\(([^)]+)\)/g,name)
 if(['.webp','.png'].includes(ext)){
   const s=sharp(file(name)), {width,height}=await s.metadata()
   assert(width*height>0&&width<=4096&&height<=4096,name)
   assert(width*height*4<=32*1024*1024,'decoded image exceeds the texture upload budget: '+name)
   if(name.endsWith('labels.webp'))assert.deepEqual([width,height],[640,512],'expected 5 × 4 product atlas')
   if(name.endsWith('stock.webp'))assert.equal(width*3,height*4,'invalid atlas ratio')
   if(name.endsWith('radiance.png'))assert.deepEqual([width,height],[1024,1760],'invalid light probes')
   await s.resize(8).raw().toBuffer()
 }
 if(ext==='.woff2')assert.equal(read(file(name)).subarray(0,4).toString(),'wOF2')
}
const html=source('index.html')
const revision=html.match(/src="main\.js\?v=([a-f0-9]{12})"/)?.[1]
assert(revision,'stale release metadata')
for(const [name,ref] of [['app.js','app.wasm'],['engine.js','webgl.js'],['webgl.js','webgl-renderer.js'],['webgl-shaders.js','materials-gl.js'],['engine.js','bell.lcm'],['main.js','engine.js'],['main.js','store.json'],['assets/index.js',"' + url + '"],['soundscape.js','.mp3']]){
 assert(source(name).includes(ref+'?v='+revision),'missing version in '+name+' for '+ref)
}
// The warm-up module and the ThreeBlood loader must request exactly the
// same versioned files. Exercise download reuse separately from the game.
const {materials,prepareMaterials,PixelBudget}=await import('../dist/loading.js?v='+revision)
const maps=Array.from(read('game/look.blood','utf8').matchAll(/sheet\("([a-zA-Z0-9_.-]+)"/g),m=>m[1])
assert.deepEqual([...materials].sort(),maps.sort())
assert(source('assets/index.js').includes("return requestFile('./assets/' + url + '?v="+revision+"'"))
const requests=[]
const abort=new AbortController()
const queue=prepareMaterials(abort.signal,async url=>{
 requests.push(url)
 return new Response(url)
})
assert.equal(requests.length,materials.length)
for(const name of materials){
 const url='./assets/'+name+'?v='+revision
 assert.equal(await (await queue(url)).text(),url)
}
assert.equal(requests.length,materials.length,'duplicate prefetched textures')
abort.abort()
await assert.rejects(queue('unused'),{name:'AbortError'})
const misses=new Map()
const retry=prepareMaterials(new AbortController().signal,async url=>{
 const count=misses.get(url)||0
 misses.set(url,count+1)
 if(!count)throw Error('interrupted warm-up')
 return new Response('loaded')
})
const key=requests[0]
assert.equal(await (await retry(key)).text(),'loaded')
assert.equal(misses.get(key),2)
const pixels=new PixelBudget()
for(let j=0;j<176;j++)pixels.step(1/60)
pixels.step(.135)
assert.equal(pixels.scale,1,'reduced on a single spike')
for(let j=0;j<100;j++)pixels.step(.109)
assert.equal(pixels.scale,.625,'no response to persistent slow frames')
for(let j=0;j<2200;j++)pixels.step(1/60)
assert.equal(pixels.scale,1,'never recovered quality')
pixels.reset()
assert.equal(pixels.count,0)
console.log('Verified material download reuse, recovery and pixel budgets')
const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])
assert.equal(ids.length,new Set(ids).size,'duplicate element id')
for(const [,symbol]of html.matchAll(/href="#([^"]+)"/g))assert(ids.includes(symbol),'missing SVG '+symbol)
const ui=['hud.js','main.js','input-host.js'].map(source).join('\n')
for(const [,key]of ui.matchAll(/\$\('([a-zA-Z0-9-]+)'\)/g)){
 assert(ids.includes(key)||ui.includes('id="'+key+'"')||ui.includes("cta('"+key+"'"),'missing element '+key)
}
for(const f of ['intercom.mp3','closing.mp3','roof.mp3','storm.mp3','call.mp3','snarl.mp3','warning.mp3','arrival.mp3','details.mp3','casters.mp3','cold.mp3','hollow.mp3','breaker.mp3','skid.mp3','parcel.mp3','impact.mp3','drawer.mp3','bell.lcm','labels.webp','title.webp','till.webp','stock.webp','radiance.png','bounce.png','grain.webp','terrazzo.webp']){
 assert(statSync(file('assets/'+f)).size>1000,f)
}
const wasm=read(file('app.wasm'))
assert(WebAssembly.validate(wasm),'invalid WebAssembly')
const module=new WebAssembly.Module(wasm),names=WebAssembly.Module.exports(module).map(m=>m.name)
assert.equal(WebAssembly.Module.imports(module).length,0)
for(const name of ['memory','load_part','view_part','view_pose','new_shift','controls','dispose','blood_alloc','blood_free','start','frame','resize','device_features','seed_math','__wasm_call_ctors'])assert(names.includes(name),'missing wasm export '+name)
for (const font of ['barlow','barlow-condensed','ibm-plex-mono'])assert(source('fonts/'+font+'.txt').includes('OPEN FONT LICENSE'))
console.log('Browser dependencies, fonts, licenses, textures, WASM and UI references verified')
const compressed=read(file('assets/bell.lcm'))
const delta=gunzipSync(compressed)
assert.equal(delta.readUInt32LE(),deltaLCM)
const scene=Buffer.from(await marketBytes(compressed))
assert.equal(Buffer.compare(Buffer.from(expand(delta)),scene),0)
assert.throws(()=>expand(delta.subarray(0,delta.length-3)))
const oversize=Buffer.from(delta.subarray(0,36))
oversize.writeUInt32LE(33554436,8)
assert.throws(()=>expand(oversize),/size/)
assert.throws(()=>expand(Buffer.concat([delta,Buffer.alloc(2)])),/footer/)
console.log('Verified streaming market decoder and section bounds')
assert(scene.length<=32*1024*1024,'model too large for upload')
const buf=scene.buffer.slice(scene.byteOffset,scene.byteOffset+scene.length)
const words=new Uint32Array(buf),floats=new Float32Array(buf)
assert.equal(words[0],0x4c434d31)
const store=JSON.parse(source('store.json'))
let i=2,count=words[1],v=0,t=0,total=0,inst=0
const roles=new Map()
for(let j=0;j<count;j++){
 const [role,id,n,e,c,length]=words.subarray(i,i+6)
 i+=6
 assert.equal(length,12*n+e+12*c)
 assert(length*4<=4800000,'split oversized model part '+j)
 assert.equal(e%3,0)
 assert(n>=3&&e>0&&length>0)
 let block=floats.subarray(i,i+length)
 assert.equal(block.length,length)
 assert(block.every(Number.isFinite))
 assert(block.subarray(n*12,n*12+e).every(ix=>Number.isInteger(ix)&&ix>=0&&ix<n),'invalid index')
 for(let k=0;k<n;k++){
    const u=block[12*k+6],w=block[12*k+7]
    assert(u>=0&&u<=1&&w>=0&&w<=1,'UV outside atlas')
    assert(Number.isInteger(block[12*k+11]),'interpolated material key')
 }
 if(!roles.has(role))roles.set(role,[])
 roles.get(role).push(id)
 i+=length
 v+=n;t+=e/3;total+=e/3*Math.max(1,c);inst+=c
}
assert.equal(i,words.length)
for(const [role,expected]of [[1,1],[2,1],[3,1],[4,1],[6,4],[7,1],[8,1],[9,1],[10,store.goods.length],[11,store.goods.length],[12,store.loose.length],[13,1],[14,2],[15,1],[16,1],[17,1],[18,1]]){
 const ids=roles.get(role)
 assert.equal(ids?.length,expected,'parts of type '+role)
 if(expected>1)assert.deepEqual(ids,Array.from({length:expected},(_,i)=>i))
}
console.log({groups:count,vertices:v,uniqueTriangles:t,instances:inst,allTriangles:total,decodedBytes:buf.byteLength})
assert.equal(store.zones.length,9)
assert.equal(store.goods.length,19)
checkFloor(store)
for(const [i,item]of store.goods.entries()){
 if(i<18)assert.equal(item.dept,Math.floor(i/2))
 const distance=Math.min(...store.props.map(([x,z,w,d])=>Math.hypot(Math.max(0,Math.abs(x-item.x)-w),Math.max(0,Math.abs(z-item.z)-d))))
 assert(distance>.31,item.name+' inside fixture')
}
console.log('Verified all store meshes, input bounds and asset indexes')
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
if(process.argv[2]){
 const baseURL=new URL(process.argv[2])
 const queue=files.slice(),errors=[]
 async function worker(){
   while(queue.length){
      let name=queue.shift()
      try{
        const url=new URL(name==='index.html'?'./':name.replaceAll('\\','/'),baseURL)
        url.searchParams.set('v',revision)
        let r=await fetch(url,{signal:AbortSignal.timeout(45000)})
        if(!r.ok)throw Error(r.status)
        const mime=r.headers.get('content-type')||''
        if(name.endsWith('.js'))assert.match(mime,/javascript/)
        if(name.endsWith('.css'))assert.match(mime,/text\/css/)
        const bytes=new Uint8Array(await r.arrayBuffer())
        if(name==='index.html'){
          const site=new TextDecoder().decode(bytes)
          assert(site.includes('<title>Last Checkout')&&site.includes('src="main.js?v='+revision+'"'),'wrong document')
        }else assert.equal(hash(bytes),hash(read(file(name))),'different bytes')
      }catch(err){errors.push([name,err.message])}
   }
 }
 await Promise.all(Array.from({length:4},worker))
 assert.deepEqual(errors,[])
 console.log('HTTP release verified including all assets at',baseURL.href)
}
