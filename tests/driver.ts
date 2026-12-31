import {Heist, type Input, dist} from '../src/sim.ts'
import {type Point} from '../src/jobs.ts'

// Follow waypoints with the same inputs as a thumbstick. Stop on each transition
// so the next leg can't accidentally play across more than one attempt.
export type Waypoint = [number, number, number?]
export function walk(sim:Heist, path:Waypoint[], afterStep?:(input:Input)=>void) {
  const take=sim.take
  for (const [x,z,dash] of path) {
    let nextDash=dash
    for (let i=0;i<240;i++){
      const d=dist(sim.player,{x,z})
      if(d<.08 || (sim.carrying && x===sim.job.gem.x && z===sim.job.gem.z)) break
      const input={x:(x-sim.player.x)/d,z:(z-sim.player.z)/d,dash:!!nextDash && d<nextDash}
      if(input.dash) nextDash=undefined
      sim.step(input);afterStep?.(input)
      if(sim.phase==='won' || sim.phase==='rewind' || sim.take!==take)return
    }
  }
}
export function idle(sim:Heist,n=90){
  for(let i=0;i<n && sim.phase!=='won';i++)sim.step()
}
export function record(sim:Heist, path:Waypoint[]){
  walk(sim,path)
  idle(sim,100)
}
export const pos = (a:Point)=>[+a.x.toFixed(1),+a.z.toFixed(1)]
