import * as T from 'three'
import { type Job } from './jobs.ts'
import { environment, radiosity } from './radiance.ts'
import { deform, surfaceMap } from './surface.ts'

export const MIRROR_LAYER=2
type Body=T.Mesh<T.BufferGeometry,T.ShaderMaterial>
const lightDirection=new T.Vector3(-.57,1,-.88).normalize()
export class Lighting {
  private casters=new T.Scene()
  private linked:{mesh:Body,copy:Body}[]=[]
  private sky:ReturnType<typeof environment>
  private volume:T.Data3DTexture
  private material=surfaceMap()
  private depth=new T.WebGLRenderTarget(1536,1536,{depthBuffer:true})
  private sun=new T.OrthographicCamera(-15.3,15.3,12.1,-12.1,1,50)
  private mat=new T.Matrix4()
  private clock={value:0}
  private mirrorPass={value:0}
  private lean={value:0}
  private shadowStep={value:1/1536}
  common:Record<string,T.IUniform>
  direction=lightDirection
  constructor(renderer:T.WebGLRenderer,job:Job,sky:T.Texture,hdr:boolean){
    const reef=job.sky==='reef', royal=job.sky==='royal'
    this.volume=radiosity(job)
    this.sky=environment(renderer,sky,job,hdr)
    this.sun.position.copy(lightDirection).multiplyScalar(23)
    this.sun.lookAt(0,0,0)
    this.sun.updateMatrixWorld()
    this.mat.multiplyMatrices(this.sun.projectionMatrix,this.sun.matrixWorldInverse)
    const z=new T.DepthTexture(1536,1536,T.UnsignedIntType)
    z.compareFunction=T.LessEqualCompare
    z.minFilter=z.magFilter=T.LinearFilter
    this.depth.depthTexture=z
    this.common={
      clock:this.clock,panorama:{value:this.sky.texture},bounce:{value:this.volume},relief:{value:this.material},
      depthSun:{value:z},sunProjection:{value:this.mat},keyLight:{value:this.direction},mirrorPass:this.mirrorPass,
      shadowStep:this.shadowStep,lean:this.lean,water:{value:reef?1:0},
      daylight:{value:reef?new T.Vector3(1.26,4.26,5.6):royal?new T.Vector3(4.62,2.17,2.38):new T.Vector3(2.54,3.72,5.35)},
      practical:{value:reef?new T.Vector3(2.13,9,10.1):new T.Vector3(11.1,4.24,1.23)}
    }
  }
  bind(scene:T.Scene){
    scene.traverse(o=>{
      if(!(o instanceof T.Mesh)) return
      const shader=o.material
      if(!(shader instanceof T.ShaderMaterial) || !['Interior PBR','Floor PBR','Waves'].includes(shader.name))return
      Object.assign(shader.uniforms,this.common)
      if(shader.name!=='Interior PBR')return
      o.layers.enable(MIRROR_LAYER)
      if(shader.defines.ECHO)return
      const shadow=new T.ShaderMaterial({
        name:'Rig and vegetation shadow',
        defines:shader.defines,
        uniforms:{clock:this.clock,bones:shader.uniforms.bones},
        side:T.DoubleSide,
        colorWrite:false,
        vertexShader:deform+`
          void main(){
            gl_Position=projectionMatrix*modelViewMatrix*vec4(adjust(position),1.);
          }`,
        fragmentShader:`void main(){gl_FragColor=vec4(0.);}`
      })
      const copy=new T.Mesh(o.geometry,shadow)
      copy.matrixAutoUpdate=false;copy.frustumCulled=false
      this.casters.add(copy)
      this.linked.push({mesh:o as Body,copy})
    })
  }
  update(renderer:T.WebGLRenderer,clock:number,lean:boolean,size:number){
    this.clock.value=clock
    this.lean.value=lean?1:0
    this.shadowStep.value=1/size
    if(this.depth.width!==size)this.depth.setSize(size,size)
    for(const {mesh,copy} of this.linked){
      copy.visible=mesh.visible
      copy.matrix.copy(mesh.matrixWorld)
      copy.matrixWorldNeedsUpdate=true
    }
    renderer.setRenderTarget(this.depth)
    renderer.render(this.casters,this.sun)
  }
  reflecting(on:boolean){this.mirrorPass.value=on?1:0}
  destroy(){
    this.linked.forEach(({copy})=>copy.material.dispose())
    this.casters.clear()
    this.material.dispose();this.sky.dispose();this.volume.dispose();this.depth.dispose()
  }
}

// Render the visible scene from the eye mirrored in the marble. A reversed
// camera basis is harmless because the same matrix projects the floor lookup.
const aim=new T.Vector3()
const cameraToScreen=new T.Vector4()
const transpose=new T.Matrix4()
const clip=new T.Vector4()
const q=new T.Vector4()
export class Mirror {
  projection=new T.Matrix4()
  target:T.WebGLRenderTarget
  camera=new T.PerspectiveCamera()
  constructor(hdr:boolean){
    this.target=new T.WebGLRenderTarget(768,432,{
      type:hdr?T.HalfFloatType:T.UnsignedByteType,
      minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true
    })
    this.camera.layers.set(MIRROR_LAYER)
  }
  draw(renderer:T.WebGLRenderer,source:T.PerspectiveCamera,scene:T.Scene,width:number,height:number){
    const cam=this.camera
    this.target.setSize(width,height)
    cam.position.copy(source.position);cam.position.y*=-1
    source.getWorldDirection(aim);aim.y*=-1
    cam.up.set(0,-1,0)
    cam.lookAt(aim.add(cam.position))
    cam.projectionMatrix.copy(source.projectionMatrix)
    cam.updateMatrixWorld()
    // Oblique near plane clips any geometry below the floor out of the reflection.
    const p=cam.projectionMatrix.elements
    cameraToScreen.set(0,1,0,-.01)
    clip.copy(cameraToScreen).applyMatrix4(transpose.copy(cam.matrixWorld).transpose())
    q.set((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14])
    clip.multiplyScalar(2/clip.dot(q))
    p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1;p[14]=clip.w
    this.projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    renderer.setRenderTarget(this.target)
    renderer.render(scene,cam)
  }
  destroy(){this.target.dispose()}
}
