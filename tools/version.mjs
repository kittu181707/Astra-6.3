// Stamp module imports and downloads with one build ID. Browsers with cached
// content from a previous night should fetch matching geometry and textures.
import {readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
export function version(out){
 const hash=createHash('sha256')
 const files=readdirSync(out,{recursive:true,withFileTypes:true}).filter(x=>x.isFile())
    .map(x=>join(x.parentPath,x.name)).sort()
 for(const path of files)hash.update(readFileSync(path))
 const key=hash.digest('hex').slice(0,12)
 const suffix='?v='+key
 for(const path of files){
   if(!/\.(css|html|js)$/.test(path))continue
   let s=readFileSync(path,'utf8')
   if(path.endsWith('.html')){
     s=s.replace(/((?:href|src)="[^"#?]+\.(?:js|css|webp|svg))"/g,'$1'+suffix+'"')
   }
   if(path.endsWith('.css'))s=s.replace(/url\((assets\/[\w.-]+)\)/g,'url($1'+suffix+')')
   if(path.endsWith('.js')){
     s=s.replace(/(\bimport\(['"]\.\/[a-zA-Z0-9_./-]+\.js)(['"]\))/g,'$1'+suffix+'$2')
       .replace(/(\bfrom\s+['"]\.\.?\/[a-zA-Z0-9_./-]+\.js)(['"])/g,'$1'+suffix+'$2')
       .replace(/(fetch\(['"]\.\/(?:app\.wasm|assets\/bell\.lcm|store\.json))(['"])/g,'$1'+suffix+'$2')
     if(path.endsWith(join('assets','index.js'))){
       assert(s.includes("requestFile('./assets/' + url,"),'Unexpected texture loader')
       s=s.replace("requestFile('./assets/' + url,", "requestFile('./assets/' + url + '"+suffix+"',")
     }
     if(path.endsWith('soundscape.js'))s=s.replace("name+'.mp3'","name+'.mp3"+suffix+"'")
   }
   writeFileSync(path,s)
 }
 console.log('Web release',key)
}
