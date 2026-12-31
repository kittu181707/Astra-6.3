import {tubes,active} from './irradiance.mjs'
import {data,boards,slant,terminal,bays,depth,extension} from './layout.mjs'
import {pi,tau,sides,range,rnd,rand,pick,zero,add,mul,sub,unit,cross,pose,point,compose,current,group,at,rod,cyl,quad,ground,face,box,oval,pipe,ring,vert,tri,tint,dim,uvRegion} from './geometry.mjs'

export const steel=tint('#bdc8d0',2), brass=tint('#d49645',3), iron=tint('#293e40',1), trim=tint('#c7b58e',1), black=tint('#171d1c',1), enamel=tint('#a52e22',1)
const stone=tint('#d8ccae',5,'plaster',1.19), terra=tint('#e2dece',1,'tile',1.14), green=tint('#285659',1), navy=tint('#133139',1)
const warm=tint('#ffda9b',8), white=tint('#fff7d7',9), blue=tint('#b9eaff',9), glass=tint('#accfe0',6,'plaster',1.12)
export const lit=[], leaves=[]
export const halo=(p,size,color,mode=0)=>lit.push([point(current(),p),size,color,mode])
export function sign(i,x,y,z,w,h,back=iron,both=true){
 const gold=i===2||i===5?steel:brass
 box([x,y,z],[w+.16,h+.14,.14],back,.03)
 for(const side of sides){
   box([x,y+side*(h+.04)/2,z],[w+.075,.041,.18],gold)
   box([x+side*(w+.04)/2,y,z],[.041,h+.04,.18],gold)
 }
 const paper=tint('#fff9ed',i===10||i===21?11:27,'s:'+i,i===10?.78:1.12)
 face([x,y,z+.08],w,h,paper)
 if(both)at([x,y,z-.08],pi,()=>face(zero,w,h,paper))
}
export function suspend(i,x,y,z,w,yaw=0,roof=10){
 at([x,y,z],yaw,()=>{
   const h=w*.21875
   sign(i,0,0,0,w,h,black)
   const skew=slant(i)
   for(const side of sides){
     const px=side*w*.38
     rod([px,h*.5,0],[px+(roof-y)*Math.tan(skew),roof-y,0],.014,iron,6,false)
     cyl([px,h*.5+.12,0],.055,.14,brass,7)
   }
   box([0,h*.5+.128,.17],[w*.88,.074,.28],iron)
   box([0,h*.5+.082,.2],[w*.83,.029,.16],i===2||i===5?blue:white)
   if(i<9){
     at(terminal(i,w),0,()=>{
       box([0,0,-.057],[.269,.194,.142],iron,.017)
       box([0,0,.015],[.217,.123,.02],brass,.009)
       for(const j of sides){
         box([.071*j,.0,.032],[.037,.087,.035],black,.004)
         cyl([.071*j,.0,.05],.018,.078,trim,7,false)
       }
       face([0,0,.032],.069,.061,tint('#ffcc70',8))
     })
   }
   halo([0,h*.58,.24],[w*1.05,.75],i===2?'#346189':'#78512b')
 },0,slant(i))
}
function windowGrid(w=7.5){
 const r=2.99,bottom=3.75,y=8.7
 box([0,1.92,-.13],[w,3.84,.26],terra)
 box([0,12.15,-.36],[w,2,.34],stone)
 for(const j of sides){
   box([j*(r+w/2)/2,7.6,-.15],[w/2-r,7.8,.32],stone)
 }
 face([0,(bottom+y)/2,-.1],r*2,y-bottom,glass)
 for(let i=0;i<28;i++){
   let a=i*pi/28,b=a+pi/28
   const pos=(t,d,z)=>[Math.cos(t)*d,y+Math.sin(t)*d,z]
   const x1=r*Math.cos(a),x2=r*Math.cos(b)
   quad(pos(a,r,-.10),pos(b,r,-.10),[x2,y,-.10],[x1,y,-.10],glass,[[x1/6+.5,1-Math.sin(a)],[x2/6+.5,1-Math.sin(b)],[x2/6+.5,1],[x1/6+.5,1]])
   quad(pos(b,r,-.18),pos(a,r,-.18),[x1,y+r+.5,-.18],[x2,y+r+.5,-.18],stone)
   rod(pos(a,r,.045),pos(b,r,.045),.14,iron,7,false)
   rod(pos(a,r+.21,.06),pos(b,r+.21,.06),.125,trim,7,false)
   if(i%4===0)rod(pos(a,.46,.02),pos(a,r,.02),.035,iron,5,false)
 }
 ring([0,y,.06],1.46,.052,black,24,'z',[0,pi])
 ring([0,y,.08],.45,.055,black,14,'z',[0,pi])
 for(let i=-3;i<=3;i++)box([i,(bottom+y)/2,.07],[i%3? .058:.122,y-bottom,.102],iron)
 for(let j=0;j<=4;j++)box([0,bottom+(y-bottom)*j/4,.071],[r*2,j===4?.15:.061,.12],iron)
 box([0,3.72,.104],[6.8,.19,.38],trim)
 for(const j of sides)box([j*3.21,6.17,.04],[.19,4.96,.33],trim)
}
function vault(x,base,width,h,count){
 const half=width/2
 const p=(a,z,d=0)=>[x+(half-d)*Math.cos(a),base+(h-d)*Math.sin(a),z]
 const roofglass=tint('#738c98',20,'plaster')
 for(let i=0;i<count;i++){
   const a=i*pi/count,b=(i+1)*pi/count
   for(let j=0;j<bays;j++){
     const z=j*7.5+data.floor.north
     const mat=rnd()<.64?roofglass:dim(stone,.53)
     quad(p(a,z),p(a,z+7.5),p(b,z+7.5),p(b,z),mat)
   }
   rod(p(a,data.floor.north,.04),p(a,30,.04),i%4?.052:.112,iron,6,false)
   if(i%3===0)rod(p(a,data.floor.north,.15),p(a,30,.15),.034,brass,5,false)
 }
 for(const z of [-52.25,-43.5,-36.4,-29.75,-24.1,-16.7,-9.25,-1.22,6.8,12.6,18.4,24.2,29.8]){
   const primary= [-43.5,-24.1,-9.25,6.8,18.4].includes(z)
   for(let i=0;i<count;i++){
     const a=i*pi/count,b=(i+1)*pi/count
     rod(p(a,z,.11),p(b,z,.11),primary?.15:.061,iron,6,false)
     if(!primary)continue
     rod(p(a,z,.87),p(b,z,.87),.117,green,7,false)
     rod(p(a,z,.91),p(b,z,.91),.054,brass,5,false)
     rod(p(a,z,i%2?.87:.11),p(b,z,i%2?.11:.87),.087,iron,5,false)
     rod(p(a,z,.1),p(a,z,.83),.043,navy,5,false)
   }
 }
}
function mezzanine(){
 for(let j=0;j<bays;j++){
   const x=j*7.5+3.75-depth/2
   box([x,6.59,1.65],[7.49,.38,3.44],iron)
   for(const [y,h,m] of [[6.29,.25,stone],[6.47,.10,brass],[6.74,.13,green],[7.22,.055,green],[7.95,.066,brass]])
     box([x,y,3.41],[7.51,h,.12],m)
   for(let n=0;n<25;n++){
     const px=x-3.75+n*.3
     box([px,7.34,3.41],[n%5?.034:.096,1.28,.083],iron)
     if(n%5===0)cyl([px,8.055,3.41],.075,.17,brass,6)
   }
   for(const dir of sides){
     const a=[x+dir*2.7,4.92,.05],b=[x+dir*2.7,6.32,3.32]
     rod(a,b,.095,green,6,false)
     rod([a[0],6.34,1.3],[a[0],5.75,1.98],.045,green,6,false)
   }
   if(j%2===0)vine([x+rand(-1,1),6.97,3.58],2.2,9)
 }
}
function pier(){
 box([0,5.87,0],[1.12,11.74,1.12],stone)
 for(let i=0;i<6;i++)box([0,.82+i*1.56,0],[1.152,1.54,1.152],i===0?dim(terra,.56):terra)
 for(const [y,w,h,m]of [[.19,1.4,.38,navy],[.46,1.32,.15,brass],[.66,1.24,.24,green],[1.62,1.21,.12,green],[1.78,1.21,.13,enamel],[1.9,1.19,.055,brass],[6.38,1.25,.18,iron],[6.62,1.35,.19,trim],[6.82,1.52,.14,brass],[7.1,1.26,.4,green],[8.96,1.2,.16,enamel],[9.23,1.31,.28,navy],[9.57,1.52,.38,green],[9.91,1.85,.21,brass],[10.26,1.66,.5,iron],[10.85,1.98,.24,green]])
   box([0,y,0],[w,h,w],m)
 for(let k=0;k<4;k++)at(zero,k*pi/2,()=>{
   for(const side of sides){
     box([side*.546,4.22,.575],[.058,4.16,.051],dim(trim,.85))
     box([side*.464,10.53,.628],[.16,2.23,.16],iron)
     rod([side*.35,9.77,.58],[side*1.87,12.66,.11],.136,green,7,false)
     rod([side*.35,9.63,.56],[side*.72,11.32,.52],.079,brass,7,false)
     for(let j=0;j<4;j++)cyl([side*.62,9.51+j*.144,.774],.042,.085,brass,6)
   }
   box([0,9.92,.89],[1.12,.17,.08],navy)
 })
}
export function vine(p,l,rows=5){
 for(let i=0;i<rows;i++){
   let prev=add(p,[rand(-.56,.56),0,rand(-.23,.26)])
   const n=Math.round(l*rand(3.7,8.7))
   const drift=rand(-.07,.08)
   for(let j=0;j<n;j++){
     const next=add(prev,[rand(-.06,.06)+drift,-.114,rand(-.04,.04)+.01])
     if(j%3===0)rod(prev,add(next,[0,-.225,0]),.009,'#41502b',3,false)
     const ang=rand(-pi,pi)
     const v=point(current(),next)
     leaves.push(pose(v,ang,rand(-.75,.53),rand(-.78,.83),[.9,rand(.78,1.34),1]))
     prev=next
   }
 }
}
function pendants(){
 for(let i=-2;i<=2;i++){
   for(let j=-3;j<9;j++){
     const x=i*8.9+(Math.abs(j%2)*.82-.41),z=j*6.82-26.6
     const y=5.08+rand(.0,.69)+(i===0?.9:0)
     if(i===0&&z>8&&z<16)continue
     const w=rand(2.27,3.36)
     at([x,y,z],i%2?pi/2:0,()=>{
       for(let j of sides){
         rod([j*w*.36,0,0],[j*w*.36,i===0?12:8.2,0],.011,black,4,false)
         box([j*w*.5,-.038,0],[.079,.15,.45],iron)
       }
       box([0,.0,0],[w,.125,.46],iron)
       const lit=active(i,j)
       if(lit)tubes.push([x,y,z,i%2===0,w])
       for(const j of sides)rod([-w/2,-.093,.115*j],[w/2,-.093,.115*j],.052,lit?tint(i>0?'#94b5c5':'#aeb2ae',34):dim(trim,.51),8,false)
       if(lit)halo([0,-.14,.03],[w*1.72,.91],i>0?'#304057':'#6e512a')
     },rand(-.024,.024),rand(-.037,.037))
   }
 }
}
function buildingEnd(){
 for(let k=0;k<8;k++){
   const x=6*k-21
   box([x,7.2,-.16],[6,14.66,.34],stone)
   if(k>1&&k<6)box([x,15.08,-.32],[6,6.28,.3],dim(stone,.6))
   for(let i=0;i<3;i++){
     box([x-2+i*2,10.65,.075],[1.75,4.54,.16],iron)
     face([x-2+i*2,10.65,.173],1.53,4.28,glass)
     for(let j=0;j<6;j++)box([x-2+i*2,9.04+j*.73,.203],[1.61,.056,.036],iron)
     box([x-2+i*2,10.65,.20],[.064,4.31,.043],iron)
   }
 }
 box([0,8,0],[47.98,.24,.62],green)
 for(const h of [7.84,8.2,13.03])box([0,h,.23],[47.98,.075,.68],brass)
}
function timepiece(){
 const y=5.67,z=11.78
 rod([0,y+1,z-.17],[0,18.12,z-.17],.056,brass,10,false)
 for(const j of sides){
   rod([j*.72,y+.84,z-.17],[j*.92,18.14,z-.17],.018,black,6,false)
   rod([j*.90,y+.90,z-.17],[0,9.14,z-.17],.036,brass,6,false)
   cyl([0,y+j*1.28,z-.17],.186,.26,brass,16)
   oval([0,y+j*1.46,z-.17],[.137,.17,.137],brass,12,7)
 }
 rod([0,y,z-.41],[0,y,z+.077],1.23,iron,56,true)
 for(const j of sides){
   const c=z-.167+j*.271
   rod([0,y,c-.03],[0,y,c+.03],1.241,brass,56)
   ring([0,y,c+j*.054],1.148,.062,black,56,'z')
   const offset=c+j*.097
   at([0,y,offset],j<0?pi:0,()=>{
     const m=tint('#ffedc5',19,'clock',.75)
     for(let i=0;i<60;i++){
       const pt=t=>[Math.cos(t)*1.095,Math.sin(t)*1.095,0]
       const uv=t=>[.5+.5*Math.cos(t),.5-.5*Math.sin(t)]
       const a=i*tau/60,b=(i+1)*tau/60
       const id=vert(zero,[0,0,1],m,[.5,.5])
       vert(pt(a),[0,0,1],m,uv(a));vert(pt(b),[0,0,1],m,uv(b))
       tri(id,id+1,id+2)
     }
     if(j<0){
       box([0,.41,.02],[.055,1.05,.014],black)
       at([0,0,.03],0,()=>box([0,.27,0],[.074,.71,.021],black),0,.54)
     }
     oval([0,0,.036],.076,brass,12,6)
   })
 }
}
function flags(a,b,n,sag){
 const f=u=>add(add(a,mul(sub(b,a),u)),[0,-4*sag*u*(1-u),0])
 for(let i=0;i<n;i++){
   const x=f(i/n),y=f((i+1)/n)
   rod(x,y,.012,black,4,false)
   if(rnd()<.15)continue
   const p=f((i+.5)/n)
   const tip=add(p,[rand(-.15,.15),rand(-.77,-.47),rand(-.15,.18)])
   const m=tint(pick(['#b4412c','#215a57','#b98335','#fff0c8','#405869']),13)
   const l=f((i+.14)/n),r=f((i+.85)/n),normal=unit(cross(sub(r,l),sub(tip,l)))
   const idx=vert(l,normal,m,[0,0]);vert(r,normal,m,[1,0]);vert(tip,normal,m,[.5,1]);tri(idx,idx+1,idx+2)
 }
}
export function buildStation(){
 group('Terrazzo',1)
 ground([0,0,-extension/2],48,depth,'#ffffff')
 group('Vault')
 vault(0,11.64,24,7.46,32)
 for(const d of sides)vault(d*18,11.94,12,3.52,16)
 group('West and east arcades')
 for(const dir of sides){
   at([dir*23.91,0,-extension/2],-dir*pi/2,()=>{
     for(let j=0;j<bays;j++)at([j*7.5+3.75-depth/2,0,0],0,()=>windowGrid())
     mezzanine()
   })
   at([0,0,dir*29.97-(dir<0?extension:0)],dir<0?0:pi,()=>buildingEnd())
 }
 group('Riveted piers',0,0,data.props.filter(b=>b[5]==='pier').map(([x,z])=>pose([x,0,z])))
 pier()
 group('Station brass and glass')
 for(const [x,z,,,h,type]of data.props)if(type==='pier'){
   const dir=-Math.sign(x)
   rod([x,3.43,z],[x+.94*dir,3.75,z],.044,iron,7)
   cyl([x+.94*dir,3.82,z],.14,.21,brass,10)
   const q=x+.94*dir
   oval([q,4.085,z],[.166,.188,.166],tint('#ff3724',10),14,8)
   cyl([q,4.28,z],.205,.069,iron,10,true,.092)
   for(let k=0;k<9;k++){
     const a=k*tau/9
     rod([q+.156*Math.cos(a),3.913,z+.156*Math.sin(a)],[q+.19*Math.cos(a),4.26,z+.19*Math.sin(a)],.011,black,5,false)
   }
   halo([q,4.09,z],[3.28,3.28],'#b10904',2)
   if(rnd()>.22)vine([x+.55*dir,7.3,z+.57],1.84,6)
 }
 at([4.04,0,0],0,()=>timepiece())
 pendants()
 flags([-12,7.1,18.4],[-1.9,6.22,12.5],15,1.08)
 flags([4.89,7.34,12.2],[12,7.62,18.4],15,.99)
 flags([-12,6.32,-9.25],[12,5.66,-7.76],28,1.49)
 flags([-12,6.82,-24.1],[12,6.29,-24.1],29,1.12)
 for(const board of boards)suspend(...board)
 suspend(9,0,4.776,26.98,5.78,0,12.1)
 for(let d of sides)sign(11,d*10.36,5.51,-29.27-extension,10.24,2.18,iron,false)
 sign(12,0,4.39,-29.01-extension,8.44,1.85,iron,false)
 for(let j=0;j<2;j++){
   group('Clock hand '+j,14,j)
   box([0,j?.268:.379,.029+j*.014],[j?.077:.055,j?.72:.99,.031],'#20190e')
 }
}
