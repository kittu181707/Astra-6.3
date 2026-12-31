import * as T from 'three'

// Repeatable packed normal XY / micro-roughness / marble vein map. All octaves
// are periodic, including the neighbourhood samples at the normal-map seam.
export function surfaceMap(){
  const size=384
  const data=new Uint8Array(size*size*4), height=new Float32Array(size*size)
  let seed=353
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const field=(n:number)=>{
    const f=Float32Array.from({length:n*n},()=>random()*2-1)
    return (x:number,y:number)=>{
      const i=Math.floor(x*n),k=Math.floor(y*n)
      const dx=x*n-i,dz=y*n-k,u=dx*dx*(3-2*dx),v=dz*dz*(3-2*dz)
      const a=(i+n*8)%n,b=(k+n*8)%n,m=(a+1)%n,j=(b+1)%n
      return (f[b*n+a]*(1-u)+f[b*n+m]*u)*(1-v)+(f[j*n+a]*(1-u)+f[j*n+m]*u)*v
    }
  }
  const a=field(4),b=field(13),c=field(34),d=field(97)
  for(let z=0;z<size;z++)for(let x=0;x<size;x++){
    const u=x/size,v=z/size,i=x+z*size
    const broad=a(u,v),grain=b(u,v),fine=c(u,v),dust=d(u,v),jitter=random()-.5
    const vein=Math.abs(a(u+.15*grain,v+.07*fine)+.46*grain+.19*fine+.07*dust)
    const chalk=.52*Math.exp(-vein*71)+.17*Math.exp(-vein*8)+.13*grain+.035*dust
    height[i]=.44*broad+.14*grain+.055*fine+.015*dust+.016*jitter+.023*chalk
    data[i*4+2]=Math.min(255,Math.max(0,118+42*grain+26*fine+15*dust+61*jitter+28*broad))
    data[i*4+3]=Math.min(255,Math.max(0,65+225*chalk))
  }
  for(let z=0;z<size;z++)for(let x=0;x<size;x++){
    const k=x+z*size
    const a=height[(x+size-1)%size+z*size]-height[(x+1)%size+z*size]
    const b=height[x+((z+size-1)%size)*size]-height[x+((z+1)%size)*size]
    data[k*4]=Math.min(255,Math.max(0,128+a*1310))
    data[k*4+1]=Math.min(255,Math.max(0,128+b*1310))
  }
  const map=new T.DataTexture(data,size,size,T.RGBAFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

export const surface=`
  precision highp sampler3D;
  precision highp sampler2DShadow;
  uniform sampler3D bounce;
  uniform samplerCube panorama;
  uniform sampler2D relief;
  uniform sampler2DShadow depthSun;
  uniform mat4 sunProjection;
  uniform vec3 keyLight,daylight,practical;
  uniform float clock,water,shadowStep,lean,mirrorPass;
  const float pi=3.14159265359;
  float sat(float a){return clamp(a,0.,1.);}
  float pow5(float x){float xx=x*x;return xx*xx*x;}
  vec3 fresnel(float v,vec3 f0){return f0+(1.-f0)*pow5(1.-sat(v));}
  float coverage(vec3 p,vec3 n){
    vec3 w=(sunProjection*vec4(p+n*.027,1.)).xyz*.5+.5;
    if(any(lessThan(w,vec3(.001))) || any(greaterThan(w,vec3(.999))))return 1.;
    w.z-=.00048+.00044*(1.-sat(dot(n,keyLight)));
    if(mirrorPass>.5 || lean>.9)return texture(depthSun,w);
    float penumbra=shadowStep*mix(2.1,1.1,sat(p.y*.54));
    vec2 k=vec2(.72,.29)*penumbra,b=vec2(-k.y,k.x);
    float shade=texture(depthSun,w)*2.;
    shade+=texture(depthSun,w+vec3(k,0.))+texture(depthSun,w-vec3(k,0.));
    shade+=texture(depthSun,w+vec3(b,0.))+texture(depthSun,w-vec3(b,0.));
    return shade/6.;
  }
  vec3 env(vec3 d,float rough){
    return textureLod(panorama,d,clamp(rough*7.6-.35,0.,7.)).rgb;
  }
  // GGX normal distribution, height-correlated Smith visibility, Schlick F.
  vec3 brdf(vec3 v,vec3 n,vec3 l,vec3 diffuse,vec3 f0,float rough){
    vec3 h=normalize(v+l);
    float nl=sat(dot(n,l)),nv=max(dot(n,v),.025),nh=sat(dot(n,h));
    float a=rough*rough, a2=a*a;
    float den=nh*nh*(a2-1.)+1.;
    float D=a2/(pi*den*den+.000005);
    float G=.5/max(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2),.002);
    vec3 F=fresnel(dot(l,h),f0);
    return nl*((1.-F)*diffuse/pi+D*G*F);
  }
  vec3 ibl(vec3 n,vec3 v,vec3 f0,float rough){
    float nv=sat(dot(n,v));
    vec3 a=f0+(max(vec3(1.-rough),f0)-f0)*pow5(1.-nv);
    return env(reflect(-v,n),rough)*a*(1.-.53*rough);
  }
  vec3 indirect(vec3 pos,vec3 n){
    vec3 uv=(pos+vec3(12.,.17,7.)+.35*n)/vec3(24.,7.,14.);
    vec4 light=texture(bounce,clamp(uv,vec3(.012),vec3(.988)));
    return light.rgb*.91+env(n,.96)*(.14+.19*sat(n.y))*light.w;
  }
  // Spatial derivatives of a displaced wave field focus light into ridges.
  float caustic(vec2 s,float t){
    vec2 w=texture2D(relief,s*.083+vec2(t*.021,-t*.028)).rg-.5;
    vec2 y=s*.82+w*.44;
    float a=sin(y.x*4.13+y.y*2.11+t*1.31);
    float b=sin(y.y*5.37-y.x*1.57+t*1.03);
    float c=sin(y.x*2.57+y.y*6.48-t*1.21);
    float det=abs((1.+.55*a+.43*b)*(1.+.62*c+.41*b)-.29*b*b);
    return .053/(det*det+.036);
  }
  vec3 pointLight(vec3 p,vec3 n,vec3 v,vec3 diffuse,vec3 f0,float rough){
    // Find the closest column sconce or side lantern analytically.
    vec3 delta=vec3(floor(p.x/4.16+.5)*4.16,2.22,-5.98)-p;
    vec3 side=vec3(sign(p.x)*11.55,1.86,floor(p.z/4.5+.5)*4.5)-p;
    if(dot(side,side)<dot(delta,delta))delta=side;
    float d2=dot(delta,delta);
    vec3 l=normalize(delta);
    float fade=1.-smoothstep(5.,31.,d2);
    return brdf(v,n,l,diffuse,f0,max(rough,.35))*practical*fade/(.57+d2);
  }
`

export const deform=`
  attribute vec4 pigment;
  uniform float clock;
  #ifdef RIG
  attribute float joint;
  uniform mat4 bones[20];
  #endif
  vec3 adjust(vec3 p){
    #ifdef RIG
      float tipWeight=0.;
      float span=0.;
      if(joint>=10. && joint<16.){
        float len=joint<13.?.327:.229;
        float end=clamp(-p.z/len,0.,1.);
        float j=mod(joint-10.,3.);
        float ripples=(j+end)*1.28+clock*5.8+p.x*8.;
        p.y+=sin(ripples)*.022;
        p.x+=sin(clock*5.1+(j+end)*1.8)*.017;
        span=len;
        tipWeight=j<1.99?end:0.;
      }
      vec3 posed=(bones[int(joint)]*vec4(p,1.)).xyz;
      if(tipWeight>.0){
        vec3 tip=(bones[min(15,int(joint)+1)]*vec4(p+vec3(0.,0.,span),1.)).xyz;
        posed=mix(posed,tip,tipWeight);
      }
      return posed;
    #else
      if(pigment.a < -.5) {
        float bend=clamp((p.y-.78)*.81,0.,1.);
        float breeze=sin(clock*1.48+p.x*1.6+p.z*2.21)+.3*sin(clock*4.+p.z*4.);
        p.xz+=vec2(.073,.041)*bend*bend*breeze;
        p.y+=.028*bend*sin(clock*2.+p.z*3.);
      }
      return p;
    #endif
  }
`

export const vertexPBR=deform+`
  varying vec3 vNormal,vWorld,vLocal;
  varying vec4 vPaint;
  void main(){
    vec3 pos=adjust(position);
    vec3 n=normal;
    #ifdef RIG
      n=mat3(bones[int(joint)])*n;
    #endif
    vec4 w=modelMatrix*vec4(pos,1.);
    vLocal=position;
    vNormal=mat3(modelMatrix)*n;
    vWorld=w.xyz;
    vPaint=pigment;
    gl_Position=projectionMatrix*viewMatrix*w;
  }
`
export const fragmentPBR=surface+`
  varying vec3 vNormal,vWorld,vLocal;
  varying vec4 vPaint;
  uniform float opacity,alarm;
  void main(){
    vec3 n=normalize(vNormal);
    vec3 v=normalize(cameraPosition-vWorld);
    if(dot(n,v)<0.)n=-n;
    vec3 a=vPaint.rgb;
    float k=vPaint.w;
    bool leaf=k<-.5;
    bool metallic=k>.72 && k<1.5;
    bool lamp=k>1.5;
    bool amber=a.r>a.b*1.37;
    bool stone=a.r>.78 && a.b>.58 && !metallic;
    vec3 base=pow(max(a,vec3(.001)),vec3(2.2));
    float metal=metallic?.94:sat(k)*.32;
    float rough=metallic?.25:mix(.78,.36,sat(k));
    vec3 s=abs(n);
    vec2 uv=s.y>.64?vLocal.xz:(s.x>s.z?vLocal.zy:vLocal.xy);
    #ifdef RIG
      uv*=1.75;
    #else
      uv*=.39;
    #endif
    vec4 surfaceInfo=texture2D(relief,uv);
    vec2 ripple=surfaceInfo.xy*2.-1.;
    vec3 t=normalize(cross(s.y>.87?vec3(0.,0.,1.):vec3(0.,1.,0.),n));
    vec3 b=cross(n,t);
    n=normalize(n+(t*ripple.x+b*ripple.y)*(metallic?.071:.132));
    base*=.72+.5*surfaceInfo.b;
    rough=clamp(rough+(surfaceInfo.b-.45)*.28,.185,.95);
    #ifndef RIG
      if(k>.11 && !metallic && !lamp)base+=vec3(.023,.027,.032)*max(0.,surfaceInfo.a-.35);
    #endif
    if(leaf){base*=1.35;rough=.51;}
    vec3 f0=mix(vec3(.036),base,metal);
    vec3 diffuse=base*(1.-metal);
    float nv=sat(dot(n,v));
    float rim=pow5(1.-nv);
    float shadow=coverage(vWorld,n);
    vec3 sun=daylight*(.09+.91*shadow);
    vec3 irradiance=indirect(vWorld,n);
    vec3 bounceLight=diffuse*irradiance;
    vec3 c=brdf(v,n,keyLight,diffuse,f0,rough)*sun+bounceLight;
    vec3 reflected=ibl(n,v,f0,rough);
    // Bright key at the windows and a much cooler, broad frontal fill.
    c+=reflected*(.44+.41*shadow);
    c+=pointLight(vWorld,n,v,diffuse,f0,rough);
    c+=brdf(v,n,normalize(vec3(.72,.58,.56)),diffuse,f0,max(.4,rough))*vec3(1.29,1.04,.86);
    c+=base*vec3(.052,.084,.13);
    // Thin-surface subsurface diffusion. Backlit leaf and silk transmission
    // falls with path length. The thicker ivory uses a smaller scattering radius.
    bool silk=amber && a.r>.58 && !metallic;
    if(leaf || stone || silk){
      vec3 transmit=leaf?vec3(.29,.72,.093):silk?vec3(1.,.18,.039):vec3(1.,.68,.42);
      float thickness=(stone?.92:leaf?.32:.52)*(.55+surfaceInfo.b);
      float back=sat(dot(-n,keyLight)+.37);
      float scatter=pow(sat(dot(-v,normalize(keyLight+n*.34))),3.);
      c+=transmit*(.14+base)*(.55*back+.71*scatter)*sun*exp(-thickness*2.);
      c+=diffuse*sat((dot(n,keyLight)+.46)/1.46)*.15;
    }
    if(water>.5 && mirrorPass<.5)c+=caustic(vWorld.xz+vWorld.y*.42,clock)*vec3(.1,.66,1.)*(.086+base)*shadow;
    #ifdef RIG
      c+=diffuse*.39+vec3(.038,.22,.39)*rim*(.66+sat(n.y));
      c+=vec3(.48,.054,.008)*max(n.x,0.)*alarm;
      if(silk)c+=base*.57;
      if(stone)c+=base*.27;
    #else
      c*=.48+.52*smoothstep(.0,.44,vWorld.y);
    #endif
    if(lamp)c=base*(a.r+a.g+a.b>2.03?4.15:2.16);
    if(k>2.9){
      vec3 internal=refract(-v,n,.47);
      vec3 facet=env(reflect(internal,vec3(0.,1.,0.)),.11);
      vec3 flash=env(reflect(-v,n),.09);
      float grade=.28+.72*sat(n.x*.83+n.y*.61+.18);
      float gleam=.12+min(1.42,flash.g*.36);
      c=base*(.31+grade*1.49+(k-3.)*.74)*(vec3(.8)+min(vec3(1.8),facet))+flash*.11;
      c+=vec3(.79,.93,1.)*(pow(1.-nv,2.)*1.28+pow(grade,12.)*gleam*.57);
    }
    #ifdef ECHO
      float scan=.5+.5*cos(145.*vWorld.y-clock*10.);
      c=vec3(.007,.48,.89)+c*vec3(.23,.62,.81)+vec3(.17,1.7,2.61)*pow(1.-nv,2.)+vec3(.01,.12,.2)*scan;
    #endif
    #ifdef RIG
      if(opacity<.999){
        float noise=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
        #ifndef ECHO
          c=mix(vec3(.04,.95,1.29),c,opacity);
        #endif
        if(noise>opacity)discard;
      }
    #endif
    gl_FragColor=vec4(min(c,vec3(32.)),1.);
  }
`
