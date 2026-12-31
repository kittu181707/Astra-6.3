// Bell's Market • two 4×2 racks of directional light probes, in metres.
// RGB is sqrt(incident energy / 4); the other rack stores its first moment.
// One field for the entire building. Instanced objects, figures and the mirror
// see the same lamps as the floor, with no per-object lights at runtime.
import sharp from 'sharp'
import {data,depth,extension,bays,refugeLamps} from './layout.mjs'
const step=.1875, NX=256, NZ=depth/step, DX=NX*4, DZ=NZ*4
const levels=[.0,1,2,3,4,6.5,9,11.5]
const limit=v=>Math.min(1,Math.max(0,v))
const rgb=hex=>[16,8,0].map(s=>(hex>>s&255)/255)
export const tubes=[]
export const active=(i,j)=>['110101100','010010110','101101011','011011001','110100110'][i+2][j<0?j+5:j]==='1'
function fittings(){
  // [x,y,z,linear RGB tint, power, soft radius, range, down fraction, spread X,Z]
  const lights=[]
  const add=(x,y,z,c,f,r,d,down=.45,sx=.27,sz=.27)=>lights.push([x,y,z,rgb(c),f,r,d,down,sx,sz])
  for(const [x,y,z,across,w] of tubes){
    const c=x>5?0x94dcff:x< -13?0xffcb82:0xd8f1ff
    add(x,y-.1,z,c,10.8,1.58,10,.76,across?w/2:.2,across?.2:w/2)
  }
  for(let sign of [-1,1]){
    for(let z of [18.4,6.8,-9.25,-24.1,-43.5]) add(11.06*sign,4.09,z,0xff1707,1.47,.62,4.8,0)
    for(let i=0;i<bays;i++) add(sign*22.9,7.4,i*7.5-26.25-extension,0x448bdb,11,2.4,11,0,.55,1.7)
    for(let i=0;i<18;i++){
      const z=(i-8.5)*3.04
      const bake=sign===-1&&z>6.35
      const ice=sign===1&&z> -9.3
      if(ice) add(19.37,2.45,z,0x59c5ff,2.07,1.23,5.69,.34,.17,1.35)
      else if(bake) add(-19.35,2.2,z,0xff8026,2.96,1.23,5.91,.25,.2,1.23)
      else if(i%2===0) add(19.14*sign,3.22,z,0xffce7f,.96,1.02,4,.85,.16,1.16)
    }
    // The produce lamps and the distant till beacons.
    add(2.18*sign,2.94,14.4,0xffa24a,2.58,.82,4.71,.9)
    add(2.18*sign,2.94,11.48,0xffb25c,1.91,.84,4.13,.8)
    add(3.71*sign,3.21,24.53,0x43ffaa,3.85,.8,6.4,.22)
    add(4.32*sign,3.84,25.73,0xffca76,2.83,1.15,5,.63)
    for(let x of [8.2,12.7,16.9])add(x*sign,3.23,24.6,0xff310f,1.67,.87,4.8,.3)
    add(3.36*sign,3.69,-29.12-extension,0xff2703,4.53,.9,6,0)
    add(11.15*sign,7.1,-27.2-extension,0xffa968,6.98,1.6,8,.53)
    // Low warm bounce on the two central, otherwise fully shaded stalls.
    add(6.09*sign,3.8,6.52,sign<0?0xff9b47:0x7eecf8,4.72,1.3,6.35,.57)
    add(6.2*sign,4.1,-10.67,0xffb251,4.49,1.2,6.3,.7)
    add(10.46*sign,4.62,-20.12,0xafdfff,5.43,1.1,7.78,.65)
  }
  add(0,5.73,14.82,0xffcb79,10.56,1.91,9.0,.87,1,.64)
  add(4.04,5.8,12.71,0xffc975,1.65,.92,4.18,.18)
  add(0,4.15,28.51,0x67d4fb,7.59,1.53,7.4,.08,2.12,.19)
  add(0,3.02,-24.66-extension,0xff9e31,5.7,1.06,6.5,.88)
  for(const [x,z] of refugeLamps)add(x,3.8,z,0x49ffd1,6.5,.72,5.6,.88)
  for(const sign of [-1,1]){
    for(const z of [-30.3,-37.9,-45.5])add(18.88*sign,3.98,z,0xff905a,3.85,1.2,6.9,.68,.15,1.47)
    add(sign*6.7,4.73,-28.7,0x7198b7,5.75,1.26,7.09,.76)
  }
  for(const z of [-48,-38,-25,-15,-5,5,15,25])add(0,12.83,z,0x6194d2,22.3,3.66,13.56,.18,2,2)
  return lights
}
const solids=data.props.map(([x,z,w,d,h,t])=>{
  // Thin proxies stop light at the back of the merchandise, not its front face.
  const [W,D,H] = t==='shelf'?[.88,d-.37,2.62]:
     t==='wall'?[w-.48,d,3.51]:t==='island'?[3.06,1.54,1.57]:
     t==='till'?[w*.77,d-.2,1.04]:[w,d,h]
  return [x-W,x+W,z-D,z+D,H]
})
const pattern=[[-.72,-.33],[.29,-.9],[.76,.37],[-.39,.67]]
function blocked(x,y,z,lx,ly,lz,boxes){
  const ix=1/(lx-x||1e-7),iz=1/(lz-z||1e-7),iy=1/(ly-y||1e-7)
  for(let b=0;b<boxes.length;b++){
    const q=boxes[b]
    const a=(q[0]-x)*ix,c=(q[1]-x)*ix,d=(q[2]-z)*iz,e=(q[3]-z)*iz
    const first=Math.max(.021,Math.min(a,c),Math.min(d,e)),last=Math.min(.96,Math.max(a,c),Math.max(d,e))
    if(first<=last && y+(ly-y)*(iy>0?first:last)<q[4]) return 1
  }
  return 0
}
// Occluded area sources plus a short diffuse solve. Splat lamps locally so the
// cost depends on their footprint, never on the number of scene triangles.
export async function bakeProbes(dir){
  const lights=fittings()
  const image=Buffer.alloc(DX*DZ*3)
  for(let layer=0;layer<levels.length;layer++){
    const y=levels[layer],field=new Float32Array(NX*NZ*6)
    for(const [lx,ly,lz,[r,g,b],intensity,radius,reach,down,sx,sz]of lights){
      const dy=ly-y
      if(Math.abs(dy)>reach) continue
      const boxes=solids.filter(q=>q[4]>Math.min(y,ly)&&q[0]<lx+reach&&q[1]>lx-reach&&q[2]<lz+reach&&q[3]>lz-reach)
      const lo=Math.max(0,Math.floor((lx+24-reach)/step)),hi=Math.min(NX,Math.ceil((lx+24+reach)/step))
      const start=Math.max(0,Math.floor((lz-data.floor.north-reach)/step)),end=Math.min(NZ,Math.ceil((lz-data.floor.north+reach)/step))
      for(let j=start;j<end;j++){
        const z=(j+.5)*step+data.floor.north,dz=lz-z
        for(let i=lo;i<hi;i++){
          const x=(i+.5)*step-24,dx=lx-x,dd=dx*dx+dy*dy+dz*dz
          if(dd>=reach*reach) continue
          const inv=1/Math.sqrt(dd+.032)
          let amt=intensity*(1-dd/(reach*reach))**2*(1-down+down*Math.max(.0,dy*inv))/(radius*radius+dd)
          if(amt<.00032) continue
          if(boxes.length){
            let shadow=0
            for(const [a,c] of pattern) shadow+=blocked(x,y+.035,z,lx+a*sx,ly+.07*a,lz+c*sz,boxes)
            amt*=1-.241*shadow
          }
          const k=(i+j*NX)*6,lum=amt*(.25*r+.64*g+.11*b)*inv
          field[k]+=r*amt; field[k+1]+=g*amt; field[k+2]+=b*amt
          field[k+3]+=dx*lum; field[k+4]+=dy*lum; field[k+5]+=dz*lum
        }
      }
    }
    const rackX=layer%4*NX,rackZ=Math.floor(layer/4)*NZ
    for(let j=0;j<NZ;j++){
      for(let i=0;i<NX;i++){
        const k=(i+j*NX)*6,cell=((rackZ+j)*DX+rackX+i)*3
        const strength=field[k]*.25+field[k+1]*.64+field[k+2]*.11+.016
        for(let c=0;c<3;c++){
          const a=(Math.max(0,i-8)+j*NX)*6+c,b=(Math.min(NX-1,i+8)+j*NX)*6+c
          const u=(i+Math.max(0,j-8)*NX)*6+c,v=(i+Math.min(NZ-1,j+8)*NX)*6+c
          const bounce=(field[a]+field[b]+field[u]+field[v])*.027
          image[cell+c]=Math.round(255*limit(Math.sqrt(field[k+c]+bounce)*.5))
          image[cell+DX*DZ*1.5+c]=Math.round(255*limit(.5+.5*field[k+3+c]/strength))
        }
      }
    }
  }
  // Preserve the blue channel at colour boundaries. WebP YUV420 bleeds.
  await sharp(image,{raw:{width:DX,height:DZ,channels:3}}).png({compressionLevel:9,adaptiveFiltering:true}).toFile(dir+'radiance.png')
  console.log('Light bake:',lights.length,'sources,',levels.length*NX*NZ,'probes')
}
