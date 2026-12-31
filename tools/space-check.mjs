// Static floor-plan audit only. The cart's clearance must fit through a
// connected corridor to each pickup and green light in the authored layout.
import {strict as assert} from 'node:assert'
export function checkFloor({props,goods,refuges,floor}){
 const step=.25,side=19,north=floor.north+2.05,south=26.3
 const w=Math.round(2*side/step)+1,h=Math.floor((south-north)/step)+1
 const X=i=>(i%w)*step-side,Z=i=>Math.floor(i/w)*step+north
 const clear=new Uint8Array(w*h)
 const circle=(x,z)=>Math.min(...props.map(([a,b,d,r])=>
   Math.hypot(Math.max(0,Math.abs(x-a)-d),Math.max(0,Math.abs(z-b)-r))))
 for(let i=0;i<clear.length;i++)if(circle(X(i),Z(i))>=.7)clear[i]=1
 function distanceFrom(where){
   const result=new Float32Array(w*h).fill(Infinity)
   const queue=[]
   for(let i=0;i<clear.length;i++)if(clear[i]&&where(X(i),Z(i))){
     result[i]=0
     queue.push(i)
   }
   for(let head=0;head<queue.length;head++){
     const i=queue[head]
     for(const k of [i-1,i+1,i-w,i+w]){
       if(!clear[k]||result[k]!==Infinity||Math.abs(X(i)-X(k))>step)continue
       queue.push(k)
       result[k]=result[i]+step
     }
   }
   return result
 }
 const checkout=distanceFrom((x,z)=>Math.abs(x)<3.2&&z>=22.2)
 const lights=refuges.rows.flatMap(z=>[[-refuges.x,z],[refuges.x,z]])
 for(const [u,v] of lights){
   assert(circle(u,v)>refuges.radius+.7,'Obstructed lamp at '+[u,v])
   assert(checkout.some((n,i)=>isFinite(n)&&Math.hypot(u-X(i),v-Z(i))<.24),'Unreachable lamp at '+[u,v])
 }
 for(const {name,x,z} of goods)assert(checkout.some((n,i)=>isFinite(n)&&Math.hypot(x-X(i),z-Z(i))<1.75),'No approach to '+name)
 const escape=distanceFrom((x,z)=>z>=20.35||lights.some(([u,v])=>Math.hypot(x-u,z-v)<=refuges.radius))
 let longest=0
 for(let i=0;i<clear.length;i++)if(clear[i]&&isFinite(checkout[i]))longest=Math.max(longest,escape[i])
 console.log('Static plan:',goods.length,'pickup approaches,',lights.length,'green lights. Longest grid path to light',longest,'m')
 assert(longest<27,'Dark aisle exceeds emergency route budget')
}
