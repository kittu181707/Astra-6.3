import { type Job, jobs, daily } from './jobs.ts'
import type { Heist } from './sim.ts'
import { icon, type Icon, doubleTake } from './icons.ts'
import type { Profile } from './profile.ts'

export const number=(n:number)=>(''+n).padStart(2,'0')
export const pretty=(n:number)=>n.toLocaleString('en-US')
const key=(k:string)=>`<kbd>${k}</kbd>`
export const tool=(id:string,glyph:Icon,text:string)=>`<button class="tool" data-do="${id}" title="${text}" aria-label="${text}">${icon(glyph)}</button>`
const action=(id:string,title:string,glyph:Icon='play')=>`<button data-do="${id}" class="action">${icon(glyph)}<strong>${title}</strong><span>${icon('enter')}</span></button>`
const secondary=(id:string,title:string,glyph:Icon)=>`<button data-do="${id}" class="secondary">${icon(glyph)}${title}</button>`
const audio=(p:Profile)=>tool('sound',p.muted?'muted':'loud',p.muted?'Enable sound':'Mute sound')
const expand=()=>document.fullscreenEnabled?tool('fullscreen',document.fullscreenElement?'exit':'fullscreen','Toggle fullscreen'):''
const brand=`<svg viewBox="0 0 40 24" class="brand" aria-hidden="true"><path fill="currentColor" d="M19 0L13 24 0 12ZM39 0L33 24 20 12Z"/></svg>`
const sparks=Array.from({length:26},(_,i)=>`<i style="--i:${i};--x:${(i*397)%99}%;--y:${(i*139)%95}%;--s:${(i*18)%5+3}s"></i>`).join('')
export function menu(data:Profile,rival?:Heist){
  const step=jobs.findIndex(j=>!data.jobs[j.seed])
  return `<main class="menu">
    <div class="sparks">${sparks}</div>
    <div class="tools">${audio(data)}${tool('settings','settings','Settings')}${expand()}</div>
    <div class="title-block">
      <div class="eyebrow">${brand} ${rival?'Score challenge':'A time-loop heist'}</div>
      <h1>${doubleTake}</h1>
      ${rival?`<p>${rival.job.title} &nbsp;·&nbsp; ${rival.elapsed.toFixed(2)}s<br>Can you beat <strong class="rival">${pretty(rival.score)} points</strong>?</p>
      <nav>
        ${action('beat','Take the challenge')}
        ${secondary('watch','Watch their escape','play')}
        ${secondary('menu','Main menu','home')}
      </nav>`:`<p>Steal the diamond. Escape with help<br class="break"> from your past selves.</p>
      <nav>
        ${action('start',step>0?'Continue heist':'Start heist')}
        ${secondary('jobs','Choose heist','list')}
        ${secondary('help','How to play','help')}
      </nav>`}
    </div>
    <button class="daily" data-do="daily" ${rival?'hidden':''}>${icon('daily')}<span><b>Daily heist</b><small>${data.jobs[daily().seed]?'Completed today':'New route every day'}</small></span>${icon('next')}</button>
    <button class="credits" data-do="credits">${icon('info')} Credits</button>
  </main>`
}
export function hud(job:Job,p:Profile) {
  const label=job.seed>3?'Daily':`Heist ${number(job.seed)}`
  return `<section class="hud">
    <div class="top">
      <div class="mission">
        <div class="caption">${label} <i></i> ${job.title}</div>
        <strong id="goal" aria-live="polite"></strong>
      </div>
      <div class="timer">
        <b id="time">00:30</b>
        <span><i></i> Take <em id="take">01</em></span>
      </div>
      <div class="tools"><span class="total" title="Optional gold"><i class="coin"></i><b id="coins">0</b> / 3</span>${tool('camera','camera','Switch camera (C)')}${audio(p)}${tool('pause','pause','Pause (Esc)')}</div>
    </div>
    <div id="target" class="guide"></div>
    <div id="you" class="guide self">You${icon('down')}</div>
    <div id="pin"></div>
    <div id="notice" role="status"></div>
    <div id="reversal"><b></b><p></p></div>
    <aside class="controls">
      <div class="crew">${icon('echo')}<span id="ghosts"></span></div>
      <div class="control-line">
        <span>${key('WASD')} Move</span>
        <button data-do="dash">${key('Space')} Dash</button>
        <button data-do="rewind">${key('R')} Rewind</button>
      </div>
      <div class="touch-line">
        <button data-do="rewind">${icon('echo')}<span>Rewind</span></button>
        <button data-do="dash">${icon('zap')}<span>Dash</span></button>
      </div>
      <button data-do="help" class="hint">${icon('help')}<span>Controls</span></button>
    </aside>
    <div class="stick"><i></i></div>
    <div class="dash-meter"><i></i></div>
    <div id="performance" ${p.stats?'':'hidden'}></div>
  </section>`
}
export type Panel='jobs'|'settings'|'help'|'credits'|'pause'|'won'|'share'|'error'
const medal=(earned:boolean)=>`<i class="medal ${earned?'earned':''}">${icon('gem')}</i>`
const medallions=(earned:boolean[]=[])=>[0,1,2].map(i=>medal(!!earned[i])).join('')
const slot=(id:string,n:string,title:string,c:string,pts?:number,medals?:boolean[])=>`<button class="slot" style="--tone:${c}" data-do="${id}">
  <span class="num">${n}</span><span class="jobname"><b>${title}</b><small>${pts?pretty(pts)+' pts':n==='01'?'One plate · Two guards':n==='02'?'Two plates · One laser':n==='03'?'Two plates · Three lasers':'New patrols at 00:00 UTC'}</small></span>
  <span class="medals">${medallions(medals)}</span>${icon('next')}</button>`
export const jobsPanel=(data:Profile)=>{
  const offers=[...jobs,daily()]
  return frame('Choose heist','Contracts',offers.map((job,i)=>{
    const score=data.jobs[job.seed]
    return slot(i<3?'job'+i:'daily',i<3?number(i+1):'24H',job.title,'#'+job.color.toString(16).padStart(6,'0'),score?.score,score?.medals)
  }).join('')+`<p class="sub">All rooms are open. Start with The Atrium to learn the rewind.</p>`)
}
function frame(title:string,caption:string,content:string,close=true){
  return `<section class="sheet" role="dialog" aria-modal="true" aria-label="${title}">
    ${close?tool('back','close','Back'):''}
    <div class="caption">${brand} ${caption}</div><h2>${title}</h2>
    ${content}</section>`
}
const explain=(glyph:Icon,title:string,text:string)=>`<div class="explain">${icon(glyph)}<div><b>${title}</b><p>${text}</p></div></div>`
export function help(paused:boolean){
  return frame('How to play','Field notes',
    explain('plate','Hold a blue plate','Stand still on it for half a second. Time rewinds and a blue echo repeats your route, holding the plate for you.')+
    explain('gem','Steal the diamond','Get every plate held at once. Walk into the diamond, then run back to the green exit. Gold tokens are optional.')+
    explain('echo','Turn a mistake into a decoy','If caught, your next take gets an echo that can fool guards. You can also rewind early. Each take has its own clock.')+
    `<div class="bindings"><span>${key('WASD')} ${key('↑←↓→')} Move</span><span>${key('Space')} Dash through danger</span><span>${key('R')} Rewind</span><span>${key('C')} Camera</span><span>${key('Esc')} Pause</span></div>
    <p class="sub">Click or tap to move. On touchscreens, drag to steer. Use a WebGL 2 browser with a keyboard, mouse or touchscreen. Landscape works best.</p>`+
    action(paused?'back':'start',paused?'Got it':'Start heist','next'))
}
export function settings(data:Profile){
  const toggle=(label:string,id:string,on:boolean)=>`<button class="option" data-do="${id}" aria-pressed="${on}">${label}<span>${on?'On':'Off'}</span></button>`
  return frame('Settings','Preferences',`<div class="option static">Graphics<div class="switch">${['auto','high','eco'].map(v=>`<button data-do="quality-${v}" aria-pressed="${v===data.quality}">${v}</button>`).join('')}</div></div>
    <p class="sub">Auto adjusts resolution for the frame rate. Eco lowers resolution and cuts particles. High favors detail.</p>`+
    toggle('Sound','sound',!data.muted)+toggle('Motion effects','effects',data.effects)+toggle('Follow camera','follow',!!data.follow)+toggle('Performance display','stats',data.stats)+
    action('back','Done','check'))
}
export function pause(job:Job){
  return frame('Paused',job.title,action('resume','Resume')+
    secondary('restart','Restart heist','rotate')+secondary('help','How to play','help')+secondary('settings','Settings','settings')+secondary('menu','Main menu','home'))
}
export function won(sim:Heist,best:boolean,saved:boolean,rival?:Heist){
  const next=!rival && sim.job.seed<3
  const gap=sim.score-(rival?.score??0)
  const outcome=gap>0?'Challenge won by '+pretty(gap)+' points':gap===0?'You tied the challenge':pretty(-gap)+' points short'
  const goal=(i:number,text:string)=>`<div class="result ${sim.medals[i]?'met':''}">${medal(sim.medals[i])}${text}</div>`
  return frame('Heist complete',sim.job.title,`
    <div class="score"><strong>${pretty(sim.score)}</strong> pts <small>${best?'Personal best':''}</small></div>
    <div class="run"><span>${sim.elapsed.toFixed(2)}s</span><span>${sim.take} takes</span><span>${sim.diversions} distraction${sim.diversions===1?'':'s'}</span></div>
    ${rival?`<p class="versus">${outcome} · Target ${pretty(rival.score)}</p>`:''}
    ${goal(0,'Escaped with '+sim.job.stone)}
    ${goal(1,'All gold on the final take ('+sim.secured+'/3)')}
    ${goal(2,'No captures or timeouts · Under '+sim.job.par+'s total')}
    ${saved?'':'<p class="sub">Storage disabled. Scores last until you close this tab.</p>'}
    ${action(next?'next':'again',next?'Next heist':'Play again',next?'next':'rotate')}
    <div class="replay-actions">${secondary('film','Watch escape','play')}${secondary('share','Challenge a friend','link')}</div>
    ${next?secondary('again','Play again','rotate'):secondary('jobs','Choose heist','list')}
    ${secondary('menu','Main menu','home')}`,false)
}
export function share(sim:Heist){
  return frame('Challenge a friend',sim.job.title,
    `<p>Send your escape with a target of <strong class="rival">${pretty(sim.score)} points</strong>. Anyone with the link can watch the finish or play the same heist.</p>
     <input class="link-text" aria-label="Challenge link" readonly placeholder="Preparing your replay…">
     <p class="sub" id="link-status" role="status">Only your game moves and room are included in the link.</p>`+
     action('copy','Copy link','copy')+secondary('back','Back to results','next'))
}
export function credits(){
  return frame('Credits','Double Take',`<p>Designed and built by kittu181707 with OpenAI Codex. Original character rigs, museum, lighting and game logic were made for this game.</p>
    <p>Cover and window backdrops created with OpenAI Imagegen. Original score and effects created with OpenAI Sound.</p>
    <p>The game uses Three.js, Lucide icons, Barlow, Barlow Condensed and IBM Plex Mono.</p><p><a href="./licenses.txt" target="_blank" rel="noopener">Third-party licenses ↗</a></p>`+action('back','Back','check'))
}
export function failure(){
  return frame('Unable to load','Display check',`<p>Use a current browser with WebGL 2 and hardware acceleration enabled. Check your connection and reload.</p>`+action('reload','Reload','rotate'),false)
}
