import {createEngine} from './engine.js'
import {inputKind,resetInput,bindInput,readInput} from './input-host.js'
import {stock,display,newHud,duration,points} from './hud.js'
import {ambient,cue,unlock,mix,disposeSound,farewell} from './soundscape.js'

const $=id=>document.getElementById(id)
const icon=name=>'<svg class="icon" aria-hidden="true"><use href="#ic-'+name+'"/></svg>'
const game=$('world'),panel=$('panel'),dialogBody=$('body')
const storage='bell.checkout.v1'
const local=()=>{
 try{return JSON.parse(localStorage.getItem(storage))||{}}catch{return {}}
}
const saved=local()
const db={
 quality:[0,1,2].includes(saved.quality)?saved.quality:1,
 calm:saved.calm??matchMedia('(prefers-reduced-motion:reduce)').matches,
 sound:saved.sound!==false,
 volume:Number.isFinite(saved.volume)?saved.volume:80,
 ambience:Number.isFinite(saved.ambience)?saved.ambience:80,
 clerkVolume:Number.isFinite(saved.clerkVolume)?saved.clerkVolume:88,
 nightAudio:saved.nightAudio===true,
 announcements:saved.announcements!==false,
 best:Number(saved.best)||0,
 clears:Number(saved.clears)||0,
 bestNight:Number(saved.bestNight)||0,
 records:saved.records||{}
}
mix(db)
function save(){try{localStorage.setItem(storage,JSON.stringify(db))}catch{}}
const validate=n=>/^\d{6}$/.test(n)&&Number(n)>=100000&&Number(n)<=999999
const q=new URLSearchParams(location.search)
const day=Math.floor(Date.now()/86400000)
const daily=100000+((day*48271+1229)%900000)
let code=validate(q.get('order'))?Number(q.get('order')):daily
let night=validate(q.get('order'))&&/^\d{1,2}$/.test(q.get('night'))?Math.min(99,Math.max(1,Number(q.get('night')))):1
let source=validate(q.get('order'))?'Shared order':"Today's order"
let engine=null,initializing,scene='home',last=0,tickId=0,pendingFrame=false,command=0,failed=false
// A shared order always brings up the same missing employee and the same lists.
const staff=['Ellis','Jo','Ida','Sal','Ren','Max','Nell','Bea','Kit']
const clerk=()=>staff[(code+night-1)%staff.length]
let wager=0
let target=validate(q.get('order'))&&/^[1-9]\d{0,5}$/.test(q.get('beat'))?Number(q.get('beat')):0
let pausePane=false,toastTimer
const cta=(id,style,label,ico)=>'<button id="'+id+'" class="'+style+'">'+(ico?icon(ico):'')+label+'</button>'
const action=(id,fn)=>$(id).addEventListener('click',fn)
const line=(label,value)=>'<div class="line"><span>'+label+'</span><b>'+value+'</b></div>'
const orderKey=()=>code+'-'+night
function toast(msg){
 clearTimeout(toastTimer)
 $('toast').hidden=false
 $('toast').textContent=msg
 toastTimer=setTimeout(()=>$('toast').hidden=true,2900)
}
function menuText(){
 document.querySelectorAll('.serial').forEach(n=>n.textContent='#'+code)
 $('route').textContent=target?'Beat '+points(target):source
 $('play-label').textContent=night>1?'Night '+night:'Start shift'
 $('best').textContent=db.best?'Best '+points(db.best):'Personal best'
 const past=db.records[orderKey()]
 if(past||target)$('hook').innerHTML=(target?'Beat '+points(target)+' on this shift.':past.freed?'You got both of you out.':'You left '+clerk()+' behind.')+'<br><b>'+(target||past?.freed?'Take the goods. Lose the light.':'Bring the golden pineapple back.')+'</b>'
 else $('hook').innerHTML='Three lists to unlock the doors.<br><b>Lose, and you’re the next Clerk.</b>'
 for(let b of document.querySelectorAll('.sound')){
   b.setAttribute('aria-label',db.sound?'Mute sound':'Turn on sound')
   b.title=db.sound?'Mute':'Turn on sound'
   b.innerHTML=icon(db.sound?'sound':'mute')
 }
}
function screen(name){
 scene=name
 document.documentElement.dataset.screen=name
 $('menu').hidden=name!=='home'
 $('loading').hidden=name!=='loading'
 $('hud').hidden=name!=='game'&&name!=='pause'
 $('intermission').hidden=name!=='result'
}
function openPanel(title,markup,onPause=false){
 $('panelTitle').textContent=title
 dialogBody.innerHTML=markup
 pausePane=onPause
 if(!panel.open)panel.showModal()
 ;(dialogBody.querySelector('input[type=text],.primary')||$('close')).focus({preventScroll:true})
}
function closePanel(){
 if(panel.open)panel.close()
 if(pausePane && scene==='pause')resume()
 pausePane=false
}
panel.addEventListener('cancel',e=>{e.preventDefault();closePanel()})
panel.addEventListener('click',e=>{
 if(e.target!==panel)return
 const r=panel.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel()
})
action('close',closePanel)
async function fullscreen(){
 try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
   else toast('Fullscreen is unavailable in this browser.')
 }catch{toast('Fullscreen is unavailable in this window.')}
}
function mute(){
 db.sound=!db.sound;save()
 unlock(db.sound)
 if(db.sound)ambient(scene==='game')
 menuText()
}
document.querySelectorAll('.sound').forEach(b=>b.addEventListener('click',mute))
document.querySelectorAll('.fullscreen').forEach(b=>b.addEventListener('click',fullscreen))

function openGuide(){
 const tip=inputKind()
 const controls=tip==='touch'?[
    ['Drive and steer','Left stick'],['Look','Swipe'],['Grab','Hand'],['Drift then boost','Hold skid · Release'],['Flash before it strikes','Bolt']
 ]:tip==='pad'?[
    ['Drive / reverse','RT / LT'],['Steer · Look','Left / right stick'],['Grab','A'],['Drift then boost','Hold B · Release'],['Flash · Pause','X / Start'],['Quick restart','Y']
 ]:[
    ['Drive / reverse','W / S'],['Steer','A / D'],['Look','Mouse'],['Grab','E / Click'],['Drift then boost','Hold Shift · Release'],['Flash before it strikes','F'],['Quick restart','R'],['Pause / mute','P / M']
 ]
 openPanel('Night rules','<div class="chit"><b>Found in Mara’s trolley</b><br>Taking an item cuts power to its department. When the heartbeat starts, reach light or use a charged flash. Once the Clerk appears, it’s too late. The green crosses on your map mark emergency lamps.</div>'+
 '<p>Collect the items marked in <b>gold</b>. Cross the green checkout line after each list. Clear all three to cash out or bet everything on one last trip.</p>'+
 '<dl>'+controls.map(([a,b])=>'<dt>'+a+'</dt><dd><kbd>'+b+'</kbd></dd>').join('')+'</dl>'+
 '<p class="soft">Grab within 3 metres. Chain pickups within 10 seconds for a multiplier. Fast grabs earn 75 extra points. A drift boost also recharges your flash.</p>'+
 cta('guideClose','primary','Got it','check'))
 action('guideClose',closePanel)
}
function options(){
 openPanel('Settings',
 '<label>Graphics <select id="quality"><option value="0">Performance</option><option value="1">Balanced</option><option value="2">High</option></select></label>'+
 '<p class="soft">Performance turns off bloom, reflections and edge smoothing. High adds contact shadows and the finest edges. Resolution adjusts as you race.</p>'+
 '<label>Sound <input type="checkbox" id="audioSetting"></label>'+
 '<label>Master <input type="range" min="0" max="100" id="volume"><output for="volume" id="volValue"></output></label>'+
 '<label>Store ambience <input type="range" min="0" max="100" id="ambience"><output for="ambience" id="ambienceValue"></output></label>'+
 '<label>Clerk sounds <input type="range" min="0" max="100" id="clerkVolume"><output for="clerkVolume" id="clerkValue"></output></label>'+
 '<label>Store announcements <input type="checkbox" id="announcements"></label>'+
 '<label>Soften sudden effects <input type="checkbox" id="nightAudio"></label>'+
 '<p class="soft">With headphones, follow the steady hum to a green lamp. A rising heartbeat means danger.</p>'+
 '<label>Reduced motion <input type="checkbox" id="calm"></label>'+
 '<p class="minor">Desktop graphics · WebGPU or WebGL 2</p>'+cta('saveOptions','primary','Done','check'))
 $('quality').value=db.quality
 $('audioSetting').checked=db.sound
 $('nightAudio').checked=db.nightAudio
 $('announcements').checked=db.announcements
 for(const [key,readout] of [['volume','volValue'],['ambience','ambienceValue'],['clerkVolume','clerkValue']]){
   const control=$(key)
   control.value=db[key]
   const label=()=>{$(readout).textContent=control.value+'%'}
   control.addEventListener('input',label)
   label()
 }
 $('calm').checked=db.calm
 action('saveOptions',()=>{
    db.quality=Number($('quality').value)
    db.calm=$('calm').checked
    db.volume=+$('volume').value
    db.ambience=+$('ambience').value
    db.clerkVolume=+$('clerkVolume').value
    db.nightAudio=$('nightAudio').checked
    db.announcements=$('announcements').checked
    mix(db)
    if($('audioSetting').checked!==db.sound)mute()
    save();closePanel()
 })
}
function randomCode(){
 return 100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000
}
function selectOrder(id,kind){
 code=id;night=1;source=kind
 syncOrder()
 menuText()
 closePanel()
}
function syncOrder(){
 target=0
 const url=new URL(location.href)
 url.searchParams.delete('beat')
 if(code===daily&&night===1&&source==="Today's order")url.searchParams.delete('order')
 else url.searchParams.set('order',code)
 if(night>1)url.searchParams.set('night',night)
 else url.searchParams.delete('night')
 try{history.replaceState(null,'',url)}catch{}
}
function orders(){
 openPanel('Choose order','<p>Share a six-digit code to give a friend the same shopping lists. A new order arrives at midnight UTC.</p>'+
 '<form id="codeForm"><input id="orderInput" type="text" inputmode="numeric" minlength="6" maxlength="6" required aria-label="Order code" value="'+code+'"><p id="orderError" role="status" class="minor"></p></form>'+
 cta('useCode','primary','Use code','ticket')+
 '<div class="actions">'+cta('pickDaily','secondary','Today','clock')+cta('pickNew','secondary','Random','shuffle')+'</div>')
 const use=()=>{
   let value=$('orderInput').value.trim()
   if(!validate(value)){$('orderError').textContent='Choose a code from 100000 to 999999.';return}
   selectOrder(Number(value),'Custom order')
 }
 $('codeForm').onsubmit=e=>{e.preventDefault();use()}
 action('useCode',use)
 action('pickDaily',()=>selectOrder(daily,"Today's order"))
 action('pickNew',()=>selectOrder(randomCode(),'Random order'))
 $('orderInput').select()
}
function scores(){
 let result=db.records[orderKey()]
 openPanel('Personal best',line('Best payout',points(db.best))+line('Nights cleared',db.clears)+line('Highest night',db.bestNight||'—')+
   '<h3>Order #'+code+' &nbsp; · &nbsp; Night '+night+'</h3>'+
   (result?line('Payout',points(result.score))+line('Fastest clear',duration(result.time))+line('Clerk · '+clerk(),result.freed?'Clocked out':'Still on shift'):'<p>Finish all three lists and bank a score to set the first time for this order.</p>')+
   '<p class="soft">These results are saved in this browser.</p>'+cta('gotIt','primary','Back to menu'))
 action('gotIt',closePanel)
}
async function share(score){
 const url=new URL(location.href)
 url.search=''
 url.hash=''
 url.searchParams.set('order',code)
 url.searchParams.set('night',night)
 if(score>0)url.searchParams.set('beat',Math.floor(score))
 try{
    await navigator.clipboard.writeText(url.href)
    toast('Copied the challenge link')
 }catch{
    openPanel('Challenge link','<p>Share this link to race the same night and order.</p><input type="text" readonly aria-label="Challenge link" id="link" class="linkbox">')
    $('link').value=url.href
    $('link').select()
 }
}
function returnHome(){
 pausePane=false
 if(panel.open)panel.close()
 resetInput()
 cancelAnimationFrame(tickId)
 ambient(false)
 screen('home')
 menuText()
 $('play').focus({preventScroll:true})
}
action('guide',openGuide)
action('options',options)
action('scores',scores)
action('choose',orders)

function pause(){
 if(scene!=='game')return
 screen('pause')
 cancelAnimationFrame(tickId)
 resetInput()
 ambient(false)
 openPanel('Shift paused','<p class="minor">Order #'+code+' &nbsp; · &nbsp; Night '+night+' &nbsp; · &nbsp; '+engine.backend+'</p>'+
    cta('resume','primary','Resume','play')+
    '<div class="actions">'+cta('restart','secondary','Restart','retry')+cta('leave','secondary','End shift')+'</div>'+
    '<div class="actions">'+cta('mute','bare',db.sound?'Mute':'Unmute',db.sound?'sound':'mute')+cta('full','bare','Fullscreen','fullscreen')+'</div>'+
    '<p class="soft">Grab gold items and return to the green line. When the heartbeat rises, find a green lamp or use your flash. Drift to recharge.</p>',true)
 action('resume',resume)
 action('restart',()=>start(true))
 action('leave',returnHome)
 action('mute',()=>{mute();$('mute').innerHTML=icon(db.sound?'sound':'mute')+(db.sound?'Mute':'Unmute')})
 action('full',fullscreen)
}
function resume(){
 if(scene!=='pause')return
 pausePane=false
 if(panel.open)panel.close()
 resetInput()
 unlock(db.sound)
 ambient(true)
 last=0
 screen('game')
 game.focus({preventScroll:true})
 schedule()
}
action('pause',pause)

function finish(h){
 const won=h[0]===3, gamble=h[0]===2
 ambient(false)
 resetInput()
 const score=h[24],doubled=h[3]===3
 if(gamble)wager=score
 const old=db.records[orderKey()]
 const record=won&&score>(old?.score||0)
 if(won){
    farewell()
    db.best=Math.max(score,db.best)
    db.clears++
    db.bestNight=Math.max(night,db.bestNight)
    db.records[orderKey()]={score:Math.max(old?.score||0,score),time:Math.min(old?.time||Infinity,h[2]),freed:!!old?.freed||doubled}
    const entries=Object.entries(db.records)
    if(entries.length>256)db.records=Object.fromEntries(entries.slice(-256))
    save()
 }
 $('verdict').classList.toggle('fail',!gamble&&!won)
 const name=clerk()
 const seconds=Math.ceil(Math.min(36,Math.max(22,h[1]+6)))
 $('stub').textContent=gamble?'Last offer':won?(doubled?'Two timecards':'One timecard'):'New hire · Mara'
 $('verdict').textContent=gamble?'Leave alone?':won?(doubled?'Both free':'Clocked out'):h[22]===11?'Caught in the dark':'Store closed'
 const challenge=target?(score>target?'Challenge won by '+points(score-target)+'.':score===target?'A tie. One more point beats it.':points(target-score+1)+' to beat the challenge.'):record?'New best for this order.':''
 $('conclusion').textContent=gamble?'Bank your points and leave '+name+' behind. Or bring the golden pineapple back in '+seconds+'s to free '+name+' and double your payout. Only green lamps and checkout stay lit. Fail and lose it all.':
   won?(doubled?'Two timecards punch out. For the first time since 1978, '+name+' steps into the rain. ':'The doors open. Behind you, '+name+' starts another shift. The golden pineapple could set you both free. ')+challenge:
   doubled?'The till takes your payout. Two aprons hang by the door now. One has your name on it.':h[22]===11?'The badge already says MARA. Reach light or flash before the heartbeat stops. Retry the same order.':'The door bolts shut. Your first shift as Clerk starts now. Get every list back to the green line before time runs out.'
 $('bill').innerHTML='<div class="total"><span>'+(gamble?'Payout':won?'Banked':'Lost')+'</span><b>'+points(gamble||won?score:doubled?wager:h[18])+'</b></div>'+
   (gamble?line('If you make it back',points(score*2)):line('Time on the floor',duration(h[2])))+
   line('Best chain · Boosts',h[26]+'×  ·  '+h[25])+
   line('Night '+night+' · Lists cleared',(won||gamble?3:h[3])+' / 3')
 const choices=$('choices')
 screen('result')
 if(gamble){
    choices.innerHTML=cta('bank','primary','Bank points','check')+cta('double','primary risk','Save '+name,'flash')
    action('bank',()=>choose(2));action('double',()=>choose(3))
 }else{
    const next=won&&night<99
    choices.innerHTML=(next?cta('nextNight','primary','Night '+(night+1),'play'):'')+
       cta('again',next?'secondary':'primary',won?'Run again':'Retry <kbd>R</kbd>','retry')+
       (!next?cta('another','secondary','New order','shuffle'):'')+
       '<div class="actions">'+cta('challenge','bare','Challenge a friend','link')+cta('home','bare','Menu')+'</div>'
    if(next)action('nextNight',()=>{night++;syncOrder();start()})
    if(!next)action('another',()=>{selectOrder(randomCode(),'Random order');start()})
    action('again',()=>start(!won))
    action('home',returnHome)
    action('challenge',()=>share(won?score:target))
 }
 choices.querySelector('button').focus({preventScroll:true})
}
function choose(id){
 if(scene!=='result')return
 command=id
 last=0
 screen('game')
 resetInput()
 game.focus({preventScroll:true})
 ambient(true)
 schedule()
}
function fail(error){
 if(failed)return
 failed=true
 cancelAnimationFrame(tickId)
 resetInput()
 ambient(false)
 screen('home')
 menuText()
 const retryGL=game.dataset.renderer==='webgpu'
 openPanel('Couldn’t open the store','<p id="message"></p>'+
   (retryGL?'<p class="soft">You can use WebGL 2 for this shift instead. Your order and best scores will stay here.</p>'+cta('tryGL','primary','Use WebGL 2','play'):'')+
   cta('reload',retryGL?'secondary':'primary','Reload','retry'))
 if(retryGL)action('tryGL',()=>{
    const url=new URL(location.href)
    url.searchParams.set('renderer','webgl')
    url.searchParams.set('order',code)
    url.searchParams.set('night',night)
    location.replace(url)
 })
 $('message').textContent=String(error.message||error).slice(0,240)
 action('reload',()=>location.reload())
}
const progress=(text,x)=>{$('loadline').textContent=text;$('progress').value=x}
let manifest
async function start(quick=false){
 if(scene==='loading')return
 if(failed){location.reload();return}
 pausePane=false
 if(panel.open)panel.close()
 cancelAnimationFrame(tickId)
 resetInput()
 unlock(db.sound)
 cue(0)
 screen('loading')
 progress('Opening the store…',3)
 menuText()
 try{
    if(!engine){
      manifest??=fetch('./store.json').then(r=>r.json())
      initializing??=createEngine(game,db.quality,progress,fail)
      const [instance,store]=await Promise.all([initializing,manifest])
      engine=instance
      stock(store)
    }
    if(failed)return
    while(pendingFrame)await new Promise(r=>requestAnimationFrame(r))
    engine.start(code,night,db)
    command=quick?4:0;last=0
    progress('Your trolley is ready',100)
    wager=0
    newHud(clerk())
    screen('game')
    ambient(true,true)
    game.focus({preventScroll:true})
    schedule()
 }catch(error){fail(error)}
}
action('play',()=>start())
function schedule(){
 if(scene!=='game'||failed||pendingFrame)return
 cancelAnimationFrame(tickId)
 tickId=requestAnimationFrame(tick)
}
async function tick(now){
 if(scene!=='game'||pendingFrame)return
 pendingFrame=true
 try{
    if(!engine.due(now))return
    const delta=last===0?0:Math.max(0,(now-last)/1000)
    last=now
    const input=readInput(Math.min(delta,.12))
    input.command=command
    command=0
    const hud=await engine.frame(now,delta,input)
    if(scene==='game'&&hud){
       display(hud,now)
       if(hud[0]===2||hud[0]===3||hud[0]===4)finish(hud)
    }
 }catch(e){fail(e)}
 finally{
    // A busy GPU may skip a frame. Keep requesting paint until the shift ends.
    pendingFrame=false
    schedule()
 }
}
function controlsForMenu(){
 const parent=panel.open?panel:scene==='result'?$('choices'):$('menu')
 return [...parent.querySelectorAll('button:not(:disabled)')].filter(b=>b.offsetWidth)
}
bindInput({
 driving:()=>scene==='game',paused:()=>scene==='pause',dialog:()=>panel.open,
 retry:()=>{if(scene==='result')$('again')?.click()},
 pause,resume,mute,restart:()=>{if(scene==='game'){ambient(false);start(true)}},
 confirm(){
   if(scene==='loading')return
   const choices=controlsForMenu()
   const button=choices.find(b=>b===document.activeElement)||choices.find(b=>b.classList.contains('primary'))
   if(button)button.click()
   else if(panel.open)closePanel()
 },
 move(dir){
   if(scene==='loading')return
   const choices=controlsForMenu()
   const i=choices.indexOf(document.activeElement)
   choices[(i+dir+choices.length)%choices.length]?.focus()
 },
 back(){
   if(panel.open)closePanel()
   else if(scene==='result'&&!$('bank'))returnHome()
 }
})
addEventListener('pagehide',event=>{
 if(!event.persisted){cancelAnimationFrame(tickId);engine?.close();disposeSound()}
})
menuText()
