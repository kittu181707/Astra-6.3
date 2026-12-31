const key=new Set()
const canvas=document.getElementById('world')
const pad=document.getElementById('pad')
const brake=document.getElementById('brake')
const stick=pad.firstElementChild
const coarse=matchMedia('(pointer:coarse),(max-width:600px)')
let mode='keys',take=false,flash=false,mouseDown=false,finger=null,look=null,turn=0,drive=0,pan=0,lift=0,right=false
let a, buttons=[], gamepad=null
const movement=['KeyA','KeyD','KeyW','KeyS','ArrowUp','ArrowRight','ArrowLeft','ArrowDown','ShiftLeft','ShiftRight','KeyF','KeyE','Space']
export function inputKind(){return mode==='pad'?'pad':coarse.matches||mode==='touch'?'touch':'keys'}
export function resetInput(){
 key.clear()
 take=flash=mouseDown=right=false
 pan=turn=drive=lift=0
 finger=look=null
 stick.style.transform=''
 brake.classList.remove('hold')
}
const trigger=(e,what)=>{
 if(!a.driving())return
 e.preventDefault()
 mode='touch'
 if(what==='flash')flash=true
 if(what==='grab')take=true
}
function movePad(e){
 if(e.pointerId!==finger)return
 const rect=pad.getBoundingClientRect()
 const dx=(e.clientX-rect.x-rect.width*.5)/(rect.width*.35)
 const dy=(e.clientY-rect.y-rect.height*.5)/(rect.height*.35)
 const r=Math.max(1,Math.hypot(dx,dy))
 stick.style.transform='translate('+(dx/r*rect.width*.275)+'px,'+(dy/r*rect.height*.275)+'px)'
 turn=Math.abs(dx)<.18?0:Math.max(-1,Math.min(1,dx))
 drive=Math.abs(dy)<.13?0:Math.max(-1,Math.min(1,-dy*1.36))
}
function up(e){
 if(e.pointerType==='mouse'){
    if(e.button===2)right=false
    if(e.button===0)mouseDown=false
 }
 if(e.pointerId===finger){finger=null;turn=0;drive=0;stick.style.transform=''}
 if(e.pointerId===look?.id)look=null
 if(e.target===brake || e.pointerId===Number(brake.dataset.pointer)){
    brake.classList.remove('hold')
    delete brake.dataset.pointer
 }
}
export function bindInput(actions){
 a=actions
 window.addEventListener('keydown',e=>{
   const k=e.code
   if(e.altKey||e.metaKey||e.ctrlKey||e.target.matches('input,select,textarea'))return
   mode='keys'
   if(k==='KeyP'||k==='Escape'){
      if(!e.repeat&&a.driving()){e.preventDefault();a.pause()}
      else if(k==='KeyP'&&!e.repeat&&a.paused()){e.preventDefault();a.resume()}
      return
   }
   if(!a.driving()){
     if(k==='KeyR'&&!e.repeat&&!a.dialog())a.retry()
     if(k==='Enter'&&!e.repeat&&!e.target.matches('button')&&!a.dialog()){e.preventDefault();a.confirm()}
     return
   }
   if(movement.includes(k)){e.preventDefault();key.add(k)}
   if(!e.repeat){
     if(k==='KeyE'||k==='Space')take=true
     if(k==='KeyF')flash=true
     if(k==='KeyR')a.restart()
     if(k==='KeyM')a.mute()
   }
 })
 window.addEventListener('keyup',e=>key.delete(e.code))
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 canvas.addEventListener('pointerdown',e=>{
   if(!a.driving())return
   canvas.setPointerCapture(e.pointerId)
   if(e.pointerType==='mouse'){
      mode='keys'
      if(e.button===0){take=true;mouseDown=true}
      if(e.button===2)right=true
   }else{
      mode='touch'
      look={id:e.pointerId,x:e.clientX,y:e.clientY}
   }
 })
 canvas.addEventListener('pointermove',e=>{
   if(!a.driving())return
   if(e.pointerType==='mouse'){
      if(!e.movementX&&!e.movementY)return
      const scale=mouseDown?.0066:.004
      pan+=Math.max(-.49,Math.min(.49,e.movementX*scale))
      lift+=Math.max(-.4,Math.min(.4,e.movementY*.004))
   }else if(e.pointerId===look?.id){
      pan-=(e.clientX-look.x)*.008
      lift-=(e.clientY-look.y)*.007
      look.x=e.clientX;look.y=e.clientY
   }
 })
 window.addEventListener('pointerup',up)
 window.addEventListener('pointercancel',up)
 window.addEventListener('blur',()=>{resetInput();if(a.driving())a.pause()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&a.driving())a.pause()})
 document.getElementById('grab').addEventListener('pointerdown',e=>trigger(e,'grab'))
 document.getElementById('zap').addEventListener('pointerdown',e=>trigger(e,'flash'))
 brake.addEventListener('pointerdown',e=>{
    if(!a.driving())return
    e.preventDefault()
    brake.setPointerCapture(e.pointerId)
    brake.dataset.pointer=e.pointerId
    brake.classList.add('hold')
 })
 pad.addEventListener('pointerdown',e=>{
    if(!a.driving())return
    mode='touch';e.preventDefault()
    pad.setPointerCapture(e.pointerId)
    finger=e.pointerId
    movePad(e)
 })
 pad.addEventListener('pointermove',movePad)
 if(navigator.getGamepads){
   function poll(){
     requestAnimationFrame(poll)
     if(document.hidden)return
     try{gamepad=Array.from(navigator.getGamepads()).find(g=>g?.connected)}catch{gamepad=null}
     if(!gamepad){buttons=[];return}
     const now=gamepad.buttons.map(b=>b.pressed)
     const pressed=i=>now[i]&&!buttons[i]
     if(now.some(Boolean)||Math.abs(gamepad.axes[0])>.25)mode='pad'
     if(pressed(9)){
        if(a.driving())a.pause()
        else if(a.paused())a.resume()
        else a.confirm()
     }else if(a.driving()){
        if(pressed(0))take=true
        if(pressed(2))flash=true
        if(pressed(3))a.restart()
     }else{
        if(pressed(0))a.confirm()
        if(pressed(1))a.back()
        if(pressed(12)||pressed(14))a.move(-1)
        if(pressed(13)||pressed(15))a.move(1)
     }
     buttons=now
   }
   requestAnimationFrame(poll)
 }
}
const axis=value=>Math.abs(value||0)<.17?0:Math.sign(value)*Math.min(1,(Math.abs(value)-.17)/.83)
const held=(a,b)=>Number(key.has(a)||key.has(b))
const clamp=x=>Math.max(-1,Math.min(1,x))
export function readInput(dt){
 let padBrake=false,p=0,w=0
 if(gamepad&&mode==='pad'){
   const b=gamepad.buttons
   p=(b[7]?.value||0)-(b[6]?.value||0)-axis(gamepad.axes[1])
   w=axis(gamepad.axes[0])
   pan+=axis(gamepad.axes[2])*dt*3.6
   lift+=axis(gamepad.axes[3])*dt*2.1
   padBrake=!!(b[1]?.pressed||b[5]?.pressed)
 }
 const controls={
   drive:clamp(drive+p+held('KeyW','ArrowUp')-held('KeyS','ArrowDown')),
   turn:clamp(turn+w+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')),
   brake:!!held('ShiftLeft','ShiftRight')||right||padBrake||brake.classList.contains('hold'),
   take,flash,pan,lift,command:0
 }
 take=flash=false
 pan=lift=0
 return controls
}
