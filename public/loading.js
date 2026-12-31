// Fetch only after the player asks to start and a GPU is available. The
// engine consumes each response once, keeping image decoding in ThreeBlood.
export const materials=['stock.webp','grain.webp','bounce.png','radiance.png','terrazzo.webp']
export function prepareMaterials(signal, fetchFile=globalThis.fetch.bind(globalThis)) {
  const suffix=new URL(import.meta.url).search
  const warm=new Map()
  for(const file of materials){
    const path='./assets/'+file+suffix
    // Requests can finish before WebAssembly issues the corresponding tickets.
    // A failed early fetch leaves the normal loader one chance to recover.
    warm.set(path,fetchFile(path,{signal}).then(r=>r.ok?r:null).catch(()=>null))
  }
  return async (path,options)=>{
    const started=warm.get(path)
    warm.delete(path)
    const response=await started
    if(signal.aborted || options?.signal?.aborted)throw new DOMException('Load cancelled','AbortError')
    return response||fetchFile(path,options)
  }
}

// Pixel count changes take effect between renders. One delayed frame shouldn't
// move the resolution. Sustained pressure, even <10 fps, should lower it fast.
export class PixelBudget {
  constructor(){this.reset()}
  reset(){
    this.scale=1
    this.avg=16.7
    this.ms=0
    this.count=0
  }
  step(delta){
    if(!(delta>.002) || delta>1)return false
    const ms=Math.min(delta*1000,105)
    this.avg+=(ms-this.avg)*.085
    this.ms+=ms
    this.count++
    const previous=this.scale
    const underLoad=this.avg>23
    const windowMs=underLoad?this.avg>42?690:1170:2440
    if(this.ms<windowMs||this.count<12)return false
    this.ms=this.count=0
    if(underLoad)this.scale=Math.max(.625,this.scale-(this.avg>42?.15:.075))
    else if(this.avg<17.85)this.scale=Math.min(1,this.scale+.035)
    return Math.abs(this.scale-previous)>.001
  }
}
