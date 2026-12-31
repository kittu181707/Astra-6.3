import * as T from 'three'
import {type Job} from './jobs.ts'

// Capture an interior HDR environment at the centre of the room. The window
// artwork is LDR. Its illumination and the luminous ceiling and wall panels
// are rebuilt at scene-referred intensity (up to 34x white) before filtering.
export function environment(renderer:T.WebGLRenderer,sky:T.Texture,job:Job,hdr:boolean) {
  const cube=new T.WebGLCubeRenderTarget(192,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,
    minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,depthBuffer:false
  })
  const shader=new T.ShaderMaterial({
    depthWrite:false,depthTest:false,side:T.BackSide,
    uniforms:{sky:{value:sky},ice:{value:job.sky==='reef'?1:0}},
    vertexShader:`
      varying vec3 dir;
      void main(){
        dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 dir;
      uniform sampler2D sky;
      uniform float ice;
      void main(){
        vec3 d=normalize(dir);
        vec3 t=vec3(12.,d.y>0.?5.:1.9,7.)/max(abs(d),vec3(.0001));
        vec3 s=d*min(t.x,min(t.y,t.z));
        float w=abs(mod(s.x+2.08,4.16)-2.08);
        vec3 lamp=mix(vec3(1.,.49,.159),vec3(.18,.91,1.),ice);
        vec3 c=vec3(.038,.052,.077);
        if(s.z < -6.98){
          vec3 img=texture2D(sky,vec2(.5+s.x/32.,.37+s.y/8.)).rgb;
          c+=step(.48,w)*step(-1.15,s.y)*(img*3.25+img*img*6.);
          c+=lamp*step(w,.139)*step(abs(s.y-.8),1.16)*27.;
          c*=mix(.09,1.,step(.042,abs(w-1.28)));
        }else if(s.y>4.98){
          c+=vec3(.10,.17,.32);
          float r=length(vec2(w-2.,s.z));
          c+=vec3(.8,.86,1.)*step(abs(r-1.52),.13)*5.8;
          c+=lamp*step(abs(abs(s.z)-3.25),.067)*16.;
          c+=vec3(.39,.64,1.)*step(abs(s.z+1.01),.8)*step(abs(s.x+4.9),3.07)*4.4;
        }else if(s.y<-1.88){
          c=vec3(.068,.10,.158)*(.82+.18*cos(s.z*5.23));
          c+=vec3(.22,.008,.018)*(1.-smoothstep(.98,1.32,abs(s.x)));
        }else{
          float f=abs(mod((abs(s.x)>11.9?s.z:s.x)+2.3,4.6)-2.3);
          c+=lamp*(1.-smoothstep(.06,.17,f))*step(abs(s.y-.63),1.38)*34.;
          c+=vec3(.25,.45,.93)*step(1.25,f)*smoothstep(-.94,.15,s.y)*.72;
          c+=vec3(1.2,.52,.22)*step(abs(s.y-3.5),.1);
        }
        gl_FragColor=vec4(c,1.);
      }`
  })
  const mesh=new T.Mesh(new T.BoxGeometry(8,8,8),shader)
  const camera=new T.CubeCamera(.1,12,cube)
  const capture=new T.Scene()
  capture.add(mesh)
  camera.update(renderer,capture)
  mesh.geometry.dispose();shader.dispose()
  return cube
}

type RGB=[number,number,number]
type Surfel={x:number,y:number,z:number,normal:RGB,albedo:RGB,flux:RGB,area:number}
const v3=(v:number):RGB=>[v,v,v]

// Coarse diffuse interreflection. Discretise the room into oriented surface
// patches, exchange energy with cosine/area form factors, then gather irradiance
// in a small 3D probe grid. No per-pixel rays or history buffers are required.
export function radiosity(job:Job){
  const points:Surfel[]=[]
  const windowColor:RGB=job.sky==='reef'?[.11,1.16,1.56]:job.sky==='royal'?[1.1,.45,.74]:[.33,.72,1.34]
  const light:RGB=job.sky==='reef'?[.29,1.41,1.86]:[1.55,.54,.159]
  for(let i=-6;i<6;i++)for(let k=-3;k<=3;k++){
    const x=i*2+1,z=k*2
    const albedo:RGB=Math.abs(x)<1.2?[.31,.025,.052]:[.11,.16,.22]
    const flux=v3(0)
    const near=job.blocks.some(b=>Math.abs(b.x-x)<b.w*.56 && Math.abs(b.z-z)<b.d*.56)
    for(let j=0;j<3;j++)flux[j]=near?0:albedo[j]*(.46+.48*windowColor[j]+1.3*Math.max(0,-z/7)*windowColor[j])
    points.push({x,y:0,z,normal:[0,1,0],area:4,flux,albedo})
    points.push({x,y:6.55,z,normal:[0,-1,0],area:4,flux:[.054,.069,.114],albedo:[.4,.38,.3]})
  }
  for(let i=-3;i<=3;i++){
    if(i<3)points.push({x:i*4.16+2.08,y:2.7,z:-6.66,normal:[0,0,1],albedo:v3(.08),flux:windowColor,area:11})
    points.push({x:i*4.16,y:2.22,z:-6,normal:[0,0,1],albedo:v3(.13),flux:light,area:1.45})
  }
  for(const s of [-1,1])for(let k=-1;k<=1;k++){
    points.push({x:s*11.64,y:1.81,z:k*4.5,normal:[-s,0,0],albedo:v3(.13),flux:light,area:2.03})
  }
  for(const b of job.blocks){
    const albedo:RGB=b.type==='leaf'?[.06,.19,.11]:[.23,.19,.14]
    points.push({x:b.x,y:1,z:b.z,normal:[0,1,0],albedo,flux:[.078,.054,.034],area:b.w*b.d})
  }
  function gather(x:number,y:number,z:number,field:RGB[],normal?:RGB){
    const incoming=v3(0)
    for(let j=0;j<points.length;j++){
      const src=points[j],nx=x-src.x,ny=y-src.y,nz=z-src.z
      const cosine=nx*src.normal[0]+ny*src.normal[1]+nz*src.normal[2]
      if(cosine<=0)continue
      const r2=nx*nx+ny*ny+nz*nz,d=Math.sqrt(r2)
      let f=cosine*src.area/(d*(Math.PI*r2+src.area))
      if(normal)f*=Math.max(0,-(nx*normal[0]+ny*normal[1]+nz*normal[2])/d)
      const rgb=field[j]
      incoming[0]+=f*rgb[0];incoming[1]+=f*rgb[1];incoming[2]+=f*rgb[2]
    }
    return incoming
  }
  let field=points.map(s=>s.flux)
  for(let b=0;b<2;b++){
    field=points.map(s=>{
      const incoming=gather(s.x,s.y,s.z,field,s.normal)
      return s.flux.map((c,j)=>c+s.albedo[j]*incoming[j]) as RGB
    })
  }
  const nx=24,ny=7,nz=14
  const data=new Uint8Array(nx*ny*nz*4)
  let p=0
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=i-11.5,y=j+.33,z=k-6.5
    const light=gather(x,y,z,field)
    let visibility=1
    for(const b of job.blocks){
      const dx=Math.max(0,Math.abs(x-b.x)-b.w/2),dz=Math.max(0,Math.abs(z-b.z)-b.d/2)
      visibility*=1-.56*Math.max(0,1-(dx*dx+dz*dz+y*y*.33)*.67)
    }
    for(let l=0;l<3;l++)data[p++]=Math.min(255,light[l]*visibility*118)
    data[p++]=visibility*255
  }
  const tex=new T.Data3DTexture(data,nx,ny,nz)
  tex.minFilter=tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}
