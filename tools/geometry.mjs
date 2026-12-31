// Offline model authoring. Dimensions are in metres. Quads are CCW outside.
// Each part becomes a single indexed ThreeBlood draw, independent of box count.
import {pack} from './pack.mjs'
import {units} from '../public/market-format.js'
import {writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'

export const pi=Math.PI, tau=pi*2, rad=pi/180
export const range=n=>Array.from({length:n},(_,i)=>i)
export const sides=[-1,1]
let state=39838728
export const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
export const rand=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)]
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const mul=(a,f)=>[a[0]*f,a[1]*f,a[2]*f]
export const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
export const unit=a=>mul(a,1/(Math.hypot(...a)||1))
export const zero=[0,0,0],up=[0,1,0],right=[1,0,0],ahead=[0,0,1]
export const rgb=(s,f=1)=>typeof s==='string' ? [1,3,5].map(k=>parseInt(s.slice(k,k+2),16)*f/255) : mul(s,f)
export const tint=(s,k=0,tex='flat',gain=1)=>({ink:[...rgb(s,gain),k],tex})
export const dim=(m,f)=>typeof m==='string'?tint(m,0,'flat',f):{...m,ink:[...mul(m.ink,f),m.ink[3]]}
const cache={}
export function uv(tex){
 if(Array.isArray(tex))return tex
 if(cache[tex])return cache[tex]
 let r
 if(typeof tex==='number') r=[(tex%4)*256,Math.floor(tex/4)*256,256,256]
 else if(tex.startsWith('s:')){
   let n=Number(tex.slice(2));r=[1024+(n%4)*768,1024+Math.floor(n/4)*168,768,168]
 }else r=({flat:[1046,2037,52,7],suit:[1024,0,1024,1024],plaster:[2048,0,1024,1024],wood:[3072,0,512,512],iron:[3584,0,512,512],tile:[3072,512,512,512],grain:[3584,512,512,512],hair:[0,1024,512,512],shoe:[512,1024,512,512],skin:[0,1536,512,512],clock:[512,1536,512,512],
 bell:[0,2048,512,512],orchard:[512,2048,512,512],polar:[0,2560,512,512],baked:[512,2560,512,512],
 night:[1024,2048,2048,1024],badge:[3072,2048,512,512],notice:[3584,2048,512,512],mark:[3072,2560,512,512],weave:[3584,2560,512,512]})[tex]
 assert(r,'unknown atlas region '+tex)
 let inset=['shoe','hair','skin','suit'].includes(tex)?0.5:tex==='flat'?1:3
 return cache[tex]=[(r[0]+inset)/4096,(r[1]+inset)/3072,(r[2]-2*inset)/4096,(r[3]-2*inset)/3072]
}
export const uvRegion=(key,u,v,w,h)=>{let [x,y,a,b]=uv(key);return [x+a*u,y+b*v,a*w,b*h]}
const surface=m=>typeof m==='string'?tint(m):m
export const identity=[1,0,0,0,0,1,0,0,0,0,1,0]
export const vector=(m,[x,y,z])=>[m[0]*x+m[1]*y+m[2]*z,m[4]*x+m[5]*y+m[6]*z,m[8]*x+m[9]*y+m[10]*z]
export const point=(m,p)=>add(vector(m,p),[m[3],m[7],m[11]])
const matrix=(p,x,y,z)=>[x[0],y[0],z[0],p[0],x[1],y[1],z[1],p[1],x[2],y[2],z[2],p[2]]
const axis=(m,i)=>[m[i],m[4+i],m[8+i]]
export const compose=(a,b)=>matrix(point(a,axis(b,3)),...range(3).map(i=>vector(a,axis(b,i))))
export function pose([x,y,z],ry=0,rx=0,rz=0,scale=[1,1,1]){
 let a=Math.cos(ry),b=Math.sin(ry),c=Math.cos(rx),d=Math.sin(rx),e=Math.cos(rz),f=Math.sin(rz)
 return matrix([x,y,z],mul([a*e+b*d*f,c*f,-b*e+a*d*f],scale[0]),mul([-a*f+b*d*e,c*e,b*f+a*d*e],scale[1]),mul([b*c,-d,a*c],scale[2]))
}
export const batches=[]
let batch,T=identity
export function group(label,role=0,id=0,instances=[]){
 batch={label,role,id,instances,vs:[],ix:[]}
 batches.push(batch)
 T=identity
 return batch
}
export const current=()=>T
export function withPose(m,fn){const save=T;T=compose(T,m);fn();T=save}
export function at(p,ry,fn,rx=0,rz=0,scale){withPose(pose(p,ry,rx,rz,scale),fn)}
const sqUV=[[0,1],[1,1],[1,0],[0,0]]
export function vert(pos,nor,m,st){
 m=surface(m)
 const [u,v,w,h]=uv(m.tex),normal=unit(vector(T,nor))
 const slot=batch.vs.length/12
 batch.vs.push(...point(T,pos),...normal,u+w*st[0],v+h*st[1],...m.ink)
 return slot
}
export function tri(a,b,c){batch.ix.push(a,b,c)}
export function quad(a,b,c,d,m,tex=sqUV,normal){
 const n=normal||unit(cross(sub(b,a),sub(c,a)))
 const i=vert(a,n,m,tex[0]);vert(b,n,m,tex[1]);vert(c,n,m,tex[2]);vert(d,n,m,tex[3])
 tri(i,i+1,i+2);tri(i,i+2,i+3)
}
export function face([x,y,z],w,h,m){
 quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],m)
}
export function ground([x,y,z],w,d,m){
 quad([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],m)
}
const dirs=[ [0,1,2,1,1],[0,1,2,-1,-1],[2,1,0,-1,1],[2,1,0,1,-1],[0,2,1,-1,1],[0,2,1,1,-1] ]
export function box(p,sz,mat,bevel=0){
 let b=Math.min(bevel,Math.min(...sz)*0.45)
 const h=mul(sz,0.5),inner=h.map(d=>d-b)
 const cut=(i,dx,j,dy,k,dz)=>{let q=[...p];q[i]+=dx;q[j]+=dy;q[k]+=dz;return q}
 for(let i=0;i<6;i++){
   const [u,v,w,sg,dir]=dirs[i]
   let finish=Array.isArray(mat)?mat[i]:mat
   if(!finish)continue
   const a=inner[u]*(v===1?sg:1),c=inner[v]*(v===2?sg:1)
   const vtx=(x,y)=>cut(u,x*a,v,y*c,w,h[w]*dir)
   quad(vtx(-1,-1),vtx(1,-1),vtx(1,1),vtx(-1,1),finish)
 }
 if(b===0)return
 let m=Array.isArray(mat)?mat.find(Boolean):mat
 for(let i=0;i<3;i++){
   let j=(i+1)%3,k=(i+2)%3
   for(const a of sides)for(const c of sides){
     let low=-a*c*inner[k],high=-low
     const first=d=>cut(i,a*h[i],j,c*inner[j],k,d)
     const second=d=>cut(i,a*inner[i],j,c*h[j],k,d)
     quad(first(low),second(low),second(high),first(high),m)
   }
 }
 for(let a of sides)for(let c of sides)for(let d of sides){
   const n=unit([a,c,d])
   let id=vert(cut(0,h[0]*a,1,inner[1]*c,2,inner[2]*d),n,m,[0,0])
   vert(cut(0,inner[0]*a,1,h[1]*c,2,inner[2]*d),n,m,[1,0])
   vert(cut(0,inner[0]*a,1,inner[1]*c,2,h[2]*d),n,m,[.5,1])
   if(a*c*d>0)tri(id,id+1,id+2);else tri(id,id+2,id+1)
 }
}
export function rod(a,b,r,mat,segments=8,cap=true,r2=r,capMat=mat,repeat=1){
 const dir=unit(sub(b,a)),len=Math.hypot(...sub(b,a))
 const tangent=unit(cross(Math.abs(dir[1])>.92?ahead:up,dir)),side=cross(dir,tangent)
 const base=batch.vs.length/12
 for(let j=0;j<=segments;j++){
   const t=j*tau/segments
   const h=add(mul(tangent,Math.cos(t)),mul(side,Math.sin(t)))
   const n=unit(add(h,mul(dir,(r-r2)/len)))
   const u=j===segments?1:(j*repeat/segments)%1
   vert(add(a,mul(h,r)),n,mat,[u,1]);vert(add(b,mul(h,r2)),n,mat,[u,0])
   if(j){const i=base+2*j;tri(i-2,i,i+1);tri(i-2,i+1,i-1)}
 }
 if(!cap)return
 for(const sign of sides){
   const at=sign<0?a:b,sz=sign<0?r:r2,normal=mul(dir,sign)
   const mid=vert(at,normal,capMat,[.5,.5])
   for(let j=0;j<=segments;j++){
     const t=sign*j*tau/segments,x=Math.cos(t),z=Math.sin(t)
     const i=vert(add(at,add(mul(tangent,sz*x),mul(side,sz*z))),normal,capMat,[.5+x*.5,.5-z*.5])
     if(j)tri(mid,i-1,i)
   }
 }
}
export function cyl([x,y,z],r,h,m,n=12,cap=true,r2=r,capMat=m){rod([x,y-h/2,z],[x,y+h/2,z],r,m,n,cap,r2,capMat)}
export function ring(pos,r,hh,mat,segments=24,axis='y',arc=[0,tau]){
 const [x,y,z]=pos
 const v=(t,k)=>axis==='y'?[x+k*Math.sin(t),y,z+k*Math.cos(t)]:[x+k*Math.cos(t),y+k*Math.sin(t),z]
 for(let i=0;i<segments;i++){
   let a=arc[0]+(arc[1]-arc[0])*i/segments,b=a+(arc[1]-arc[0])/segments
   quad(v(a,r-hh),v(a,r+hh),v(b,r+hh),v(b,r-hh),mat)
 }
}
export function oval([x,y,z],r,m,n=10,h=6){
 const [a,b,c]=typeof r==='number'?[r,r,r]:r
 const base=batch.vs.length/12
 for(let i=0;i<=h;i++)for(let j=0;j<=n;j++){
   let e=pi*(i/h-.5),t=tau*j/n
   let dx=Math.cos(e)*Math.sin(t),dy=Math.sin(e),dz=Math.cos(e)*Math.cos(t)
   let ix=vert([x+a*dx,y+b*dy,z+c*dz],[dx/a,dy/b,dz/c],m,[j/n,1-i/h])
   if(i&&j){
     let k=ix-n-2
     if(i>1)tri(k,k+1,ix)
     if(i<h)tri(k,ix,ix-1)
   }
 }
}
export function pipe(nodes,r,m,n=7){
 for(let i=1;i<nodes.length;i++)rod(nodes[i-1],nodes[i],r,m,n,false)
}
export function raw(pts,indices,material){
 const base=batch.vs.length/12
 for(const v of pts)vert(v.slice(0,3),v.slice(3,6),typeof material==='function'?material(v):material,v.slice(6,8))
 for(const i of indices)batch.ix.push(base+i)
}
export function exportScene(file){
 const buffers=[],parts=[]
 const header=Uint32Array.from([0x4c434d31,batches.length])
 buffers.push(Buffer.from(header.buffer))
 let total=0,physical=0,vertices=0
 for(const {label,role,id,vs,ix,instances} of batches){
   const n=vs.length/12
   assert(n>0&&Number.isInteger(n)&&ix.length%3===0,label)
   assert(ix.every(i=>i>=0&&i<n),label+' index')
   const data=new Float32Array(vs.length+ix.length+12*instances.length)
   for(let i=0;i<vs.length;i++){
     const k=i%12
     const rate=units[k]
     data[i]=Math.round(vs[i]*rate)/rate
   }
   data.set(ix,vs.length)
   instances.forEach((m,i)=>data.set(m,vs.length+ix.length+i*12))
   assert(data.every(Number.isFinite),label+' data')
   const h=Uint32Array.from([role,id,n,ix.length,instances.length,data.length])
   buffers.push(Buffer.from(h.buffer),Buffer.from(data.buffer))
   parts.push({label,vertices:n,triangles:ix.length/3,copies:instances.length||1})
   vertices+=n
   physical+=ix.length/3
   total+=ix.length/3*Math.max(instances.length,1)
 }
 const packed=pack(Buffer.concat(buffers))
 writeFileSync(file,packed)
 const stats={draws:batches.length,vertices,physical,triangles:total,bytes:packed.length}
 console.log(stats)
 return {stats,parts}
}
