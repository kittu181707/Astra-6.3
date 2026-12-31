import * as T from 'three'
import type { Job } from './jobs.ts'
import { rad, texCanvas } from './model.ts'
import type { Heist } from './sim.ts'
import { surface } from './surface.ts'

// Connected wave patches sit outside the balustrade. Only the near rim and
// sides of the island need geometry, the centre is solid masonry.
export function waterPatches(job:Job){
  const group=new T.Group()
  if(job.sky==='royal')return group
  const shader=new T.ShaderMaterial({
    name:'Waves',side:T.DoubleSide,
    vertexShader:`
      uniform float clock;
      varying vec3 normalW,w;
      void wave(vec2 direction,float wavelength,float steepness,float offset,inout vec3 displaced,inout vec3 t,inout vec3 b){
        vec2 d=normalize(direction);
        float k=6.2831853/wavelength;
        float phase=k*dot(d,position.xy+offset)-sqrt(9.81*k)*clock*.61;
        float c=cos(phase),s=sin(phase),a=steepness/k;
        displaced+=a*vec3(d.x*c,s,d.y*c);
        vec3 grad=steepness*vec3(-d.x*s,c,-d.y*s);
        t+=d.x*grad;
        b+=d.y*grad;
      }
      void main(){
        vec3 displaced=vec3(position.x,0.,position.y);
        vec3 t=vec3(1.,0.,0.),b=vec3(0.,0.,1.);
        wave(vec2(.37,1.),2.85,.162,1.,displaced,t,b);
        wave(vec2(-1.,.46),1.28,.143,1.74,displaced,t,b);
        wave(vec2(.86,-.21),.81,.076,.14,displaced,t,b);
        wave(vec2(.46,.94),.47,.063,2.7,displaced,t,b);
        w=(modelMatrix*vec4(displaced,1.)).xyz;
        normalW=normalize(cross(b,t));
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
      }
    `,
    fragmentShader:surface+`
      varying vec3 normalW,w;
      void main(){
        vec3 v=normalize(cameraPosition-w);
        vec2 ripple=texture2D(relief,w.xz*.67+clock*.017).xy-.5;
        vec3 n=normalize(normalW+.19*vec3(ripple.x,0.,ripple.y));
        float f=pow5(1.-sat(dot(v,n)));
        vec3 scatter=mix(vec3(.002,.033,.065),vec3(.001,.126,.166),water);
        float edge=min(abs(abs(w.x)-11.85),abs(w.z-6.75));
        vec3 c=scatter*(.46+sat(n.z)*.91);
        c+=caustic(w.xz,clock)*vec3(.012,.19,.26)*(.23+.81*water);
        c+=env(reflect(-v,n),.13)*(.14+.74*f);
        c+=vec3(.01,.17,.21)*exp(-max(edge,0.)*2.8);
        gl_FragColor=vec4(c,1.);
      }`
  })
  for(const side of [-1,1]){
    const pool=new T.Mesh(new T.PlaneGeometry(6,19,46,106),shader)
    pool.position.set(side*14.68,-.21,.17)
    const shore=new T.Mesh(new T.PlaneGeometry(10.22,3.03,62,18),shader)
    shore.position.set(side*6.8,-.28,8.21)
    for(const m of [pool,shore]){
      m.frustumCulled=false
      group.add(m)
    }
  }
  return group
}

// One draw for free-floating dust, outdoor rain and bubbles. Position,
// turbulence, lifetime, depth attenuation and scale all run on the GPU.
export function motes(job:Job){
  const r=rad(job.seed),count=960
  const xyz=new Float32Array(count*3)
  const attributes=new Float32Array(count*3)
  const geometry=new T.BufferGeometry()
  for(let i=0;i<count;i++){
    const back=i>531
    xyz.set([r()*26-13,r()*5.9,back?-6.92:r()*13-6.71],i*3)
    attributes.set([r(),r(),+back],i*3)
  }
  geometry.setAttribute('position',new T.BufferAttribute(xyz,3))
  geometry.setAttribute('life',new T.BufferAttribute(attributes,3))
  const material=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{clock:{value:0},mode:{value:job.sky==='reef'?1:job.sky==='royal'?2:0},height:{value:810}},
    vertexShader:`
      attribute vec3 life;
      varying vec3 light;
      varying float streak;
      uniform float clock,height,mode;
      void main(){
        float phase=life.x*6.28,energy=life.y;
        vec3 p=position;
        float a=.56+.42*sin(clock*1.72+phase*3.);
        light=mix(vec3(.31,.65,1.),vec3(1.,.65,.22),energy)*a*.54;
        float size=1.22+1.98*energy;
        streak=0.;
        if(life.z>.5){
          if(mode==0.){
            p.y=mod(p.y-clock*(5.48+2.83*energy),6.);
            p.x+=p.y*.188;
            light=vec3(.156,.41,.74)*(.32+energy)*.6;
            streak=1.;size=6.+8.*energy;
          }else if(mode==1.){
            p.y=mod(p.y+clock*(.29+.64*energy),6.);
            p.x+=.12*sin(p.y*2.+phase);
            light=vec3(.16,.75,.97)*a*.81;
            size=2.06+3.22*energy;
          }else{
            p.y=mod(p.y+clock*(.15+.28*energy),6.);
            p.x+=.56*cos(clock+phase);
            light=vec3(1.,.4,.06)*a*1.12;
          }
        }else{
          p.x+=.55*sin(clock*.44+phase+p.z);
          p.y+=.31*cos(clock*.5+phase*.55+p.x);
          p.z+=.29*cos(clock*.43+phase);
        }
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(size*height/900.*sqrt(24./max(1.,-eye.z)),1.,26.);
      }`,
    fragmentShader:`
      varying vec3 light;
      varying float streak;
      void main(){
        vec2 p=gl_PointCoord-.5;
        if(streak>.5)p.x=(p.x+p.y*.19)*9.;
        float a=max(0.,1.-4.*dot(p,p));
        gl_FragColor=vec4(light,a*a);
      }`
  })
  const points=new T.Points(geometry,material)
  points.renderOrder=6
  points.frustumCulled=false
  return points
}

// A soft shoe tread decal helps the player read the direction of an old take
// after its actor has moved or vanished. No per-frame canvas redraws.
const stepMatrix=new T.Matrix4(),spin=new T.Quaternion(),size=new T.Vector3(),pos=new T.Vector3(),angle=new T.Euler()
export class Treads {
  texture:T.CanvasTexture
  private tint=new T.Color(0x1fceff)
  mesh:T.InstancedMesh<T.PlaneGeometry,T.MeshBasicMaterial>
  constructor(){
    const c=texCanvas(64,112)
    c.fillStyle='#fff'
    c.beginPath();c.ellipse(32,85,20,19,0,0,Math.PI*2);c.fill()
    c.beginPath();c.ellipse(32,34,22,31,0,0,Math.PI*2);c.fill()
    c.globalCompositeOperation='destination-out'
    c.strokeStyle='#fff';c.lineWidth=5
    for(let i=0;i<8;i++){
      c.beginPath();c.moveTo(9,7+i*14);c.lineTo(32,15+i*14);c.lineTo(55,7+i*14);c.stroke()
    }
    this.texture=new T.CanvasTexture(c.canvas)
    const material=new T.MeshBasicMaterial({map:this.texture,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.56})
    this.mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,84)
    this.mesh.frustumCulled=false;this.mesh.renderOrder=3
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  draw(s:Heist){
    let n=0
    const tint=this.tint
    for(const a of s.echoes){
      const fr=a.track.frames
      // Only stamp at a recorded mid-stance crossing. This keeps existing
      // prints fixed as the next pose is added, including when seeking.
      for(let i=Math.min(fr.length-1,s.tick-3);i>=Math.max(1,s.tick-165)&&n<84;i--){
        const pt=fr[i]
        const step=Math.floor(pt.stride/Math.PI)
        if(pt.speed<.3 || pt.dashing || step===Math.floor(fr[i-1].stride/Math.PI))continue
        const f=Math.max(0,1-(s.tick-i)/165)
        const foot=step%2===0?-1:1
        const dx=.129*Math.cos(pt.yaw)*foot,dz=-.129*Math.sin(pt.yaw)*foot
        pos.set(pt.x+dx,.031,pt.z+dz)
        spin.setFromEuler(angle.set(-Math.PI/2,pt.yaw+Math.PI,0,'YXZ'))
        size.set(.265,.435,1.)
        this.mesh.setMatrixAt(n,stepMatrix.compose(pos,spin,size))
        this.mesh.setColorAt(n,tint.setHex(0x2ac4fb).multiplyScalar(f*.75))
        n++
      }
    }
    this.mesh.count=n
    this.mesh.instanceMatrix.needsUpdate=true
    if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true
  }
}
