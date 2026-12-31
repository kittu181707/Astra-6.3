import {data} from './layout.mjs'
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
function wallCase(dept){
 const frosty=dept===2||dept===5,bakery=dept===0,finish=bakery?mint:frosty?teal:colorOf(dept)
 const w=3.04
 box([0,2.0,-3.23],[w,4.0,.45],tint('#bda98c',1,'tile'))
 box([0,.43,-1.61],[w,.86,3.2],finish)
 box([0,.12,-.02],[w,.23,.24],black)
 box([0,.73,0],[w,.12,.1],enamel)
 box([0,.89,0],[w,.055,.1],brass)
 box([0,1.51,-1.41],[w,1.28,2.65],dim(iron,.55))
 if(bakery){
   for(const j of sides){
     box([j*1.48,1.52,-.4],[.064,1.25,.78],plank)
     rod([j*1.433,.93,.035],[j*1.433,2.21,-.33],.033,brass,6)
   }
   for(let i=0;i<3;i++){
     const y=.91+i*.45
     box([0,y,-.27-i*.085],[w,.05,.65],plank)
     if(i===2)loavesRow(w-.06,y+.028,-.40)
     else for(let k=0;k<9;k++)oval([k*.317-1.28,y+.145,-.25-i*.065],[.176,.12,.23],tint(pick(['#a5541a','#bd6922','#df9049']),4),8,5)
     box([0,y+.046,.055-i*.085],[w,.11,.05],plank2)
     tagRow(w,y+.05,.084-i*.085,6)
     box([0,y+.409,-.22-i*.10],[w-.09,.034,.052],warm)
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
 face([0,3.59,.214],2.97,.73,tint('#fff9f1',4,'s:'+dept,1.13))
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
 const m=tint((detail?['#ea2927','#f69a18','#78ad37','#8db43c','#b84d30']:['#af1a16','#ee7806','#698838','#7b9c44','#d64520'])[type],1)
 oval(zero,[1,type===0?.926:type===4?1.24:1,1],m,detail?20:7,detail?12:4)
 if(type===0||type===2||detail){
    rod([0,.69,0],[.13,1.22,.04],.053,wood,4,false)
    quad([0,.97,0],[.26,1,.24],[.7,1.31,.39],[.48,1.32,.18],tint('#4a721b',12))
 }
}
function baguette(){
 oval(zero,[.049,.251,.053],tint('#cf853c',4),9,6)
 for(let i=-2;i<=2;i++){
   const y=i*.07,z=.048-i*i*.0019
   quad([-.027,y-.01,z],[.027,y+.012,z],[.027,y+.017,z+.003],[-.027,y+.001,z+.003],'#f5c677')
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
     if(open)sign(21,pole,2.703,1.58,1.96,.48)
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
   box([k*1.55,2.2,29.46],[2.81,2.82,.053],tint('#9acbfb',21,'plaster',1.25))
   for(let n=0;n<4;n++)box([k*(n*.85+.23),2.19,29.38],[.048,2.82,.056],iron)
   for(let n=0;n<3;n++)box([k*1.52,1.28+n*.766,29.33],[2.86,.064,.112],iron)
   for(let j=0;j<9;j++)ground([k*2.89,.013,22.25+j*.69],.16,.44,tint('#fcf5ab',11))
 }
 for(let n=0;n<12;n++)ground([-2.75+n*.50,.011,22.22],.25,.24,tint('#d6efa4',11))
 sign(10,0,4.47,29.04,4.88,1.18,teal)
 group('Lane beacon',13)
 for(let j of sides)rod([0,-.2,0],[j*.55,.21,0],.067,tint('#56fbaa',11),7)
}
function mess(){
 group('Paper, grates and skirting')
 // Coupons, torn paper and occasional scanner tape. Bias litter toward the shelves.
 for(let j=0;j<192;j++){
   const x=rand(-19,19),z=rand(-27,25)
   if(Math.abs(x)<3&&rnd()<.7)continue
   const rot=rand(0,tau),p=[x,.005+rnd()*.003,z]
   at(p,rot,()=>{
     let m=rnd()<.62?tint('#d2bd94',4,uvRegion('s:23',pick([0,.25,.5,.75]),0,.25,.99)):tint('#d7c295',4)
     const a=rand(.03,.152),b=a*rand(.51,1.5)
     ground(zero,a,b,m)
     if(j%4===2)quad([-a/2,0,-b/2],[a/2,0,-b/2],[a/2,.038,-b*.77],[-a/2,.024,-b*.828],m)
   })
 }
 for(let z of [8,-8.3,-23.8])for(let x of [-9.4,9.4]){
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
   const p=[rand(-19,19),rand(.25,7),rand(-27,25)],sz=rand(.008,.055)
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
   if(item.l===15)at(zero,0,baguette,0,.23,[1.91,1.71,1.87])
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
 for(let i=0;i<8;i++){
   group('Racking '+i)
   shelf(...data.props[i])
 }
 for(const d of sides){
   for(let k=0;k<3;k++){
     group('Gallery '+d+'/'+k)
     for(let j=0;j<6;j++){
       const z=(k*6+j-8.5)*3.04
       const zone=(z>6.35?0:z< -9.3?6:3)+(d<0?0:2)
       at([d*19.65,0,z],-d*pi/2,()=>wallCase(zone))
     }
   }
 }
 produce()
 checkout()
 prize()
 mess()
 models()
 fixtures()
}
