// Desktop WebGL 2 renderer. The host owns buffers and passes. Blood supplies
// all positions, lens settings and lighting, including the 32 headlamp rays.
import {shaders} from './webgl-shaders.js?v=140dee1d0bde'
import {materials} from './loading.js?v=140dee1d0bde'

const identityRows=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0])
const defaultOptions={alpha:false,depth:true,antialias:false,stencil:false,powerPreference:'high-performance'}
export function glContext(canvas){
  return canvas.getContext('webgl2',defaultOptions)||canvas.getContext('webgl2',{alpha:false})
}

function programs(gl,keep){
  const shadersBySource=new Map(), all={}
  const compile=(kind,source)=>{
    if(shadersBySource.has(source))return shadersBySource.get(source)
    const shader=gl.createShader(kind)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    shadersBySource.set(source,shader)
    return shader
  }
  try{
    // Queue the entire set before reading link status to allow parallel compilation.
    for(const [key,[vs,fs]] of Object.entries(shaders)){
      const p=keep('Program',gl.createProgram())
      gl.attachShader(p,compile(gl.VERTEX_SHADER,vs))
      gl.attachShader(p,compile(gl.FRAGMENT_SHADER,fs))
      gl.linkProgram(p)
      all[key]={p}
    }
    for(const [key,x]of Object.entries(all)){
      if(!gl.getProgramParameter(x.p,gl.LINK_STATUS)){
        const notes=[gl.getProgramInfoLog(x.p),...gl.getAttachedShaders(x.p).map(s=>gl.getShaderInfoLog(s))]
        throw Error('Cannot link the '+key+' material. '+notes.filter(Boolean).join(' '))
      }
      gl.useProgram(x.p)
      for(const k of ['Light','Eye','Lens','Mirror','Kind','Model','Camera','Direct','InvSize','Step','Fine','Time']){
        x[k]=gl.getUniformLocation(x.p,'u'+k+(k==='Light'?'[0]':''))
      }
      for(const [k,unit]of Object.entries({Atlas:0,Noise:1,Mask:2,Probes:3,Tile:4,Reflection:5,Source:0,Bloom:1,Depth:2})){
        const where=gl.getUniformLocation(x.p,'u'+k)
        if(where!==null)gl.uniform1i(where,unit)
      }
    }
    return all
  }finally{for(const shader of shadersBySource.values())gl.deleteShader(shader)}
}

function storeBuffer(gl,keep,kind,data){
  const buffer=keep('Buffer',gl.createBuffer())
  gl.bindBuffer(kind,buffer)
  gl.bufferData(kind,data,gl.STATIC_DRAW)
  return buffer
}

function batch(gl,keep,unit,part,i){
  const {role,v,t,c,src}=part
  const floats=new Float32Array(src.buffer,src.byteOffset,src.byteLength/4)
  const vao=keep('VertexArray',gl.createVertexArray())
  gl.bindVertexArray(vao)
  storeBuffer(gl,keep,gl.ARRAY_BUFFER,floats.subarray(0,v*12))
  function attribute(slot,size,offset,divisor=0){
    gl.enableVertexAttribArray(slot)
    gl.vertexAttribPointer(slot,size,gl.FLOAT,false,48,offset)
    if(divisor)gl.vertexAttribDivisor(slot,divisor)
  }
  attribute(0,3,0)
  attribute(1,3,12)
  attribute(2,2,24)
  attribute(3,4,32)
  const indices=floats.subarray(12*v,12*v+t)
  const short=v<=65535
  storeBuffer(gl,keep,gl.ELEMENT_ARRAY_BUFFER,short?new Uint16Array(indices):new Uint32Array(indices))
  if(c)storeBuffer(gl,keep,gl.ARRAY_BUFFER,floats.subarray(12*v+t))
  else gl.bindBuffer(gl.ARRAY_BUFFER,unit)
  for(let j=0;j<3;j++)attribute(4+j,4,16*j,1)
  gl.bindVertexArray(null)
  let bounds=null
  if(!c&&![2,15,17,18].includes(role)){
    let left=Infinity,low=Infinity,back=Infinity,right=-Infinity,high=-Infinity,front=-Infinity
    for(let k=0;k<v*12;k+=12){
      const x=floats[k],y=floats[k+1],z=floats[k+2]
      left=Math.min(x,left);right=Math.max(x,right)
      low=Math.min(y,low);high=Math.max(y,high)
      back=Math.min(z,back);front=Math.max(z,front)
    }
    bounds=[(left+right)/2,(low+high)/2,(back+front)/2,.5*Math.hypot(right-left,high-low,front-back)+.55]
  }
  return {vao,role,index:80+17*i,count:t,copies:c||1,type:short?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,bounds}
}

async function material(gl,keep,file,signal){
  const r=await fetch('./assets/'+file+new URL(import.meta.url).search,{signal})
  if(!r.ok)throw Error('Cannot load '+file)
  const bitmap=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none',imageOrientation:'from-image'})
  try{
    signal.throwIfAborted()
    const texture=keep('Texture',gl.createTexture())
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,bitmap)
    const wrap=file==='grain.webp'||file==='terrazzo.webp'?gl.REPEAT:gl.CLAMP_TO_EDGE
    const levels=file!=='radiance.png'
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,levels?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
    if(levels)gl.generateMipmap(gl.TEXTURE_2D)
    const filter=gl.getExtension('EXT_texture_filter_anisotropic')
    if(filter&&levels)gl.texParameterf(gl.TEXTURE_2D,filter.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(filter.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
    return texture
  }finally{bitmap.close()}
}

// The driver can advertise half floats but reject a particular render target.
// Validate the actual combination and retain a normalized path for those GPUs.
function renderTarget(gl,keep,w,h,hdr,z){
  const framebuffer=keep('Framebuffer',gl.createFramebuffer())
  gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer)
  function attachment(depth){
    const tex=keep('Texture',gl.createTexture())
    gl.bindTexture(gl.TEXTURE_2D,tex)
    gl.texStorage2D(gl.TEXTURE_2D,1,depth?gl.DEPTH_COMPONENT24:hdr?gl.RGBA16F:gl.RGBA8,w,h)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,depth?gl.NEAREST:gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,depth?gl.NEAREST:gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,depth?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
    return tex
  }
  const color=attachment(false),depth=z?attachment(true):null
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete WebGL framebuffer')
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  return {framebuffer,color,depth,w,h}
}

function resources(gl){
  const bag=[]
  return {
    keep:(kind,obj)=>{
      if(!obj)throw Error('Cannot allocate a WebGL '+kind.toLowerCase())
      bag.push([kind,obj])
      return obj
    },
    clear:()=>{for(const [kind,obj]of bag.reverse())gl['delete'+kind](obj);bag.length=0}
  }
}

// For a normalized camera frame, dot products give the camera-space centre.
// Allow for the radius projected on the side planes, also in the mirrored pass.
function visible(data,offset,bounds,flip,sx,sy){
  if(!data[offset+16])return false
  if(!bounds)return true
  const [x,y,z,r]=bounds
  const dx=data[offset]*x+data[offset+4]*y+data[offset+8]*z+data[offset+12]-data[12]
  const dy=(data[offset+1]*x+data[offset+5]*y+data[offset+9]*z+data[offset+13])*flip-data[13]
  const dz=data[offset+2]*x+data[offset+6]*y+data[offset+10]*z+data[offset+14]-data[14]
  const radius=r*Math.hypot(data[offset],data[offset+1],data[offset+2])
  const depth=-(dx*data[8]+dy*data[9]+dz*data[10])
  return depth+radius>0 && depth-radius<data[19] &&
    Math.abs(dx*data[0]+dy*data[1]+dz*data[2])*sx<=depth+radius*Math.hypot(sx,1) &&
    Math.abs(dx*data[4]+dy*data[5]+dz*data[6])*sy<=depth+radius*Math.hypot(sy,1)
}

export async function createWorld(gl,parts,signal,progress){
  const pool=resources(gl),targets=resources(gl),keep=pool.keep
  let hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'))
  const limit=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
  let width=0,height=0,preset=-1,frame=null,mirror=null,small=null,temp=null,film=null,closed=false
  const queues={opaque:[],hair:[],floor:[],glass:[],fx:[]}
  const fences=[]
  function close(){
    if(closed)return
    closed=true
    for(const sync of fences)gl.deleteSync(sync)
    fences.length=0
    targets.clear()
    pool.clear()
  }
  try{
    progress('Focusing the lenses…',38)
    const uploads=Promise.all(materials.map(file=>material(gl,keep,file,signal)))
    // Consume early network rejections even if shader linking also fails.
    uploads.catch(()=>{})
    const code=programs(gl,keep)
    const unit=storeBuffer(gl,keep,gl.ARRAY_BUFFER,identityRows)
    const screen=keep('VertexArray',gl.createVertexArray())
    progress('Filling the shelves…',57)
    let last=performance.now()
    for(let i=0;i<parts.length;i++){
      const b=batch(gl,keep,unit,parts[i],i)
      const category=b.role===1?'floor':b.role===4?'hair':b.role===16?'glass':[2,15,17,18].includes(b.role)?'fx':'opaque'
      queues[category].push(b)
      if(performance.now()-last>20){
        progress('Filling the shelves…',57+24*i/parts.length)
        await new Promise(r=>requestAnimationFrame(r))
        signal.throwIfAborted()
        last=performance.now()
      }
    }
    queues.opaque.sort((a,b)=>(a.bounds?.[3]??9)-(b.bounds?.[3]??9))
    const textures=await uploads
    if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL could not upload the store materials.')
    function size(w,h,quality){
      if(width===w&&height===h&&preset===quality)return
      width=w;height=h;preset=quality
      gl.canvas.width=w;gl.canvas.height=h
      targets.clear()
      frame=mirror=small=temp=film=null
      if(!quality)return
      function allocate(){
        const target=(x,y,z=false,light=hdr)=>renderTarget(gl,targets.keep,Math.max(1,Math.ceil(x)),Math.max(1,Math.ceil(y)),light,z)
        frame=target(w,h,true)
        const fraction=quality===2?.48:.36
        mirror=target(w*fraction,h*fraction,true)
        small=target(w/4,h/4)
        temp=target(w/4,h/4)
        film=target(w,h,false,false)
        if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL texture allocation failed')
      }
      try{allocate()}catch(err){
        if(!hdr)throw err
        targets.clear()
        hdr=false
        gl.getError()
        allocate()
      }
    }

    function bind(unit,texture){
      gl.activeTexture(gl.TEXTURE0+unit)
      gl.bindTexture(gl.TEXTURE_2D,texture)
    }
    function target(destination){
      gl.bindFramebuffer(gl.FRAMEBUFFER,destination?.framebuffer??null)
      gl.viewport(0,0,destination?.w??width,destination?.h??height)
    }
    function pass(data,flip,destination){
      target(destination)
      gl.disable(gl.BLEND)
      gl.enable(gl.DEPTH_TEST)
      gl.depthFunc(gl.LEQUAL)
      gl.depthMask(true)
      gl.clearColor(.006,.015,.026,1)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      for(let i=0;i<5;i++)bind(i,textures[i])
      bind(5,flip>0&&mirror?mirror.color:textures[0])
      const sy=1/Math.tan(data[16]*Math.PI/360),sx=sy/data[17]
      const n=data[18],f=data[19]
      function render(program,list){
        gl.useProgram(program.p)
        gl.uniformMatrix4fv(program.Camera,false,data,0,16)
        gl.uniform4f(program.Lens,sx,sy,-(f+n)/(f-n),-2*f*n/(f-n))
        gl.uniform3f(program.Eye,data[12],data[13]*flip,data[14])
        gl.uniform1f(program.Mirror,flip)
        gl.uniform4fv(program.Light,data,20,60)
        gl.uniform1i(program.Direct,preset===0?1:0)
        gl.uniform2f(program.InvSize,1/width,1/height)
        let kind=-1
        for(const b of list){
          if(!visible(data,b.index,b.bounds,flip,sx,sy))continue
          if(kind!==b.role){kind=b.role;gl.uniform1i(program.Kind,kind)}
          gl.uniformMatrix4fv(program.Model,false,data,b.index,16)
          gl.bindVertexArray(b.vao)
          gl.drawElementsInstanced(gl.TRIANGLES,b.count,b.type,0,b.copies)
        }
      }
      render(code.opaque,queues.opaque)
      render(code.hair,queues.hair)
      if(flip>0)render(code.floor,queues.floor)
      gl.enable(gl.BLEND)
      gl.depthMask(false)
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
      render(code.veil,queues.glass)
      gl.blendFunc(gl.ONE,gl.ONE)
      render(code.veil,queues.fx)
      gl.disable(gl.BLEND)
      gl.depthMask(true)
    }
    function post(program,source,dest,x,y){
      target(dest)
      bind(0,source.color)
      gl.useProgram(program.p)
      gl.uniform2f(program.Step,x,y)
      gl.drawArrays(gl.TRIANGLES,0,3)
    }
    function draw(data){
      if(!width||closed)throw Error('WebGL renderer is unavailable')
      if(mirror)pass(data,-1,mirror)
      pass(data,1,frame)
      if(frame){
        gl.disable(gl.DEPTH_TEST)
        gl.bindVertexArray(screen)
        post(code.extract,frame,small,1/width,1/height)
        post(code.blur,small,temp,1.46/small.w,0)
        post(code.blur,temp,small,0,1.46/small.h)
        bind(1,small.color)
        bind(2,frame.depth)
        gl.useProgram(code.develop.p)
        gl.uniform1i(code.develop.Fine,preset===2?1:0)
        gl.uniform4fv(code.develop.Time,data,40,4)
        post(code.develop,frame,film,1/width,1/height)
        post(code.smooth,film,null,1/width,1/height)
      }
      gl.bindVertexArray(null)
      const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
      if(fence)fences.push(fence)
    }
    function due(){
      // Avoid submitting more than two frames until the driver catches up.
      while(fences.length){
        const status=gl.clientWaitSync(fences[0],0,0)
        if(status===gl.TIMEOUT_EXPIRED)break
        gl.deleteSync(fences.shift())
      }
      return fences.length<2
    }
    return {close,size,draw,due,limit}
  }catch(err){close();throw err}
}
