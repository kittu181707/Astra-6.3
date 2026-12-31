import {inputKind} from './input-host.js'
import {cue,soundState,audioLayout,announcement} from './soundscape.js'

const $=id=>document.getElementById(id)
export const points=n=>Math.floor(n).toLocaleString('en-US')+' pts'
export const duration=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'.'+String(Math.floor(t*10)%10)
const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#ic-'+id+'"/></svg>'
const set=(id,t)=>{const el=$(id);if(el.textContent!==t)el.textContent=t}
const markup=(id,s)=>{const el=$(id);if(el.dataset.value!==s){el.innerHTML=s;el.dataset.value=s}}
const meter=(id,x)=>$(id).style.transform='scaleX('+Math.max(0,Math.min(1,x))+')'
const map=$('map').getContext('2d')
const yawAngle=(dx,dz)=>Math.atan2(dx,-dz)
let goods,zones,props,refuges,floor,lastEvent=0,lastCount=0,lastOrder='',lastMap=-100,fade=0,caption='',red=false
const colors=['#f77852','#a8cf76','#80dfeb','#eabc70','#fedb68','#81c4cd','#dc9b82','#df9de6','#87e9aa']
export function stock(store){
 ;({goods,zones,props,refuges,floor}=store)
 audioLayout(store)
}
let whispers=[]
export function newHud(clerk){
 // The till prints one fragment at a time. Keep the note in place even if a
 // grab or an intercom message interrupts another announcement.
 whispers=['Mara, I was a shopper too. — '+clerk,'I’ve worked here since 1978.','Scan the gold fruit to free me.','Please, Mara. The green lane.']
 lastCount=lastEvent=fade=0
 lastOrder=caption=''
 lastMap=-100
 red=false
 set('notice','')
 set('count','')
 $('danger').hidden=true
}
function product(id,done){
 let i=goods[id]
 const art='style="background-position:'+(id%5)*25+'% '+Math.floor(id/5)*100/3+'%"'
 const image=done?icon('check'):''
 const z=zones[i.dept]
 return '<li class="'+(done?'done':'')+'"><div class="product" aria-hidden="true" '+art+'>'+image+'</div><div><b>'+i.name+'</b><small>'+(id===18?'Back of the store':z.code+' · '+(i.z< -27?'Receiving':z.name))+'</small><small class="clue">'+i.color+' · '+i.pack+'</small></div></li>'
}
function receipt(h,items,complete){
 const key=h[3]+' '+items.map(i=>i+'-'+h[36+i]).join('|')
 if(lastOrder===key)return
 lastOrder=key
 const bagged=items.filter(i=>h[36+i])
 set('slip',h[3]===3?'FINAL BET':'LIST 0'+(h[3]+1)+' / 03')
 set('tally',bagged.length+' / '+items.length)
 $('list').innerHTML=items.map(i=>product(i,h[36+i])).join('')
 $('paid').hidden=!complete
 set('imprint',whispers[h[3]])
 $('imprint').hidden=complete
}
// North-up plan. The white chevron is the steering direction and the little
// cone follows the camera so panning cannot change movement.
function drawMap(h,targets){
 const north=floor.north+2.05,south=floor.south-2.4
 const k=355/(south-north),g=map,x=176,z=20-north*k
 const X=u=>x+u*k,Z=v=>z+v*k
 g.clearRect(0,0,352,395)
 g.save()
 g.lineCap='round'
 const rectangle=(x1,z1,x2,z2,c)=>{
   g.fillStyle=c
   g.fillRect(X(x1),Z(z1),k*(x2-x1),k*(z2-z1))
 }
 rectangle(-20,north,20,south,'#4a6364')
 for(let i=0;i<9;i++){
   const d=i%3,m=Math.floor(i/3),a=[-20,-10,10,20],b=[20.35,6.35,-9.3,north]
   rectangle(a[d],b[m+1],a[d+1],b[m],h[55+i]?'#482327':colors[i]+'24')
   if(h[55+i]){
     g.strokeStyle='#ff9b8244';g.lineWidth=1.62;g.beginPath()
     for(let j=b[m+1];j<b[m]-2;j+=1.89){g.moveTo(X(a[d]),Z(j));g.lineTo(X(a[d+1]),Z(j+1.7))}
     g.stroke()
   }
 }
 for(const [u,v,w,d,,kind]of props){
   if(kind==='wall'||kind==='rail')continue
   rectangle(u-w,v-d,u+w,v+d,'#0c2022')
   g.strokeStyle='#9faf9c7a';g.lineWidth=1.5;g.strokeRect(X(u-w),Z(v-d),2*w*k,2*d*k)
 }
 g.textBaseline='middle'
 g.textAlign='center'
 g.font='600 19px Mono,monospace'
 for(let i=0;i<zones.length;i++){
   const zone=zones[i],xanchor=i%3===0?50:i%3===1?176:302
   g.fillStyle=h[55+i]?'#eb9487':colors[i]
   g.fillText(zone.code,xanchor,Z(zone.z))
 }
 rectangle(-3.05,22.2,3.05,25.34,'#95f3bc')
 g.fillStyle='#16281f';g.font='800 15px Barlow,sans-serif';g.fillText('IN',176,Z(23.83))
 let gx=X(h[4]),gz=Z(h[5])
 g.beginPath();g.moveTo(gx,gz)
 g.arc(gx,gz,46,h[7]-Math.PI/2-.62,h[7]-Math.PI/2+.62)
 g.closePath();g.fillStyle='#f4efc841';g.fill()
 g.font='600 20px Mono,monospace';g.fillStyle='#f5ecd2';g.fillText('N',325,18)
 const marker=(u,v,r,c,border='#1b1e19')=>{
   g.beginPath();g.arc(X(u),Z(v),r,0,2*Math.PI)
   g.fillStyle=c;g.fill();g.strokeStyle=border;g.lineWidth=3;g.stroke()
 }
 for(const v of refuges.rows)for(const u of [-refuges.x,refuges.x]){
   const r=k*refuges.radius
   if(h[64]>.09||h[66])marker(u,v,r+4,'#60ffba38','#6afdb366')
   marker(u,v,r,'#0e5344','#78ffca')
   g.fillStyle='#baffe4'
   g.fillRect(X(u)-5.1,Z(v)-1.6,10.2,3.2)
   g.fillRect(X(u)-1.6,Z(v)-5.1,3.2,10.2)
 }
 for(const i of targets){
   const p=goods[i]
   if(i===h[17])marker(p.x,p.z,14+Math.sin(5*h[2])*2,'#fcae3530','#ffd968')
   marker(p.x,p.z,7.3,'#ffda50')
 }
 if(!targets.length)marker(0,23.12,10.35,'#5df69e','#f1ffdb')
 if(h[66]===1){
   marker(h[12],h[13],10.62,h[14]>0?'#33c2d1':'#ff3e29')
   g.fillStyle='white'
   for(let side of [-1,1])g.fillRect(X(h[12])+side*3-1,Z(h[13])-3,2.5,5)
 }
 g.translate(gx,gz);g.rotate(h[6])
 g.beginPath();g.moveTo(0,-14);g.lineTo(9,10);g.lineTo(0,6);g.lineTo(-9,10);g.closePath()
 g.fillStyle='#fffde5';g.fill();g.lineWidth=3.7;g.strokeStyle='#091b20';g.stroke()
 g.restore()
}
function callout(h){
 const m=h[22],d=h[23]
 red=[1,2,7,11,12].includes(m)
 const line={
  1:'Move closer to a product',
  2:'Not on your list',
  4:'List '+(d+1)+' printed · +8s',
  7:'Watch the shelves',
  8:'',
  9:'Boost',
  10:'Go!',
  13:'Flash protection · 4s',
  14:'Blackout · Green lamps still work',
  15:'Return to the green lane'
 }
 if(m===3){
   const name=d===18?'Golden pineapple':goods[d].name
   caption=d===18?'Golden pineapple · Get out!':name+'  +'+(h[19]*150+(h[8]>7?75:0))
 }else caption=line[m]||''
 fade=h[2]+(m===10?.81:1.58)
 cue(m,h)
}
function directions(h){
 const lane=h[17]===19
 const item=lane?{name:'Checkout',x:0,z:23.4}:goods[h[17]]
 if(!item)return
 const dx=item.x-h[4],dz=item.z-h[5]
 const angle=yawAngle(dx,dz)-h[7]
 const range=Math.hypot(dx,dz)
 $('waypoint').classList.toggle('lane',lane)
 $('arrow').style.transform='rotate('+(angle-Math.PI/2)+'rad)'
 set('range',Math.ceil(range)+' m')
 set('way-name',lane?'Checkout':item.name)
 let key=inputKind()==='touch'?'Tap':inputKind()==='pad'?'A':'E'
 const near=h[16]
 if(near<19&&!lane){
   const onList=h.subarray(32,32+h[30]).includes(near)
   markup('prompt',onList?'<kbd>'+key+'</kbd> Grab '+goods[near].name:'<span class="extra">'+goods[near].name+' · Off list</span>')
 }
 else if(lane&&range<7.2)markup('prompt','Cross the green line')
 else markup('prompt','')
}
function guide(h,complete,threat){
 const t=h[2],kind=inputKind(),mobile=kind==='touch',pad=kind==='pad'
 const grab=mobile?'Tap the hand':pad?'Press A':'Press E or click'
 const move=mobile?'Push the stick to drive':pad?'RT to drive · Left stick to steer':'WASD / arrows to drive'
 const slide=mobile?'the skid button':pad?'B':'Shift or right click'
 const lamp=mobile?'Tap the bolt':pad?'Press X':'Press F'
 if(h[0]===0||t<1.8)return move+' · '+grab.toLowerCase()+' to grab'
 if(h[67])return 'Safe under the green light'
 if(h[64]>.09||threat){
    if(h[9]>.99)return lamp+' to flash · Green crosses mark safety'
    return 'Get under a green cross or reach a lit aisle'
 }
 if(complete)return 'Follow the arrow to the green checkout lane'
 if(h[3]===3)return 'Grab the pineapple at the far end · Get back alive'
 if(h[11]>.23)return 'Release to boost!'
 if(t<13&&h[18]===0)return 'Gold dots mark the items on your list'
 if(h[25]===0&&t<47)return 'Hold '+slide+' to drift · Release to boost'
 if(h[28])return 'Dark aisle · Keep moving'
 if(h[0]===1&&h[1]<17)return 'Time is running out'
 return ''
}
export function display(h,now){
 let order=Array.from(h.subarray(32,32+h[30]))
 let targets=order.filter(i=>!h[36+i])
 let complete=targets.length===0
 receipt(h,order,complete)
 const warning=h[64]>.09&&h[65]>0
 const remaining=Math.max(0,h[65]-h[64])
 const distance=h[66]===1?Math.hypot(h[12]-h[4],h[13]-h[5]):0
 const threat=h[66]===1?Math.max(.1,distance):0
 let t=h[0]===0?154-Math.min(8,h[31]-1)*8:Math.ceil(h[1])
 set('time',String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'))
 $('clock').classList.toggle('low',t<=20)
 set('night','NIGHT '+String(h[31]).padStart(2,'0'))
 set('subtotal',points(h[3]===3?2*h[24]:h[18]))
 set('chain',h[3]===3?'AT RISK':h[19]>1?h[19]+'×  ·  '+Math.ceil(h[20])+'s':'')
 const count=h[0]===0?Math.min(3,Math.ceil(h[1])):0
 if(count>0&&count!==lastCount)cue(16)
 lastCount=count
 set('count',count?String(count):'')
 if(h[21]!==lastEvent){callout(h);lastEvent=h[21]}
 const notice=h[2]<fade?caption:''
 const speaker=notice?'':(announcement()||(h[0]===0?'Stay in the light.':''))
 set('notice',notice||speaker)
 $('notice').classList.toggle('broadcast',!!speaker)
 $('notice').classList.toggle('bad',red&&!speaker)
 directions(h)
 const id=(h[5]>6.35?0:h[5]<-9.3?6:3)+(h[4]<-10?0:h[4]>10?2:1)
 set('sector',h[67]?'Safe light':h[5]>=20.35?'Checkout':h[5]<-27?'Receiving':zones[id].name)
 set('rate',Math.round(h[8]*3.6).toString())
 set('drift-hint',h[10]>.01?'Boost':h[11]>.23?'Release to boost':inputKind()==='pad'?'B · Drift':'Shift · Drift')
 meter('boost',h[10]>0?h[10]/.78:h[11])
 meter('battery',h[9])
 set('flash-hint',h[9]>.999?inputKind()==='pad'?'X':inputKind()==='touch'?'Ready':'F':Math.ceil((1-h[9])/.083)+'s')
 const danger=$('danger')
 danger.hidden=!(threat||warning)
 danger.classList.toggle('rising',warning)
 if(warning){
    // Show the same escape window for muted players without locating the Clerk.
    danger.style.setProperty('--remaining',remaining/h[65])
    set('warning',remaining>.16?'Reach light · '+(Math.ceil(remaining*10)/10).toFixed(1)+'s':'Reach light now')
 }else if(threat){
    const bearing=yawAngle(h[12]-h[4],h[13]-h[5])-h[7]
    const angle=Math.atan2(Math.sin(bearing),Math.cos(bearing))
    const side=Math.abs(angle)>2.35?'behind':Math.abs(angle)<.78?'ahead':angle<0?'left':'right'
    $('bearing').style.transform='rotate('+(angle-Math.PI/2)+'rad)'
    set('warning','Clerk '+side+' · '+Math.ceil(threat)+' m')
    $('edge').style.setProperty('--ex',Math.round(50+50*Math.sin(bearing))+'%')
    $('edge').style.setProperty('--ey',Math.round(50-50*Math.cos(bearing))+'%')
 }
 $('edge').classList.toggle('hunt',!!threat)
 $('plan').classList.toggle('blackout',h[28]>0)
 $('zap').disabled=h[9]<.999
 $('edge').style.opacity=Math.min(1,(threat?Math.max(.3,1-distance/11):warning?.44*h[64]/h[65]:0)+h[15]*2)
 set('tips',guide(h,complete,threat))
 if(now-lastMap>=40){drawMap(h,targets);lastMap=now}
 soundState(h,threat)
}
