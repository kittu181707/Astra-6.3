import * as T from 'three'
import type { Pose } from './sim.ts'
import { Kit, paint, type XYZ, gold, lightGold, bronze, black, slate, PI, ivory, orange, diamond } from './model.ts'

const hood=0x101729, leather=0x1a2535, fabric=0x243046, boot=0x0b1321, glove=0x101724
const red=0xc42513, bright=0xff6d2e, steel=0x7a8da2
const torso=0, head=1, thigh=2, shin=4, arm=6, forearm=8, tail=10, loot=16, badge=17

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
    b.quad(crown,[0,.38,.08],[.312*s,.183,.12],temple,hood)
    b.quad(temple,[.312*s,.183,.12],[.303*s,-.155,.084],cheek,leather)
    b.quad(cheek,[.303*s,-.155,.084],[0,-.278,.187],chin,black)
    b.pole([0,.302,.31],[s*.266,.177,.28],.028,black,.43)
    b.pole([s*.266,.177,.28],[s*.237,-.112,.237],.032,hood,.27)
    // Tailored seam, cowl and brass earpiece.
    b.pole([0,.34,.131],[.303*s,.159,.152],.022,slate,.49)
    b.pole([.303*s,.159,.152],[.304*s,-.16,.115],.024,leather,.18)
    b.cyl(.298*s,-.024,.04,.069,.069,.047,bronze,.88,8,0,0,PI/2)
    b.pole([0,.39,-.068],[.231*s,.258,-.202],.012,leather,.2)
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
export function figure(isGuard=false){
  const b=new Kit(), tunic=isGuard?0x334565:fabric
  b.bone=torso
  // Fitted jacket, belt, buckle and cross-body equipment.
  b.orb(0,.019,0,.249,.17,.161,leather)
  b.orb(0,.286,0,isGuard?.32:.264,.38,.17,tunic,0,-.045)
  b.orb(0,.454,0,.332,.188,.185,leather)
  b.orb(0,.085,0,.27,.085,.19,boot)
  b.box(.006,.096,.183,.123,.074,.027,gold,.82)
  b.box(0,.34,-.163,.33,.38,.134,hood,.15)
  b.box(0,.345,-.238,.264,.293,.026,leather,.55)
  b.box(0,.387,.165,.32,.24,.072,isGuard?slate:hood,.32)
  for(const s of [-1,1]) {
    b.box(s*.193,.14,-.11,.095,.149,.115,black,.37)
    b.box(s*.201,.152,-.165,.076,.016,.029,steel,.72)
    b.box(s*.12,.376,-.158,.057,.39,.071,boot,.7,0,0,s*-.26)
    b.cyl(s*.229,.142,.05,.047,.043,.14,leather,.21,8)
  }
  b.box(0,.32,.205,.068,.573,.042,0x392421,.45,0,0,-.79)
  b.box(.092,.405,.229,.076,.081,.021,gold,.71,0,0,-.79)
  b.bone=head
  if(isGuard)helmet(b); else mask(b)
  b.bone=torso
  if(!isGuard){
    b.orb(0,.567,0,.348,.124,.293,red,.08,.12)
    b.orb(.012,.611,.029,.343,.098,.292,orange,.18,-.049,.09,-.144)
    b.orb(-.18,.597,-.221,.131,.108,.124,bright)
    for(let k=0;k<6;k++){
      b.bone=tail+k
      const w=k<3?.135:.094, l=k<3?.327:.229
      b.quad([-w,0,0],[w,0,0],[w*.88,-.024,-l],[-w,.008,-l],k%2===0?orange:0xff4015,.055)
      b.tri([-w,0,0],[-w,.008,-l],[0,.044,-l],bright,.06)
      if(k%3===2)b.tri([-w,.008,-l],[w*.88,-.024,-l],[w*.67,-.043,-l-.137],orange)
    }
    b.bone=loot
    diamond(b,0,0,0,.157,0x3eeaff,true)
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
    b.orb(0,-.36,.062,.112,.09,.191,boot,.24)
    b.box(0,-.414,.059,.175,.038,.282,leather,.18)
    b.bone=arm+i
    b.orb(.014*s,0,0,.139,.14,.15,tunic,.12)
    b.pole([0,0,0],[s*.03,-.289,0],.112,tunic,.06,.078,9)
    b.cyl(s*.017,-.102,0,.116,.109,.06,isGuard?lightGold:leather,.27,8)
    b.bone=forearm+i
    b.pole([0,0,0],[0,-.262,0],.094,leather,.25,.072,8)
    b.cyl(0,-.168,0,.095,.087,.086,boot,.43,8)
    b.orb(0,-.285,.026,.086,.116,.097,glove,.12)
    b.orb(-s*.058,-.256,.065,.046,.065,.048,glove)
    if(isGuard && i===1) {
      b.cyl(.012,-.311,.031,.074,.053,.347,slate,.86,9)
      b.cyl(.012,-.115,.031,.102,.077,.078,black,.5,9)
      b.cyl(.012,-.068,.031,.083,.083,.036,ivory,2,9)
    }
  }
  return b.geometry(true)
}
const local=new T.Matrix4(), euler=new T.Euler()
export class Figure{
  bones=Array.from({length:18},()=>new T.Matrix4())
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
  place(a:Pose,time:number,alpha=1,carry=false,alert=0,stun=false){
    const guard=this.guard
    const {mesh}=this
    mesh.visible=alpha>.001
    if(!mesh.visible)return
    mesh.position.set(a.x,.018,a.z)
    mesh.rotation.y=a.yaw
    mesh.material.uniforms.clock.value=time
    mesh.material.uniforms.opacity.value=alpha
    mesh.material.uniforms.alarm.value=alert
    const k=Math.min(1,a.speed/4.2), stride=a.stride, wave=Math.sin(stride)*k
    const dash=a.dashing, breath=Math.sin(time*3.36)
    const hips=dash?.51:.846-(guard?0:.049)+Math.cos(stride*2)*.047*k+.011*breath
    const pitch=dash?.92:stun?.53:(guard?.069:.207)+k*.202
    this.bone(torso,-1,0,hips,0,pitch,wave*.19,wave*.058)
    this.bone(head,torso,0,.884,.026,-pitch-(guard?.066:.196)+.056*breath,stun?time*1.94:.139*Math.sin(time*2.03)*(1-k),0)
    this.bone(badge,torso,-.113,.36,.22)
    for(let i=0;i<2;i++){
      const s=i===0?-1:1
      const cycle=stride+PI*i
      const knee=(guard?.194:.475)+(.36+.53*Math.max(0,Math.sin(cycle)))*k
      const upper=dash?(i===0?-1.45:.83):-.5*knee+.85*wave*s
      this.bone(thigh+i,-1,s*.129,hips,0,upper,-.145*wave,s*.086)
      this.bone(shin+i,thigh+i,0,-.394,0,dash?(i===0?.66:1.13):knee)
      const swing=guard&&i===1?-.1:-(guard?.77:.88)*wave*s
      this.bone(arm+i,torso,s*.302,.461,0,dash?.83:swing+.23,0,s*(.172+k*.135))
      this.bone(forearm+i,arm+i,.029*s,-.29,0,guard&&i===1?-1.49:dash?-.12:-.57-k*.84)
    }
    if(!guard){
      for(let i=0;i<6;i++){
        const j=i%3,l=i<3?.327:.229
        const ripple=Math.sin(time*6+i*.81)
        if(j===0)this.bone(tail+i,torso,-.154,.61,-.169,-pitch-.76+k*.88+ripple*.1,i===0?.623:.23,i===0?-.35:.4)
        else this.bone(tail+i,tail+i-1,0,0,-l,.29*ripple+.035,.24*Math.cos(time*4-i),.24*ripple)
      }
      this.bone(loot,torso,0,.318,-.292,0,time*3.46)
      if(!carry)this.bones[loot].makeScale(0,0,0)
    }
  }
}
