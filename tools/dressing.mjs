// Display dressing in the existing prop footprints. No invisible obstacles.
import {data,extension} from './layout.mjs'
import {pi,tau,sides,rnd,rand,pick,zero,add,pose,point,current,group,at,rod,cyl,quad,ground,face,box,oval,pipe,ring,tint,dim,uvRegion} from './geometry.mjs'
import {iron,brass,black,steel,enamel,trim,halo,sign,vine,leaves} from './station.mjs'

const green=tint('#1d554e',1),cream=tint('#e4dabb',1),steelBlue=tint('#88aabc',2)
const spruce=tint('#f4c998',0,'wood'),mahogany=tint('#e39c5a',0,'grain')
const flame=tint('#ffbb69',41)
const advertising=(id,b=1.24)=>tint('#fff9ee',37,id,b)
function framed(name,p,yaw,width,tilt=0,illuminated=false){
 at(p,yaw,()=>{
   box([0,0,-.048],[width+.135,width+.135,.101],green,.026)
   face([0,0,.01],width,width,advertising(name,illuminated?1.39:1.19))
   for(let d of sides){
     box([0,d*(width/2+.019),.008],[width+.098,.046,.05],brass)
     box([d*(width/2+.023),0,.008],[.047,width+.09,.051],brass)
   }
   if(illuminated){
     box([0,width*.537,.081],[width*.68,.13,.246],iron)
     box([0,width*.509,.211],[width*.61,.048,.021],flame)
     halo([0,width*.47,.218],[1.27*width,.74],'#8b4d21')
   }
 },0,tilt)
}
function canopy(p,scale,paint=green){
 at(p,0,()=>{
   cyl([0,.526,0],.104,.24,brass,12,true,.141)
   cyl([0,.313,0],.293,.29,paint,16,true,.089)
   cyl([0,.14,0],.464,.135,paint,20,false,.286)
   cyl([0,.058,0],.473,.047,brass,20,false,.474)
   cyl([0,.091,0],.424,.012,cream,18)
   oval([0,.024,0],[.24,.134,.24],flame,14,7)
   halo([0,-.086,.116],[2.38,1.32],'#ffae4c')
 },0,0,[scale,scale,scale])
}
function scale(x,y,z,d){
 at([x,y,z],d>0?0:pi,()=>{
   pipe([[-.01,0,-.49],[0,.644,-.28],[0,.644,.014],[0,.36,.014]],.022,brass)
   rod([0,.14,-.063],[0,.14,.063],.223,green,27)
   rod([0,.14,.066],[0,.14,.072],.193,cream,24)
   ring([0,.14,.075],.197,.014,brass,32,'z')
   for(let j=-12;j<=12;j++){
     const a=j*.209
     rod([.14*Math.sin(a),.14+.14*Math.cos(a),.077],[.175*Math.sin(a),.14+.175*Math.cos(a),.077],j%3?.005:.008,black,4,false)
   }
   rod([0,.14,.079],[.084,.236,.079],.009,enamel,5)
   oval([0,.14,.082],.021,brass,8,4)
   for(let j=0;j<3;j++)rod([0,-.073,0],[.29*Math.sin(j*tau/3),-.54,.29*Math.cos(j*tau/3)],.006,steel,5)
   cyl([0,-.59,0],.18,.103,steel,18,true,.31)
   ring([0,-.528,0],.306,.017,brass,24)
 })
}
function market(){
 group('Orchard display • scales, brass shades and mist rail')
 for(const d of sides){
   const x=d*2.29
   for(const z of [11.59,14.36]){
     const y=2.989+(z>12?.0:.219)
     canopy([x,y,z],.93)
     rod([x,y+.53,z],[x,13.41,z],.016,black,5,false)
   }
   scale(d*2.926,2.37,12.95+d*.61,d)
   // Crate bands, handles and wholesale markings
   for(let k=-2;k<=2;k++){
     const sx=k*1.292
     at([sx,1.069,12.95+d*1.939],d===1?0:pi,()=>{
       if(k!==0||d===-1)face([.028,.016,.012],.259,.237,advertising(k%2?'orchard':'bell',1.31))
       for(const v of sides){
         box([v*.428,0,.015],[.047,.43,.019],steelBlue)
         box([v*.431,-.18,.021],[.082,.064,.024],brass)
         if(k!==0)box([v*.312,.139,.004],[.113,.033,.017],black)
       }
     })
   }
   for(let z of [11.29,14.6]){
     cyl([d*3.14,.451,z],.137,.697,mahogany,10)
     for(let y of [.261,.654])cyl([d*3.14,y,z],.143,.045,brass,10)
   }
   box([d*3.309,.43,12.95],[.026,.24,3.48],spruce)
   at([d*3.338,.43,12.95],pi*d/2,()=>face(zero,1.19,.217,tint('#fff3db',37,'s:13')))
 }
 for(let z of [12.31,13.55]){
   rod([-3.11,2.264,z],[3.11,2.264,z],.021,brass,10)
   for(let k=0;k<10;k++)cyl([.62*k-2.78,2.213,z],.033,.084,steel,8,true,.016)
 }
 canopy([-.22,5.12,14.32],1.24,enamel)
 rod([-.22,5.7,14.32],[-.22,16.89,14.32],.025,black,6)
 // Fanned, overlapping fern fronds on the short ends of the island
 for(let d of sides)for(let i=0;i<46;i++){
   const a=i*2.399, l=rand(.34,.86),w=rand(.049,.132)
   at([d*2.67,1.89,12.95],a,()=>{
     const base=[0,0,0],tip=[.015,.47,l],middle=[0,.534,l*.48]
     const dark=pick(['#406b2d','#6a883a','#465f24'])
     quad(base,[w,.48,l*.55],tip,middle,tint(dark,12))
     quad(base,middle,tip,[-w,.47,l*.45],tint('#82a942',12))
   },rand(-.317,.385))
 }
 for(let k=0;k<5;k++){
   const x=k*1.12-2.24
   const z=12.858+Math.sin(k*7)*.172
   for(let j=0;j<5;j++){
     const p=add([x,2.465,z],[rand(-.19,.19),rand(-.118,.24),rand(-.24,.24)])
     for(let m=0;m<5;m++)oval(add(p,[Math.cos(m*1.257)*.045,Math.sin(m*1.257)*.041,.02]),[.042,.033,.042],tint(j%2?'#fff6c9':'#cd5537',12),5,3)
     oval(p,.032,tint('#e9a01e',12),5,3)
   }
 }
}
function walls(){
 group('Station lithographs and department plates')
 for(const [x,z,,,h,type]of data.props){
   if(type!=='pier')continue
   const towards=-Math.sign(x)
   const panel=x>0?(z>5?'polar':z<-20?'bell':'notice'):z>10?'baked':z>-2?'orchard':'bell'
   framed(panel,[x,1.88,z+.769],.0,1.039,.026,false)
   framed(z<0?'badge':'notice',[x,1.83,z-.771],pi,.852,-.041)
   framed(panel,[x+towards*.778,2.134,z],towards*pi/2,.994,0,true)
   for(const j of sides){
     const dx=x+.542*j
     pipe([[dx,.036,z+.691],[dx,.292,z+.754],[dx,3.044,z+.754],[dx,3.21,z+.699],[dx,6.34,z+.699]],.034,dim(steel,.69))
     for(let y of [.42,2.92,4.68])cyl([dx,y,z+.754],.056,.07,brass,7)
   }
 }
 // Wide, two-sided screen-printed adverts high over the long racks.
 for(const [x,z,w,d,,type]of data.props){
   if(type!=='shelf')continue
   const s=x>0?1:-1
   const a=x<0?(z< -6?'orchard':'baked'):z< -6?'bell':'polar'
   const p=[x,4.46,z-1.832]
   for(let side of sides){
     at(p,.137*s,()=>{
       framed(side===1?a:'bell',[0,0,.084*side],side<0?pi:0,1.958,0,true)
     })
     rod([p[0]+side*.78,p[1]+.81,p[2]-.104*s*side],[p[0]+side*.79,12.22,p[2]-.104*s*side],.017,iron,5,false)
   }
   for(let side of sides){
     // Chalkboard shelf talkers by the empty patches, on buckled brackets.
     at([x+w*side,1.56,z+2.28*s],side*pi/2,()=>{
       box([0,0,0],[.067,.784,.21],brass)
       at([.033,.08,.19],pi/2,()=>{
         box(zero,[.51,.618,.042],green,.016)
         for(let j of sides)at([0,0,j*.026],j<0?pi:0,()=>face(zero,.47,.537,advertising(side===1?'notice':a)))
       },0,s*.112)
     })
   }
 }
 for(const d of sides){
   at([d*8.96,3.53,28.91],pi,()=>{
     sign(11,0,.04,0,6.2,1.157,green,false)
     for(const j of sides)framed(j>0?'bell':'orchard',[j*4.76,.04,-.067],0,1.937,0,true)
   })
   framed(d<0?'bell':'notice',[d*1.06,1.92,-29.341-extension],0,1.15,d*.036,true)
   for(let z of [-47.3,-32.8,-21.5,-12.159,-4.44,4.23,14.13,23.7]){
     at([d*19.57,4.19,z],-d*pi*.5,()=>{
       const broken=z===-4.44||z===23.7
       for(let j of sides)rod([j*1.16,0,0],[j*1.16,.914,0],.057,iron,6)
       box([0,.923,0],[2.481,.093,.22],iron)
       for(let j=-2;j<=2;j++){
         if(j===1&&broken)continue
         const c=broken&&j===-1?black:flame
         pipe([[j*.42,.94,0],[j*.42,1.084,.222],[j*.42,.97,.328]],.024,brass)
         oval([j*.42,.911,.334],.078,c,8,5)
       }
     })
   }
 }
}
function kiosk(){
 group('The closed service window and the pineapple counter')
 at([0,0,-extension],0,serviceDesk)
}
function serviceDesk(){
 for(let d of sides){
   const x=d*1.792
   box([x,1.715,-29.36],[.136,3.408,.27],enamel)
   for(let k=0;k<6;k++)box([x-.048*d,.14+k*.567,-29.201],[.067,.216,.09],trim)
   for(let k=0;k<8;k++){
     const z=-29.169,y=3.197-k*.156
     box([d*.847,y,z],[1.69,.146,.119],dim(steelBlue,.66))
     box([d*.849,y-.036,z+.061],[1.684,.021,.021],iron)
   }
 }
 box([0,1.015,-29.301],[3.54,.116,.736],mahogany,.027)
 face([0,1.631,-29.362],1.49,.361,tint('#ffefbe',27,'s:18'))
 for(let i=0;i<20;i++){
    const a=i*tau/20
    at([0,0,-24.6],a,()=>{
      box([0,.43,1.263],[.017,.44,.025],brass)
      if(i%4===0)face([0,.447,1.275],.362,.349,advertising('badge'))
    })
 }
 canopy([0,3.01,-24.63],1.65)
 rod([0,3.93,-24.63],[0,14.11,-24.63],.023,black,6)
 for(let k=0;k<3;k++){
   let r=.47+k*.144
   cyl([0,1.173-.016*k,-24.6],r,.035,k===1?brass:enamel,21)
 }
 oval([0,1.236,-24.6],[.207,.121,.207],brass,16,8)
 cyl([0,1.409,-24.6],.037,.141,brass,12,true,.071)
}
function glass(){
 group('Cold cases • condensation and finger streaks',16)
 for(let j=0;j<18;j++){
   const z=(j-8.5)*3.04
   if(z>6.35)at([-19.65,0,z],pi/2,()=>{
     quad([-1.426,.906,.14],[1.426,.906,.14],[1.426,2.318,-.248],[-1.426,2.318,-.248],tint('#ffffff',1))
   })
   if(z< -9.3)continue
   at([19.65,0,z],-pi/2,()=>{
     for(let k=-1;k<=1;k++){
       face([k,1.578,.088],.882,2.443,tint('#ffffff',1))
       if((j===14&&k===0)||(j===6&&k===-1)||(j===10&&k===0)||(j===11&&k===1)){
         at([k-.043,1.677,.098],0,()=>face(zero,.357,.486,tint('#ffffff',2,'mark')),0,.24-.4*(j%3))
       }
     }
   })
 }
}
export function dressStore(){
 market()
 walls()
 kiosk()
 glass()
}
