import * as T from 'three'
import { clamp, strideRate, type Pose } from './sim.ts'
import { Kit, paint, type XYZ, gold, lightGold, bronze, black, slate, PI, ivory, orange, diamond } from './model.ts'

const hood=0x101729, leather=0x1a2535, fabric=0x243046, boot=0x0b1321, glove=0x101724
const red=0xc42513, bright=0xff6d2e, steel=0x7a8da2
const torso=0, head=1, thigh=2, shin=4, arm=6, forearm=8, tail=10, loot=16, badge=17, ankle=18
const femur=.394, tibia=.353

function mask(b:Kit){
  // The porcelain face is built as a fan of asymmetric bevels around a central ridge.
  b.orb(0,.042,-.044,.349,.372,.34,hood,0,-.16,0,0,2)
  b.orb(0,.02,.027,.297,.325,.239,boot)
  b.orb(0,-.156,-.11,.37,.21,.312,leather)
  const crown:XYZ=[0,.289,.292], brow:XYZ=[0,.111,.394], nose:XYZ=[0,-.067,.433], chin:XYZ=[0,-.263,.306]
  function face(a:XYZ,d:XYZ,e:XYZ,col:number,m:number){
    const orientation=(d[0]-a[0])*(e[1]-a[1])-(e[0]-a[0])*(d[1]-a[1])
    if(orientation<0)b.tri(a,e,d,col,m)
    else b.tri(a,d,e,col,m)
  }
  for(const s of [-1,1]){
    const temple:XYZ=[.254*s,.175,.268],cheek:XYZ=[.204*s,-.107,.263]
    const tip:XYZ=[.222*s,.102,.306],inner:XYZ=[.034*s,.008,.387],low:XYZ=[.115*s,-.034,.361]
    const upper:XYZ=[.1*s,.072,.374],corner:XYZ=[.191*s,.005,.329]
    face(crown,temple,brow,0xfff4d7,.28)
    face(brow,temple,tip,ivory,.21)
    face(brow,tip,upper,0xffeed8,.28)
    face(brow,upper,inner,0xffe8cd,.3)
    face(inner,upper,tip,0x030712,2)
    face(inner,tip,low,0x020710,2)
    face(low,tip,corner,0x101723,2)
    face(inner,brow,nose,0xf9e7d4,.5)
    face(inner,nose,low,0xffe8cc,.32)
    face(low,nose,chin,ivory,.2)
    face(low,chin,cheek,0xf3ccb1,.19)
    face(low,cheek,corner,0xe9d2b4,.32)
    face(corner,temple,tip,0xf8ebce,.27)
    face(cheek,temple,corner,ivory,.32)
    // A projecting folded hood shades the top of the porcelain. Shape each
    // panel around the opening so the profile carries through the side view.
    const point:XYZ=[0,.319,.432], peak:XYZ=[0,.464,-.035]
    const fold:XYZ=[s*.269,.321,.126], back:XYZ=[s*.308,.128,-.243]
    const flare:XYZ=[s*.407,.118,.287], hem:XYZ=[s*.321,-.19,.152]
    const opening:XYZ=[s*.247,.143,.352], edge:XYZ=[s*.213,-.139,.276]
    const lowFold:XYZ=[s*.286,-.274,-.153]
    b.tri(point,opening,flare,hood,.09)
    b.tri(point,flare,fold,leather,.24)
    b.tri(point,fold,peak,hood,.16)
    b.tri(peak,fold,back,fabric,.2)
    b.tri(peak,back,[0,.239,-.381],hood,.28)
    b.tri(fold,flare,back,0x162237,.17)
    b.tri(flare,back,hem,leather,.11)
    b.tri(back,hem,lowFold,hood,.27)
    b.tri(flare,opening,hem,0x0b111c,.075)
    b.tri(opening,edge,hem,black,.16)
    b.quad(edge,hem,lowFold,chin,hood)
    b.quad(crown,point,opening,temple,black,.11)
    b.quad(temple,opening,edge,cheek,0x070914,.1)
    b.quad(cheek,edge,[0,-.278,.187],chin,black)
    b.pole(point,opening,.010,slate,.43)
    b.pole(opening,edge,.014,hood,.25)
    b.pole(point,peak,.007,leather,.24)
    b.pole([s*.028,.31,.399],[.26*s,.299,.128],.0058,slate,.15)
    b.pole([s*.262,.296,.116],[s*.316,.128,-.212],.007,hood,.17)
    b.pole([s*.35,.179,.253],[s*.341,.127,.238],.013,bronze,.83)
    // The lower mask sits inside the hood. Bevel the two edges of the jaw.
    b.pole([s*.18,-.122,.286],[s*.015,-.249,.308],.006,0xd09a5f,.66,.003)
    b.tri([s*.045,.091,.401],[s*.135,.16,.359],[s*.146,.156,.35],0xe7c394,.56)
  }
  b.pole([0,.37,.064],[0,.344,-.213],.015,slate,.2)
}
function helmet(b:Kit){
  b.orb(0,-.041,0,.245,.3,.238,boot)
  b.orb(0,.03,.105,.267,.14,.236,black,.9)
  b.box(0,.018,.317,.325,.066,.05,0xff4228,2)
  for(const s of [-1,1]){
    b.box(s*.19,.018,.277,.127,.066,.048,0xff9437,2,0,s*.64)
    b.cyl(s*.26,.04,0,.113,.107,.068,slate,.77,10,0,0,PI/2)
    b.cyl(s*.298,.04,0,.052,.052,.054,gold,.88,10,0,0,PI/2)
  }
  b.cyl(0,.171,-.008,.309,.276,.14,0x27344c,.33,10)
  b.cyl(0,.249,-.014,.28,.342,.109,slate,.54,10,-.17)
  b.cyl(0,.124,0,.289,.27,.034,gold,1,10)
  b.orb(0,.103,.215,.311,.046,.218,boot,.56,.22)
  b.box(0,.19,.29,.091,.095,.022,lightGold,.67,0,0,PI/4)
}
export function figure(isGuard=false,stone=0x3eeaff){
  const b=new Kit(), tunic=isGuard?0x334565:fabric
  b.bone=torso
  // Fitted jacket, belt, buckle and cross-body equipment.
  b.orb(0,.019,0,.249,.17,.161,leather)
  b.orb(0,.286,0,isGuard?.32:.264,.38,.17,tunic,0,-.045)
  b.orb(0,.454,0,.332,.188,.185,leather)
  b.orb(0,.085,0,.27,.085,.19,boot)
  b.box(.006,.096,.183,.123,.074,.027,bronze,.82)
  b.box(.006,.096,.199,.092,.055,.009,lightGold,.9)
  b.box(.006,.096,.207,.072,.039,.01,boot,.18)
  b.box(0,.34,-.163,.33,.38,.134,hood,.15)
  b.box(0,.345,-.238,.264,.293,.026,leather,.55)
  b.box(0,.387,.165,.32,.24,.072,isGuard?slate:hood,.32)
  for(const s of [-1,1]) {
    b.box(s*.193,.14,-.11,.095,.149,.115,black,.37)
    b.box(s*.201,.152,-.165,.076,.016,.029,steel,.72)
    b.box(s*.12,.376,-.158,.057,.39,.071,boot,.7,0,0,s*-.26)
    b.cyl(s*.229,.142,.05,.047,.043,.14,leather,.21,8)
    const lapel:XYZ=[.19*s,.47,.191]
    const seam:XYZ=[.029*s,.234,.195]
    b.tri(lapel,seam,[.222*s,.37,.12],slate,.18)
    b.tri(lapel,[s*.12,.53,.172],seam,leather,.27)
    b.pole(lapel,seam,.007,isGuard?gold:slate,.72)
    b.box(s*.172,.27,.135,.089,.017,.023,slate,.74,0,s*.36)
    b.box(s*.185,.006,-.077,.144,.19,.13,leather,.4,.3,0,s*.18)
    b.box(s*.185,.028,-.146,.141,.053,.044,boot,.25,.3,0,s*.18)
    b.box(s*.185,.017,-.172,.031,.034,.016,bronze,.87,0,0,PI/4)
    if(!isGuard){
      b.tri([s*.227,.323,-.015],[s*.295,-.144,-.197],[s*.012,-.145,-.27],hood,.16)
      b.tri([s*.227,.323,-.015],[s*.012,-.145,-.27],[0,.348,-.17],leather,.24)
      b.tri([s*.227,.323,-.015],[s*.295,-.144,-.197],[s*.283,-.061,.032],leather,.19)
      b.pole([s*.295,-.144,-.197],[s*.012,-.145,-.27],.008,slate,.48)
    }
  }
  b.box(0,.32,.205,.068,.573,.042,0x392421,.45,0,0,-.79)
  b.box(.092,.405,.229,.088,.084,.021,lightGold,.85,0,0,-.79)
  b.box(.092,.405,.241,.066,.057,.009,boot,.35,0,0,-.79)
  b.box(.092,.405,.246,.011,.059,.01,bronze,.89,0,0,-.79)
  b.pole([-.168,.11,.223],[.201,.48,.224],.004,bronze,.31)
  b.pole([-.195,.151,.223],[.161,.516,.224],.004,bronze,.31)
  b.bone=head
  if(isGuard)helmet(b); else mask(b)
  b.bone=torso
  if(!isGuard){
    b.orb(0,.567,0,.348,.124,.293,red,.08,.12)
    b.orb(.012,.611,.029,.343,.098,.292,orange,.18,-.049,.09,-.144)
    b.orb(.18,.597,-.221,.131,.108,.124,bright)
    for(const s of [-1,1]){
      b.tri([s*.317,.639,.085],[s*.249,.507,.183],[.042,.421,.263],0xc33518,.15)
      b.tri([s*.317,.639,.085],[.042,.421,.263],[-.026,.555,.334],s>0?0xf34216:0xe83510,.12)
      b.tri([s*.317,.639,.085],[-.026,.555,.334],[.024,.636,.313],s>0?0xff561c:0xe93b0a,.16)
    }
    b.pole([-.273,.598,.202],[.04,.471,.293],.009,0xff9c42,.22,.003)
    b.pole([.289,.616,.148],[.04,.471,.293],.013,red,.13,.009)
    for(let k=0;k<6;k++){
      b.bone=tail+k
      const w=k<3?.135:.094, l=k<3?.327:.229
      const r=k%3===2?w*.74:w
      b.quad([-w,0,0],[0,.035,0],[0,.035,-l],[-r,0,-l],0xdf3510,.055)
      b.quad([0,.035,0],[w,0,0],[r,0,-l],[0,.035,-l],orange,.18)
      b.quad([w*.74,.013,0],[w*.83,.01,0],[r*.83,.01,-l],[r*.74,.013,-l],0xffbb4b,.21)
      if(k%3===2){
        b.tri([-r,0,-l],[0,.035,-l],[-r*.64,-.015,-l-.066],red,.05)
        b.tri([0,.035,-l],[r,0,-l],[r*.86,-.017,-l-.137],bright,.1)
      }
    }
    b.bone=loot
    diamond(b,0,0,0,.157,stone,true)
  }else{
    b.box(0,.402,-.255,.243,.039,.023,0xff552f,2)
    b.box(0,.476,.191,.22,.045,.05,lightGold,1)
    b.box(.155,.567,-.085,.092,.191,.079,boot)
    b.pole([.155,.642,-.085],[.17,.885,-.096],.012,steel)
    b.bone=badge
    b.box(0,0,0,.11,.13,.045,gold,1,0,0,PI/4)
  }
  for(let i=0;i<2;i++){
    const s=i===1?1:-1
    b.bone=thigh+i
    b.pole([0,.01,0],[0,-.395,0],.121,tunic,.08,.094,9)
    b.orb(0,-.135,0,.132,.178,.12,tunic)
    b.cyl(0,-.249,0,.126,.12,.057,boot,.24,9)
    if(i===0)b.box(-.098,-.177,.027,.077,.151,.148,leather,.27)
    b.bone=shin+i
    b.orb(0,-.022,.054,.104,.108,.096,leather,.51)
    b.pole([0,-.019,0],[0,-.364,0],.103,boot,.14,.083,9)
    b.cyl(0,-.162,0,.104,.11,.069,slate,.4,8)
    b.bone=ankle+i
    b.orb(0,0,.064,.112,.091,.189,boot,.24)
    b.box(0,-.064,.059,.178,.043,.29,leather,.18)
    b.box(0,-.016,.112,.164,.057,.143,hood,.32,.14)
    b.box(0,.017,.123,.138,.021,.018,slate,.37,.12)
    b.cyl(0,.036,0,.096,.102,.047,leather,.35,9)
    b.bone=arm+i
    b.orb(.014*s,0,0,.139,.14,.15,tunic,.12)
    b.pole([0,0,0],[s*.03,-.289,0],.112,tunic,.06,.078,9)
    b.cyl(s*.017,-.102,0,.116,.109,.06,isGuard?lightGold:leather,.27,8)
    b.cyl(s*.025,-.101,0,.122,.116,.016,isGuard?bronze:slate,.78,10)
    b.box(s*.134,-.034,.029,.026,.094,.076,isGuard?bronze:slate,.68,.22,0,-s*.05)
    b.box(s*.15,-.032,.03,.018,.039,.038,isGuard?lightGold:bronze,.7,.78)
    b.bone=forearm+i
    b.pole([0,0,0],[0,-.262,0],.094,leather,.25,.072,8)
    b.cyl(0,-.168,0,.095,.087,.086,boot,.43,8)
    b.orb(0,-.285,.026,.086,.116,.097,glove,.12)
    b.orb(-s*.058,-.256,.065,.046,.065,.048,glove)
    b.box(s*.069,-.156,.039,.053,.097,.07,leather,.41,.04,.21)
    b.box(s*.088,-.166,.054,.026,.038,.049,bronze,.8,.04,.21)
    for(let j=0;j<3;j++)b.orb(s*.027,-.255-j*.04,.097,.057,.028,.041,leather,.18)
    if(isGuard && i===1) {
      b.cyl(.012,-.311,.031,.074,.053,.347,slate,.86,9)
      b.cyl(.012,-.115,.031,.102,.077,.078,black,.5,9)
      b.cyl(.012,-.068,.031,.083,.083,.036,ivory,2,9)
    }
  }
  return b.geometry(true)
}
const local=new T.Matrix4(), euler=new T.Euler(), scaleGem=new T.Vector3()
export class Figure{
  bones=Array.from({length:20},()=>new T.Matrix4())
  mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  guard:boolean
  constructor(g:T.BufferGeometry,guard=false,echo=false){
    this.guard=guard
    this.mesh=new T.Mesh(g,paint(this.bones,echo))
    this.mesh.frustumCulled=false
  }
  private bone(i:number,parent:number,x:number,y:number,z:number,rx=0,ry=0,rz=0){
    local.makeRotationFromEuler(euler.set(rx,ry,rz,'YXZ')).setPosition(x,y,z)
    if(parent<0)this.bones[i].copy(local)
    else this.bones[i].multiplyMatrices(this.bones[parent],local)
  }
  jewel(out:T.Vector3){
    return this.mesh.localToWorld(out.setFromMatrixPosition(this.bones[loot]))
  }
  place(a:Pose,time:number,alpha=1,carry=false,alert=0,stun=false,victory=0){
    const guard=this.guard
    const {mesh}=this
    mesh.visible=alpha>.001
    if(!mesh.visible)return
    mesh.position.set(a.x,.018,a.z)
    mesh.rotation.y=a.yaw
    mesh.material.uniforms.clock.value=time
    mesh.material.uniforms.opacity.value=alpha
    mesh.material.uniforms.alarm.value=alert
    const k=Math.min(1,a.speed/4.2),stride=a.stride,wave=Math.sin(stride)*k
    const dash=a.dashing, breath=Math.sin(time*3.36)
    const run=clamp((a.speed-1.2)/3.6,0,1),moving=clamp(a.speed/1.35,0,1)
    const rest=(guard?.813:.775)+.008*breath
    const bob=.728-.029*run-(.022+.013*run)*Math.cos(stride*2)
    const hips=dash?.51:rest+(bob-rest)*moving
    const pitch=dash?.92:stun?.53:(guard?.069:.207)+k*.202
    this.bone(torso,-1,0,hips,0,pitch,wave*.19,wave*.058)
    this.bone(head,torso,0,.884,.026,-pitch-(guard?.066:.196)+.056*breath,stun?time*1.94:.139*Math.sin(time*2.03)*(1-k),0)
    this.bone(badge,torso,-.113,.36,.22)
    for(let i=0;i<2;i++){
      const s=i===0?-1:1
      // In stance the foot moves back one world unit for each unit of
      // travel. Solve the knee triangle against the floor, then level the
      // boot. In swing, the ankle rises sooner so the heel clears first.
      const phase=(stride+PI*(i+1))%(2*PI)-PI
      const stance=1.64-.45*run,rate=strideRate(a.speed)
      const onGround=Math.abs(phase)<=stance
      const cycle=(phase<0?phase+2*PI:phase)-stance
      const progress=onGround?0:cycle/(2*(PI-stance))
      const lift=Math.sin(PI*progress)
      const z=onGround?-phase/rate:-stance*Math.cos(progress*PI)/rate
      const fore=s*.064*(1-moving)+moving*z
      const toe=moving*lift*(.23+.59*run)*Math.cos(PI*progress*.84)
      const up=moving*lift*(.164+.126*run+.065*Math.cos(PI*progress))
      const down=hips-.079-up
      const cosine=(fore*fore+down*down-femur*femur-tibia*tibia)/(2*femur*tibia)
      const knee=dash?(i===0?.79:1.11):Math.acos(clamp(cosine,-.99,.999))
      const upper=dash?(i===0?-1.45:.83):
        -Math.atan2(fore,down)-Math.atan2(tibia*Math.sin(knee),femur+tibia*Math.cos(knee))
      this.bone(thigh+i,-1,s*.129,hips,0,upper,0,s*.042)
      this.bone(shin+i,thigh+i,0,-femur,0,knee)
      this.bone(ankle+i,shin+i,0,-tibia,0,dash?(i===0?.45:-.59):toe-upper-knee,0,-s*.042)
      const swing=guard&&i===1?-.1:(guard?.83:1.02)*wave*s
      const raise=i===0?victory:0
      const upperArm=dash?.83:swing+.23
      const lowerArm=guard&&i===1?-1.49:dash?-.12:-.57-k*.84
      this.bone(arm+i,torso,s*.302,.461,0,upperArm+(-1.16-upperArm)*raise,0,s*(.172+k*.135))
      this.bone(forearm+i,arm+i,.029*s,-.29,0,lowerArm+(-1.98-lowerArm)*raise)
    }
    if(!guard){
      for(let i=0;i<6;i++){
        const j=i%3,l=i<3?.327:.229
        const ripple=Math.sin(time*6+i*.81)
        if(j===0)this.bone(tail+i,torso,.154,.61,-.169,-pitch-.31+k*.51+ripple*.12,
          i===0?-1.07+.83*k:-.53+.43*k,i===0?.52:-.54)
        else this.bone(tail+i,tail+i-1,0,0,-l,.29*ripple+.035,.24*Math.cos(time*4-i),.24*ripple)
      }
      this.bone(loot,torso,0,.318,-.292,0,time*3.46)
      if(!carry)this.bones[loot].makeScale(0,0,0)
      else if(victory>0){
        const j=this.bones[loot].elements
        const x=j[12]*(1-victory)-.375*victory-.39*Math.sin(PI*victory)
        const y=j[13]*(1-victory)+(1.645+.022*Math.sin(time*6))*victory
        const z=j[14]*(1-victory)+.449*victory
        this.bone(loot,-1,x,y,z,.12,time*3.46)
        this.bones[loot].scale(scaleGem.setScalar(1+.25*victory))
      }
    }
  }
}
