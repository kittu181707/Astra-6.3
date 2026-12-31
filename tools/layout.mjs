import { readFileSync } from 'node:fs'
export const data = JSON.parse(readFileSync(new URL('../public/store.json', import.meta.url)))
const f = x => Number.isInteger(x)?x+'.0':String(x)
function vec(name, type, values){
  return 'priv fn '+name+'() -> Vec<'+type+'> {\n    [\n        '+values.join(',\n        ')+'\n    ]\n}\n'
}
// Authoring, relays and particles share the exact same hanging sign pivots.
export const boards=[
  [0,-10.45,4.04,10.15,5.43,.23,11.52],
  [2,13.46,4.44,10.98,5.25,-.43,11.52],
  [1,0,3.04,12.86,4.23,0,4.89],
  ...data.zones.slice(3).map(({x},j)=>[j+3,x,j%3===1?4.46:3.89,j<3?4.0:-12.21,j%3===1?5.9:4.73,-x*.015,13.3])
]
export const slant=i=>i===2?-.122:i===6?.076:i===3?.071:0
export const terminal=(i,w)=>[(i%2?1:-1)*w*.364,w*.109375+.107,.343]
function switchgear(){
  const list=boards.map(([id,x,y,z,w,yaw])=>{
    const angle=slant(id)
    const [a,b,c]=terminal(id,w)
    const h=Math.cos(angle)*a-Math.sin(angle)*b
    const origin=[x+Math.cos(yaw)*h+Math.sin(yaw)*c,y+Math.sin(angle)*a+Math.cos(angle)*b,z-Math.sin(yaw)*h+Math.cos(yaw)*c]
    const [px,py,pz]=origin.map(n=>f(+n.toFixed(4)))
    return '    if id == '+id+' { return Terminal { x: '+px+', y: '+py+', z: '+pz+' } }'
  })
  return 'priv fn breaker(id: u64) -> Terminal {\n'+list.join('\n')+'\n    Terminal { x: 0.0, y: 5.2, z: 26.98 }\n}\n'
}
export function stillFixtures() {
  return 'namespace checkout\n' + fixtureSource() + switchgear()
}
const {north,south}=data.floor
export const extension=-north-30
export const depth=south-north
export const bays=depth/7.5
export const refugeLamps=data.refuges.rows.flatMap(z=>[-1,1].map(d=>[data.refuges.x*d,z]))
function floorRules(){
  const {x,rows,radius}=data.refuges
  const radii=rows.map(z=>'    if sq(dx,z - ('+f(z)+')) <= '+f(radius*radius)+' { return true }').join('\n')
  return `const NORTH: f64 = ${f(north)}
priv fn inRefuge(x: f64, z: f64) -> bool {
    let dx = x.abs() - ${f(x)}
${radii}
    false
}
`
}
function fixtureSource(){
  return vec('fixtures','Rect',data.props.map(([x,z,w,d,h])=>'Rect { x: '+f(x)+', z: '+f(z)+', w: '+f(w)+', d: '+f(d)+', h: '+f(h)+' }'))
}
export function layout() {
  const points = data.props.flatMap(([x,z,w,d,,type]) =>
    ['pier','shelf','island','crown','pallet'].includes(type) ? [-1,1].flatMap(i=>[-1,1].map(j=>[x+i*(w+0.66),z+j*(d+0.66)])) : [])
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
    floorRules()+fixtureSource()+switchgear()+
    vec('spills','Loose',data.loose.map(([x,z,k])=>'Loose { x: '+f(x)+', z: '+f(z)+', vx: 0.0, vz: 0.0, y: 0.0, vy: 0.0, spin: 0.0, kind: '+k+' }'))
}
