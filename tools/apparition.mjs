// The last employee. Build a curved surface with a continuous normal field;
// pinches, ridges and the folds in the sockets are part of the mesh.
import {pi,tau,rnd,rand,pick,sides,zero,add,sub,mul,cross,unit,group,at,quad,rod,box,oval,face,vert,tri,tint,dim,uvRegion} from './geometry.mjs'
import {brass} from './station.mjs'
const clamp=x=>Math.min(1,Math.max(0,x))
const lin=(a,b,f)=>a+(b-a)*f
const mix=(p,q,f)=>p.map((a,i)=>lin(a,q[i],f))
const bell=(x,w)=>Math.exp(-((x/w)**2))
const bone=tint('#dbcfac',32),ashen=tint('#adae9d',28)
const wetHair=tint('#362922',45),tear=tint('#0b1514',45)
const hole=tint('#070908',30),cloth=tint('#631920',29),hair=tint('#151718',30)
const silver=tint('#6c7468',32), blouse=tint('#6d675c',28,'plaster'),dried=tint('#340f18',29)
function curve(table,t){
 const y=clamp(t)*(table.length-1),j=Math.min(table.length-2,Math.floor(y)),a=y-j
 const A=table[Math.max(0,j-1)],B=table[j],C=table[j+1],D=table[Math.min(j+2,table.length-1)]
 return B.map((b,i)=>{
   const h=(C[i]-A[i])*.5,k=(D[i]-b)*.5
   return b+(h+(3*(C[i]-b)-2*h-k+(2*(b-C[i])+h+k)*a)*a)*a
 })
}
function sheet(w,h,pos,finish,wrap=true){
 const ps=[]
 for(let j=0;j<=h;j++){
   const row=[]
   for(let i=0;i<=w;i++)row.push(pos(i/w,j/h))
   ps.push(row)
 }
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   const a=ps[j][i]
   const east=ps[j][i<w?i+1:wrap?1:w],west=ps[j][i>0?i-1:wrap?w-1:0]
   const n=unit(cross(sub(east,west),sub(ps[Math.min(h,j+1)][i],ps[Math.max(0,j-1)][i])))
   const m=typeof finish==='function'?finish(i/w,j/h,a,n):finish
   const index=vert(a,n,m,[i/w,1-j/h])
   if(j&&i){let k=index-w-2;tri(k,k+1,index);tri(k,index,index-1)}
 }
}
// Variable radius curved bones and tendons. The last coordinate is radius.
function tendon(path,m,segments=7,rings=0,aspect=1){
 const h=rings||Math.max(5,path.length*2)
 const frame=[]
 let x
 for(let i=0;i<=h;i++){
   const t=i/h,b=curve(path,t),v=unit(sub(curve(path,t+.002),curve(path,t-.002)))
   if(i===0)x=Math.abs(v[0])>.81?[0,1,0]:[1,0,0]
   const z=unit(cross(x,v))
   x=unit(cross(v,z))
   frame.push([b,mul(x,Math.max(.00036,b[3])),mul(z,Math.max(.00036,b[3])*aspect)])
 }
 sheet(segments,h,(u,t)=>{
    const [p,x,z]=frame[Math.round(t*h)]
    return add(p,add(mul(x,Math.sin(u*tau)),mul(z,Math.cos(u*tau))))
 },m)
}

function wail(){
 // Ring profiles of the jaw, cheekbones, orbital ridge and crown.
 const jaw=[
  [-.411,.018,.02,.108],[-.387,.112,.10,.079],[-.33,.146,.123,.065],
  [-.22,.175,.171,.032],[-.114,.195,.197,.019],[-.037,.234,.222,.0],
  [.015,.249,.232,-.007],[.083,.244,.228,-.012],[.157,.261,.254,-.02],
  [.219,.254,.253,-.026],[.305,.218,.222,-.041],[.366,.154,.18,-.057],
  [.403,.083,.109,-.071],[.42,.005,.011,-.084]
 ]
 function skull(u,v){
   const a=u*tau,[h,w,r,o]=curve(jaw,v),x=w*Math.sin(a),ax=Math.abs(x)
   const y=h+Math.sin(a)*.012+.004*Math.cos(a*3+v*6.2)
   const front=clamp(Math.cos(a)*1.67)
   const socket=bell(ax-.109,.075)*bell(y-.076-.17*ax,.068)
   const arch=bell(ax-.116,.102)*bell(y-.165-.22*ax,.039)
   const ridges=bell(ax-.163,.074)*bell(y+.024-.14*ax,.042)
   const nose=bell(x,.037)*bell(y-.026,.108)
   const hollow=bell(ax-.141,.037)*bell(y+.137,.089)
   const scream=Math.hypot(x/.103,(y+.204)/.161)
   const lip=bell(scream-1.03,.106)
   const gap=clamp(1.9-scream*1.97)
   const z=o+r*Math.cos(a)+front*(.024*arch-.088*socket+.036*ridges+.067*nose-.043*hollow+.014*lip+.042*bell(x,.143)*bell(y+.19,.172)-.118*gap)
   return [x,y,z]
 }
 sheet(56,48,skull,(u,v,[x,y,z])=>{
    if(z<.026)return dim(ashen,.73)
    const ax=Math.abs(x)
    const gap=Math.hypot(x/.095,(y+.199)/.153)
    const sockets=Math.hypot((ax-.111)/.085,(y-.078-.162*ax)/.071)
    const track=bell(ax-.12+.012*Math.sin(y*18),.023)*bell(y+.056,.133)
    const patina=.9+.11*Math.cos(y*21+x*10)+.13*rnd()
    const gaunt=clamp((sockets-.76)*1.56+.02)*clamp((gap-.89)*2.5+.06)*(.97-.85*track)
    return dim(tint('#decfb0',28,'plaster',1.23),patina*gaunt)
 })
 for(let i of sides){
   // Eyes set deeply in an asymmetric socket with a wet pinpoint reflection.
   at([i*.106,.094+i*.006,.157],i*.39,()=>{
     oval([0,0,0],[.082,.069,.039],hole,16,9)
     // The pupil remains black. A warped ivory iris catches light under the lid.
     oval([0,-.004,.019],[.051,.032,.033],dim(ashen,.374),18,11)
     const v=i>0?.003:-.005
     at([-.009*i,v,.051],0,()=>{
       oval([0,0,0],[.014,i>0?.016:.019,.007],tint('#c5eed6',25),16,9)
       oval([.002,.001,.006],[.0071,.0121,.006],hole,12,7)
       oval([-.006,.003,.011],.0047,tint('#fff9da',25),8,5)
     })
     tendon([[-.081,-.002,.005,.001],[-.037,.012,.047,.008],[-.006,.021,.052,.013],[.037,.016,.041,.012],[.072,.006,.008,.001]],dim(ashen,.46),8,13)
     tendon([[-.06,-.011,.016,.002],[0,-.021,.047,.009],[.061,-.016,.031,.002]],dim(ashen,.35),7,10)
     tendon([[-.093,.041,.012,.007],[-.019,.083,.056,.017],[.056,.056,.058,.009],[.103,.033,.01,.0009]],dim(ashen,.57),7,15)
   },0,.21*i)
   oval([.026*i,-.021,.251],[.019,.032,.015],hole,10,6)
   // Dark, tapered tracks follow the hollows on each cheek.
   for(let n=0;n<3;n++){
     const x=i*(.09+.027*n)
     tendon([[x,.045,.185,.002],[x,.022,.207-.018*n,.011],[x+.009,-.02,.219-.021*n,.007],[x*i*i,-.087,.186-.028*n,.001]],dim(dried,.5),4)
   }
 }
 // Fine cracks and wet tracks hugging the deformed cheek surface.
 for(let s of sides){
   for(let k=0;k<10;k++){
     const t=k<5?.59:.424
     const points=[]
     const start=(k%5)*.021+.039
     for(let j=0;j<=7;j++){
       const uv=start+j*.0026+.006*Math.sin(j*2+3*k)
       const p=skull(s===1?uv:1-uv,t+j*(k<5?.016:-.023))
       points.push([p[0]*1.009,p[1],p[2]+.003,.00082+.00114*(1.-j/7)])
     }
     tendon(points,dim(dried,.48),4,10)
   }
   for(let j=0;j<4;j++){
     const x=s*(.093+j*.016)
     const path=[[x,.061,.196,.008],[x-.011,.016,.234-.009*j,.007],[x+s*.027,-.041,.207-.007*j,.004],[x+s*.02,-.12,.166-.014*j,.001]]
     tendon(path,j%2===0?tear:dim(dried,.41),6,8)
   }
 }
 // Narrow ragged lip rim, two sets of teeth and thin strings spanning the void.
 for(let s of sides){
    const pc=[]
    for(let j=0;j<=14;j++){
      const a=j*pi/14
      pc.push([.098*s*Math.sin(a)+.004*Math.sin(j*7.),-.201+.146*Math.cos(a),.243-.028*Math.sin(a)-.021*Math.max(0.,-Math.cos(a)),.007+.006*Math.cos(a*5.)**2])
    }
    tendon(pc,dim(dried,.99),7,25)
    for(let j=0;j<3;j++){
      let x=s*(.061+.011*j),h=.086-.023*j
      tendon([[x,-.205-h,.221,.005],[x+.004,-.213,.213,.0013],[x+.003,-.181+h,.223,.005]],dim(bone,.46),4,6)
    }
 }
 oval([.002,-.211,.145],[.087,.139,.057],hole,18,12)
 for(let j of sides){
   for(let i=-4;i<=4;i++){
     if(rnd()<.112)continue
     const x=i*.0185,y=-.206+j*.139*Math.sqrt(1-(x/.094)**2),z=.235-.028*Math.abs(i)/4
     const n=rand(.016,.046)+(Math.abs(i)===3?.019:.0)
     tendon([[x,y+.008*j,z,.012],[x,y-j*n*.37,z+.002,.0073],[x+rand(-.007,.006),y-j*n,z-.003,.0004]],dim(bone,rand(.54,1.0)),5,4)
   }
 }
 // Matted wet hair. A partial cap leaves the high forehead exposed.
 sheet(26,11,(u,t)=>{
   const a=u*tau,v=(1-t)*(.36+.425*clamp(Math.cos(a))+.022*Math.sin(13*a))+t
   const p=skull(u,v)
   return [p[0]*1.09,p[1]+.012,p[2]*1.13-.006]
 },hair)
 for(let j=0;j<57;j++){
    let a=rand(.71,tau-.71)
    const x=Math.sin(a),z=Math.cos(a),len=rand(.29,1.07)*(.85-.22*x)
    const d=rand(.013,.047),k=rand(-.096,.096)
    const ox=(.30+rand(-.016,.035))*x
    const t=[[x*.056,.412,-.097,d*.4],[x*.205,.327,z*.154-.035,d],[x*.269,.142,z*.231-.02,d*.81],[ox,-.135,z*.236+.042,d*.52],[ox+k,-.1-len*.61,z*.234+.013,d*.33],[.79*ox+k,-len,z*.207+rand(-.11,.12),.00045]]
    tendon(t,dim(hair,rand(.46,1.93)),4,10,.41)
 }
 for(let j=0;j<62;j++){
    let a=rand(.682,tau-.691),u=Math.sin(a),v=Math.cos(a),x=u*rand(.246,.344),b=.26*v
    const length=rand(.322,1.36),wave=rand(-.137,.12)
    const chain=[[.058*u,.415,-.079,.005],[.214*u,.313,.152*v,.008],[.269*u,.12,.239*v,.006],[x,-.072,b+.034,.005],[x+wave,-.19-length*.21,b+.142,.004],[x-.053,-length*.72,b+.045,.003],[x+.089,-length,b-.242,.00051]]
    tendon(chain,j%4?hair:wetHair,4,13,.47)
 }
 for(let j=0;j<12;j++){
    const s=j%4===0?-1:1
    const r=s*rand(.123,.232),k=rand(.024,.25),jag=rand(.006,.049)
    tendon([[-r*.23,.425,.001,.01],[r*.35,.363,.17,.018],[.68*r,.276+jag,.237,.013],[r,.151+jag,.211-.067*Math.abs(r),.006],[r+s*.034,.17-k,.203,.0004]],hair,5,9)
 }
}

function torso(){
 const profile=[
   [1.14,.229,.15,-.09],[1.43,.208,.137,-.017],[1.62,.182,.141,.031],
   [1.84,.252,.185,.06],[2.02,.299,.196,.032],[2.21,.331,.222,.014],
   [2.36,.424,.235,-.034],[2.454,.445,.191,-.084],[2.58,.337,.163,-.117],
   [2.719,.167,.125,-.078],[2.753,.062,.055,-.068]
 ]
 sheet(32,29,(u,v)=>{
   const [y,w,d,off]=curve(profile,v)
   const a=u*tau,s=Math.sin(a),c=Math.cos(a)
   const fold=1+.035*Math.sin(a*7+v*9)+.014*Math.cos(a*15+v*5)
   const rib=.012*Math.sin(v*52+Math.abs(s)*7)*bell(v-.5,.24)
   return [w*s*fold+.049*Math.sin(5.34*v),y+.07*s*bell(v-.7,.26),off+(d*fold+rib)*c]
 },(u,v)=>dim(blouse,.7+.2*Math.cos(v*46+u*18)))
 tendon([[0,2.52,-.098,.204],[.019,2.712,-.023,.146],[.037,2.805,.139,.098],[-.011,2.832,.292,.087]],dim(ashen,.7),12,11)
 // Sinews and a prominent high, crooked spine under the collar.
 for(let i of sides){
   tendon([[i*.37,2.42,-.076,.079],[i*.226,2.53,.02,.057],[i*.068,2.696,.054,.031],[i*.057,2.869,.292,.016]],dim(blouse,.86),7)
   tendon([[i*.38,2.379,.078,.025],[i*.253,2.422,.154,.03],[i*.096,2.393,.199,.014],[.0,2.327,.21,.006]],dim(blouse,1.3),7)
 }
 for(let k=0;k<7;k++){
   const t=k/6
   oval([-.05*Math.sin(t*3),2.19+t*.504,-.225-.043*Math.sin(t*2.81)],[.051,.064,.065],dim(blouse,.83),7,5)
 }
 // Apron fitted down the ribcage. A loose pocket, a pin and a dragged belt.
 sheet(22,15,(u,v)=>{
   const x=(u*2-1)*(.194+.012*v)
   const z=.202+.093*Math.sin(v*2.4)-x*x+.01*Math.sin(16*u+v)
   return [x+.031*(1-v),1.61+.683*v+.037*u,z]
 },(u,v)=>dim(cloth,.66+.23*Math.sin(u*18+v*3)),false)
 for(let i of sides){
   tendon([[i*.16,2.28,.237,.027],[i*.194,2.43,.16,.026],[i*.151,2.562,.04,.023],[i*.108,2.61,-.177,.024],[i*.08,2.489,-.29,.02],[-i*.227,1.69,-.178,.014]],cloth,7,12,.51)
   oval([i*.166,2.28,.244],[.019,.023,.012],brass,9,5)
   tendon([[0,1.66,.229,.035],[i*.167,1.654,.18,.041],[i*.231,1.68,.04,.043],[i*.142,1.742,-.119,.038],[0,1.73,-.17,.035]],dried,7)
 }
 // Inverted name tag, apron repair stitch and worn store piping.
 for(let s of sides){
   const rib=[]
   for(let j=0;j<=15;j++){
     let f=j/15
     const x=s*(.182+.007*f)
     rib.push([x+.031*(1-f),1.614+.674*f+(s>0?.037:0),.209+.093*Math.sin(f*2.4)-x*x+.012*Math.sin(8+8*s+f),.0042])
   }
   tendon(rib,dim(bone,.55),5,21)
 }
 for(let j=0;j<12;j++){
   const y=1.798+.015*Math.cos(j*.17)
   rod([-.145+j*.025,y,.302],[-.131+j*.025,y-.01,.301],.002,dim(bone,.66),4)
 }
 at([-.032,1.946,.303],.055,()=>{
    face(zero,.207,.194,tint('#e7d6a7',29,'badge',.9))
 },.05,.035)
 at([.093,2.17,.301],.04,()=>{
    box(zero,[.198,.086,.014],dried,.006)
    face([0,0,.009],.191,.073,tint('#e6d8b6',32,'s:11'))
    rod([-.101,.052,0],[.03,.047,.007],.006,silver)
 },.19,-.145)
 // Ripped skirt ending in drifting strips. No feet or leg silhouettes.
 const base=(u,t)=>{
    const a=tau*u,c=Math.cos(a),s=Math.sin(a)
    const edge=.65+.17*Math.sin(5*a)+.145*Math.sin(14*a-.2)+.12*Math.sin(25*a)
    const h=lin(edge,1.702,t)
    const wave=(1-t)*(1-t),fold=Math.sin(a*13-3*t+Math.cos(a*6))*((1-t)*.052+.008)
    const r=.253+.098*(1-t)+fold
    return [r*s-.143*wave+.044*t,h+.037*Math.cos(a),r*c*.81+.038-wave*(.4+.175*s)]
 }
 sheet(84,16,base,(u,v)=>dim(tint('#5e171a',31),(.35+.61*v)*(.69+.26*Math.sin(13*tau*u-3*v))))
 for(let i=0;i<39;i++){
    const u=(i+rand(-.4,.4))/39,a=tau*u,s=Math.sin(a)
    const low=rand(.068,.61),length=rand(.33,1.28),width=rand(.012,.042)
    const start=base(u,.91),drape=base(u,.48)
    const text=i%6===0
    const p=[
      [...start,width*.64],[...drape,width*1.36],
      [s*.38-.079,.879,drape[2]-.146,width*1.68],
      [s*.43-.131,lin(low,.66,.64),drape[2]-.26*length,width*.92],
      [s*.47-.23,low+.113,drape[2]-.59*length,width*.71],
      [s*.48-.31,low,drape[2]-.94*length,.001]
    ]
    tendon(p,tint(text?'#b2ab95':i%2?'#30171a':'#10161a',31),5,11,.18)
 }
 for(let j=0;j<9;j++){
   const x=rand(-.14,.22),distance=rand(.56,1.7)
   tendon([[x,1.69,-.108,.016],[x+.105,1.5,-.32,.017],[x+.17,1.22,-.61,.011],[x+.13,.89,-distance,.005],[x-.02,.82,-distance-.35,.001]],hair,4,8)
 }
}

function fingers(up,base,sg){
 // A leading index finger and an opposed thumb. The remaining joints curl
 // progressively back toward the palm rather than sitting on a radial fan.
 const P=([x,y,z,r])=>{
   const a=up?-.41:.229
   const d=x*Math.cos(a)-y*Math.sin(a)
   const h=y*Math.cos(a)+x*Math.sin(a)
   return [base[0]+sg*d,base[1]+(up?h:-h),base[2]+z,r]
 }
 const raised=[
   [[-.034,-.087,.016,.056],[-.104,-.015,.066,.044],[-.17,.014,.165,.032],[-.163,.064,.224,.022],[-.141,.117,.244,.009],[-.113,.15,.231,.0005]],
   [[-.052,.062,-.025,.033],[-.096,.175,.055,.029],[-.126,.211,.193,.024],[-.146,.179,.301,.016],[-.153,.142,.365,.009],[-.145,.087,.397,.0005]],
   [[-.006,.065,-.016,.036],[.001,.193,.089,.032],[-.019,.192,.254,.022],[-.046,.125,.351,.017],[-.047,.069,.391,.01],[-.052,.011,.408,.0005]],
   [[.041,.057,-.028,.032],[.087,.168,.037,.028],[.098,.16,.189,.023],[.068,.083,.266,.016],[.045,.036,.291,.009],[.031,-.018,.302,.0005]],
   [[.077,.014,-.044,.029],[.162,.096,.032,.023],[.184,.083,.154,.019],[.153,.031,.219,.013],[.124,-.011,.228,.008],[.094,-.064,.214,.0005]]
 ]
 const low=[
   [[-.044,-.089,.027,.052],[-.114,-.027,.036,.041],[-.165,.047,.103,.03],[-.143,.111,.182,.021],[-.131,.122,.218,.008],[-.102,.126,.238,.0006]],
   [[-.065,.044,.009,.032],[-.128,.218,.019,.029],[-.124,.338,.073,.021],[-.115,.391,.158,.016],[-.083,.411,.206,.008],[-.077,.415,.248,.0006]],
   [[-.019,.056,-.008,.035],[-.054,.22,-.025,.028],[-.057,.362,.022,.021],[-.03,.434,.123,.015],[-.014,.449,.165,.009],[-.005,.455,.218,.0006]],
   [[.032,.064,-.018,.032],[.034,.218,-.019,.028],[.049,.339,.023,.021],[.062,.393,.104,.016],[.06,.397,.15,.009],[.057,.382,.193,.0006]],
   [[.064,.034,-.036,.026],[.11,.139,-.063,.024],[.124,.228,-.031,.021],[.138,.273,.043,.012],[.137,.315,.078,.009],[.12,.309,.128,.0006]]
 ]
 const palette=(u,t)=>dim(ashen,(.72+.124*Math.cos(t*16+u*6))*(1-.57*t))
 for(const [j,nodes]of (up?raised:low).entries()){
   const chain=nodes.map(P)
   const root=P([.0,-.123,-.045,.014])
   const kn=chain[0]
   const knuckle=chain[1]
   // Stringy skin and tendons run uninterrupted from wrist to nail.
   tendon([root,[...mix(root,kn,.54).slice(0,3),.026],...chain.slice(0,4)],palette,10,19,.92)
   for(let m=0;m<3;m++){
     const b=chain[m],r=b[3]*1.11
     oval(b,[r,r*1.07,r],dim(ashen,.81-m*.151),8,6)
   }
   const under=add(kn,[0,0,.02])
   const cord=[P([0,-.115,.009,.008]),[...under,.011],[...add(knuckle,[0,0,.024]),.006],[...chain[2].slice(0,3),.001]]
   tendon(cord,dim(ashen,.81),5,8)
   const rim=[...mix(chain[2],chain[3],.81).slice(0,3),.0184]
   tendon([rim,chain[3],chain[4],chain[5]],(u,t)=>dim(bone,.36+.49*t+.11*Math.cos(15*u)),7,9,.65)
   if(j>1){
      const left=(up?raised:low)[j-1].map(P)
      const a=chain[0],b=left[0],c=mix(left[0],left[1],j>2?.36:.25),d=mix(chain[0],chain[1],.26)
      quad(a,b,c,d,dim(ashen,.56))
   }
 }
}
function arm(s){
 group(s<0?'Reaching claw':'Slack claw',s<0?8:9)
 const up=s<0
 const root=[0,.017,0,.162],a=[s*.12,-.177,-.001,.148]
 const elbow=up?[-.369,-.628,-.037,.104]:[.336,-.697,-.066,.097]
 const crest=up?[-.373,-.715,.136,.105]:[.336,-.923,.069,.111]
 const wrist=up?[-.203,-.513,.698,.059]:[.218,-1.469,.384,.056]
 const tip=up?[-.157,-.375,.881,.078]:[.142,-1.669,.454,.067]
 const cuff=mix(elbow,crest,.68)
 const sleeve=[root,a,[s*.195,-.328,-.056,.14],mix(a,elbow,.76),elbow,cuff]
 sheet(23,22,(u,t)=>{
   const v=curve(sleeve,t),r=v[3]*(1+.072*Math.sin(u*49+5*t)+.091*Math.sin(t*37+u*4))
   const rr=r*(.97+.42*t**4)
   return [v[0]+Math.sin(u*tau)*rr,v[1]+Math.sin(10*u)*.015+.054*Math.sin(u*tau*6)*t**7,v[2]+Math.cos(u*tau)*rr]
 },(u,t)=>dim(blouse,.66+.25*Math.sin(18*u+7*t)+.109*Math.sin(t*34)))
 oval(root,[.159,.153,.172],dim(blouse,.91),15,9)
 for(let k=0;k<9;k++){
   const x=elbow[0]+rand(-.093,.086),z=rand(-.085,.014)
   tendon([[x,elbow[1]+.116,z,.026],[x+.016,elbow[1]-.096,z+.012,.019],[x-.012,elbow[1]-rand(.211,.414),.036,.001]],dim(blouse,1.26),5,6,.35)
 }
 const midway=mix(crest,wrist,.37),boneEnd=mix(crest,wrist,.778)
 const path=[elbow,crest,[...midway.slice(0,3),.079],[...boneEnd.slice(0,3),.049],wrist,[...mix(wrist,tip,.66).slice(0,3),.082],tip]
 const patina=(u,t)=>dim(ashen,.728+.151*Math.sin(11.*u+7.*t)+.08*Math.sin(t*16))
 tendon(path,patina,16,24,.93)
 const direction=unit(sub(wrist,crest))
 const h=unit(cross(direction,[1,0,0])),b=unit(cross(direction,h))
 for(let j=0;j<10;j++){
   const angle=tau*j/10
   const offset=add(mul(h,Math.cos(angle)),mul(b,Math.sin(angle)))
   const along=path.slice(1).map((p,k)=>{
     const point=add(p,mul(offset,p[3]*(.909+.047*Math.sin(k+angle))))
     return [...point,k===5?.003:k===0?.011:.006+.004*Math.cos(k+j)]
   })
   tendon(along,dim(j%3?ashen:dried,j%3?.84:.47),5,13,.82)
 }
 const palm=add(wrist,mul(sub(tip,wrist),.722))
 at(palm,up?.11:-.19,()=>oval(zero,[.102,.165,.061],dim(ashen,.692),14,10),up?.865:-.353,up?-.196:-.307)
 fingers(up,tip,s)
}
export function apparition(){
 group('The last clerk',7)
 torso()
 at([-.026,2.838,.302],-.057,wail,.193,.247)
 arm(-1)
 arm(1)
 group('Drift beneath the apron',15)
 for(let i=0;i<28;i++){
    const size=rand(.65,2.18),x=rand(-.64,.64),y=rand(.29,.87),z=rand(-1.32,.42)
    at([x,y,z],rand(-pi,pi),()=>face(zero,size,rand(.51,.89),tint('#497d81',3,[0,0,1,1],rand(.27,.69))))
 }
}
