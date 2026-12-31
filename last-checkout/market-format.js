// LCM2. Independent signed differences per component keep repeating normals,
// atlas coordinates and tints cheap to transfer. Expand directly into the
// interleaved Float32Array the Blood importer expects.
export const units = [2048,2048,2048,127,127,127,65535,65535,255,255,255,255]
export const maxBytes = 32*1024*1024
export const lcm = 0x4c434d31
export const deltaLCM = 0x4c434d32

export function expand(bytes) {
  if(bytes.length < 12 || bytes.length > maxBytes) throw Error('Invalid store file size')
  const input=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
  const sections=input.getUint32(4,true), length=input.getUint32(8,true)
  if(input.getUint32(0,true)!==deltaLCM || sections<1 || sections>512)throw Error('Invalid market header')
  if(length<8+sections*24 || length>maxBytes || length%4)throw Error('Incorrect market size')
  const target=new ArrayBuffer(length)
  const header=new Uint32Array(target), data=new Float32Array(target), raw=new Uint8Array(target)
  header[0]=lcm
  header[1]=sections
  let offset=12, pos=2
  function code() {
    let value=0, shift=0
    while(offset<bytes.length && shift<=21) {
      const k=bytes[offset++]
      value|=(k&127)<<shift
      if(k<128)return value
      shift+=7
    }
    throw Error('Invalid store component')
  }
  function stream(start,count,step,rate){
    let value=0,i=0,k=start
    while(i<count){
      const word=code()
      if(word===0){
        const run=code()
        if(!run || run>count-i)throw Error('Bad store run')
        const result=value/rate
        for(let j=0;j<run;j++,k+=step)data[k]=result
        i+=run
      }else{
        value+=(word>>>1)^-(word&1)
        data[k]=value/rate
        k+=step
        i++
      }
    }
  }
  for(let index=0;index<sections;index++){
    if(offset+24>bytes.length||pos+6>header.length)throw Error('Truncated market sections')
    for(let i=0;i<6;i++,offset+=4)header[pos++]=input.getUint32(offset,true)
    const n=header[pos-4], e=header[pos-3], copies=header[pos-2], words=header[pos-1]
    if(n<3 || e<3 || e%3 || n*12+e+copies*12!==words || words>1200000 || pos+words>data.length)
      throw Error('Invalid geometry section '+index)
    for(let channel=0;channel<12;channel++)stream(pos+channel,n,12,units[channel])
    pos+=12*n
    stream(pos,e,1,1)
    pos+=e
    const size=48*copies
    if(offset+size>bytes.length)throw Error('Missing store instances')
    raw.set(bytes.subarray(offset,offset+size),pos*4)
    offset+=size
    pos+=12*copies
  }
  if(offset!==bytes.length || pos!==data.length)throw Error('Invalid market footer')
  return target
}

export async function marketBytes(raw){
  let bytes=new Uint8Array(raw)
  if(bytes[0]===31){
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    const reader=stream.getReader()
    const chunks=[]
    let total=0
    for(;;){
      const {value,done}=await reader.read()
      if(done)break
      total+=value.byteLength
      if(total>maxBytes){await reader.cancel();throw Error('Store data exceeded the download budget')}
      chunks.push(value)
    }
    bytes=new Uint8Array(total)
    let offset=0
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}
  }
  return expand(bytes)
}
