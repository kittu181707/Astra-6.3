// The last employee. Build a curved surface with a continuous normal field;
// pinches, ridges and the folds in the sockets are part of the mesh.
import {pi,tau,rnd,rand,pick,sides,zero,add,sub,mul,cross,unit,group,at,quad,rod,box,oval,face,vert,tri,tint,dim,uvRegion} from './geometry.mjs'
import {brass} from './station.mjs'
const clamp=x=>Math.min(1,Math.max(0,x))
const lin=(a,b,f)=>a+(b-a)*f
const mix=(p,q,f)=>p.map((a,i)=>lin(a,q[i],f))
const bell=(x,w)=>Math.exp(-((x/w)**2))
const bone=tint('#dbcfac',32),ashen=tint('#adae9d',28)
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
    const patina=.77+.14*Math.cos(y*21+x*10)+.12*rnd()
    const gaunt=clamp((sockets-.76)*1.56+.02)*clamp((gap-.89)*2.5+.06)*(.97-.85*track)
    return dim(tint('#decfb0',28,'plaster',1.23),patina*gaunt)
 })
 for(let i of sides){
   // Eyes set deeply in an asymmetric socket with a wet pinpoint reflection.
   at([i*.106,.094+i*.006,.157],i*.39,()=>{
     oval([0,0,0],[.082,.069,.039],hole,16,9)
     oval([0,-.004,.019],[.046,.037,.031],dim(ashen,.21),14,8)
     oval([-.008*i,-.006,.049],[.015,.021,.008],tint('#b9e9db',25),10,6)
     oval([i*.002,.003,.052],[.005,.005,.006],tint('#fffbe6',25),6,4)
     tendon([[-.075,-.002,.005,.001],[-.006,.049,.032,.009],[.071,.006,.009,.001]],dim(ashen,.60),5)
   },0,.21*i)
   oval([.026*i,-.021,.251],[.019,.032,.015],hole,10,6)
   // Dark, tapered tracks follow the hollows on each cheek.
   for(let n=0;n<3;n++){
     const x=i*(.09+.027*n)
     tendon([[x,.045,.185,.002],[x,.022,.207-.018*n,.011],[x+.009,-.02,.219-.021*n,.007],[x*i*i,-.087,.186-.028*n,.001]],dim(dried,.5),4)
   }
 }
 oval([.002,-.211,.145],[.087,.139,.057],hole,18,12)
 for(let j of sides){
   for(let i=-4;i<=4;i++){
     if(rnd()<.19)continue
     const x=i*.0185,y=-.206+j*.139*Math.sqrt(1-(x/.094)**2),z=.235-.028*Math.abs(i)/4
     const n=rand(.016,.054)
     tendon([[x,y+.001*j,z,.010],[x,y-j*n*.37,z+.002,.0073],[x+rand(-.007,.006),y-j*n,z-.003,.0004]],dim(bone,rand(.54,1.0)),5,4)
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

function arm(s){
 group(s<0?'Reaching claw':'Slack claw',s<0?8:9)
 const up=s<0
 // The claw on one side curls upward, the other hangs almost to the tile.
 const root=[0,.017,0,.16],a=[s*.115,-.177,-.001,.149]
 const elbow=up?[-.37,-.617,-.043,.095]:[.336,-.697,-.066,.089]
 const crest=up?[-.326,-.703,.112,.089]:[.315,-.923,.059,.104]
 const wrist=up?[-.154,-.47,.703,.059]:[.218,-1.528,.39,.056]
 const tip=up?[-.139,-.32,.842,.071]:[.152,-1.724,.474,.051]
 const cuff=mix(elbow,crest,.87)
 const sleeve=[root,a,[s*.195,-.328,-.056,.14],mix(a,elbow,.76),elbow,cuff]
 sheet(17,16,(u,t)=>{
   const v=curve(sleeve,t),r=v[3]*(1+.073*Math.sin(u*49+5*t)+.091*Math.sin(t*37+u*4))
   const rr=r*(.97+.42*t**4)
   return [v[0]+Math.sin(u*tau)*rr,v[1]+Math.sin(10*u)*.015+.054*Math.sin(u*tau*6)*t**7,v[2]+Math.cos(u*tau)*rr]
 },(u,t)=>dim(blouse,.52+.33*Math.sin(18*u+7*t)+.109*Math.sin(t*34)))
 oval(root,[.155,.151,.17],dim(blouse,.83),11,8)
 for(let k=0;k<5;k++){
   const x=elbow[0]+rand(-.084,.064)
   tendon([[x,elbow[1]+.116,-.01,.027],[x+.016,elbow[1]-.109,.012,.016],[x-.012,elbow[1]-rand(.193,.394),.036,.001]],dim(blouse,.91),4,5)
 }
 tendon([elbow,crest,mix(crest,wrist,.41),[...mix(crest,wrist,.817).slice(0,3),.041],wrist,tip],dim(ashen,.79),12,14,.94)
 for(let j=-1;j<=1;j++){
   const d=mul(up?[j*.048,-.06,.012]:[j*.043,.012,.067],1)
   tendon([[...add(crest,d),.016],[...add(mix(crest,wrist,.36),d),.021],[...add(mix(crest,wrist,.81),mul(d,.6)),.011],[...add(wrist,mul(d,.57)),.014],[...add(tip,mul(d,.78)),.006]],dim(ashen,.69+.19*j),5,8)
 }
 const palm=add(wrist,mul(sub(tip,wrist),.73))
 at(palm,0,()=>oval(zero,[.107,.147,.057],dim(ashen,.77),10,8),up?.88:-.26)
 const P=(x,y,z,w)=>[tip[0]+s*x,tip[1]+(up?y+.07*x:-y),tip[2]+z,w]
 for(let k=0;k<5;k++){
    const l=k-2,spread=up?.077:.058,scale=k===0?.63:k===1?.92:k===2?1:k===3?.92:.78
    const long=scale*(up?.29:.387)
    const ring=P(l*spread,long*.473,k===0?.096:.078,.021)
    const end=P(l*(spread+.016),long*.8,k===0?.167:.082,.018)
    const nail=P(l*(spread+.011),long*.954,.146,.014)
    const hook=P(l*(spread-.005),long*(up?.838:.968),.238,.00045)
    const knuckle=P(l*.037,-.029,0,.029)
    tendon([knuckle,ring,end,nail],(u,t)=>dim(ashen,.82-.52*t),7,9)
    oval(ring,[.024,.029,.024],dim(ashen,.61),7,5)
    tendon([nail,P(l*(spread+.008),long,.182,.010),hook],bone,6,5)
 }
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
