export type Point = { x: number, z: number }
export type Block = Point & { w: number, d: number, type: 'island' | 'urn' | 'case' | 'leaf' }
export type Laser = { start: Point, end: Point, period: number, shift: number }
export type Job = {
  title: string, stone: string, color: number, carpet: number, seconds: number, par: number,
  sky: 'bay' | 'reef' | 'royal',
  start: Point, gem: Point, plates: Point[], loot: Point[], blocks: Block[],
  routes: Point[][], lasers: Laser[], seed: number
}
export const p = (x: number,z: number): Point => ({ x,z })
const block = (x: number,z: number,w: number,d: number,type: Block['type'] = 'island'): Block => ({x,z,w,d,type})
const leaf = (x: number,z: number) => block(x,z,1.18,1.18,'leaf')
const urn = (x: number,z: number) => block(x,z,1.25,1.25,'urn')
const corners = [leaf(-10.65,-5.3),leaf(10.65,-5.3),leaf(-10.65,5.3),leaf(10.65,5.3)]
const beam = (x1:number,z1:number,x2:number,z2:number,period:number,shift:number):Laser =>
  ({start:p(x1,z1),end:p(x2,z2),period,shift})

export const jobs: Job[] = [
  {
    title:'The Atrium', stone:'Blue Hour', color:0x49e8ff, carpet:0x8d1832, seconds:30, par:14, seed:1,sky:'bay',
    start:p(0,5.05), gem:p(0,-4.15), plates:[p(-7.35,3.35)],
    loot:[p(-8.6,-4.7),p(7.35,3.35),p(8.6,-4.7)],
    blocks:[...corners,block(-4.55,-1.05,2.45,1.35,'case'),block(4.55,-1.05,2.45,1.35,'case'),
      urn(-8.75,-.15),urn(8.75,-.15),block(-3.9,2.75,1.25,1.25),block(3.9,2.75,1.25,1.25)],
    routes:[[p(6.7,.58),p(-6.7,.58),p(-6.7,-2.72),p(6.7,-2.72)],
      [p(-3.45,1.18),p(-7.35,1.18),p(-7.35,4.7),p(-1.8,4.7),p(-1.8,1.18)]],
    lasers:[]
  },
  {
    title:'Sunken Gallery', stone:'Ember Star', color:0xff7540, carpet:0x146360, seconds:27, par:24, seed:2,sky:'reef',
    start:p(0,5.05),gem:p(-7.98,-3.98),plates:[p(7.9,2.8),p(-7.9,2.8)],
    loot:[p(8.35,-4.2),p(-1.8,-4.8),p(0,.75)],
    blocks:[...corners,block(-4.55,-2.95,1.42,3.3,'case'),block(4.55,-2.95,1.42,3.3,'case'),
      block(-4.15,1.75,2.8,1.2),block(4.15,1.75,2.8,1.2),urn(0,-2.25),leaf(-9.92,.18),leaf(9.92,.18)],
    routes:[[p(-8.3,-.42),p(7.2,-.42),p(7.2,-4.95),p(2.4,-4.95),p(2.4,-.42)],
      [p(6.75,4.65),p(-6.75,4.65),p(-6.75,-.45),p(6.75,-.45)]],
    lasers:[beam(-9.85,-1.8,-5.34,-1.8,3.25,.2)]
  },
  {
    title:'Crown Vault', stone:'Royal Dawn', color:0xff55a4, carpet:0x492172, seconds:25, par:31, seed:3,sky:'royal',
    start:p(0,5.05),gem:p(0,-4.25),plates:[p(-8.3,-3.95),p(8.3,-3.95)],
    loot:[p(9,3.94),p(-9,3.94),p(0,.32)],
    blocks:[...corners,block(-4.45,-3.4,1.42,3.3),block(4.45,-3.4,1.42,3.3),
      block(-3.6,2.05,1.5,1.5,'case'),block(3.6,2.05,1.5,1.5,'case'),
      leaf(-9.8,-.18),leaf(9.8,-.18),urn(-6.76,1.85),urn(6.76,1.85)],
    routes:[[p(-7.85,-.62),p(7.85,-.62),p(7.85,-2.65),p(5.95,-2.65),p(5.95,-.62)],
      [p(-8.7,3.54),p(8.7,3.54),p(8.7,.52),p(-8.7,.52)],
      [p(2.73,-2.97),p(-2.73,-2.97),p(-2.73,-1.75),p(2.73,-1.75)]],
    lasers:[beam(-9.86,-1.82,-5.18,-1.82,3.6,1.25),beam(5.18,-1.82,9.86,-1.82,3.6,0),beam(-3.66,-2,3.66,-2,3.9,.75)]
  }
]

// Today's job is the same for everyone, including players without a network connection.
export function daily(date = new Date()): Job {
  const seed = Number(date.toISOString().slice(0,10).replaceAll('-',''))
  let n = seed
  const rnd = () => ((n = Math.imul(n,1664525)+1013904223) >>> 0) / 4294967296
  const flip = rnd() < .5 ? -1 : 1
  const base = jobs[1+Math.floor(rnd()*2)]
  const mirror = ({x,z}:Point) => p(x*flip,z)
  const route = (path:Point[]) => {
    const i = Math.floor(rnd()*path.length)
    const a = path.slice(i).concat(path.slice(0,i)).map(mirror)
    return rnd()<.5?a.reverse():a
  }
  return {...base, title:'Midnight Shift', stone:'Solar Flare', seed, color:0xffcb45,carpet:0x1c4772,
    plates:base.plates.map(mirror),gem:mirror(base.gem),loot:base.loot.map(mirror),
    routes:base.routes.map(route),lasers:base.lasers.map(b=>({...b,start:mirror(b.start),end:mirror(b.end),shift:rnd()*3}))}
}
