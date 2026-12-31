// CPU light bake: project every store obstacle onto a window-facing depth atlas.
// Separate channels hold the soft penumbra on the floor and local contact occlusion.
import sharp from 'sharp'
import {data,depth,extension} from './layout.mjs'
const clamp=n=>Math.max(0,Math.min(1,n))
const smooth=(a,b,n)=>{let f=clamp((n-a)/(b-a));return f*f*(3-2*f)}
const wave=(x,n)=>Math.abs(x-Math.round(x/n)*n)
const boxes=data.props.map(([x,z,w,d,h,kind])=>[x,z,w,d,kind==='shelf'?2.82:h])
for(const q of data.loose)boxes.push([q[0],q[1],.12,.12,.19])
const windowDepth=(r,v)=>{
 let lo=48
 for(let i=0;i<boxes.length;i++){
   const [x,z,w,d,h]=boxes[i]
   const near=Math.max(0,x+24-w,(z-r-d)/.24,(v-h)/.46)
   const far=Math.min(48,x+24+w,(z-r+d)/.24,v/.46)
   if(near<=far&&near<lo)lo=near
 }
 return lo
}
function sunlight(x,z){
 const depth=x+24, y=depth*.46,r=z-.24*depth
 const u=wave(r-3.75,7.5)
 const arch=Math.hypot(u,Math.max(y-8.7,0))
 if(arch>3.02||y<3.71)return 0
 const grid=smooth(.026,.109,wave(u,1))*smooth(.026,.107,wave(y-3.7,1.25))
 return (1-smooth(2.86,3.02,arch))*grid*clamp((windowDepth(r,y)-depth+.08)*3)
}
export async function bake(dir){
 const n=1024,m=depth*1024/48
 let rgb=Buffer.alloc(n*m*3)
 for(let j=0;j<m;j++){
   const z=(j+.5)/m*depth+data.floor.north, shY=(j+.5)/m*44-1
   for(let i=0;i<n;i++){
      const x=(i+.5)/n*48-24,ix=(j*n+i)*3
      const shZ=(i+.5)/n*(80+extension)-46-extension
      rgb[ix]=Math.round(255*sunlight(x,z))
      rgb[ix+2]=Math.round(windowDepth(shZ,shY)/48*255)
      let ao=1
      for(const [u,v,w,d,h]of boxes) {
        const a=Math.abs(x-u)-w,b=Math.abs(z-v)-d
        if(a>3.5||b>3.5)continue
        const dd=Math.sqrt(Math.max(0,a)**2+Math.max(0,b)**2)
        ao*=1-.59*Math.exp(-dd*6)-.34*Math.exp(-dd*(h<.21?8:1.42))
      }
      rgb[ix+1]=Math.round(clamp(ao)*255)
   }
 }
 await sharp(rgb,{raw:{width:n,height:m,channels:3}}).blur(1.5).png({compressionLevel:9}).toFile(dir+'bounce.png')
}
