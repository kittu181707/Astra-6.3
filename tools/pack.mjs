import {gzipSync} from 'node:zlib'
import {strict as assert} from 'node:assert'
import {units, maxBytes, lcm, deltaLCM, expand} from '../public/market-format.js'

// Change the wire layout only. The mesh writer chooses precision once,
// and the same decoder shipped to browsers must reproduce all its values.
export function pack(input){
  assert(input.byteLength<=maxBytes)
  const view=new DataView(input.buffer,input.byteOffset,input.byteLength)
  assert.equal(view.getUint32(0,true),lcm)
  const parts=view.getUint32(4,true)
  const bytes=Buffer.allocUnsafe(input.length+4096)
  bytes.writeUInt32LE(deltaLCM)
  bytes.writeUInt32LE(parts,4)
  bytes.writeUInt32LE(input.length,8)
  let ptr=12, at=8
  function encode(value){
    assert(value>=0 && value<0x10000000)
    while(value>=128){
      bytes[ptr++]=(value&127)|128
      value>>>=7
    }
    bytes[ptr++]=value
  }
  function stream(start,n,stride,rate){
    let last=0,run=0
    for(let i=0;i<n;i++){
      const value=Math.round(view.getFloat32(start+i*stride,true)*rate)
      const delta=value-last
      if(!delta){run++;continue}
      if(run){encode(0);encode(run);run=0}
      encode((delta<<1)^(delta>>31))
      last=value
    }
    if(run){encode(0);encode(run)}
  }
  for(let i=0;i<parts;i++){
    const n=view.getUint32(at+8,true),e=view.getUint32(at+12,true),copies=view.getUint32(at+16,true)
    bytes.set(input.subarray(at,at+24),ptr)
    at+=24;ptr+=24
    for(let c=0;c<12;c++)stream(at+4*c,n,48,units[c])
    at+=48*n
    stream(at,e,4,1)
    at+=4*e
    bytes.set(input.subarray(at,at+48*copies),ptr)
    at+=48*copies;ptr+=48*copies
  }
  assert.equal(at,input.length)
  assert(ptr<=bytes.length)
  const delta=bytes.subarray(0,ptr)
  const decoded=new Float32Array(expand(delta))
  for(let i=0;i<decoded.length;i++){
    if(decoded[i]!==view.getFloat32(i*4,true))throw Error('Changed geometry word '+i)
  }
  return gzipSync(delta,{level:9})
}
