import { readFileSync } from 'node:fs'
export const data = JSON.parse(readFileSync(new URL('../public/store.json', import.meta.url)))
const f = x => Number.isInteger(x)?x+'.0':String(x)
function vec(name, type, values){
  return 'priv fn '+name+'() -> Vec<'+type+'> {\n    [\n        '+values.join(',\n        ')+'\n    ]\n}\n'
}
export function stillFixtures() {
  return 'namespace checkout\n' + fixtureSource()
}
function fixtureSource(){
  return vec('fixtures','Rect',data.props.map(([x,z,w,d,h])=>'Rect { x: '+f(x)+', z: '+f(z)+', w: '+f(w)+', d: '+f(d)+', h: '+f(h)+' }'))
}
export function layout() {
  const points = data.props.flatMap(([x,z,w,d,,type]) =>
    ['pier','shelf','island','crown'].includes(type) ? [-1,1].flatMap(i=>[-1,1].map(j=>[x+i*(w+0.66),z+j*(d+0.66)])) : [])
  // Offline visibility graph, in metres, for the clerk's line-of-sight queries.
  const clear = ([x,z],[u,v])=>data.props.every(([a,b,w,d])=>{
    const dx=(u-x)||1e-9, dz=(v-z)||1e-9
    const sx=(a-x)/dx, sz=(b-z)/dz, ex=(w+0.36)/Math.abs(dx), ez=(d+0.36)/Math.abs(dz)
    return Math.max(0,sx-ex,sz-ez)>Math.min(1,sx+ex,sz+ez)
  })
  const nodes = points.filter(p=>clear(p,p))
  const cost = nodes.map(a=>nodes.map(b=>clear(a,b)? Math.hypot(a[0]-b[0],a[1]-b[1]):1e6))
  for(let k=0;k<nodes.length;k++)
    for(let i=0;i<nodes.length;i++)for(let j=0;j<nodes.length;j++)
      cost[i][j]=Math.min(cost[i][j],cost[i][k]+cost[k][j])
  if(cost.flat().some(v=>v>128))throw Error('Isolated clerk waypoint')
  return 'namespace checkout\n'+
    vec('nodes','Point',nodes.map(([x,z])=>'Point { x: '+f(+x.toFixed(3))+', z: '+f(+z.toFixed(3))+' }'))+
    vec('paths','f64',cost.map(row=>row.map(x=>x.toFixed(2)).join(',')))+
    vec('stock','Point',data.goods.map(o=>'Point { x: '+f(o.x)+', z: '+f(o.z)+' }'))+
    fixtureSource()+
    vec('spills','Loose',data.loose.map(([x,z,k])=>'Loose { x: '+f(x)+', z: '+f(z)+', vx: 0.0, vz: 0.0, y: 0.0, vy: 0.0, spin: 0.0, kind: '+k+' }'))
}
