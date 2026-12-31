import * as T from 'three'
import { type Job, type Block } from './jobs.ts'
import { Kit, type XYZ, gold, bronze, lightGold, black, slate, iron, ivory, lamp, PI, TAU, rad } from './model.ts'

const dark=0x141b2c, brass=0xae7443, trim=0x644331
const pools=0x133f48

function columns(b:Kit,job:Job) {
  const tube=job.sky==='reef'?0x98f5ff:job.sky==='royal'?0xffbb9f:lamp
  const base=-6.74
  b.box(0,.28,base,32,.56,.48,black)
  for(const y of [.12,.49,.62])b.box(0,y,base+.02,32,.055,.55,y===.49?gold:bronze,1)
  b.box(0,5.9,base,32,.8,.48,iron)
  for(const y of [5.57,5.78,6.1])b.box(0,y,base+.02,32,.06,.61,brass,1)
  for(let i=-3;i<=3;i++) {
    const x=i*4.16
    // Stepped capitals, fluted marble and a warm tubular sconce.
    b.box(x,3,base,.86,6,.64,dark)
    for(const sign of [-1,1]) {
      b.box(x+sign*.39,3,base+.32,.06,5.8,.12,brass,.88)
      b.cyl(x+sign*.266,2.85,base+.32,.046,.058,4.28,slate,.36,8)
      b.box(x+sign*.146,3.58,base+.35,.023,2.54,.08,bronze,1)
    }
    for(const [y,w,h,c] of [[.14,1.22,.28,iron],[.31,1.16,.05,gold],[.55,1.01,.42,slate],[.78,1.06,.08,bronze],[.88,.97,.09,gold],[4.55,1,.1,gold],[4.88,1.12,.55,iron],[5.18,1.32,.11,gold],[5.36,1.54,.22,dark],[5.52,1.7,.09,brass]]){
      b.box(x,y,base,w,h,w*.89,c,.86)
    }
    for(const y of [1.2,2.23,3.27]){
      b.box(x,y,base+.4,.23,.23,.09,brass,1,0,0,PI*.25)
    }
    b.box(x,2.23,base+.44,.27,1.49,.24,black)
    b.cyl(x,2.23,base+.64,.097,.097,1.26,tube,2)
    for(const y of [1.54,2.92])b.cyl(x,y,base+.64,.176,.16,.12,gold,1)
    for(const s of [-1,1])b.box(x+s*.126,2.23,base+.69,.019,1.31,.04,gold,1)
    const mid=x+2.08
    if(i===3)break
    for(const side of [-1,1]){
      b.box(mid+side*1.47,1.97,base+.1,.068,2.92,.09,gold,1)
      b.box(mid+side*.82,2.32,base,.054,3.58,.09,iron,1)
      b.box(mid+side*.76,2.32,base,.018,3.58,.08,gold,.88)
      for(let t=0;t<3;t++)
        b.pole([mid+side*(.5+.19*t),.65,base+.08],[mid+side*1.54,1.52+.23*t,base+.08],.016,brass,.9)
    }
    if(job.sky!=='reef')b.box(mid,2.83,base,.05,4.45,.095,iron,.86)
    for(const y of job.sky==='reef'?[1.15]:[1.15,3.32])b.box(mid,y,base,3.36,.042,.086,brass,1)
    for(const radius of [1.32,1.47,1.59]) {
      for(let k=0;k<22;k++){
        const polar=(j:number):XYZ=>[mid+radius*Math.cos(PI*j/22),3.32+radius*1.16*Math.sin(PI*j/22),base+.1]
        b.pole(polar(k),polar(k+1),radius===1.47?.062:.023,radius===1.32?brass:gold,.91,radius===1.47?.064:.024,5)
        if(k%2===0 && radius===1.32 && job.sky!=='reef')b.pole([mid,3.32,base],polar(k),.017,iron,.76)
      }
    }
    if(job.sky!=='reef'){
      b.ring(mid,3.32,base+.12,.31,.031,brass,1,0)
      b.box(mid,3.32,base+.15,.23,.23,.046,lightGold,.92,0,0,PI/4)
    }
    if(job.sky==='royal')for(const side of [-1,1]){
      const ox=mid+side*1.18
      b.pole([ox,4.93,base+.23],[ox,2.68,base+.23],.022,gold,1)
      b.orb(ox,2.49,base+.23,.133,.264,.138,0xff9857,2)
      for(const s of [-1,1])b.cyl(ox,2.49+s*.178,base+.23,.133,.141,.089,brass,1,8)
    }
    for(const sign of [-1,1]) {
      b.quad([mid,5.6,base-.06],[mid+sign*1.68,5.6,base-.06],[mid+sign*1.68,3.33,base-.06],[mid+sign*1.42,4.22,base-.06],dark)
    }
  }
}

function balconies(b:Kit) {
  for(const side of [-1,1]) {
    // Colonnaded side aisles with low balustrades. The cutaway stays below eye level.
    const x=11.72*side
    b.box(x+side*2.16,-.94,0,4.5,.86,17,dark)
    b.box(x,.21,0,.37,.43,13.45,iron)
    b.box(x,.42,0,.46,.06,13.45,brass,.94)
    b.box(x,1.02,0,.15,.076,13.45,gold,1)
    for(let i=-14;i<=14;i++) {
      b.cyl(x,.72,i*.462,.035,.052,.58,brass,.75,6)
    }
    for(const z of [-4.5,0,4.5]){
      b.box(x,.7,z,.78,1.38,.78,iron,.6)
      for(const y of [.08,.28,1.32,1.46])b.box(x,y,z,.85,.077,.85,gold,.93)
      b.cyl(x,1.78,z,.24,.24,.61,lamp,2,8)
      for(let a=0;a<8;a++)b.cyl(x+Math.cos(a*PI/4)*.24,1.78,z+Math.sin(a*PI/4)*.24,.022,.025,.64,brass,1,6)
      b.cyl(x,2.17,z,.13,.38,.21,bronze,1,8)
      b.orb(x,2.31,z,.09,.14,.09,gold,1)
    }
    for(let i=-2;i<=2;i++){
      const z=i*3.1
      b.box(14*side,1.6,z,1.28,3.2,1.24,black)
      for(const y of [0,.3,2.7,3.28])b.box(14*side,y,z,1.45,.1,1.44,trim,.67)
    }
    const x0=side*6.79
    b.box(x0,.064,6.51,9.48,.129,.48,iron,.3)
    for(const z of [6.32,6.68])b.box(x0,.15,z,9.51,.05,.056,gold,.9)
    for(let i=0;i<10;i++)b.box(side*(2.18+i),.14,6.5,.12,.12,.12,brass,1,0,PI/4)
    b.box(side*1.76,.26,6.43,.56,.52,.56,iron)
    b.box(side*1.76,.55,6.43,.65,.079,.65,brass,1)
    b.orb(side*1.76,.71,6.43,.105,.105,.105,lamp,2)
  }
  b.box(0,-.47,6.94,28,.8,.51,black)
  for(let i=0;i<6;i++){
    b.box(0,-.1-i*.164,6.8+i*.4,3.33,.14,.52,slate)
    b.box(0,-.034-i*.164,6.935+i*.4,3.27,.022,.046,gold,1)
  }
  for(const x of [-8.5,-5.1,5.1,8.5]){
    b.box(x,-.78,6.93,2.93,1.24,.2,dark)
    b.box(x,-.94,7.02,2.84,.037,.05,brass,.84)
  }
}

function palm(b:Kit,x:number,z:number,seed:number) {
  const r=rad(seed)
  b.cyl(x,.4,z,.49,.31,.79,pools,.25,10)
  b.cyl(x,.79,z,.52,.5,.095,gold,.86,10)
  b.cyl(x,.83,z,.466,.47,.04,black,.25,10)
  b.cyl(x,.14,z,.38,.41,.1,brass,.9,10)
  for(let i=0;i<10;i++){
    const a=i*TAU/10
    b.pole([x+Math.sin(a)*.35,.15,z+Math.cos(a)*.35],[x+Math.sin(a)*.49,.75,z+Math.cos(a)*.49],.014,brass,.93)
  }
  for(let i=0;i<18;i++){
    const angle=TAU*(i*.382+r()*.1),cs=Math.cos(angle),sn=Math.sin(angle)
    const h=(i<7?.47:1.16)+r()*.56, len=(i<7?.67:.28)+r()*.39
    const shade=[0x246854,0x145244,0x43875e,0x175359,0x406b3b][i%5]
    const pt=(d:number,s:number,dy=0):XYZ=>[x+cs*d*len-sn*s,.75+Math.sin(d*2.04)*h+dy,z+sn*d*len+cs*s]
    for(let k=0;k<6;k++){
      const u=k/6,v=(k+1)/6
      for(const s of [-1,1]){
        const w=(t:number)=>s*Math.sin(PI*t)*(.104+len*.07)
        b.quad(pt(u,0),pt(v,0),pt(v,w(v),-.061),pt(u,w(u),-.04),s===1?shade:0x236e63,-1)
      }
    }
  }
}

// A pair of gilded cranes, made from folded sheets of metal.
function crane(b:Kit,x:number,y:number,z:number,s:number) {
  const q=(a:number,h:number,d:number):XYZ=>[x+s*a,y+h,z+s*d]
  b.pole(q(0,.06,0),q(-.09,.48,.02),.039,bronze,.97,.022)
  b.orb(x,y+.5,z,.37,.155,.16,gold,.9,.19,0,.15*s)
  b.pole(q(.25,.58,0),q(.31,.94,.08),.081,gold,.95,.039)
  b.pole(q(.31,.94,.08),q(.52,1.13,.05),.039,gold,.97,.069)
  b.orb(...q(.52,1.13,.05),.105,.071,.079,lightGold,.92)
  b.pole(q(.6,1.115,.06),q(.86,1.04,0),.04,brass,1,.002)
  for(const side of [-1,1]){
    const a=q(.19,.57,.048*side),d=q(-.43,1.18,side*.47)
    for(let j=0;j<7;j++){
      const k=j/7, f=(t:number)=>q(-.3-t*.48,1.47-t*.88,(.62-t*.49)*side)
      b.tri(a,f(k),f(k+.16),j%2===0?gold:brass,1)
      b.tri(a,f(k+.16),d,lightGold,.88)
    }
  }
}

function pedestal(b:Kit,block:Block){
  const {x,z,w,d,type}=block
  if(type==='leaf'){palm(b,x,z,(x*987+z*67)|0);return}
  for(const [scale,y,h,c] of [[1,.06,.12,black],[.96,.16,.082,brass],[.88,.49,.59,iron],[.94,.79,.042,bronze],[1,.86,.1,slate],[.96,.918,.027,gold]]){
    b.box(x,y,z,w*scale,h,d*scale,c,.6)
  }
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      b.box(x+.42*s*w,.49,z+.42*d*t,.056,.56,.064,brass,1)
    }
    b.box(x,.48,z+.45*d*s,w*.39,.163,.044,bronze,1)
    b.box(x,.515,z+.457*d*s,w*.32,.022,.047,lightGold,1)
  }
  if(type==='urn'){
    b.cyl(x,.99,z,.33,.37,.096,black,1)
    b.cyl(x,1.085,z,.18,.28,.144,gold,1)
    b.orb(x,1.423,z,.345,.39,.345,0x23637e,1)
    for(const y of [1.24,1.29,1.415,1.56])b.ring(x,y,z,y===1.24?.321:.343,.015,gold,1,PI/2,0,0,14)
    b.cyl(x,1.78,z,.161,.26,.29,brass,1)
    b.cyl(x,1.94,z,.258,.17,.118,gold,.99)
    for(const s of [-1,1])b.ring(x+s*.29,1.67,z,.139,.036,gold,1,0,0,0,12)
  }else if(type==='case'){
    b.box(x,.94,z,w*.87,.046,d*.86,0x641525)
    const u=w>d
    for(const s of [-1,1]) {
      for(const t of [-1,1])b.box(x+w*s*.423,1.33,z+t*d*.42,.028,.79,.028,lightGold,1)
      b.box(x,1.74,z+s*.42*d,w*.86,.023,.025,lightGold,1)
      b.box(x+w*s*.425,1.74,z,.024,.023,d*.86,lightGold,1)
      for(let j=0;j<3;j++) {
        const a=x+(u?s*(j*.255+.28):0),h=z+(u?0:s*(j*.37+.31))
        b.cyl(a,1.01,h,.093,.13,.108,black)
        b.orb(a,1.235,h,.106,j===1?.28:.171,.105,j===1?lightGold:ivory,.87,0,0,.2*s)
      }
    }
  } else {
    b.box(x,.96,z,w*.87,.047,d*.84,black)
    if(d>2){
      for(let i=-1;i<=1;i++){
        b.cyl(x,1.24,z+i*.94,.358,.387,.5,brass,1)
        b.cyl(x,1.512,z+i*.94,.236,.238,.055,lamp,2)
      }
    } else crane(b,x,.95,z,-Math.sign(x))
  }
}

export function palace(job:Job,bay:T.Texture){
  const group=new T.Group(), b=new Kit()
  columns(b,job);balconies(b)
  job.blocks.forEach(a=>pedestal(b,a))
  const {x,z}=job.gem
  b.cyl(x,.094,z,1.06,1.14,.18,iron,.45,24)
  b.cyl(x,.196,z,1.01,1.09,.042,gold,.92,24)
  b.cyl(x,.473,z,.64,.84,.54,black,.65,12)
  b.cyl(x,.77,z,.83,.72,.097,brass,.89,16)
  b.cyl(x,.848,z,.76,.79,.08,slate,.4,16)
  b.ring(x,.9,z,.7,.027,lightGold,1)
  for(let i=0;i<12;i++){
    const c=Math.cos(i*TAU/12),s=Math.sin(i*TAU/12)
    b.pole([x+c*.84,.25,z+s*.84],[x+c*.65,.72,z+s*.65],.034,gold,.89)
  }
  for(const pad of job.plates){
    b.cyl(pad.x,.032,pad.z,1.01,1.075,.072,black,.4,8)
    b.cyl(pad.x,.08,pad.z,.86,.98,.07,slate,.56,8)
    b.cyl(pad.x,.137,pad.z,.79,.85,.05,0x183d54,.58,8)
  }
  for(const l of job.lasers)for(const pt of [l.start,l.end]){
    b.cyl(pt.x,.33,pt.z,.1,.12,.63,iron,.72,8)
    b.cyl(pt.x,.675,pt.z,.095,.109,.08,0xff4926,2,8)
  }
  group.add(b.mesh())
  const sky=new T.Mesh(new T.PlaneGeometry(33,job.sky==='bay'?8.25:7.55),new T.MeshBasicMaterial({map:bay,side:T.DoubleSide}))
  sky.position.set(0,job.sky==='bay'?3.08:job.sky==='reef'?2.52:2.45,-7.17)
  sky.layers.enable(2)
  group.add(sky)
  const glass=new T.MeshBasicMaterial({color:0x92eeff,transparent:true,opacity:.12,depthWrite:false})
  for(const {type,x,z,w,d} of job.blocks){
    if(type!=='case')continue
    const cube=new T.Mesh(new T.BoxGeometry(w*.847,.79,d*.84),glass)
    cube.position.set(x,1.35,z)
    group.add(cube)
  }
  return group
}
