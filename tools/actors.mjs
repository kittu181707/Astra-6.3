import {apparition} from './apparition.mjs'
import {gunzipSync} from 'node:zlib'
import {readFileSync as read} from 'node:fs'
import {pi,tau,sides,range,rnd,rand,pick,zero,add,mul,sub,unit,cross,pose,point,compose,current,group,at,rod,cyl,quad,ground,face,box,oval,pipe,ring,vert,tri,tint,dim,uvRegion,raw} from './geometry.mjs'
import {iron,brass,trim,black,steel,enamel,halo,sign,suspend,vine,leaves,lit} from './station.mjs'
const rubber=tint('#1c2023',0),nickel=tint('#cbd0d4',2), alloy=tint('#9ba9ae',2), grip=tint('#bb3021',1)
const lamp=tint('#ffe2a4',22), badge=tint('#ffecbe',4,'s:11')
function castor(){
 rod([-.041,0,0],[.041,0,0],.088,rubber,24)
 for(let j of sides){
   rod([j*.039,0,0],[j*.045,0,0],.067,alloy,18)
   rod([j*.041,0,0],[j*.049,0,0],.051,rubber,16)
   rod([j*.04,0,0],[j*.061,0,0],.018,nickel,10)
   for(let k=0;k<7;k++){
     let ang=k*tau/7
     let p=[j*.047,Math.sin(ang)*.029,Math.cos(ang)*.029]
     rod(p,[p[0],p[1]*1.71,p[2]*1.71],.0055,alloy,5,false)
   }
 }
}
function basket(){
 group('The wire trolley',3)
 // The back leans outward at the lip. Strengthened rims and short ties catch the lights.
 const H=0.94,L=.484
 const corner=(sx,sz,d)=>[sx*(.292+d*.056),L+d*(H-L),sz*(.424+.074*d)-.011]
 for(const sx of sides)for(const sz of sides){
   rod(corner(sx,sz,0),corner(sx,sz,1),.015,alloy,8)
   for(let d of [0,.12,.32,.52,.72,.92,1]){
     const thickness=d===0||d===1?.014:.0058
     if(sz>0)rod(corner(sx,sz,d),corner(sx,-sz,d),thickness,nickel,6,false)
     if(sx>0)rod(corner(sx,sz,d),corner(-sx,sz,d),thickness,alloy,6,false)
   }
   box(corner(sx,sz,1),[.043,.064,.071],grip,.009)
 }
 for(let i of sides){
   for(let j=1;j<19;j++)rod(corner(i,j/9.5-1,0),corner(i,j/9.5-1,1),.0048,steel,5,false)
   for(let j=1;j<15;j++)rod(corner(j/7.5-1,i,0),corner(j/7.5-1,i,1),.005,steel,5,false)
   const x=i*.292
   pipe([[x,.205,-.451],[x,.211,.511],[x,.29,.491],[x,.926,.489],[x,1.067,.61],[x,1.065,.625]],.022,nickel,10)
   rod([x,.21,-.45],[x,.487,-.427],.026,alloy,8)
   rod([x,.221,-.438],[x,.49,.35],.018,steel,8)
   rod([x,.21,.45],[x,.491,-.17],.015,nickel,8)
   for(let z of [.506,-.453]){
     for(let k of sides)rod([x+k*.053,.091,z],[x+k*.053,.196,z+.006],.014,alloy,6)
     cyl([x,.189,z],.066,.028,alloy,10)
   }
   rod([x,.217,.476],[i*.242,.162,1.06],.021,alloy,8)
   rod([x,.46,.388],[i*.228,.149,.975],.018,nickel,8)
   // The twin lamps use stepped spun housings, frosted lenses and protective cages.
   const a=i*.245
   rod([a,.88,-.528],[a,.88,-.60],.103,black,22,true,.117)
   rod([a,.88,-.598],[a,.88,-.622],.12,brass,22)
   rod([a,.88,-.618],[a,.88,-.635],.099,lamp,22)
   for(let k=-1;k<=1;k++){
      rod([a+.05*k,.792,-.637],[a+.05*k,.968,-.637],.0045,steel,6)
      rod([a-.089,.881+k*.05,-.637],[a+.089,.881+k*.05,-.637],.005,alloy,6)
   }
   rod([a,.799,-.57],[a,.594,-.463],.016,nickel,6)
 }
 for(let j=0;j<15;j++){
   const z=-.427+.059*j
   rod([-.29,.48,z],[.29,.48,z],.0063,alloy,6,false)
 }
 for(let x of [-.23,0,.23])rod([x,.48,-.426],[x,.48,.425],.008,nickel,6)
 rod([-.371,1.08,.626],[.371,1.08,.626],.03,grip,22)
 for(let j of sides){
   rod([.337*j,1.08,.626],[.38*j,1.08,.626],.036,rubber,16)
   for(let i=0;i<8;i++){
     let x=j*(.218+i*.014)
     rod([x,1.08,.626],[x+.004,1.08,.626],.0318,dim(grip,.67),12,false)
   }
 }
 box([0,.764,.499],[.485,.126,.03],grip,.011)
 face([0,.772,.516],.453,.094,badge)
 box([0,.16,.976],[.538,.058,.29],alloy,.014)
 for(let k=0;k<14;k++)box([-.247+k*.038,.19,.976],[.017,.009,.271],rubber)
 for(let j of sides){
   box([.194*j,.144,1.122],[.092,.032,.011],tint('#e82209',10))
   // Child seat hinges and copper brake cables.
   const x=j*.279
   pipe([[x,.962,.455],[x,.93,.271],[x,.72,.266],[x,.694,.421]],.013,enamel,7)
   pipe([[x,1.05,.613],[x,.923,.524],[x,.51,.512],[x,.234,.498]],.007,rubber)
 }
 for(let i=0;i<4;i++){group('Caster '+i,6,i);castor()}
}
function shopper(){
 group('Mara, stock crew',4)
 const source=JSON.parse(gunzipSync(read('art/rider.json.gz')))
 const palette={
    denim:tint('#788ab0',13,'suit',1.06),
    coat:tint('#ffb024',14,'suit'),
    runners:tint('#fff3dd',13,'shoe'),
    gloves:tint('#36291f',13),
    face:tint('#d69b76',12),
    ponytail:tint('#744a37',15,'hair')
 }
 for(const [key,vs,ix]of source){
   const m=palette[key]
   if(key==='face'){
      for(const v of vs){
         v[6]=Math.max(.01,Math.min(.99,(v[6]*1024-582)/442))
         v[7]=Math.max(.01,Math.min(.99,(v[7]*1024-174)/620))
      }
   }
   raw(vs,ix,key==='face'?tint('#deb999',12,'skin'):m)
 }
 // Sew reflective trim onto the actual contour of the jacket, using a clipped
 // strip of its triangles. The lower edge is edged in saffron thread.
 const [,v,faces]=source.find(a=>a[0]==='coat')
 function clip(f,limit,sg){
   const out=[]
   for(let i=0;i<f.length;i++){
     const a=f[i],b=f[(i+1)%f.length]
     const aa=(a[1]-limit)*sg>=0,bb=(b[1]-limit)*sg>=0
     if(aa)out.push(a)
     if(aa!==bb)out.push(a.map((n,k)=>n+(b[k]-n)*(limit-a[1])/(b[1]-a[1])))
   }
   return out
 }
 for(const [a,b,m]of [[1.315,1.37,tint('#ccd5c5',26)],[1.309,1.315,'#643b1b'],[1.37,1.376,'#643b1b'],[1.004,1.017,'#c97b1a']]){
   for(let i=0;i<faces.length;i+=3){
      const f=clip(clip([v[faces[i]],v[faces[i+1]],v[faces[i+2]]],a,1),b,-1)
      if(f.length<3)continue
      const indices=f.map(s=>vert(add(s.slice(0,3),mul(s.slice(3,6),.002)),s.slice(3,6),m,[0,0]))
      for(let j=2;j<indices.length;j++)tri(indices[0],indices[j-1],indices[j])
   }
 }
 // Clothing details. The short hair tie and utility radio stay visible from behind.
 for(let side of sides){
   const x=side*.177,z=1.03+side*.041
   box([x,.234,z+.05],[.082,.052,.025],grip,.009)
   box([x,.246,z+.064],[.045,.014,.011],ivory,.003)
 }
 at([-.184,1.034,1.194],-.49,()=>{
    box(zero,[.085,.142,.044],rubber,.009)
    for(let j=0;j<5;j++)box([0,j*.009,.025],[.065,.003,.006],steel)
    rod([-.022,.067,0],[-.022,.18,0],.0054,black)
    face([.021,.052,.024],.019,.008,tint('#56d577',10))
 },.08)
 // Hair cards on the model are supported by a dark scalp and a tied-back tail.
 oval([0,1.663,.833],[.083,.099,.093],tint('#301f18',13),18,10)
 oval([0,1.694,.924],[.036,.036,.043],grip,14,7)
}
const ivory=tint('#eee3c4',4)
export function actors(){basket();shopper();apparition()}
