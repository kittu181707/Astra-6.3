import {daily,jobs} from './jobs.ts'
import {Heist,MAX_ARCHIVE_TICKS,type Input} from './sim.ts'

// The fragment is a recording of game controls, never trusted score data.
// One run stores 14 bits of duration, 2 control flags and lossless doubles for
// the thumbstick vector. All takes are replayed, including recycled decoys.
const BYTES=18, MAX_TEXT=12000
export const tag='#take1='
const check=(ok:boolean)=>{if(!ok)throw new Error('Invalid recording')}
const validAxis=(v:number)=>Number.isFinite(v)&&Math.abs(v)<=1.00001
function jobFromSeed(seed:number){
  if(seed>=1 && seed<=3)return jobs[seed-1]
  check(seed>=20260101 && seed<=20991231)
  const date=new Date(Date.UTC(Math.floor(seed/10000),Math.floor(seed/100)%100-1,seed%100))
  const job=daily(date)
  check(job.seed===seed)
  return job
}
async function stream(data:Uint8Array<ArrayBuffer>,encode:boolean){
  const transform=encode?new CompressionStream('deflate'):new DecompressionStream('deflate')
  const reader=new Blob([data]).stream().pipeThrough(transform).getReader()
  const limit=encode?MAX_TEXT:4+MAX_ARCHIVE_TICKS*BYTES
  const result=new Uint8Array(limit)
  let size=0
  for(;;){
    const {value,done}=await reader.read()
    if(done)break
    if(size+value.length>limit){
      await reader.cancel()
      throw new Error('Recording too large')
    }
    result.set(value,size);size+=value.length
  }
  return result.subarray(0,size)
}
export async function pack(game:Heist){
  check(game.phase==='won' && game.totalTicks>0 && game.totalTicks<=MAX_ARCHIVE_TICKS)
  const memory=new ArrayBuffer(4+BYTES*game.totalTicks),data=new DataView(memory)
  data.setUint32(0,game.job.seed)
  let offset=4,previous:Input|undefined,repeats=0
  for(const take of [...game.earlier,game.inputs]){
    for(const input of take){
      const flags=(input.dash?1:0)+(input.rewind?2:0)
      if(previous && repeats<16383 && previous.x===input.x && previous.z===input.z &&
         !!previous.dash===!!input.dash && !!previous.rewind===!!input.rewind){
        repeats++
      }else{
        data.setFloat64(offset+2,input.x)
        data.setFloat64(offset+10,input.z)
        offset+=BYTES
        previous=input
        repeats=1
      }
      data.setUint16(offset-BYTES,(repeats<<2)|flags)
    }
  }
  const bytes=await stream(new Uint8Array(memory,0,offset),true)
  const text=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
  check(text.length<=MAX_TEXT)
  return tag+text
}
export async function unpack(fragment:string){
  check(fragment.startsWith(tag)&&fragment.length<=MAX_TEXT+tag.length)
  const text=fragment.slice(tag.length)
  check(/^[A-Za-z0-9_-]+$/.test(text))
  const binary=atob(text.replaceAll('-','+').replaceAll('_','/'))
  const bytes=await stream(Uint8Array.from(binary,ch=>ch.charCodeAt(0)),false)
  check(bytes.length>=4+BYTES && (bytes.length-4)%BYTES===0)
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
  const game=new Heist(jobFromSeed(data.getUint32(0)))
  let frames=0
  for(let p=4;p<bytes.length;p+=BYTES){
    const h=data.getUint16(p),n=h>>2
    const input={x:data.getFloat64(p+2),z:data.getFloat64(p+10),dash:!!(h&1),rewind:!!(h&2)}
    frames+=n
    check(n>0 && frames<=MAX_ARCHIVE_TICKS && validAxis(input.x) && validAxis(input.z))
    for(let i=0;i<n;i++){
      while(game.phase==='rewind')game.step()
      check(game.phase!=='won')
      game.step(input)
      if(game.totalTicks%900===0)await new Promise(resolve=>setTimeout(resolve,0))
    }
  }
  check(game.phase==='won' && game.totalTicks===frames)
  return game
}
