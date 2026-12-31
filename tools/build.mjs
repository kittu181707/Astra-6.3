// ThreeBlood runs as a standalone Blood WebAssembly module. Keep the stock GPU
// executor, and expose the module handle for game-specific ports (no JS imports).
import { unlinkSync, readFileSync as read, writeFileSync as write, mkdirSync, existsSync, cpSync, readdirSync, copyFileSync as copy } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { resolve, join, delimiter } from 'node:path'
import { fileURLToPath } from 'node:url'
import { strict as assert } from 'node:assert'
import {version} from './version.mjs'
import {glsl} from './glsl.mjs'
import { layout, stillFixtures } from './layout.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
process.chdir(root)
const tools = resolve(process.env.CHECKOUT_TOOLS || '../lc-tools')
const tb = join(tools, 'threeblood')
const sys = join(tools, 'blood-037eb2aa20363c98c916fedfe5dfd4d4d20b1e56')
const plate = process.argv.includes('--art-preview')
const probe = plate || process.argv.includes('--probe')
const check = process.argv.includes('--check')
const work = resolve(probe ? '.engine/materials' : '.engine')
const win = process.platform === 'win32'
const cc = join(tools, 'llvm/bin')
const blood = process.env.BLOOD || join(tools, win ? 'v23/bin/blood.exe' : 'v23/blood')
const out = resolve(plate ? '.engine/gallery' : probe ? '.engine/diagnostic' : 'dist')
const put = (path, data) => write(join(work, path), data)
const txt = path => read(join(tb,path),'utf8').replaceAll('\r','')
const code = path => read(path,'utf8').replaceAll('\r','')
const shader = name=>JSON.stringify(code('shaders/'+name+'.wgsl').trim())
mkdirSync(out, {recursive:true})
for (const name of ['game','web']) mkdirSync(join(work,name), {recursive:true})

function host(){
  for(const file of ['exec.js','trap.js','adapter.js','dfg.js','dfg.bin','screen.js']){
    copy(join(tb,'host/web/gpu',file),join(out,file))
  }
  // This game exclusively uses its own playback-only Web Audio controller.
  // Exclude the upstream microphone and generic audio modules from publication.
  write(join(out,'audio.js'),"export function audio(){return {run(){},sample(){},dispose(){}}}\n")
  if (existsSync(join(out,'microphone.js'))) unlinkSync(join(out,'microphone.js'))
  mkdirSync(join(out,'assets'),{recursive:true})
  copy(join(tb,'host/web/input.js'),join(out,'input.js'))
  const assets=txt('host/web/assets/index.js')
    .replace('function assets(push, memory, device)', 'function assets(push, memory, device, requestFile = globalThis.fetch.bind(globalThis))')
    .replace("return fetch('./assets/' + url,", "return requestFile('./assets/' + url,")
  assert(assets.includes('requestFile =') && assets.includes("return requestFile('./assets/' + url,"))
  write(join(out,'assets/index.js'),assets)
  write(join(out,'app.js'),txt('host/web/gpu/app.js')
    .replace('memory: wasm.memory, stress,','memory: wasm.memory, stress, wasm, handle: app,')
    .replace("WebAssembly.compileStreaming(fetch('./app.wasm'))","fetch('./app.wasm').then(async r => { if (!r.ok) throw Error('Engine download failed'); if (WebAssembly.compileStreaming && r.headers.get('content-type') === 'application/wasm') return WebAssembly.compileStreaming(r); return WebAssembly.compile(await r.arrayBuffer()) })"))
  write(join(out,'engine-license.txt'),txt('LICENSE')+'\n'+txt('src/core/LICENSE-three')+'\n'+code('art/blood-license.txt'))
  if (!probe) {
    cpSync('public',out,{recursive:true})
    glsl(out)
    version(out)
  }
  else if (plate) {
    copy('tools/plate.html',join(out,'index.html'))
    copy('public/market-format.js',join(out,'market-format.js'))
    copy('public/loading.js',join(out,'loading.js'))
    copy('public/store.json',join(out,'store.json'))
    cpSync('public/assets',join(out,'assets'),{recursive:true})
  } else if (existsSync('tools/probe.html')) copy('tools/probe.html',join(out,'index.html'))
}
if (process.argv.includes('--host-only')) {host(); process.exit(0)}
if (!existsSync(join(work, 'std/threeblood.blood'))) {
  cpSync(join(tb,'src'), join(work,'src'), {recursive:true})
  cpSync(join(sys,'std'),join(work,'std'), {recursive:true})
  put('std/threeblood.blood',txt('tools/runtime/state.blood'))
}
const bridge = plate ? code('tools/plate-port.blood') : probe ? '' : code('bridge/ports.blood')
if (!probe){
  cpSync('game',join(work,'game'), {recursive:true})
  put('game/data.blood',layout())
} else {
  put('game/data.blood',stillFixtures())
  for (const file of ['optics.blood','look.blood','package.blood','mesh.blood']) copy('game/'+file,join(work,'game',file))
  copy(plate?'tools/plate.blood':'tools/probe.blood',join(work,'game/main.blood'))
}
const shaders = readdirSync('shaders').filter(f=>f.endsWith('.wgsl')).map(f=>f.split('.')[0])
put('game/shaders.blood','namespace checkout\n'+shaders.map(n=>'priv fn '+n+'Source() -> str { '+shader(n)+' }\n').join(''))
const symbols = [...bridge.matchAll(/@export\("(\w+)"\)/g)].map(m=>m[1])
const inject = ['device_features',...symbols].map(x=>JSON.stringify(x)).join(', ')
for(const name of ['entry','package']){
  const src = txt('tools/gpu/'+name+'.blood').replaceAll('GAME','checkout')
  put('web/'+name+'.blood', name==='package'?src.replace('"device_features"',inject):src)
}
put('web/ports.blood',bridge||'namespace web\n')
put('web/config.blood','namespace web\npriv fn configure() {}\n')
put('workspace.blood','Workspace { members: ["std", "src", "game", "web"] }\n')
const args = [check?'check':'build','--db',join(work,'.store'),'--all-errors','--format=compact','web.root']
if(!check) args.push('--release','--emit','cdylib','--target','wasm32-unknown-unknown','-o','app.wasm')
const env = {...process.env}
if (existsSync(cc)){
  env.PATH = [cc,env.PATH].join(delimiter)
  env.BLOOD_CC = join(cc, 'clang'+(win?'.exe':''))
  env.BLOOD_WASM_LD = join(cc, 'wasm-ld'+(win?'.exe':''))
}
console.time('Blood')
const result=spawnSync(blood,args,{cwd:work,env,stdio:'inherit'})
if(result.error) throw result.error
if(result.status !== 0) {console.error('Blood exited with code',result.status); process.exit(1)}
console.timeEnd('Blood')
if (!check) {
  const bytes = read(join(work,'app.wasm'))
  const mod = new WebAssembly.Module(bytes)
  assert.equal(WebAssembly.Module.imports(mod).length,0)
  const names = WebAssembly.Module.exports(mod).map(m=>m.name)
  for (const name of ['__wasm_call_ctors','start','resize','frame','dispose','seed_math','memory','blood_alloc','blood_free',...symbols]) assert(names.includes(name),name)
  write(join(out,'app.wasm'),bytes)
  console.log('Verified',bytes.length,'bytes of WebAssembly')
  host()
}
