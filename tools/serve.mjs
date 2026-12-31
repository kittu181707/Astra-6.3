import http from 'node:http'
import {extname,resolve,sep} from 'node:path'
import {createReadStream,statSync} from 'node:fs'
const folder=resolve('dist')
const mime={'.js':'application/javascript','.css':'text/css','.html':'text/html','.wasm':'application/wasm','.txt':'text/plain','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.svg':'image/svg+xml','.json':'application/json'}
const server=http.createServer((req,res)=>{
 try{
   const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'index.html'
   const file=resolve(folder,path)
   if(!file.startsWith(folder+sep)||!statSync(file).isFile())throw Error('missing')
   res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-cache'})
   createReadStream(file).pipe(res)
 }catch{res.writeHead(404);res.end('Missing file')}
})
server.listen(Number(process.env.PORT||4617),'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'))
