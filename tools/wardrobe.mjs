// Character tailoring in garment coordinates. Preserve the rig's cuffs, seam
// boundaries and UV islands, then cut the patches from the resulting surface.
import {pi,tau,sides,zero,unit,sub,cross,add,mul,at,vert,tri,quad,box,face,rod,pipe,oval,tint,dim} from './geometry.mjs'
import {brass,steel,black} from './station.mjs'
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
const mid=(a,b)=>a.map((v,j)=>(v+b[j])*.5)
const thread=tint('#f5d48f',42),rust=tint('#973319',42),coffee=tint('#41261a',13),cuff=tint('#522518',42)
const dark=tint('#20171a',13)
const key=q=>q.slice(0,3).map(v=>Math.round(v*50000)).join(',')
export function tailor([name,input,triangles]){
 const vertices=input.slice(),indices=[],edges=new Map()
 function edge(a,b){
   const k=Math.min(a,b)*input.length+Math.max(a,b)
   if(!edges.has(k))edges.set(k,vertices.push(mid(input[a],input[b]))-1)
   return edges.get(k)
 }
 for(let i=0;i<triangles.length;i+=3){
   const a=triangles[i],b=triangles[i+1],c=triangles[i+2]
   const ab=edge(a,b),bc=edge(b,c),ca=edge(c,a)
   indices.push(a,ab,ca,b,bc,ab,c,ca,bc,ab,bc,ca)
 }
 // Warp the fabric in bands of compression. A position-only warp keeps seam
 // edges coincident even where the tailor used two different UV coordinates.
 const groups=new Map()
 const v=vertices.map(q=>{
   const [x,y,z]=q,u=Math.abs(x),sg=Math.sign(x)
   let fold,dx=0,dy=0,dz=0
   const wave=(a,b)=>Math.sin(a)*.63+.37*Math.sin(b+.157)
   if(name==='coat'){
     const sleeve=smooth(.178,.254,u)
     const lower=1-smooth(1.08,1.45,y)
     const rear=smooth(.884,1.08,z)
     const waist=Math.exp(-(((y-1.123)*9.3)**2))
     const elbow=Math.exp(-(((z-.841)*9.6)**2))
     const pleat=.0064*lower*wave(66*x+9*z+5*y,103*x-4*y)
     const hem=.0054*wave(y*94+7*z+18*x,y*61+22*x+28*u)
     const scuff=.002*wave(143*y+52*z+9*x,z*48+63*x+22*y)
     const rib=wave(58*y-42*u-2*Math.cos(6*x),95*y+8*x)
     fold=(1-sleeve)*(pleat+waist*(hem+.0062*rib)+scuff+rib*.0026)+sleeve*(.0036+.0084*elbow)*wave(84*z+77*y+7*x,72*y+49*z-42*x)
     dx=fold*sg*(.83*sleeve+.31*smooth(.10,.24,u))
     dy=.0044*sleeve*Math.sin(79*z+14*y)+.0051*Math.sin(27*x)*lower
     dz=(fold-.0088*waist)*(2*rear-1)*(1-.51*sleeve)
     if(y<1.022 && z>.914)dy+=.029*smooth(1.022,.896,y)
   }else{
     const knee=Math.exp(-(((y-.626)*8.7)**2))
     const ankle=Math.exp(-(((y-.392)*13.9)**2))
     fold=.0028*wave(43*y+35*z-38*u,65*y+21*x)+(.0063*knee+.0075*ankle)*wave(101*y+31*z+8*x,62*y-16*z+63*u)
     dx=fold*sg*.36
     dz=fold
   }
   const p=[x+dx,y+dy,z+dz,...q.slice(3),.943+Math.max(-.182,Math.min(.102,fold*12))]
   const id=key(p)
   if(!groups.has(id))groups.set(id,[0,0,0])
   return p
 })
 for(let i=0;i<indices.length;i+=3){
   const a=v[indices[i]],b=v[indices[i+1]],c=v[indices[i+2]]
   const n=cross(sub(b,a),sub(c,a))
   for(const q of [a,b,c])groups.set(key(q),add(groups.get(key(q)),n))
 }
 for(const q of v){
   const u=unit(groups.get(key(q)))
   if(Math.hypot(...u)>.99)q.splice(3,3,...u)
 }
 return [name,v,indices]
}
function cut(poly,value){
 const result=[]
 for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],ax=value(a),bx=value(b)
   if(ax>=0)result.push(a)
   if((ax>=0)!==(bx>=0))result.push(a.map((x,j)=>x+(b[j]-x)*ax/(ax-bx)))
 }
 return result
}
function applique(mesh,project,material,offset=.003){
 const [,v,index]=mesh
 for(let i=0;i<index.length;i+=3){
   const a=v[index[i]],b=v[index[i+1]],c=v[index[i+2]]
   if(a[2]<.946&&b[2]<.946&&c[2]<.946)continue
   if(a[5]+b[5]+c[5]<.27)continue
   let poly=[a,b,c].map(p=>[...p,...project(p)])
   for(const test of [q=>q[9],q=>q[10],q=>1-q[9],q=>1-q[10],q=>q[2]-.937]){
      poly=cut(poly,test)
      if(poly.length<3)break
   }
   if(poly.length<3)continue
   const ids=poly.map(p=>{
     const n=unit(p.slice(3,6))
     const uv=p.slice(9,11).map(t=>Math.max(0,Math.min(1,t)))
     return vert(add(p,n.map(q=>q*offset)),n,material,uv)
   })
   for(let j=2;j<ids.length;j++)tri(ids[0],ids[j-1],ids[j])
 }
}
export function trimCoat(coat){
 // Panel over the curved back. The perspective-corrected trapezoid accounts for
 // the forward stoop and is sewn to the jacket, so it follows all poses.
 const logo=([x,y,z])=>[x/.195+.5,.5-(y-1.223-(z-1.166)*.53)/.236]
 applique(coat,logo,tint('#fff3cf',42,'badge',1.16),.0047)
 for(let d of sides){
   const sidePanel=([x,y,z])=>[(x*d-.142-.029*(1.305-y))/.006,(1.297-y)/.246]
   applique(coat,sidePanel,cuff,.0034)
   applique(coat,([x,y,z])=>[(x*d-.136-.029*(1.305-y))/.0027,(1.297-y)/.246],thread,.0037)
 }
 // Textured belt with lock bar and keeper loops.
 applique(coat,([x,y])=>[.5+x/.461,(1.061-y)/.036],tint('#412c20',13),.0061)
 applique(coat,([x,y])=>[.5+x/.463,(1.054-y)/.004],tint('#97673e',13),.0066)
 for(let s of sides){
   for(let k=0;k<2;k++){
     const x=s*(.062+.096*k)
     applique(coat,([u,y])=>[(u-x)/.022+.5,(1.078-y)/.074],tint('#cd8036',42),.0082)
   }
   // Striped knit cuff, boot heel and lace tabs.
   const a=[s*.264,1.128,.662],b=[s*.266,1.141,.719]
   rod(a,b,.052,cuff,14,true,.057)
   for(let k of [0,.39])rod(add(a,[0,.012*k,.009+.069*k]),add(a,[0,.012*k,.015+.069*k]),.0555,thread,14,false)
   const x=s*.177,z=1.03+s*.041
   at([x,.236,z+.053],0,()=>{
     box(zero,[.087,.061,.028],rust,.012)
     box([0,.005,.021],[.053,.014,.008],thread,.003)
     box([0,.053,.003],[.021,.061,.019],coffee,.004)
     for(const d of sides)box([d*.043,-.012,-.084],[.009,.013,.17],rust)
   })
 }
 const cord=[]
 // Clipped radio pouch, volume knob, battery, aerial and a coiled cable.
 at([-.183,1.058,1.286],-.54,()=>{
   box(zero,[.092,.156,.058],dark,.012)
   box([0,-.041,.027],[.098,.075,.019],coffee,.006)
   for(let j=0;j<5;j++)box([0,.009+j*.009,.034],[.072,.0026,.007],steel)
   rod([-.022,.072,0],[-.032,.203,.021],.0061,black,7)
   rod([-.032,.203,.021],[-.035,.212,.026],.007,coffee,7)
   rod([.023,.073,0],[.023,.092,0],.014,black,10)
   face([.018,.066,.031],.019,.006,tint('#81ef9a',10))
   for(let i=0;i<=60;i++){
      const t=i/60
      cord.push([.033+t*.092+.005*Math.cos(t*78.5),.068-.015*t+.021*Math.sin(t*pi),.007+.006*Math.sin(t*78.5)-.087*t])
   }
   pipe(cord,.0027,dark,4)
 },.073,.016)
}
export function features(){
 // Eyes and brows follow the eye pivots of the fitted head. The upper lids sit
 // over the iris so that the worker still looks human in the warm light.
 for(let d of sides){
   const pupil=tint('#160e0a',44),iris=tint('#492a16',44)
   at([d*.03116,1.63374,.72702],0,()=>{
     oval([0,0,0],[.0158,.01562,.0172],tint('#cec3ae',44),19,12)
     oval([-.00064*d,-.00265,-.01691],[.00595,.00589,.00166],pupil,16,8)
     oval([-.00064*d,-.00265,-.01738],[.00528,.00575,.00166],iris,14,7)
     oval([-.00064*d,-.00265,-.01883],[.00298,.00315,.00094],pupil,11,6)
     oval([-.0017,-.00114,-.01965],.00096,tint('#eee9d4',19),7,5)
   })
   const lid=[],arch=[]
   for(let k=0;k<=10;k++){
     const f=k/10,x=.018+f*.0314
     lid.push([x*d,1.6294+.00486*Math.sin(f*3.06)+.0018*f,.708-.001*Math.sin(f*pi)+.0061*f*f*f])
     arch.push([x*d,1.6432+.00423*Math.sin(f*3.3)+.0006*f,.6947+.0118*f*f+.0014*Math.cos(f*4)])
   }
   pipe(lid,.00084,dark,5)
   for(let j=1;j<arch.length;j++)rod(arch[j-1],arch[j],.00206-.00005*j,coffee,5,false,j===10?.0006:.0021)
   // Short wisps at the temples, small old brass studs.
   oval([d*.082,1.594,.791],.0046,brass,8,6)
   for(let j=0;j<6;j++){
      const a=j*.0026
      pipe([[d*(.059-a),1.705,.745],[d*(.073+a*.21),1.659,.742+a],[d*(.075+a*.19),1.61,.757+a],[d*(.077+.005*Math.sin(j)),1.565+.007*j,.793-a]],.00118,tint('#53281c',43),4)
   }
 }
 oval([0,1.663,.833],[.083,.099,.093],tint('#301f18',13),18,10)
 oval([0,1.694,.924],[.036,.036,.043],rust,14,7)
 // Fine swept strands following the part and the tied ends, with varied lengths.
 for(let j=0;j<35;j++){
   const a=j*tau/35, x=Math.sin(a),z=Math.cos(a),len=.21+.071*Math.cos(6*a)
   const tone=tint(j%3?'#4b2415':'#65331a',43)
   const tail=[]
   for(let k=0;k<=7;k++){
     const u=k/7,width=.023+.013*Math.sin(pi*u)-.013*u
     tail.push([x*width+.007*Math.sin(u*4.+a),1.699-len*u,.931+z*width+.036*Math.sin(2.59*u)])
   }
   pipe(tail,.0017,tone,4)
 }
}
