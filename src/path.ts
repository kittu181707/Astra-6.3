import { type Point, type Block, p } from './jobs.ts'
import { clamp, dist, HALF_X, HALF_Z, ray } from './sim.ts'

// A tiny visibility graph for pointer movement. Route around cover, never around
// danger. Reading the moving patrols and timing a dash are still up to the player.
export function route(start:Point,goal:Point,blocks:Block[]):Point[]{
  const radius=.39
  const valid=(a:Point)=>Math.abs(a.x)<HALF_X-.315 && Math.abs(a.z)<HALF_Z-.315 &&
    blocks.every(b=>Math.abs(a.x-b.x)>b.w/2+.318||Math.abs(a.z-b.z)>b.d/2+.318)
  const end=p(clamp(goal.x,-HALF_X+.33,HALF_X-.33),clamp(goal.z,-HALF_Z+.33,HALF_Z-.33))
  for(const b of blocks){
    const dx=end.x-b.x,dz=end.z-b.z
    const x=b.w/2+radius,z=b.d/2+radius
    if(Math.abs(dx)<x && Math.abs(dz)<z){
      if(x-Math.abs(dx)<z-Math.abs(dz))end.x=b.x+Math.sign(dx||1)*x
      else end.z=b.z+Math.sign(dz||1)*z
    }
  }
  if(!valid(end))return []
  const nodes=[start,end]
  for(const b of blocks)for(const sx of [-1,1])for(const sz of [-1,1]){
    const v=p(b.x+(b.w/2+radius)*sx,b.z+(b.d/2+radius)*sz)
    if(valid(v))nodes.push(v)
  }
  const used=new Set<number>(),cost=nodes.map(()=>Infinity),prev=nodes.map(()=>-1)
  cost[0]=0
  while(used.size<nodes.length){
    let i=-1
    for(let j=0;j<nodes.length;j++)if(!used.has(j) && (i<0||cost[j]<cost[i]))i=j
    if(i<0||cost[i]===Infinity)break
    if(i===1){
      const result=[]
      for(let j=i;j>0;j=prev[j])result.unshift(nodes[j])
      return result
    }
    used.add(i)
    const a=nodes[i]
    for(let j=1;j<nodes.length;j++){
      if(used.has(j))continue
      const b=nodes[j],d=dist(a,b)
      if(cost[j]<=cost[i]+d)continue
      const x=(b.x-a.x)/d,z=(b.z-a.z)/d
      if(ray(a,x,z,d,blocks,.315)<d-.001 || ray(b,-x,-z,d,blocks,.315)<d-.001)continue
      cost[j]=cost[i]+d;prev[j]=i
    }
  }
  return []
}
