import {TextureLoader} from 'three'
import {View} from './view.ts'
import {jobs} from './jobs.ts'
import {Heist} from './sim.ts'
const sim=new Heist(jobs[Number(location.hash.slice(1))||0])
const view=new View(document.querySelector('canvas')!,await new TextureLoader().loadAsync('./bay.webp'))
view.setup(sim.job)
function play(t:number){
 view.render(sim,t/1000,1/60)
 requestAnimationFrame(play)
}
play(0)
console.log('scene',view.renderer.info.render)
