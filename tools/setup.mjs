// Install only inside the toolchain directory. Existing checkouts are never reset.
import {createReadStream,createWriteStream,existsSync,mkdirSync} from 'node:fs'
import {pipeline} from 'node:stream/promises'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
import {strict as assert} from 'node:assert'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const base=resolve(process.env.CHECKOUT_TOOLS||'../lc-tools')
const std='037eb2aa20363c98c916fedfe5dfd4d4d20b1e56'
const engine='521727c5d89a6713236122b284017fab78d02db3'
const tb=join(base,'threeblood')
const windows=process.platform==='win32'
const v=join(base,'v23')
const compiler=process.env.BLOOD||join(v,windows?'bin/blood.exe':'blood')
const packages={
  'linux-x64':['linux-x86_64.tar.gz','22bc7b4896607dfc0d69dab91db54416b94367b81646e77d12054f682866ec9a'],
  'linux-arm64':['linux-arm64.tar.gz','d91624e00ac7560d213b17b6e0e44bd147710971a15a4fbd6985bf6efb506d7e'],
  'darwin-arm64':['macos-arm64.tar.gz','f211878a859e2c230a952092a10b07979783afc18d68ab321f4ea927c3e34355'],
  'win32-x64':['windows-x86_64.zip','5db3eb5c56217271f373b0000e5e6f8943a2eb22bf043af9d9da8aa95a2869dc']
}
mkdirSync(base,{recursive:true})
function run(cmd,args,cwd=base){return execFileSync(cmd,args,{cwd,encoding:'utf8'}).trim()}
async function unpack(name,url,hash,dir,args=[]){
 const path=join(base,name)
 if(!existsSync(path)){
    console.log('Downloading',name)
    const response=await fetch(url)
    assert(response.ok,'Download failed for '+name+' ('+response.status+')')
    await pipeline(response.body,createWriteStream(path,{flags:'wx'}))
 }
 const h=createHash('sha256')
 for await(const part of createReadStream(path))h.update(part)
 assert.equal(h.digest('hex'),hash,'Check download of '+name)
 mkdirSync(dir,{recursive:true})
 run('tar',['-xf',path,'-C',dir,...args])
}
if(!existsSync(tb)){
 run('git',['clone','--no-checkout','--filter=blob:none','https://github.com/ThreeNativeHQ/threeblood.git',tb])
 run('git',['checkout','--detach',engine],tb)
}
assert.equal(run('git',['rev-parse','HEAD'],tb),engine,'Use a separate CHECKOUT_TOOLS directory for this engine revision')
if(!existsSync(join(base,'blood-'+std,'std'))){
 await unpack('source.tgz','https://codeload.github.com/anomalyco/blood/tar.gz/'+std,'d2f15f4b0f00bc57862fa1a9b053a28721800b4e4ecaf7271cf42ccb1daefc13',base,['blood-'+std+'/std'])
}
if(!process.env.BLOOD&&!existsSync(compiler)){
 const binary=packages[windows?'win32-x64':process.platform+'-'+process.arch]
 assert(binary,'Set BLOOD to an installed Blood 0.0.23 compiler')
 const name='blood-0.0.23-'+binary[0]
 await unpack(name,'https://github.com/anomalyco/blood/releases/download/v0.0.23/'+name,binary[1],v)
}
const version=run(compiler,['--version'])
assert.match(version,/blood 0\.0\.23\b/)
console.log(version)
for(const tool of ['clang','wasm-ld']){
 const binary=join(base,'llvm','bin',tool+(windows?'.exe':''))
 const installed=process.env[tool==='clang'?'BLOOD_CC':'BLOOD_WASM_LD']
 const version=run(installed||(existsSync(binary)?binary:tool),['--version']).split('\n')[0]
 console.log(version)
 if(!version.includes('23.1.7'))console.warn('This build was made with LLVM 23.1.7')
}
console.log('Toolchain checked. Run npm run build.')
