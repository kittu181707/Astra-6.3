// Serve only for the duration of the integrity check. Does not open a browser.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const server=spawn(process.execPath,['tools/serve.mjs'],{
  stdio:['ignore','pipe','inherit'],env:{...process.env,PORT:'0'}
})
try{
 const endpoint=await Promise.race([
   once(server.stdout,'data').then(([data])=>data.toString().trim()),
   once(server,'exit').then(()=>{throw Error('Local server stopped before verification')})
 ])
 const audit=spawn(process.execPath,['tools/verify.mjs',endpoint],{stdio:'inherit'})
 const [code]=await once(audit,'exit')
 process.exitCode=code??1
}finally{server.kill()}
