// Render the player's list directly from the authored grocery meshes.
// 3x supersampling, a softbox key, broad fill and a narrow rim on metal.
// All nineteen icons share a single alpha atlas. No canvas or network at runtime.
import {readFile} from 'node:fs/promises'
import {strict as assert} from 'node:assert'
import sharp from 'sharp'
import {marketBytes} from '../public/market-format.js'
import {pose,vector,unit} from './geometry.mjs'
import {data as store} from './layout.mjs'

const columns=5,rows=4,resolution=128,N=3*resolution,width=N*columns,height=N*rows
const sat=x=>Math.min(1,Math.max(0,x))

function project(v,angle,tilt){
  const m=pose([0,0,0],angle,tilt,-.041)
  let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity
  const verts=[]
  for(let k=0;k<v.length;k+=12){
    const [x,y,z]=vector(m,[v[k],v[k+1],v[k+2]])
    left=Math.min(x,left);right=Math.max(x,right)
    top=Math.max(y,top);bottom=Math.min(y,bottom)
    const normal=vector(m,[v[k+3],v[k+4],v[k+5]])
    verts.push([x,y,z,...normal,...v.subarray(k+6,k+12)])
  }
  const scale=.958*N/Math.max(right-left,top-bottom)
  for(const p of verts){
    p[0]=(p[0]-.5*(left+right))*scale+.5*N
    p[1]=.5*N-(p[1]-.5*(top+bottom))*scale
    p[2]*=scale
  }
  return verts
}
function draw(id,mesh,indices,stock,out) {
  const product=store.goods[id]
  const cyl=['Can','Tin','Tub'].includes(product.pack)
  const v=project(mesh,cyl?-.102:-.391,cyl?.239:.21)
  const sky=unit([-.42,.63,.69]),half=unit([-.42,.63,1.69])
  const zbuffer=new Float32Array(N*N).fill(-Infinity)
  const {data:atlas,info:{width:w,height:h}}=stock
  const offset=(Math.floor(id/columns)*N*width+(id%columns)*N)*4
  for(let t=0;t<indices.length;t+=3){
    const a=v[indices[t]],b=v[indices[t+1]],c=v[indices[t+2]]
    const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])))
    const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])))
    const x1=Math.min(N-1,Math.ceil(Math.max(a[0],b[0],c[0])))
    const y1=Math.min(N-1,Math.ceil(Math.max(a[1],b[1],c[1])))
    const ax=b[0]-a[0],ay=b[1]-a[1],bx=c[0]-a[0],by=c[1]-a[1]
    const area=ax*by-ay*bx
    if(Math.abs(area)<.00001)continue
    const material=a[11],metal=material===2||material===3
    const fruit=material===35||material===16
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const dx=x+.5-a[0],dy=y+.5-a[1]
      const j=(dx*by-dy*bx)/area,k=(dy*ax-dx*ay)/area,i=1-j-k
      if(Math.min(i,j,k)<-.00001)continue
      const lerp=l=>i*a[l]+j*b[l]+k*c[l]
      const at=y*N+x,z=lerp(2)
      if(z<zbuffer[at])continue
      zbuffer[at]=z
      const scale=1/(Math.hypot(lerp(3),lerp(4),lerp(5))||1)
      const nx=lerp(3)*scale,ny=lerp(4)*scale,nz=lerp(5)*scale
      const lambert=sat(nx*sky[0]+ny*sky[1]+nz*sky[2])
      const spec=sat(nx*half[0]+ny*half[1]+nz*half[2])
      const rim=Math.pow(1-sat(nz),3)
      const direct=(.49+.67*lambert+.07*ny+.069*rim)*(.87+.13*sat(1.6-1.13*y/N))
      const highlight=metal?110*Math.pow(spec,13)+45*rim:fruit?71*Math.pow(spec,36)+23*rim:9*Math.pow(spec,9)
      const texel=3*(Math.min(h-1,Math.floor(lerp(7)*h))*w+Math.min(w-1,Math.floor(lerp(6)*w)))
      const pos=offset+(y*width+x)*4
      for(let q=0;q<3;q++){
        const albedo=atlas[texel+q]*lerp(q+8)
        out[pos+q]=Math.round(Math.max(0,Math.min(255,albedo*direct+highlight)))
      }
      out[pos+3]=255
    }
  }
}
export async function catalogue(out){
  const scene=await marketBytes(await readFile(out+'bell.lcm'))
  const words=new Uint32Array(scene), floats=new Float32Array(scene)
  const atlas=await sharp(out+'stock.webp').removeAlpha().raw().toBuffer({resolveWithObject:true})
  const icons=Buffer.alloc(width*height*4)
  const seen=new Set()
  for(let i=0,at=2;i<words[1];i++){
    const [role,id,count,n,,length]=words.subarray(at,at+6)
    at+=6
    if(role===10){
      const end=at+count*12
      draw(id,floats.subarray(at,end),floats.subarray(end,end+n),atlas,icons)
      seen.add(id)
    }
    at+=length
  }
  assert.equal(seen.size,store.goods.length)
  await sharp(icons,{raw:{width,height,channels:4}}).resize(columns*resolution,rows*resolution)
    .webp({quality:94,alphaQuality:96,smartSubsample:true,effort:5}).toFile(out+'labels.webp')
}
