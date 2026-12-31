import {daily} from './jobs.ts'
import type {Quality} from './view.ts'
import type {Heist} from './sim.ts'

export type Result={score:number,time:number,medals:boolean[]}
export type Profile={jobs:Record<string,Result>,quality:Quality,muted:boolean,effects:boolean,stats:boolean,follow:boolean}
const key='double-take:v1'
export function loadProfile():Profile{
  const initial:Profile={jobs:{},quality:'auto',muted:false,effects:!matchMedia('(prefers-reduced-motion: reduce)').matches,stats:false,follow:false}
  try {
    const data=JSON.parse(localStorage.getItem(key)||'{}')
    if(data && data.jobs && typeof data.jobs==='object')return {...initial,...data}
  }catch{/* Storage is optional. */}
  return initial
}
export function save(data:Profile) {
  try{localStorage.setItem(key,JSON.stringify(data));return true}catch{return false}
}
export function remember(sim:Heist,data:Profile){
  const key=sim.job.seed.toString(),last=data.jobs[key]
  const best=!last || sim.score>last.score
  data.jobs[key]={score:Math.max(last?.score||0,sim.score), time:Math.min(last?.time||Infinity,sim.elapsed),
    medals:sim.medals.map((m,i)=>m||!!last?.medals?.[i])}
  if(sim.job.seed>3){
    const today=daily().seed
    for(const k in data.jobs)if(+k>3 && +k!==today && k!==key)delete data.jobs[k]
  }
  return {best,saved:save(data)}
}
