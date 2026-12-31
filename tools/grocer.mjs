import {dressStore} from './dressing.mjs'
import {data,extension,refugeLamps} from './layout.mjs'
import {pi,tau,sides,range,rnd,rand,pick,zero,add,mul,sub,unit,cross,pose,point,compose,current,group,at,rod,cyl,quad,ground,face,box,oval,pipe,ring,vert,tri,tint,dim,uvRegion} from './geometry.mjs'
import {iron,brass,trim,black,steel,enamel,halo,sign,suspend,vine,leaves,lit} from './station.mjs'

const ice=tint('#ace6ff',9),warm=tint('#ffc178',8),ivory=tint('#e3d4b1',1),mint=tint('#80a397',1),teal=tint('#274949',1)
const plank=tint('#e8cca6',0,'wood'), plank2=tint('#c8945d',0,'wood'), wood=tint('#ffe9cf',0,'grain'),kraft='#b78d52', cinder=tint('#4e463d',1)
const crate=tint('#dcb585',0,'wood')
const colors=['#ae281a','#152e4a','#ce5521','#257043','#f3bd33','#214a80','#502859','#35834a','#c2dcf2','#ee701b','#f2c543','#de8381','#1d6694','#673521','#673c27','#c02e1e']
const stock=range(16).map(()=>[]),fruit=range(5).map(()=>[]),loaves=[]
const supplies=[[15,13,4,6],[2,0,3,4],[11,12,10,12],[0,2,3,1],[6,4,5,4],[8,10,11,8],[1,2,3,0],[9,14,8,9],[7,5,7,5]]
const price=tint('#faf3e1',4,'s:22')
const colorOf=i=>[enamel,teal,steel,teal,enamel,steel,enamel,mint,teal][i]
function place(id,p,w,h,d,yaw=0,rx=0,rz=0){
 stock[id].push(compose(current(),pose(p,yaw,rx,rz,[w,h,d])))
}
function packageModel(id,detail=false){
 const printed=tint('#fffff9',4,id,1.09),back=tint(colors[id],4),edge=tint('#fff6db',4)
 if([0,1,2,3,11,14].includes(id)){
   const n=detail?24:8
   for(let j=0;j<n;j++){
     const a=(j/n-.25)*tau,b=((j+1)/n-.25)*tau
     const p=(angle,y)=>[Math.sin(angle)*.5,y,Math.cos(angle)*.5]
     const u=(j%(n/2))/(n/2)
     quad(p(a,-.465),p(b,-.465),p(b,.465),p(a,.465),printed,[[u,1],[u+2/n,1],[u+2/n,0],[u,0]])
   }
   const top=id===11?back:steel
   if(detail){
     for(const s of sides)cyl([0,s*.47,0],.521,.069,top,22)
     ring([0,.506,0],.385,.025,dim(top,.7),18)
     oval([0,.517,.16],[.11,.013,.15],top,10,4)
   }else{
     const mid=vert([0,.466,0],[0,1,0],top,[.5,.5])
     for(let j=0;j<=n;j++){
       let a=j*tau/n
       let i=vert([.5*Math.sin(a),.466,.5*Math.cos(a)],[0,1,0],top,[0,0])
       if(j)tri(mid,i-1,i)
     }
   }
 }else{
   box(zero,[1,1,1],[printed,printed,back,dim(back,.77),back,dim(back,.34)],detail?.024:0)
   if(detail)for(let j of sides)at([j*.504,0,0],j*pi/2,()=>{
     face([0,.18,0],.8,.45,printed)
     for(let k=0;k<7;k++)face([0,-.11-k*.039,0],k===6?.51:.80,.017,edge)
   })
   if(id===8||id===9){
     for(let j of sides)quad([-.50,.5,j*.5],[.50,.5,j*.5],[.50,.69,.0],[-.50,.69,.0],j<0?back:edge)
     box([0,.716,0],[1.01,.063,.05],back)
     if(detail)at([.2,.612,.29],0,()=>cyl(zero,.12,.075,back,14),.42)
   }
 }
}
function row(w,y,z,set){
 let x=-w*.5+rand(.03,.09),size=rand(.16,.28),id=pick(set),turn=0
 for(let i=0;i<150;i++){
   if(i%5===0){id=pick(set);size=rand(.146,.218);turn=rnd()<.18?rand(-.16,.16):0}
   const can=id<4||id===14
   const a=can?size:size*1.16, b=can?size*1.29:size*(id===8||id===9?1.21:1.62)
   if(x+a>w*.5-.022)break
   if(rnd()>.084){
     const yy=y+b*.5
     let p=[x+a*.5,yy,z+rand(-.09,.016)]
     place(id,p,a,b,can?a:.16,turn+rand(-.028,.028))
     if(rnd()<.18)place(id,[p[0],yy,z-.26],a,b,can?a:.16)
   }
   x+=a+rand(.008,.031)
 }
}
function tagRow(w,y,z,count=6){
 for(let j=0;j<count;j++){
   const p=-w/2+w*(j+.5)/count
   face([p,y,z],.29,.064,tint('#ffeab4',4,uvRegion('s:22',.125*Math.floor(rnd()*6),.02,.247,.96)))
 }
}
function loavesRow(w,y,z){
 for(let i=0;i<Math.floor(w/.12);i++){
   const x=i*.12-w/2+.068,v=rand(.79,1.33)
   loaves.push(compose(current(),pose([x,y+v*.21,z+rand(-.08,.06)],rand(-.05,.05),rand(-.35,-.13),rand(-.16,.14),[v,v,v])))
 }
}
function rack(len,dept,levels){
 const color=colorOf(dept),h=levels*.46+.16
 box([0,h*.5,-.34],[len,h,.12],dim(color,.53))
 const n=Math.ceil(len/1.6)
 for(let j=0;j<=n;j++){
   const x=j*len/n-len*.5
   box([x,h/2,-.045],[.063,h+.075,.61],dim(color,.83))
   box([x,h/2,.273],[.053,h+.08,.036],trim)
 }
 for(let i=0;i<levels;i++){
   const y=.16+i*.46
   box([0,y,-.012],[len+.034,.07,.594],i===0?color:dim(ivory,.82))
   box([0,y,.29],[len+.052,.083,.038],color)
   row(len-.036,y+.04,.163,supplies[dept])
   tagRow(len,y,.313,Math.ceil(len/.55))
 }
 box([0,h,-.04],[len+.14,.112,.71],color)
 box([0,h-.066,.198],[len-.15,.026,.046],dept===5?ice:ivory)
}
function shelf(x,z,w,d){
 const zone=(z< -9?6:3)+(x< -10?0:x>10?2:1),shop=colorOf(zone)
 box([x,.14,z],[2*w,.28,2*d],dim(shop,.52))
 for(const j of sides){
   at([x+j*(w-.33),0,z],j*pi/2,()=>{
     const width=d-.64
     for(let k of sides)at([k*width/2,0,0],0,()=>rack(width-.03,zone,5))
   })
   at([x,0,z+j*(d-.33)],j===1?0:pi,()=>{
     rack(w*2-.09,zone,5)
     box([0,2.64,0],[w*2+.05,.33,.64],shop)
     face([0,2.655,.328],2.02,.34,tint('#fff5e0',4,'s:'+zone))
     for(let k of sides)box([k*(w-.041),1.35,.246],[.092,2.65,.133],steel)
     if(rnd()<.52)face([rand(-.82,.82),1.36,.367],.49,.45,tint('#fffae8',4,uvRegion('s:23',Math.floor(rnd()*4)/4,0,.25,1)))
   })
 }
 for(let i=0;i<9;i++){
   let l=rand(.37,.84),h=rand(.16,.44)
   at([x+rand(-.44,.44),2.535+h*.5,z+rand(-d+.9,d-.9)],rand(-.07,.07),()=>{
     box(zero,[l,h,.4],tint('#c4a46b',0,'wood',1.17))
     box([0,h/2,0],[.071,.006,.408],dim(ivory,.87))
   })
 }
}
function wallCase(dept,plot){
 const frosty=dept===2||dept===5,bakery=dept===0,finish=bakery?mint:frosty?teal:colorOf(dept)
 const w=3.04
 box([0,2.0,-3.23],[w,4.0,.45],tint('#bda98c',1,'tile'))
 box([0,.43,-1.61],[w,.86,3.2],finish)
 box([0,.12,-.02],[w,.23,.24],black)
 box([0,.73,0],[w,.12,.1],enamel)
 box([0,.89,0],[w,.055,.1],brass)
 box([0,1.678,-1.95],[w,1.62,2.34],bakery?plank:dim(iron,.6))
 if(bakery){
   for(const j of sides){
     box([j*1.48,1.52,-.4],[.064,1.25,.78],plank)
     rod([j*1.433,.93,.035],[j*1.433,2.21,-.33],.033,brass,6)
   }
   for(let i=0;i<3;i++){
     const y=.91+i*.45
     box([0,y,-.27-i*.085],[w,.05,.65],plank)
     if(i===2)loavesRow(w-.06,y+.028,-.32)
     else for(let k=0;k<9;k++){
       const x=k*.317-1.28, z=-.16-i*.095
       if(i===0&&plot%3===0){
         place(13,[x,y+.176,z],.286,.267,.227,rand(-.06,.06))
       }else{
         const r=rand(.119,.152)
         at([x,y+r,z],rand(-.11,.11),()=>{
           oval(zero,[r,r*.88,.209],tint(pick(['#b86523','#c67634','#db863e']),36),10,6)
           for(let j=-1;j<=1;j++)at([0,.075+j*.022,.156-j*.038],0,()=>{
              oval(zero,[.068,.011,.033],tint('#f4cd8a',36),5,3)
           },.51,.28)
         })
       }
     }
     box([0,y+.046,.055-i*.085],[w,.11,.05],plank2)
     tagRow(w,y+.05,.084-i*.085,6)
     box([0,y+.405,-.29-i*.10],[w-.09,.028,.066],warm)
   }
   box([0,2.44,-.78],[w,.25,.93],wood)
   cyl([0,2.19,-.21],.22,.21,brass,10,true,.08)
   oval([0,2.055,-.21],.115,warm)
   halo([0,2.035,-.04],[1.8,1.8],'#ef9036')
 }else{
   at([0,0,-.32],0,()=>rack(w-.04,dept,6))
   if(frosty){
     for(let j=0;j<=3;j++){
       const x=(j-1.5)
       box([x,1.56,.033],[.09,2.87,.13],steel)
       box([x-.04,1.66,.071],[.048,2.5,.10],ice)
       if(j<3){
         box([x+.885,1.35,.138],[.038,.66,.085],steel)
         box([x+.5,2.87,.064],[.97,.067,.097],ice)
         box([x+.5,.32,.055],[.97,.043,.082],steel)
       }
     }
     halo([0,2.82,.17],[w+.5,1.33],'#306997')
   }
 }
 for(let i of sides)box([i*1.48,2,-.75],[.16,3.98,1.68],finish)
 box([0,3.58,-.94],[w+.011,1.09,2.28],finish)
 box([0,3.08,.198],[w+.01,.085,.1],brass)
 box([0,4.15,.076],[w+.01,.135,.32],trim)
 const label=plot%3===1?dept:plot%3===2?(bakery?13:frosty?16:plot%2?15:20):null
 if(label!==null)face([0,3.59,.214],2.89,.695,tint('#fff9f1',27,'s:'+label,1.04))
 else{
   const ad=bakery?'baked':frosty?'polar':plot<8?'orchard':'bell'
   face([0,3.589,.213],.96,.956,tint('#fff3e1',37,ad,1.16))
   for(const d of sides){
     for(let k of [-1,0,1])box([d*.968,3.594+.085*k,.214],[.72-.176*Math.abs(k),.026,.024],brass)
     cyl([d*1.349,3.593,.203],.033,.38,trim,6)
   }
 }
 if(bakery)for(let j=0;j<12;j++){
   const a=j*.2533-1.52,mat=j%2===0?enamel:ivory
   quad([a,2.88,.85],[a+.255,2.88,.85],[a+.255,3.09,.013],[a,3.09,.013],mat)
   face([a+.127,2.79,.85],.254,.181,mat)
   oval([a+.127,2.706,.834],[.126,.07,.02],mat,8,4)
 }
}

function tub(x,y,z,w,d,h,fruitId){
 at([x,y,z],0,()=>{
   box([0,0,0],[w,h*.88,d],dim(crate,.62))
   for(let side of sides){
     for(let j of sides)box([side*(w/2-.028),0,j*d*.5],[.082,h+.038,.082],plank2)
     for(let j=0;j<3;j++){
       box([0,h*(j-1)*.307,side*d*.52],[w,.254*h,.043],j===1?plank2:crate)
       box([w*side*.50,h*(j-1)*.307,0],[.038,h*.254,d],plank)
     }
   }
   const st=fruitId===3?.27:.183
   for(let layer=0;layer<3;layer++){
     const cols=Math.floor((w-.09)/st)-layer,n=Math.floor(d/st)-layer
     for(let a=0;a<cols;a++)for(let b=0;b<n;b++){
       if(layer===2&&rnd()<.32)continue
       let r=st*rand(.49,.603)
       let px=(a-(cols-1)*.5)*st+rand(-.02,.02),pz=(b-(n-1)*.5)*st+rand(-.02,.02)
       const p=point(current(),[px,h*.55+layer*st*.68+rand(-.009,.026),pz])
       fruit[fruitId].push(pose(p,rand(0,tau),rand(-.45,.45),rand(-.4,.4),[r,r*rand(.9,1.17),r]))
     }
   }
 })
}
function produce(){
 group('The produce island')
 box([0,.38,12.95],[6.6,.74,3.82],mint,.099)
 for(const [y,h,m]of [[.092,.18,black],[.26,.094,enamel],[.6,.071,enamel],[.726,.057,brass],[.8,.11,wood]]){
   box([0,y,12.95],[6.7,h,3.96],m,.023)
 }
 for(let k of sides){
   for(let j=0;j<5;j++){
     const x=(j-2)*1.292
     tub(x,1.074,12.95+1.411*k,1.23,.946,.46,k>0?[3,0,0,1,1][j]:[2,1,2,3,1][j])
     at([x,.62,12.95+k*2.04],k>0?0:pi,()=>{
       face([0,0,0],.45,.31,tint('#fdf4ca',4,uvRegion('s:23',.25*(j%4),0,.25,1)))
     })
   }
   box([0,1.08,12.95+.446*k],[6.2,.61,1.1],wood)
   for(let j=0;j<5;j++)tub((j-2)*1.222,1.51,12.95+.46*k,1.17,.846,.36,[2,3,0,0,4][j])
 }
 for(let i=0;i<3;i++){
   const x=(i-1)*1.6
   cyl([x,1.91,12.95],.29,.45,wood,14,true,.393)
   cyl([x,2.141,12.95],.419,.082,brass,14)
   vine([x,2.29,13.28],.97,6)
   for(let k=0;k<39;k++){
     const t=k*tau/39
     leaves.push(pose([x+.33*Math.cos(t),rand(2.05,2.49),12.95+.3*Math.sin(t)],-t+pi/2,rand(.08,.98),2.5,[1.5,1.87,1.6]))
   }
 }
 for(const d of sides){
   rod([d*2.16,1.4,12.95],[d*2.16,2.64,12.95],.027,iron,6)
   cyl([d*2.16,2.38,12.95],.369,.24,iron,12,true,.091)
   oval([d*2.16,2.19,12.95],.10,warm)
   halo([d*2.16,2.16,13.13],[1.46,.95],'#ffaa43')
 }
}
function fruitPiece(type,detail=false){
 const apple=type===0||type===2, cabbage=type===3
 const m=tint((detail?['#ee3928','#ffad2b','#90c940','#8db43c','#b84d30']:['#b52e1d','#ed8b0a','#84a537','#80a44b','#d94822'])[type],35)
 const n=detail?24:9,h=detail?16:6
 // Dimpled apples, round citrus and little lobes along the shoulders.
 const pointAt=(t,e)=>{
   const y=Math.sin(e),r=Math.cos(e)
   const lobe=1+.043*Math.sin(5*t)*y*y+.014*Math.sin(t+.3)
   const a=r*(apple?(1+.185*y)*lobe:type===4?1-.22*y:lobe)
   const b=apple?.99*y-Math.pow(Math.max(y,0),14)*.276+Math.pow(Math.max(-y,0),15)*.227:y*(type===4?1.26:.944)
   return [a*Math.sin(t),b,a*Math.cos(t)]
 }
 for(let i=0;i<=h;i++)for(let j=0;j<=n;j++){
   const e=pi*(i/h-.5),t=tau*j/n
   const p=pointAt(t,e)
   const du=sub(pointAt(t+.004,e),pointAt(t-.004,e)),dv=sub(pointAt(t,e+.004),pointAt(t,e-.004))
   const normal=i===0?[0,-1,0]:i===h?[0,1,0]:unit(cross(du,dv))
   const skin=dim(m,.84+.13*Math.sin(t*3.2+e)+.12*Math.cos(e)+.056*Math.sin(e*11.))
   const k=vert(p,normal,skin,[j/n,1-i/h])
   if(i&&j){
     const a=k-n-2
     if(i>1)tri(a,a+1,k)
     if(i<h)tri(a,k,k-1)
   }
 }
 if(apple||detail){
   const end=apple?[.143,1.18,.031]:[.061,1.01,.018]
   rod([0,.693,0],end,.058,plank,detail?8:4,detail,.035)
   if(apple)at([.055,1,.01],-.48,()=>{
     const a=[0,0,0],b=[.36,.17,.066],c=[.89,.18,.186]
     quad(a,[.24,.165,-.174],c,b,tint('#89b945',12))
     quad(a,b,c,[.369,-.051,.239],tint('#426615',12))
     if(detail)pipe([a,b,c],.012,tint('#a8b599',12),4)
   })
 }
 if(cabbage)for(let i=0;i<8;i++){
   const a=i*.785,r=.97-.21*(i%3)
   at(zero,a,()=>{
     const l=[-.56,.31,r*.968],u=[0,.9+r*.092,r*.76],b=[.56,.28,r*.926],s=[0,-.83,.5]
     quad(s,b,u,l,tint(i%2?'#7aa62a':'#86ad49',12))
     quad([.03,-.77,.52],[.062,.26,1.07],u,[-.068,.32,1.061],tint('#adcd5e',12))
   })
 }
}
function baguette(detail=false){
 // A tapered loaf with a scored crust. Bake the cuts into its curved surface
 // so they meet the ends cleanly and stay visible in the shopping list.
 const slice=(t,y)=>{
   const r=.051*Math.pow(Math.max(.00001,1-Math.pow(y*3.975,4)),.45)
   const x=r*Math.sin(t)
   const shoulder=1+.048*Math.sin(3*t+13.1*y)
   const z=r*Math.cos(t)*shoulder
   return [x-.011*y,.997*y,z+.0051*Math.cos(y*9.9)]
 }
 const steps=detail?26:11,rings=detail?20:10
 for(let j=0;j<steps;j++){
   const u=tau*j/steps,w=u+tau/steps
   for(let k=0;k<rings;k++){
     const y=-.251+.502*k/rings,top=y+.502/rings
     const brown=.79+.181*Math.cos(u)+.051*Math.sin(7.63*u+15*y)
     const mat=dim(tint('#ffac4e',36),brown)
     quad(slice(u,y),slice(w,y),slice(w,top),slice(u,top),mat)
   }
 }
 const count=detail?10:4
 for(let k=-2;k<=2;k++){
   const pick=(a,v)=>{
     const p=slice(a,k*.072+.022*a+v*Math.max(.018,1-a*a))
     return add(p,[.0023*Math.sin(a),0,.0028*Math.cos(a)])
   }
   for(let i=0;i<count;i++){
      const a=-.92+1.84*i/count,b=a+1.84/count
      quad(pick(a,-.012),pick(b,-.012),pick(b,.011),pick(a,.011),tint('#ffe3a6',36))
      if(detail){
        quad(pick(a,.011),pick(b,.011),pick(b,.016),pick(a,.016),tint('#824010',36))
        quad(pick(a,-.016),pick(b,-.016),pick(b,-.012),pick(a,-.012),tint('#a46623',36))
      }
   }
 }
}
function pineapple(){
 const m=tint('#ffae18',16)
 oval(zero,[.22,.31,.219],m,16,10)
 for(let k=0;k<7;k++){
   const y=k*.07-.217
   const r=Math.sqrt(1-y*y/.098)*.209
   for(let j=0;j<10;j++){
     const a=(j+k*.5)*tau/10
     oval([r*Math.cos(a),y,r*Math.sin(a)],[.039,.046,.039],tint('#dfa12e',3),6,4)
   }
 }
 for(let i=0;i<18;i++)at([0,.24,0],i*tau/18,()=>{
   const h=rand(.24,.46)
   quad([-.047,0,0],[.047,0,0],[.005,h,.16],[-.005,h,.16],tint(i%2?'#8dd427':'#499321',16))
 },rand(-.19,.47))
}

function checkout(){
 group('Checkstands')
 for(let i=0;i<8;i++){
   const [x,z]=data.props.filter(b=>b[5]==='till')[i],sg=-Math.sign(x)
   at([x,0,z],0,()=>{
     box([0,.51,0],[2.19,.97,4.46],enamel,.055)
     for(const [y,h,m] of [[.087,.15,cinder],[.8,.069,ivory],[.96,.087,steel]])box([0,y,0],[2.24,h,4.53],m)
     box([0,1.01,-.705],[2.13,.071,2.96],black)
     for(let j=0;j<22;j++)rod([-1,1.034,.83+j*.06],[1,1.034,.83+j*.06],.032,steel,7,false)
     for(let j of sides)box([j*1.035,1.116,0],[.114,.14,4.5],steel,.027)
     box([sg*.5,1.07,.31],[.75,.09,.86],steel,.033)
     box([sg*.5,1.125,.31],[.64,.04,.72],black)
     box([sg*.5,1.149,.31],[.58,.01,.037],tint('#f71d10',10))
     at([-sg*.44,1.13,.31],sg*1.28,()=>{
       box([0,.12,0],[.81,.26,.69],ivory,.043)
       box([0,.34,-.15],[.75,.36,.38],ivory,.054)
       face([0,.402,.053],.50,.12,black)
       for(let b=0;b<6;b++)face([-.16+.06*b,.406,.058],.027,.051,tint('#62cc9f',11))
       for(let j=0;j<4;j++){
         box([0,.28+j*.029,.29-j*.05],[.68,.048,.067],j%2?black:teal)
         for(let k=-4;k<=4;k++)box([k*.069,.308+j*.029,.286-j*.05],[.053,.038,.034],k===4?enamel:ivory)
       }
       pipe([[.29,.52,-.11],[.29,.71,-.06],[.29,.72,.035],[.29,.53,.089]],.044,ivory)
       box([0,.113,.365],[.52,.043,.038],black)
     })
     const pole=sg*.933
     rod([pole,1.06,1.58],[pole,3.25,1.58],.024,steel,8,false)
     const open=Math.abs(x)<5
     box([pole,3.39,1.58],[.44,.49,.44],open?tint('#5cffa1',11):tint('#fc2713',10),.03)
     for(let j of sides)box([pole,3.394+j*.24,1.58],[.51,.056,.51],black)
     box([0,.516,-2.254],[1.929,.57,.024],dim(enamel,.74))
     at([0,.516,-2.273],pi,()=>face(zero,1.66,.424,tint('#fff6dc',27,'s:'+(open?21:18))))
     halo([pole,3.39,1.46],[1.55,1.55],open?'#3cda86':'#de311b',2)
     for(let k=0;k<4;k++){
       const p=[rand(-.8,.8),1.22,rand(-1.91,-.58)]
       place(pick([4,13,3,11,5]),p,.24,.36,.23,rand(-pi,pi))
     }
   })
 }
 group('Ticket barrier and doors')
 for(let k of sides){
   for(let j=0;j<8;j++){
     box([k*(4.38+j*2.213),1.57,29.27],[2.165,3.11,.31],j%2?teal:iron)
     box([k*(4.38+j*2.213),1.82,29.05],[1.92,2.14,.11],tint('#435b5c',1))
   }
   for(let j=0;j<10;j++)box([k*(3.45+j*1.83),.52,28.64],[.071,1.03,.072],steel)
   box([k*12.4,1.04,28.64],[18,.072,.08],steel)
   box([k*1.55,1.91,29.61],[2.98,3.83,.18],black)
   at([k*1.55,2.111,29.442],pi,()=>{
     const plate=uvRegion('night',k>0?0:.51,.0,.49,1)
     face(zero,2.824,2.97,tint('#f6f9ff',38,plate))
     box([0,-.742,.135],[2.947,.16,.22],teal)
     face([0,-.74,.251],.73,.14,tint('#fff4ce',27,'s:10'))
     for(const j of sides)box([j*1.442,.013,.094],[.072,3.08,.119],steel)
   })
   for(let n=0;n<4;n++)box([k*(n*.85+.23),2.19,29.38],[.048,2.82,.056],iron)
   for(let n=0;n<3;n++)box([k*1.52,1.28+n*.766,29.33],[2.86,.064,.112],iron)
   for(let j=0;j<9;j++)ground([k*2.89,.013,22.25+j*.69],.16,.44,tint('#75fed4',11))
 }
 for(let n=0;n<12;n++)ground([-2.75+n*.50,.011,22.22],.25,.24,tint('#67ddae',11))
 box([0,3.888,29.288],[6.28,.42,.43],teal)
 at([0,3.881,29.033],pi,()=>face(zero,1.52,.36,tint('#efffe8',11,'s:10')))
 group('Lane beacon',13)
 for(let j of sides)rod([0,-.2,0],[j*.55,.21,0],.067,tint('#56fbaa',11),7)
}
function mess(){
 group('Paper, grates and skirting')
 // Coupons, torn paper and occasional scanner tape. Bias litter toward the shelves.
 for(let j=0;j<253;j++){
   const x=rand(-19,19),z=rand(-27-extension,25)
   if(Math.abs(x)<3&&rnd()<.7)continue
   const rot=rand(0,tau),p=[x,.005+rnd()*.003,z]
   at(p,rot,()=>{
     let m=rnd()<.62?tint('#d2bd94',4,uvRegion('s:23',pick([0,.25,.5,.75]),0,.25,.99)):tint('#d7c295',4)
     const a=rand(.03,.152),b=a*rand(.51,1.5)
     ground(zero,a,b,m)
     if(j%4===2)quad([-a/2,0,-b/2],[a/2,0,-b/2],[a/2,.038,-b*.77],[-a/2,.024,-b*.828],m)
   })
 }
 for(let z of [8,-8.3,-23.8,-32.6,-46.1])for(let x of [-9.4,9.4]){
   ground([x,.003,z],.65,.52,black)
   for(let j=0;j<11;j++)box([x-.30+.06*j,.006,z],[.024,.012,.53],cinder)
   box([x,.009,z],[.66,.014,.036],steel)
 }
 for(let z of [-25,-12.61,-4.91,2.34,22.5])for(let k of sides){
   let x=k*18.82
   if(data.goods.some(item=>Math.hypot(item.x-x,item.z-z)<1.7))continue
   for(let i=0;i<3;i++){
     const w=rand(.43,.77)
     at([x,.22+.44*i,z+rand(-.04,.13)],rand(-.53,.6),()=>{
       box(zero,[w,.43,.58],tint('#cfab79',0,'wood',1.13))
       box([0,.013,0],[.08,.426,.582],kraft)
       face([-.043,0,.295],.21,.119,price)
     })
   }
 }
}
function prize(){
 group('Night counter')
 at([0,0,-extension],0,backCounter)
}
function backCounter(){
 cyl([0,.49,-24.6],1.26,.97,teal,20)
 for(const y of [.16,.68,.99])cyl([0,y,-24.6],1.282,.083,brass,20)
 cyl([0,1.075,-24.6],1.213,.079,wood,20)
 for(let i=0;i<10;i++){
   let p=[1.15*Math.cos(i*tau/10),1.169,1.15*Math.sin(i*tau/10)-24.6]
   oval(p,.081,tint('#ffb13d',19))
   halo(p,[1.04,1.04],'#db8112',2)
 }
 for(const d of sides){
   box([d*5.29,1.87,-29.62],[7,3.77,.51],dim(teal,.73))
   for(let i=0;i<29;i++) box([d*(1.88+i*.24),1.87,-29.32],[.195,3.77,.067],iron)
   oval([d*3.36,3.74,-29.16],.174,tint('#f11000',10))
   halo([d*3.36,3.74,-28.94],[2.9,2.94],'#be2020',2)
 }
}
// Three additional vault bays form the receiving hall. Bulk freight uses
// instanced steelwork, full-size cases and a few deliberately empty shelves.
function receiving(){
 const racks=data.props.filter(b=>b[5]==='pallet')
 const orange=tint('#bc4823',1),blue=tint('#245266',1)
 const packing=tint('#cfbd92',1,'tile',.73)
 const tape=tint('#a98750',1),wrap=tint('#9ba6ac',2)
 const sodium=tint('#ffa664',8)
 group('Receiving • pallet racking',0,0,racks.map(([x,z])=>pose([x,0,z])))
 for(let d of sides){
   for(let j=-2;j<=2;j++){
     const x=d*1.196,z=j*3.09
     box([x,1.66,z],[.115,3.32,.135],blue)
     box([x,.38,z],[.148,.76,.158],orange)
     box([x,.083,z],[.216,.16,.208],black)
     for(const y of [.93,1.44,1.96,2.4,2.91])
       box([x+d*.06,y,z],[.014,.064,.044],black)
     if(j<2)rod([x,.29,z],[x,3.127,z+3.09],.034,steel,5,false)
   }
   for(let k=0;k<3;k++){
     const y=.23+k*1.035
     box([d*1.19,y,0],[.111,.145,12.61],orange)
     for(let j=-1.5;j<2;j++)face([d*1.21,y,j*3.09],.23,.093,price)
   }
   for(let y of [.23,1.265,2.3,3.245])box([0,y,d*6.216],[2.48,.13,.12],blue)
 }
 for(let y of [.23,1.265,2.3]){
   box([0,y-.015,0],[2.29,.115,12.42],iron)
   for(let j=-2;j<=2;j++)box([0,y+.076,j*2.88],[2.3,.096,.136],wood)
 }
 const loads=[]
 group('Receiving • shelf numbers and straps')
 for(const [x,z,w,d] of racks){
   const id=x< -10?6:x>10?8:7
   for(const side of sides){
     at([x,0,z+d*side],side<0?pi:0,()=>{
       sign(id,0,3.11,0,2.05,.42,blue,false)
       for(let j=-2;j<=2;j++)at([j*.396,.31,.012],0,()=>box(zero,[.178,.408,.042],j%2?black:trim),0,.38)
     })
     for(let j=0;j<4;j++)for(let level=0;level<3;level++){
       const y=.396+1.035*level,cz=z+3.09*(j-1.5)
       if(rnd()<.17){
         for(let n=0;n<5;n++){
           if(rnd()<.29)continue
           place(pick(supplies[id]),[x+side*.864,y+.16,cz+(n-2)*.45],.29,.37,.318,side*pi/2)
         }
         continue
       }
       const cx=x+side*.584
       loads.push(pose([cx,y,cz],side>0?pi:0,0,0,[1,rand(.69,.99),1]))
     }
   }
 }
 group('Receiving • strapped cases',0,0,loads)
 for(let i=-1;i<=1;i++){
   box([0,.029,i*.998],[1.07,.066,.14],plank2)
   for(let j of sides){
     const z=i*.914, y=.282+(j+1)*.204
     box([0,y,z],[1.052,.393,.893],pick([packing,kraft,plank]))
     box([0,y+.198,z],[1.05,.009,.069],tape)
     at([-.529,y,z],-pi/2,()=>face(zero,.425,.166,price))
   }
 }
 for(let j of sides){
   box([j*.54,.44,0],[.025,.046,2.75],wrap)
   box([0,.44,j*1.377],[1.087,.046,.018],wrap)
 }
 // Cold dock shutters close the wall-side collision strip.
 const doors=[]
 for(let d of sides)for(let k=0;k<6;k++)doors.push(pose([19.43*d,0,-29.39-k*4.18],-d*pi/2))
 group('Receiving • loading doors',0,0,doors)
 box([0,1.99,-.125],[4.184,3.98,.25],dim(blue,.65))
 for(let i=0;i<18;i++)box([0,.17+i*.2,.017],[3.822,.043,.052],dim(steel,.44))
 for(const d of sides){
   box([1.95*d,1.83,.064],[.135,3.68,.14],iron)
   box([1.76*d,.41,.088],[.189,.82,.12],orange)
   for(let k=0;k<3;k++)box([1.76*d,.20+k*.23,.16],[.19,.085,.036],black)
   box([.821*d,2.45,.106],[.96,.55,.088],black)
   box([.821*d,2.45,.152],[.845,.428,.037],tint('#a0bdce',6))
 }
 box([0,3.81,.114],[2.14,.17,.417],iron)
 box([0,3.728,.178],[1.93,.061,.361],sodium)
 box([0,.432,.046],[.629,.158,.12],black)
 rod([-.244,.46,.147],[.244,.46,.147],.046,steel,6)
 group('Receiving • dock chains and hazard lines')
 for(let d of sides){
   for(let j=0;j<6;j++){
     const z=-29.39-j*4.18
     if(j%2===0)halo([d*19.09,3.68,z],[2.61,.9],'#a24420')
     at([d*19.18,0,z],-d*pi/2,()=>{
       face([1.29,1.53,.011],.564,.57,tint('#eee6bf',37,j%2?'notice':'badge'))
       pipe([[-1.53,3.61,0],[-1.48,1.14,.138],[-1.34,1.13,.139],[-1.36,3.61,0]],.022,steel)
     })
   }
   for(let j=0;j<23;j++)ground([d*18.52,.012,-27.73-j*1.03],.084,.713,tint('#d49746',4))
   suspend(d<0?6:8,d*15.81,4.72,-29.32,4.52,0,12.5)
   for(let j=0;j<18;j++)at([d*(j*.856+3.39),.013,-27.08],.32*d,()=>ground(zero,.27,.627,j%2?black:trim))
 }
 suspend(7,0,5.27,-29.32,5.14,0,15.2)
}
function emergencyLights(){
 const beacon=tint('#61ffd3',19),rim=tint('#59f9c9',11)
 group('Independent emergency lights',0,0,refugeLamps.map(([x,z])=>pose([x,0,z])))
 const r=data.refuges.radius
 for(let i=0;i<12;i++)ring([0,.018,0],r-.039,.034,rim,5,'y',[(i+.054)*tau/12,(i+.946)*tau/12])
 for(let i=0;i<4;i++)at(zero,i*pi/2,()=>ground([0,.019,r-.214],.121,.27,beacon))
 cyl([0,4.38,0],.421,.29,teal,20,true,.168)
 cyl([0,4.174,0],.371,.139,beacon,20)
 cyl([0,4.095,0],.414,.047,brass,20)
 rod([0,4.47,0],[0,15.4,0],.021,iron,6,false)
 for(let d of sides){
   box([0,3.65,d*.122],[.812,.816,.178],teal,.039)
   box([0,3.65,d*.224],[.128,.531,.037],beacon)
   box([0,3.65,d*.224],[.531,.128,.037],beacon)
 }
 for(const [x,z] of refugeLamps)halo([x,4.12,z],[2.78,2.18],'#2bcd9a',2)
}
function fixtures(){
 group('Overhead glaze and drift motes',2)
 for(const [pos,[w,h],color,type]of lit){
   const m=tint(color,type,[0,0,1,1])
   at(pos,0,()=>{
     face(zero,w,h,m)
     at(zero,pi*.5,()=>face(zero,Math.min(w,h*1.18),h,m))
   })
 }
 for(let i=0;i<1660;i++){
   const p=[rand(-19,19),rand(.25,7),rand(-27-extension,25)],sz=rand(.008,.055)
   at(p,rand(0,pi),()=>face(zero,sz,sz,tint('#ffe2bd',1,[0,0,1,1],rand(.25,1.4))))
 }
 for(let k=0;k<151;k++){
   const x=k<35?rand(12,19.03):k<63?rand(-8.,11.):rand(-19.,19.)
   const h=rand(.42,1.7),y=rand(.09,.53)
   const p=[x,y,k<35?rand(-6,19):k<63?rand(12.8,20.8):rand(-23,19)]
   at(p,rand(0,pi),()=>face(zero,rand(3,8.6),h,tint('#678596',3,[0,0,1,1],rand(.27,.8))))
 }
}
function models(){
 for(const [id,inst] of stock.entries())if(inst.length){
   group('Shelf SKU '+id,0,0,inst)
   packageModel(id)
 }
 for(const [id,inst]of fruit.entries())if(inst.length){
   group('Orchard '+id,0,0,inst)
   fruitPiece(id)
 }
 group('Bread',0,0,loaves);baguette()
 group('Hanging ivy',0,0,leaves)
 const a=tint('#41642a',12),b=tint('#789346',12)
 quad([-.052,.032,0],[0,.048,.018],[0,-.23,.066],[-.098,-.09,.015],a)
 quad([0,.048,.018],[.072,.031,.0],[.089,-.097,.02],[0,-.23,.066],b)
 for(let i=0;i<19;i++){
   const item=data.goods[i]
   group(item.name,10,i)
   if(item.l===15)at(zero,0,()=>baguette(true),0,.23,[1.91,1.71,1.87])
   else if(item.l===18)pineapple()
   else if(item.l>=16)at(zero,0,()=>fruitPiece(item.l-16,true),0,.09,[.236,.236,.236])
   else{
     const type=item.pack
     const size=type==='Can'||type==='Tin'?[.36,.448,.36]:type==='Tub'?[.477,.344,.477]:type==='Pack'?[.516,.278,.29]:type==='Carton'?[.33,.437,.33]:[.43,.54,.214]
     at(zero,0,()=>packageModel(item.l,true),0,0,size)
   }
   group(item.name+' indicator',11,i)
   const gold=tint('#ffdc62',19)
   ring([0,-.398,0],.383,.014,gold,30)
   for(const side of sides){
     rod([0,.47,0],[side*.14,.612,0],.024,gold,6,false)
     rod([0,.47,0],[0,.612,side*.14],.024,gold,6,false)
   }
 }
 for(const [i,[x,z,k]] of data.loose.entries()){
   group('Loose item '+i,12,i)
   if(k===0)at(zero,0,()=>fruitPiece(1,true),0,0,[.103,.103,.103])
   else if(k===1)at(zero,1.57,()=>packageModel(0),0,pi/2,[.177,.247,.177])
   else at(zero,0,()=>packageModel(4),0,pi*.5,[.202,.318,.213])
 }
}
export function buildMerch(){
 for(const [i,b] of data.props.entries()){
   if(b[5]!=='shelf')continue
   group('Racking '+i)
   shelf(...b)
 }
 for(const d of sides){
   for(let k=0;k<3;k++){
     group('Gallery '+d+'/'+k)
     for(let j=0;j<6;j++){
       const z=(k*6+j-8.5)*3.04
       const zone=(z>6.35?0:z< -9.3?6:3)+(d<0?0:2)
       at([d*19.65,0,z],-d*pi/2,()=>wallCase(zone,k*6+j))
     }
   }
 }
 produce()
 checkout()
 prize()
 mess()
 dressStore()
 receiving()
 emergencyLights()
 models()
 fixtures()
}
