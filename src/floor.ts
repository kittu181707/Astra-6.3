import * as T from 'three'
import { surface } from './surface.ts'
import { type Job } from './jobs.ts'
import { TAU, PI, rad, texCanvas } from './model.ts'

// The atlas is made once per contract. All tile joints, inlaid work, occlusion,
// carpet weave, window pools and stationary shadows share this one texture.
export function inlay(job:Job,px=80) {
  const c=texCanvas(24*px,14*px)
  const r=rad(job.seed+87)
  c.translate(12*px,7*px)
  c.scale(px,px)
  const box=(x:number,z:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(x-w/2,z-h/2,w,h)
  }
  const line=(pts:number[][],width:number,color:string,close=false)=>{
    c.beginPath()
    for(const [x,z] of pts)c.lineTo(x,z)
    c.strokeStyle=color;c.lineWidth=width
    if(close)c.closePath()
    c.stroke()
  }
  const border=(x:number,z:number,w:number,h:number,color:string,l=.025)=>{
    c.strokeStyle=color;c.lineWidth=l;c.strokeRect(x-w/2,z-h/2,w,h)
  }
  const spot=(x:number,z:number,w:number,h:number,color:string)=>{
    c.save();c.translate(x,z);c.scale(w,h)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,color);g.addColorStop(1,'transparent')
    c.fillStyle=g;c.fillRect(-1,-1,2,2)
    c.restore()
  }
  const circle=(x:number,z:number,rad:number,stroke:string,width=.03)=>{
    c.strokeStyle=stroke;c.lineWidth=width;c.beginPath();c.arc(x,z,rad,0,TAU);c.stroke()
  }
  const deco=(x:number,z:number,size:number,color:string)=>{
    c.save();c.translate(x,z);c.rotate(PI/4)
    border(0,0,size,size,color)
    box(0,0,size*.45,size*.45,color)
    c.restore()
  }
  const brass='#c89659', faint='#97774d', dark='#0d1b2c'
  box(0,0,24,14,dark)
  for(let i=-10;i<10;i++)for(let j=-6;j<6;j++){
    const x=(i+.5)*1.2,z=(j+.5)*1.2
    const t=Math.floor(r()*7+((i+j)%2===0?4:0))
    box(x,z,1.197,1.197,`rgb(${35+t},${55+t},${72+t*1.2})`)
    line([[x-.59,z+.59],[x-.59,z-.59],[x+.59,z-.59]],.014,'#8198ad4d')
    // Cut each vein at the edge of its slab.
    c.save();c.beginPath();c.rect(x-.592,z-.592,1.184,1.184);c.clip()
    for(let k=0;k<4;k++){
      const points=[]
      let az=z+r()*2-.75
      const slope=(r()-.42)*.32
      for(let l=0;l<19;l++){
        az+=slope+(r()-.5)*.108
        points.push([x-.6+l*.073,az])
      }
      line(points,.013+r()*.016,'#b7ccdf14')
      line(points,.052,'#a1bac60a')
    }
    c.restore()
    if((i+j)%2===0)deco(x-.6,z-.6,.085,'#c6a57473')
  }
  // Geometric brass perimeter and parquet corners.
  border(0,0,22.5,12.25,'#0b1929',.46)
  for(const l of [0,.15,.37]) border(0,0,22.85-2*l,12.6-2*l,l===.15?faint:brass,l===0?.045:.02)
  for(const sign of [-1,1]){
    for(let i=-13;i<=13;i++)deco(i*.8,6.05*sign,.156,faint)
    for(let i=-6;i<=6;i++)deco(sign*11.18,i*.84,.16,faint)
    for(const s of [-1,1]) {
      c.save();c.scale(sign,s);c.translate(10.94,5.8)
      for(let i=0;i<3;i++){
        const d=.22+i*.2
        line([[-2.2,-d],[-d*2,-d],[-d,-2*d],[-d,-2.2]],.028,faint)
      }
      c.restore()
    }
  }
  const carpet='#'+job.carpet.toString(16).padStart(6,'0')
  const rug=(x:number,z:number,w:number,h:number)=>{
    box(x,z,w+.11,h+.11,'#0f1724')
    box(x,z,w,h,carpet)
    box(x,z,w-.13,h-.13,'#09091349')
    box(x,z,w-.44,h-.44,carpet)
    for(let i=0;i<h*45;i++)box(x,z-h/2+i/45,w,.009,'#14072228')
    for(let i=0;i<h-.65;i+=.5) {
      for(const d of [-1,1])deco(x+(w/2-.155)*d,z-h/2+i+.39,.097,'#e5c372b3')
      for(let dx=-.5;dx<=.5;dx+=.5)deco(x+dx,z-h/2+i+.4,.32,'#24042435')
    }
    for(const t of [0,.2,.26])border(x,z,w-.07-t*2,h-.07-t*2,'#e9b866b5',t===.2?.04:.018)
  }
  rug(0,job.gem.x===0?.6:3.3,2.44,job.gem.x===0?11.95:6.6)
  if(job.gem.x!==0)rug(job.gem.x,-4.1,3.55,3.8)
  // A compass rose embedded in the setting of the stone.
  const {x,z}=job.gem
  c.fillStyle='#111b28';c.beginPath();c.arc(x,z,1.66,0,TAU);c.fill()
  for(const l of [1.19,1.27,1.51,1.61,1.68])circle(x,z,l,l===1.51?faint:brass,l===1.61?.048:.021)
  for(let i=0;i<48;i++){
    c.save();c.translate(x,z);c.rotate(i*TAU/48)
    if(i%3===0)deco(0,1.4,.126,brass)
    else box(0,1.405,.024,.08,faint)
    c.restore()
  }
  for(const {x,z} of job.plates){
    for(let k=0;k<4;k++){
      c.save();c.translate(x,z);c.rotate(k*PI/2)
      line([[-1,-.86],[-1,-1.02],[-.86,-1.02]],.038,'#79bbcc')
      c.restore()
    }
  }
  // Inky shadow at the walls and a pool of tungsten light under each sconce.
  c.save()
  for(let i=-3;i<=3;i++){
    const a=i*4.16
    c.globalCompositeOperation='screen'
    spot(a+2.08,-5.4,3.1,8.3,job.sky==='royal'?'#9f377f89':job.sky==='reef'?'#06939895':'#2285bd77')
    spot(a,-6,1.42,3.82,job.sky==='reef'?'#1be4f0aa':'#f88b39b5')
    spot(a,-6.5,.87,2.72,'#ffd870a9')
    c.globalCompositeOperation='source-over'
    spot(a,-6.57,.7,1.15,'#020614ba')
  }
  for(const s of [-1,1]) {
    for(let i=-1;i<=1;i++){
      c.globalCompositeOperation='screen'
      spot(11.5*s,i*4.5,3.1,1.75,'#ff943dc4')
      spot(11.5*s,i*4.5,1.75,1.08,'#ffb65281')
    }
  }
  c.restore()
  for(const b of job.blocks){
    const {x,z,w,d}=b
    c.save()
    c.translate(x,z)
    // Directional window shadow.
    c.transform(1,0,.32,1,0,.32)
    box(0,.16,w,d+1,'#02081554')
    c.restore()
    spot(x+.21,z+.4,w*.95+.72,d*.87+.85,'#00010ae6')
    spot(x,z,w*.72+.35,d*.7+.34,'#000104fb')
    if(b.type!=='leaf'){
      border(x,z,w+.22,d+.22,'#b881474d')
      for(const s of [-1,1])spot(x+s*w*.42,z+d*.5,.98,.38,'#ee892346')
    }
  }
  // Fine grain in the atlas prevents banding in the reflection.
  const image=c.getImageData(0,0,c.canvas.width,c.canvas.height)
  const bytes=image.data
  for(let i=0;i<bytes.length;i+=4) {
    const amount=(r()-.5)*10
    bytes[i]+=amount; bytes[i+1]+=amount; bytes[i+2]+=amount
  }
  c.putImageData(image,0,0)
  const tex=new T.CanvasTexture(c.canvas)
  tex.anisotropy=4
  return tex
}

export function marble(job:Job, mirror:T.Texture, projection:T.Matrix4) {
  const mat=new T.ShaderMaterial({
    name:'Floor PBR',
    uniforms:{ stone:{value:inlay(job)}, glass:{value:mirror}, projection:{value:projection},
      grade:{value:job.sky==='royal'?new T.Vector3(1.18,.81,1.07):job.sky==='reef'?new T.Vector3(.69,1.12,1.1):new T.Vector3(1,1,1)},
      siren:{value:0}, thief:{value:new T.Vector3()}, gem:{value:new T.Vector2(job.gem.x,job.gem.z)},
      left:{value:new T.Vector2(job.plates[0].x,job.plates[0].z)},
      right:{value:new T.Vector2(job.plates[1]?.x??100,job.plates[1]?.z??100)},
      exitGlow:{value:0}, tint:{value:new T.Color(job.color).convertLinearToSRGB()} },
    vertexShader:`
      varying vec2 coord;
      varying vec3 world;
      varying vec4 refl;
      uniform mat4 projection;
      void main(){
        coord=uv;
        vec4 w=modelMatrix*vec4(position,1.);
        world=w.xyz;
        refl=projection*w;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:surface+`
      varying vec2 coord;
      varying vec3 world;
      varying vec4 refl;
      uniform sampler2D stone,glass;
      uniform vec3 thief,tint,grade;
      uniform vec2 gem,left,right;
      uniform float siren,exitGlow;
      float pool(vec2 x,vec2 w){vec2 q=x/w;return max(0.,1.-dot(q,q));}
      void main(){
        vec3 tile=texture2D(stone,coord).rgb;
        vec2 at=world.xz;
        vec3 v=normalize(cameraPosition-world);
        vec2 g=abs(at-gem);
        float carpetX=1.-smoothstep(1.18,1.24,abs(at.x));
        float runner=carpetX*step(abs(at.y-3.3),abs(gem.x)>.01?3.33:8.7);
        float pad=step(g.x,1.79)*step(g.y,1.94)*step(.1,abs(gem.x));
        float cloth=max(pad,runner)*smoothstep(1.66,1.77,length(g));
        vec4 noise=texture2D(relief,at*.22);
        vec4 fine=texture2D(relief,at*1.71);
        // Microbevels run only along the grout joints.
        vec2 f=fract(at/1.2);
        vec2 bevel=(1.-smoothstep(vec2(.0),vec2(.022),min(f,1.-f)))*sign(f-.5)*(1.-cloth);
        vec2 slope=(noise.xy-.5)*.031+(fine.xy-.5)*.036+bevel*.099;
        vec3 n=normalize(vec3(slope.x,1.,slope.y));
        float veins=max(0.,noise.a-.37);
        float rough=clamp(.197+.184*noise.b+.087*fine.a+cloth*.48,.18,.97);
        vec3 base=tile*tile*grade;
        base*=mix(.87+fine.b*.25, .78+fine.b*.45,cloth);
        base+=vec3(.037,.054,.074)*veins*(1.-cloth);
        float line=smoothstep(.20,.38,tile.r-tile.b)*(1.-cloth);
        vec3 f0=mix(vec3(.051),base,line*.66);
        float occlusion=coverage(world,vec3(0.,1.,0.));
        vec3 key=brdf(v,n,keyLight,base,f0*.19,max(.39,rough))*daylight;
        key=min(key,base*1.41+vec3(.047,.056,.063));
        vec3 color=key*(.064+.936*occlusion)+indirect(world,n)*base;
        color+=pointLight(world,n,v,base,f0*.48,rough);
        vec2 uv=refl.xy/refl.w*.5+.5;
        uv+=slope*vec2(.61,.36)*(1.-cloth);
        vec3 reflection=textureLod(glass,clamp(uv,vec2(.002),vec2(.998)),.6+rough*3.15+min(1.,.19*length(at-thief.xz))).rgb;
        vec3 fr=fresnel(dot(n,v),f0);
        color+=reflection*min(fr*1.43+.048,vec3(.52))*(1.-.93*cloth);
        color+=env(reflect(-v,n),rough+.16)*fr*.16*(1.-cloth);
        color+=vec3(.46,.029,.0)*siren*smoothstep(6.,11.6,abs(at.x));
        color+=vec3(.01,.093,.158)*(pool(at-left,vec2(1.87))+pool(at-right,vec2(1.87)));
        color+=tint*tint*.27*pool(at-gem,vec2(2.15))*(1.-exitGlow);
        color+=vec3(.0,.57,.28)*pool(at-vec2(0.,5.45),vec2(2.,1.98))*exitGlow;
        color+=vec3(.78,.095,.008)*pool(at-thief.xz,vec2(1.38))*.093;
        if(water>.5)color+=vec3(.01,.135,.186)*caustic(at,clock)*(.15+.85*occlusion);
        gl_FragColor=vec4(color,1.);
      }`
  })
  const m=new T.Mesh(new T.PlaneGeometry(24,14),mat)
  m.rotation.x=-PI/2
  return m
}
