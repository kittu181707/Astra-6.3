import './style.css'
import './hud.css'
import './film.css'
import {tag,pack,unpack} from './challenge.ts'
import { Screening } from './film.ts'
import { jobs, daily, type Job } from './jobs.ts'
import { loadProfile, remember, save } from './profile.ts'
import { Heist, STEP } from './sim.ts'
import * as ui from './interface.ts'
import { icon } from './icons.ts'
import { Display, Pacing } from './display.ts'
import { Sound } from './sound.ts'
import type { View, Quality } from './view.ts'
import type { Controls } from './controls.ts'

const root=document.getElementById('ui')!,canvas=document.querySelector('canvas')!
const profile=loadProfile(),sound=new Sound()
sound.muted=profile.muted
let view:View,sim:Heist,controls:Controls,display:Display,pacing:Pacing
let state:'menu'|'loading'|'game'='menu',stack:ui.Panel[]=[]
let summary={best:false,saved:true}
let film:Screening|undefined
let rival:Heist|undefined
let time=0,previous=0,elapsed=0,request=0,finish=0

function gameLib(){return Promise.all([import('./view.ts'),import('./controls.ts'),import('three')])}
let library:ReturnType<typeof gameLib>|undefined
const load=()=>library??=gameLib()
const skyline=new Image()
skyline.decoding='async'
function warm(){
  if(!skyline.src)skyline.src='./bay.webp'
  void load().catch(()=>{library=undefined})
}
function prefs(){
  document.body.classList.toggle('motion-off',!profile.effects)
  sound.muted=profile.muted
  sound.volume()
  if(view){
    view.motion=profile.effects
    if(!profile.effects)view.intro=0
    view.follow=!!profile.follow
    if(profile.quality!==view.quality)view.setQuality(profile.quality)
  }
  root.querySelector('[data-do="camera"]')?.setAttribute('aria-pressed',String(!!profile.follow))
  if(display)display.stats.hidden=!profile.stats
}
function home(){
  if(controls){controls.clear();controls.enabled=false}
  state='menu'
  stack=[]
  cancelAnimationFrame(request)
  sound.playing=false
  sound.volume()
  root.innerHTML=ui.menu(profile,rival)
}
function dismissInvite(){
  rival=undefined
  if(location.hash.startsWith(tag))history.replaceState(null,'',location.pathname+location.search)
}
async function openInvite(){
  if(state!=='menu' || stack.length || !location.hash.startsWith(tag))return
  const fragment=location.hash
  const msg=document.createElement('div')
  msg.id='invite-status'
  msg.setAttribute('role','status')
  msg.textContent='Checking the escape…'
  root.append(msg)
  try{
    const game=await unpack(fragment)
    if(location.hash!==fragment || state!=='menu'||stack.length){msg.remove();return}
    rival=game
    home()
  }catch{
    if(location.hash===fragment)dismissInvite()
    msg.textContent='This challenge link is incomplete or out of date. You can still play.'
    setTimeout(()=>msg.remove(),4600)
  }
}
async function prepareLink(){
  const field=root.querySelector<HTMLInputElement>('.link-text')!
  const button=root.querySelector<HTMLButtonElement>('[data-do=copy]')!
  const info=document.getElementById('link-status')!
  button.disabled=true
  try{
    const fragment=await pack(sim)
    if(!field.isConnected)return
    field.value=location.origin+location.pathname+fragment
    field.addEventListener('click',()=>field.select())
    button.disabled=false
  }catch{
    info.textContent='This run could not fit in a link. Try a shorter run in a recent browser.'
    button.hidden=field.hidden=true
  }
}
async function copyLink(){
  const field=root.querySelector<HTMLInputElement>('.link-text')!
  const button=root.querySelector<HTMLButtonElement>('[data-do=copy]')!
  const info=document.getElementById('link-status')!
  if(!field.value)return
  try{
    await navigator.clipboard.writeText(field.value)
    button.innerHTML=icon('check')+'<strong>Link copied</strong>'
    info.textContent='Paste the link into a message to challenge someone.'
  }catch{
    field.focus();field.select()
    info.textContent='Select and copy the link above to share it.'
  }
}
function modal(){
  const mode=stack.at(-1)
  root.querySelector('.overlay')?.remove()
  if(controls) {
    controls.enabled=!mode && state==='game'
    if(mode)controls.clear()
  }
  sound.playing=state==='game' && !mode
  sound.volume()
  if(root.firstElementChild instanceof HTMLElement)root.firstElementChild.inert=!!mode
  previous=0
  if(!mode){
    if(state==='game')runLoop()
    return
  }
  cancelAnimationFrame(request)
  const content=mode==='pause'?ui.pause(sim.job):mode==='settings'?ui.settings(profile):mode==='help'?ui.help(state==='game'):
    mode==='credits'?ui.credits():mode==='jobs'?ui.jobsPanel(profile):mode==='won'?ui.won(sim,summary.best,summary.saved,rival):
    mode==='share'?ui.share(sim):ui.failure()
  root.insertAdjacentHTML('beforeend',`<div class="overlay">${content}</div>`)
  if(mode==='share')void prepareLink()
  document.querySelector<HTMLElement>('.overlay .action,.overlay .slot')?.focus({preventScroll:true})
}
function push(panel:ui.Panel){stack.push(panel);modal()}
function back(){
  if(['won','error'].includes(stack.at(-1)??''))return
  stack.pop()
  modal()
}
function runLoop(){
  cancelAnimationFrame(request)
  request=requestAnimationFrame(frame)
}
function frame(stamp:number){
  if(stack.length || state!=='game')return
  const real=previous?(stamp-previous)/1000:1/60, delta=Math.min(.105,real)
  previous=stamp
  time+=delta
  elapsed+=delta
  while(elapsed>=STEP && sim.phase!=='won'){
    sim.step(controls.read(sim))
    elapsed-=STEP
  }
  if(sim.phase!=='ready')view.intro=0
  view.render(sim,time,delta)
  root.classList.toggle('opening',view.intro>.12 || sim.phase==='won')
  display.update(sim,view,controls,delta)
  pacing.sample(real,view,display.stats)
  if(sim.phase==='won'){
    finish+=delta
    if(finish>(profile.effects?1.32:.4)){
      summary=remember(sim,profile)
      push('won')
      return
    }
  }
  request=requestAnimationFrame(frame)
}
async function start(job:Job,watch=false){
  if(state==='loading')return
  if(rival && rival.job.seed!==job.seed)dismissInvite()
  state='loading'
  warm()
  sound.start()
  stack=[]
  cancelAnimationFrame(request)
  root.querySelector('.overlay')?.remove()
  root.insertAdjacentHTML('beforeend','<div class="loader" role="status">Entering '+job.title+'</div>')
  try {
    await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
    const [{View},{Controls},{Texture}]=await load()
    const backdrop=job.sky==='bay'?skyline:new Image()
    if(backdrop!==skyline)backdrop.src='./'+job.sky+'.webp'
    await backdrop.decode()
    if(!view){
      view=new View(canvas,new Texture(backdrop))
      view.bay.needsUpdate=true
      view.setQuality(profile.quality)
      controls=new Controls(canvas,()=>sim,()=>view)
    }
    const newRoom=!sim || sim.job.seed!==job.seed
    if(newRoom){
      if(view.bay.image!==backdrop){
        view.bay.dispose()
        const background=new Texture(backdrop)
        background.colorSpace=view.bay.colorSpace
        background.needsUpdate=true
        view.bay=background
      }
      view.setup(job)
    }
    sim=watch&&rival?rival:new Heist(job)
    controls.clear();controls.enabled=true
    elapsed=previous=finish=time=0
    root.innerHTML=ui.hud(job,profile)
    display=new Display();pacing=new Pacing()
    prefs()
    view.resetCamera()
    view.intro=!watch && profile.effects && newRoom && view.width>580?1.72:0
    root.classList.toggle('opening',view.intro>0)
    if(rival&&!watch)display.say('Challenge · Beat '+ui.pretty(rival.score)+' points',3.4)
    else if(job.lasers.length)display.say('Dash through red lasers or cross on green.',3.5)
    sim.cue=(kind,point)=>{
      if(sim.phase==='rewind'||kind==='reset')controls.clear()
      display.cue(kind,sim)
      sound.cue(kind)
      if(profile.effects)view.stage?.burst(kind,point,time)
    }
    if(view.stage)view.stage.bursts=[]
    view.render(sim,0,1/60)
    display.update(sim,view,controls,0)
    state='game'
    sound.playing=true
    sound.volume()
    if(watch){controls.enabled=false;act('film')}
    else runLoop()
  }catch(err){
    console.error('Unable to enter the museum',err)
    home();push('error')
  }
}
function toggleAudio(){
  profile.muted=!profile.muted
  prefs()
  if(!profile.muted)sound.start()
  document.querySelectorAll<HTMLButtonElement>('.tool[data-do=sound]').forEach(btn=>{
    btn.innerHTML=icon(profile.muted?'muted':'loud')
    btn.title=profile.muted?'Enable sound':'Mute sound'
    btn.setAttribute('aria-label',btn.title)
  })
  save(profile)
  if(stack.at(-1)==='settings')modal()
}
function act(id:string){
  if(state==='loading')return
  if(film) {
    if(id==='playfilm')film.toggle()
    if(id==='angle')film.switchAngle()
    if(id==='finishfilm'){
      film.close();film=undefined
      if(sim===rival){home();return}
      root.querySelector<HTMLElement>('.hud')!.hidden=false
      view.render(sim,time,.5)
      modal()
    }
    return
  }
  if(id==='sound'){toggleAudio();return}
  if(id==='objective'){controls.objective(sim);return}
  if(id==='dash'||id==='rewind'){
    if(controls?.enabled)controls[id]=true
    return
  }
  sound.start();sound.click()
  switch(id){
    case 'beat':case 'start':void start(rival?.job??jobs.find(j=>!profile.jobs[j.seed])??jobs[0]);break
    case 'watch':if(rival)void start(rival.job,true);break
    case 'share':push('share');break
    case 'copy':void copyLink();break
    case 'daily':void start(daily());break
    case 'film':{
      root.querySelector('.overlay')?.remove()
      root.querySelector<HTMLElement>('.hud')!.hidden=true
      film=new Screening(root,sim,view,sound,profile.effects)
      sound.playing=true
      sound.volume()
      break
    }
    case 'menu':dismissInvite();home();break
    case 'next':void start(jobs[sim.job.seed]??jobs[0]);break
    case 'again':case 'restart':void start(sim.job);break
    case 'back':case 'resume':back();break
    case 'settings':case 'jobs':case 'credits':case 'help':case 'pause':push(id);break
    case 'fullscreen':{
      const task=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
      task.catch(()=>document.querySelector('[data-do=fullscreen]')?.remove()); break
    }
    case 'camera':
      view.intro=0
      profile.follow=!profile.follow
      prefs();save(profile)
      break
    case 'reload':location.reload();break
    default:
      if(id.startsWith('job')){void start(jobs[+id.slice(3)]);break}
      if(id.startsWith('quality-'))profile.quality=id.slice(8) as Quality
      if(id==='effects'||id==='stats'||id==='follow')profile[id]=!profile[id]
      prefs();save(profile);modal()
      document.querySelector<HTMLElement>(`.overlay [data-do="${id}"]`)?.focus()
  }
}
// Some touch browsers retarget a synthesized click on a moving marker to the
// canvas underneath it. Route time-critical actions at pointerdown instead.
const direct=new Set(['objective','dash','rewind'])
root.addEventListener('pointerdown',e=>{
  const id=(e.target as Element).closest<HTMLButtonElement>('button[data-do]')?.dataset.do
  if(e.button===0 && id && direct.has(id)){e.preventDefault();act(id)}
})
root.addEventListener('click',e=>{
  const target=e.target as Element
  const btn=target.closest<HTMLButtonElement>('button[data-do]')
  if(btn){
    if(e.detail!==0 && direct.has(btn.dataset.do!))return
    btn.blur()
    act(btn.dataset.do!)
  }else if(target.classList.contains('overlay'))back()
})
window.addEventListener('keydown',e=>{
  if(e.repeat||e.metaKey||e.altKey||e.ctrlKey||state==='loading')return
  if(film){
    if(e.key==='Escape')act('finishfilm')
    if(e.code==='Space'){e.preventDefault();film.toggle()}
    return
  }
  if(e.key==='Escape'||e.code==='KeyP' && state==='game'){
    e.preventDefault()
    if(stack.length)back()
    else if(state==='game' && sim.phase!=='won')push('pause')
  }
  if(e.key==='Enter' && !(document.activeElement instanceof HTMLButtonElement)){
    e.preventDefault()
    if(!stack.length && state==='menu')act('start')
    else document.querySelector<HTMLButtonElement>('.overlay .action')?.click()
  }
  if(e.key==='Tab'&&stack.length){
    const buttons=[...document.querySelectorAll<HTMLElement>('.overlay button,.overlay a')]
    const i=buttons.indexOf(document.activeElement as HTMLElement)
    if((e.shiftKey && i<=0)||(!e.shiftKey&&i===buttons.length-1)){
      e.preventDefault();buttons[e.shiftKey?buttons.length-1:0]?.focus()
    }
  }
  if(e.code==='KeyC'&&state==='game'&&!stack.length)act('camera')
  if(e.code==='KeyM')toggleAudio()
})
function leave(){
  film?.pause()
  if(state==='game' && !stack.length && sim.phase!=='won')push('pause')
  sound.volume()
}
window.addEventListener('blur',leave)
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();else sound.volume()})
document.addEventListener('fullscreenchange',()=>{
  const btn=document.querySelector('[data-do=fullscreen]')
  if(btn)btn.innerHTML=icon(document.fullscreenElement?'exit':'fullscreen')
})
window.addEventListener('resize',()=>{
  if(!view)return
  view.resize()
  if(film){film.redraw();return}
  if(state==='game'){
    view.render(sim,time,.3)
    display.update(sim,view,controls,0)
  }
})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();push('error')})
canvas.addEventListener('webglcontextrestored',()=>{if(sim){view.setup(sim.job);stack=['pause'];modal()}})
prefs()
home()
window.addEventListener('load',warm,{once:true})
window.addEventListener('hashchange',()=>{void openInvite()})
void openInvite()
