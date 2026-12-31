import{WebGLCubeRenderTarget as p,WebGLRenderer as b}from"./three.module-BTC6DlyF.js";import{An as tt,B as ic,Co as i,Dr as a,Ds as o,Er as s,Fn as c,Gi as l,Gs as u,Ho as d,Is as f,Jr as e,Kr as m,Ls as h,Mn as g,Nt as _,Qr as v,R,Rs as t,V,Vt as S,Wn as ee,Yi as C,Yr as w,Zi as T,Zr as E,Zt as te,ba as ne,et,fn as ie,fo as ae,fs as oe,ft as se,jr as ce,js as le,jt as ue,kr as de,kt as re,on as n,q as nt,ta,ua,wo as D,xo as at}from"./three.core-DS1wKJnw.js";import{a as ot,c as O,d as st,f as ct,i as lt,n as ut,r as dt,s as en,t as tn,u as nn}from"./index-CyevktFi.js";var rn=`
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
`,an=`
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
`,on=an+`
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
`,sn=rn+`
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
      if(fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.54)>opacity)discard;
    #endif
    gl_FragColor=vec4(min(c,vec3(32.)),1.);
  }
`,k=Math.PI,A=2*k,j=0xe3a050,M=0xffdb87,N=9523242,P=1978950,F=3426394,I=857380,L=0xffebc1,cn=0xffe1a3,ln=0xff4a17,un=e=>()=>((e=Math.imul(e,1664525)+0x3c6ef35f)>>>0)/4294967296,y=new h,z=new h,dn=new e,er=new w,tr=new ua,nr=new n,rr=new h,ir=new h(0,1,0),ar=new Map;function B(e,t){return ar.has(e)||ar.set(e,t()),ar.get(e)}function or(e,t=!1){return new D({name:`Interior PBR`,defines:{...e?{RIG:1}:{},...t?{ECHO:1}:{}},uniforms:{bones:{value:e},alarm:{value:0},clock:{value:0},opacity:{value:1}},vertexShader:on,fragmentShader:sn,side:2})}var sr=class{v=[];n=[];c=[];j=[];idx=[];bone=0;vertex(e,t,n,r,i,a,o,s){this.v.push(e,t,n),this.n.push(r,i,a),this.c.push((o>>16&255)/255,(o>>8&255)/255,(o&255)/255,s),this.j.push(this.bone)}copy(e,t,n){let r=e.getAttribute(`position`),i=e.getAttribute(`normal`),a=e.index,o=this.v.length/3;dn.getNormalMatrix(er);for(let e=0;e<r.count;e++)y.fromBufferAttribute(r,e).applyMatrix4(er),z.fromBufferAttribute(i,e).applyMatrix3(dn).normalize(),this.vertex(y.x,y.y,y.z,z.x,z.y,z.z,t,n);if(a)for(let e=0;e<a.count;e++)this.idx.push(o+a.getX(e));else for(let e=0;e<r.count;e++)this.idx.push(o+e)}add(e,t,n,r,i,a,o,s,c=0,l=0,u=0,d=0){tr.setFromEuler(nr.set(l,u,d,`YXZ`)),er.compose(y.set(t,n,r),tr,rr.set(i,a,o)),this.copy(e,s,c)}box(e,t,n,r,i,a,o,s=0,c=0,l=0,u=0){this.add(B(`box`,()=>new R),e,t,n,r,i,a,o,s,c,l,u)}cyl(e,t,n,r,i,a,o,s=0,c=12,l=0,u=0,d=0){let f=r/i;this.add(B(`c`+f+`_`+c,()=>new re(f,1,1,c)),e,t,n,i,a,i,o,s,l,u,d)}orb(e,t,n,r,i,a,o,s=0,l=0,u=0,d=0,f=1){this.add(B(`ball`+f,()=>new c(1,f)),e,t,n,r,i,a,o,s,l,u,d)}ring(e,t,n,r,i,a,o=0,s=k/2,c=0,l=0,u=32){this.add(B(`ring`+r+`_`+i+`_`+u,()=>new oe(r,i,5,u)),e,t,n,1,1,1,a,o,s,c,l)}pole(e,t,n,r,i=0,a=n,o=7){let[s,c,l]=e,u=t[0]-s,d=t[1]-c,f=t[2]-l,p=Math.hypot(u,d,f);if(p<1e-6)return;tr.setFromUnitVectors(ir,y.set(u/p,d/p,f/p)),er.compose(y.set(s+u/2,c+d/2,l+f/2),tr,rr.set(n,p,n));let m=a/n;this.copy(B(`c`+m+`_`+o,()=>new re(m,1,1,o)),r,i)}tri(e,t,n,r,i=0){let a=this.v.length/3;y.set(t[0]-e[0],t[1]-e[1],t[2]-e[2]),z.set(n[0]-e[0],n[1]-e[1],n[2]-e[2]),z.crossVectors(y,z).normalize();for(let a of[e,t,n])this.vertex(...a,z.x,z.y,z.z,r,i);this.idx.push(a,a+1,a+2)}quad(e,t,n,r,i,a=0){this.tri(e,t,n,i,a),this.tri(n,r,e,i,a)}geometry(e=!1){let t=new V;return t.setAttribute(`position`,new ie(this.v,3)),t.setAttribute(`normal`,new ie(this.n,3)),t.setAttribute(`pigment`,new ie(this.c,4)),e&&t.setAttribute(`joint`,new ie(this.j,1)),t.setIndex(this.idx),t}mesh(){return new E(this.geometry(),or())}};function cr(e,t,n,r,i,a,o=!1){let s=(e,a,o)=>[t+Math.cos(e*k/4)*a*i,n+o*i,r+Math.sin(e*k/4)*a*i];for(let c=0;c<8;c++){let l=s(c,1,.16),u=s(c+1,1,.16),d=s(c+.5,.58,.59),f=s(c+1.5,.58,.59);e.tri(l,[t,n-i,r],u,a,3.01),e.tri(l,u,d,a,o?3.51:3.24),e.tri(d,u,f,a,3.19),e.tri([t,n+i*.59,r],d,f,a,3.36)}}function lr(e,t){let n=document.createElement(`canvas`);return n.width=e,n.height=t,n.getContext(`2d`)}function ur(e,t=80){let n=lr(24*t,14*t),r=un(e.seed+87);n.translate(12*t,7*t),n.scale(t,t);let i=(e,t,r,i,a)=>{n.fillStyle=a,n.fillRect(e-r/2,t-i/2,r,i)},a=(e,t,r,i=!1)=>{n.beginPath();for(let[t,r]of e)n.lineTo(t,r);n.strokeStyle=r,n.lineWidth=t,i&&n.closePath(),n.stroke()},o=(e,t,r,i,a,o=.025)=>{n.strokeStyle=a,n.lineWidth=o,n.strokeRect(e-r/2,t-i/2,r,i)},s=(e,t,r,i,a)=>{n.save(),n.translate(e,t),n.scale(r,i);let o=n.createRadialGradient(0,0,0,0,0,1);o.addColorStop(0,a),o.addColorStop(1,`transparent`),n.fillStyle=o,n.fillRect(-1,-1,2,2),n.restore()},c=(e,t,r,i,a=.03)=>{n.strokeStyle=i,n.lineWidth=a,n.beginPath(),n.arc(e,t,r,0,A),n.stroke()},l=(e,t,r,a)=>{n.save(),n.translate(e,t),n.rotate(k/4),o(0,0,r,r,a),i(0,0,r*.45,r*.45,a),n.restore()},u=`#c89659`,d=`#97774d`;i(0,0,24,14,`#0d1b2c`);for(let e=-10;e<10;e++)for(let t=-6;t<6;t++){let o=(e+.5)*1.2,s=(t+.5)*1.2,c=Math.floor(r()*7+((e+t)%2==0?4:0));i(o,s,1.197,1.197,`rgb(${35+c},${55+c},${72+c*1.2})`),a([[o-.59,s+.59],[o-.59,s-.59],[o+.59,s-.59]],.014,`#8198ad4d`),n.save(),n.beginPath(),n.rect(o-.592,s-.592,1.184,1.184),n.clip();for(let e=0;e<4;e++){let e=[],t=s+r()*2-.75,n=(r()-.42)*.32;for(let i=0;i<19;i++)t+=n+(r()-.5)*.108,e.push([o-.6+i*.073,t]);a(e,.013+r()*.016,`#b7ccdf14`),a(e,.052,`#a1bac60a`)}n.restore(),(e+t)%2==0&&l(o-.6,s-.6,.085,`#c6a57473`)}o(0,0,22.5,12.25,`#0b1929`,.46);for(let e of[0,.15,.37])o(0,0,22.85-2*e,12.6-2*e,e===.15?d:u,e===0?.045:.02);for(let e of[-1,1]){for(let t=-13;t<=13;t++)l(t*.8,6.05*e,.156,d);for(let t=-6;t<=6;t++)l(e*11.18,t*.84,.16,d);for(let t of[-1,1]){n.save(),n.scale(e,t),n.translate(10.94,5.8);for(let e=0;e<3;e++){let t=.22+e*.2;a([[-2.2,-t],[-t*2,-t],[-t,-2*t],[-t,-2.2]],.028,d)}n.restore()}}let f=`#`+e.carpet.toString(16).padStart(6,`0`),p=(e,t,n,r)=>{i(e,t,n+.11,r+.11,`#0f1724`),i(e,t,n,r,f),i(e,t,n-.13,r-.13,`#09091349`),i(e,t,n-.44,r-.44,f);for(let a=0;a<r*45;a++)i(e,t-r/2+a/45,n,.009,`#14072228`);for(let i=0;i<r-.65;i+=.5){for(let a of[-1,1])l(e+(n/2-.155)*a,t-r/2+i+.39,.097,`#e5c372b3`);for(let n=-.5;n<=.5;n+=.5)l(e+n,t-r/2+i+.4,.32,`#24042435`)}for(let i of[0,.2,.26])o(e,t,n-.07-i*2,r-.07-i*2,`#e9b866b5`,i===.2?.04:.018)};p(0,e.gem.x===0?.6:3.3,2.44,e.gem.x===0?11.95:6.6),e.gem.x!==0&&p(e.gem.x,-4.1,3.55,3.8);let{x:m,z:h}=e.gem;n.fillStyle=`#111b28`,n.beginPath(),n.arc(m,h,1.66,0,A),n.fill();for(let e of[1.19,1.27,1.51,1.61,1.68])c(m,h,e,e===1.51?d:u,e===1.61?.048:.021);for(let e=0;e<48;e++)n.save(),n.translate(m,h),n.rotate(e*A/48),e%3==0?l(0,1.4,.126,u):i(0,1.405,.024,.08,d),n.restore();for(let{x:t,z:r}of e.plates)for(let e=0;e<4;e++)n.save(),n.translate(t,r),n.rotate(e*k/2),a([[-1,-.86],[-1,-1.02],[-.86,-1.02]],.038,`#79bbcc`),n.restore();n.save();for(let t=-3;t<=3;t++){let r=t*4.16;n.globalCompositeOperation=`screen`,s(r+2.08,-5.4,3.1,8.3,e.sky===`royal`?`#9f377f89`:e.sky===`reef`?`#06939895`:`#2285bd77`),s(r,-6,1.42,3.82,e.sky===`reef`?`#1be4f0aa`:`#f88b39b5`),s(r,-6.5,.87,2.72,`#ffd870a9`),n.globalCompositeOperation=`source-over`,s(r,-6.57,.7,1.15,`#020614ba`)}for(let e of[-1,1])for(let t=-1;t<=1;t++)n.globalCompositeOperation=`screen`,s(11.5*e,t*4.5,3.1,1.75,`#ff943dc4`),s(11.5*e,t*4.5,1.75,1.08,`#ffb65281`);n.restore();for(let t of e.blocks){let{x:e,z:r,w:a,d:c}=t;if(n.save(),n.translate(e,r),n.transform(1,0,.32,1,0,.32),i(0,.16,a,c+1,`#02081554`),n.restore(),s(e+.21,r+.4,a*.95+.72,c*.87+.85,`#00010ae6`),s(e,r,a*.72+.35,c*.7+.34,`#000104fb`),t.type!==`leaf`){o(e,r,a+.22,c+.22,`#b881474d`);for(let t of[-1,1])s(e+t*a*.42,r+c*.5,.98,.38,`#ee892346`)}}let g=n.getImageData(0,0,n.canvas.width,n.canvas.height),_=g.data;for(let e=0;e<_.length;e+=4){let t=(r()-.5)*10;_[e]+=t,_[e+1]+=t,_[e+2]+=t}n.putImageData(g,0,0);let v=new nt(n.canvas);return v.anisotropy=4,v}var x=1317676,H=0xae7443,dr=6570801,ei=1261384,ti=new w,ni=new h,ri=new ua,ii=new h,ai=new et,oi=class{mesh;upright;constructor(e,t=!1,n=!1){this.upright=n;let r=new v({map:e,transparent:!0,blending:t?1:2,depthWrite:!1,opacity:t?.73:1,side:2});this.mesh=new ee(new T(1,1),r,200),this.mesh.instanceMatrix.setUsage(te),this.mesh.frustumCulled=!1,this.mesh.renderOrder=t?1:n?5:2,this.mesh.count=0}start(e){this.mesh.count=0,this.upright?ri.copy(e.quaternion):ri.setFromAxisAngle(ii.set(1,0,0),-Math.PI/2),this.orientation.copy(ri)}orientation=new ua;put(e,t,n,r,i,a,o=1){let s=this.mesh.count++;ti.compose(ii.set(e,t,n),this.orientation,ni.set(r,i,1)),this.mesh.setMatrixAt(s,ti),this.mesh.setColorAt(s,ai.setHex(a).multiplyScalar(o*o))}finish(){this.mesh.instanceMatrix.needsUpdate=!0,this.mesh.instanceColor&&(this.mesh.instanceColor.needsUpdate=!0)}},si=new h,ci=class{pos=new ic(new Float32Array(108e3),3).setUsage(te);rgba=new ic(new Float32Array(144e3),4).setUsage(te);index=0;mesh;constructor(){let e=new V;e.setAttribute(`position`,this.pos),e.setAttribute(`color`,this.rgba);let t=new D({side:2,depthWrite:!1,transparent:!0,blending:2,vertexShader:`
        attribute vec4 color;
        varying vec4 rgba;
        void main(){rgba=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
      `,fragmentShader:`
        varying vec4 rgba;
        void main(){gl_FragColor=rgba;}
      `});t.forceSinglePass=!0,this.mesh=new E(e,t),this.mesh.frustumCulled=!1,this.mesh.renderOrder=4}start(){this.index=0}end(){this.mesh.geometry.setDrawRange(0,this.index),this.pos.clearUpdateRanges(),this.rgba.clearUpdateRanges(),this.pos.addUpdateRange(0,this.index*3),this.rgba.addUpdateRange(0,this.index*4),this.pos.needsUpdate=!0,this.rgba.needsUpdate=!0}vert(e,t,n,r,i){let a=this.index++;this.pos.setXYZ(a,e,t,n),this.rgba.setXYZW(a,(r>>16&255)/255,(r>>8&255)/255,(r&255)/255,i)}quad(e,t,n,r,i,a,o=a){this.vert(...e,i,a),this.vert(...t,i,a),this.vert(...n,i,o),this.vert(...n,i,o),this.vert(...r,i,o),this.vert(...e,i,a)}line(e,t,n,r,i,a=i){let o=t[0]-e[0],s=t[1]-e[1],c=t[2]-e[2];si.set(s*.66-c*.75,-o*.66,o*.75).normalize().multiplyScalar(n/2);let{x:l,y:u,z:d}=si;this.quad([e[0]-l,e[1]-u,e[2]-d],[e[0]+l,e[1]+u,e[2]+d],[t[0]+l,t[1]+u,t[2]+d],[t[0]-l,t[1]-u,t[2]-d],r,i,a)}ring(e,t,n,r,i,a=1,o=0,s=A,c=44){let l=Math.sin(o),u=Math.cos(o);for(let d=1;d<=c;d++){let f=o+s*d/c,p=Math.sin(f),m=Math.cos(f);this.quad([e.x+n*l,t,e.z+n*u],[e.x+(n+r)*l,t,e.z+(n+r)*u],[e.x+(n+r)*p,t,e.z+(n+r)*m],[e.x+n*p,t,e.z+n*m],i,a),l=p,u=m}}spark(e,t,n,r,i,a){this.line([e-r,t,n],[e,t,n],r*.087,i,0,a),this.line([e+r,t,n],[e,t,n],r*.087,i,0,a),this.line([e,t+r*.63,n-r*.38],[e,t,n],r*.11,i,0,a),this.line([e,t-r*.63,n+r*.38],[e,t,n],r*.11,i,0,a)}sight(e,t){if(e.stun>0)return;let n=e.lure>=0?2608639:e.aggro>0?0xff1a0d:0xff4823,r=e.lure>=0?.17:e.aggro>0?.47:.29,i=0,a=0;for(let o=0;o<=52;o++){let s=e.yaw+(o/52-.5)*ut,c=Math.sin(s),l=Math.cos(s),u=Math.min((dt-Math.sign(c)*e.x)/Math.abs(c||1e-8),(lt-Math.sign(l)*e.z)/Math.abs(l||1e-8)),d=st(e,c,l,Math.min(ot,u),t),f=e.x+c*d,p=e.z+l*d;o>0&&(this.vert(e.x,.035,e.z,n,r*1.72),this.vert(i,.035,a,n,r*.55),this.vert(f,.035,p,n,r*.55),this.line([i,.05,a],[f,.05,p],.036,n,r*1.91),this.vert(e.x,.996,e.z,n,r*.15),this.vert(i,.057,a,n,.009),this.vert(f,.057,p,n,.009)),(o===0||o===52)&&this.line([e.x,.05,e.z],[f,.05,p],.036,n,.88,r*1.61),i=f,a=p}}},U=1054505,W=1713461,li=2371654,G=725793,ui=1054500,di=0xc42513,ea=0xff6d2e,rt=8031650,K=0,na=1,ra=2,ia=4,aa=6,oa=8,sa=10,ca=16,la=17,it=18,da=.394,eo=.353;function to(e=!1){let t=new sr,n=e?3360101:li;t.bone=K,t.orb(0,.019,0,.249,.17,.161,W),t.orb(0,.286,0,e?.32:.264,.38,.17,n,0,-.045),t.orb(0,.454,0,.332,.188,.185,W),t.orb(0,.085,0,.27,.085,.19,G),t.box(.006,.096,.183,.123,.074,.027,N,.82),t.box(.006,.096,.199,.092,.055,.009,M,.9),t.box(.006,.096,.207,.072,.039,.01,G,.18),t.box(0,.34,-.163,.33,.38,.134,U,.15),t.box(0,.345,-.238,.264,.293,.026,W,.55),t.box(0,.387,.165,.32,.24,.072,e?F:U,.32);for(let n of[-1,1]){t.box(n*.193,.14,-.11,.095,.149,.115,I,.37),t.box(n*.201,.152,-.165,.076,.016,.029,rt,.72),t.box(n*.12,.376,-.158,.057,.39,.071,G,.7,0,0,n*-.26),t.cyl(n*.229,.142,.05,.047,.043,.14,W,.21,8);let r=[.19*n,.47,.191],i=[.029*n,.234,.195];t.tri(r,i,[.222*n,.37,.12],F,.18),t.tri(r,[n*.12,.53,.172],i,W,.27),t.pole(r,i,.007,e?j:F,.72),t.box(n*.172,.27,.135,.089,.017,.023,F,.74,0,n*.36),t.box(n*.185,.006,-.077,.144,.19,.13,W,.4,.3,0,n*.18),t.box(n*.185,.028,-.146,.141,.053,.044,G,.25,.3,0,n*.18),t.box(n*.185,.017,-.172,.031,.034,.016,N,.87,0,0,k/4),e||(t.tri([n*.227,.323,-.015],[n*.295,-.144,-.197],[n*.012,-.145,-.27],U,.16),t.tri([n*.227,.323,-.015],[n*.012,-.145,-.27],[0,.348,-.17],W,.24),t.tri([n*.227,.323,-.015],[n*.295,-.144,-.197],[n*.283,-.061,.032],W,.19),t.pole([n*.295,-.144,-.197],[n*.012,-.145,-.27],.008,F,.48))}if(t.box(0,.32,.205,.068,.573,.042,3744801,.45,0,0,-.79),t.box(.092,.405,.229,.088,.084,.021,M,.85,0,0,-.79),t.box(.092,.405,.241,.066,.057,.009,G,.35,0,0,-.79),t.box(.092,.405,.246,.011,.059,.01,N,.89,0,0,-.79),t.pole([-.168,.11,.223],[.201,.48,.224],.004,N,.31),t.pole([-.195,.151,.223],[.161,.516,.224],.004,N,.31),t.bone=na,e?function(e){e.orb(0,-.041,0,.245,.3,.238,G),e.orb(0,.03,.105,.267,.14,.236,I,.9),e.box(0,.018,.317,.325,.066,.05,0xff4228,2);for(let t of[-1,1])e.box(t*.19,.018,.277,.127,.066,.048,0xff9437,2,0,t*.64),e.cyl(t*.26,.04,0,.113,.107,.068,F,.77,10,0,0,k/2),e.cyl(t*.298,.04,0,.052,.052,.054,j,.88,10,0,0,k/2);e.cyl(0,.171,-.008,.309,.276,.14,2569292,.33,10),e.cyl(0,.249,-.014,.28,.342,.109,F,.54,10,-.17),e.cyl(0,.124,0,.289,.27,.034,j,1,10),e.orb(0,.103,.215,.311,.046,.218,G,.56,.22),e.box(0,.19,.29,.091,.095,.022,M,.67,0,0,k/4)}(t):function(e){e.orb(0,.042,-.044,.349,.372,.34,U,0,-.16,0,0,2),e.orb(0,.02,.027,.297,.325,.239,G),e.orb(0,-.156,-.11,.37,.21,.312,W);let t=[0,.289,.292],n=[0,.111,.394],r=[0,-.067,.433],i=[0,-.263,.306];function a(t,n,r,i,a){(n[0]-t[0])*(r[1]-t[1])-(r[0]-t[0])*(n[1]-t[1])<0?e.tri(t,r,n,i,a):e.tri(t,n,r,i,a)}for(let o of[-1,1]){let s=[.254*o,.175,.268],c=[.204*o,-.107,.263],l=[.222*o,.102,.306],u=[.034*o,.008,.387],d=[.115*o,-.034,.361],f=[.1*o,.072,.374],p=[.191*o,.005,.329];a(t,s,n,0xfff4d7,.28),a(n,s,l,L,.21),a(n,l,f,0xffeed8,.28),a(n,f,u,0xffe8cd,.3),a(u,f,l,198418,2),a(u,l,d,132880,2),a(d,l,p,1054499,2),a(u,n,r,0xf9e7d4,.5),a(u,r,d,0xffe8cc,.32),a(d,r,i,L,.2),a(d,i,c,0xf3ccb1,.19),a(d,c,p,0xe9d2b4,.32),a(p,s,l,0xf8ebce,.27),a(c,s,p,L,.32);let m=[0,.319,.432],h=[0,.464,-.035],g=[o*.269,.321,.126],_=[o*.308,.128,-.243],v=[o*.407,.118,.287],R=[o*.321,-.19,.152],b=[o*.247,.143,.352],V=[o*.213,-.139,.276],S=[o*.286,-.274,-.153];e.tri(m,b,v,U,.09),e.tri(m,v,g,W,.24),e.tri(m,g,h,U,.16),e.tri(h,g,_,li,.2),e.tri(h,_,[0,.239,-.381],U,.28),e.tri(g,v,_,1450551,.17),e.tri(v,_,R,W,.11),e.tri(_,R,S,U,.27),e.tri(v,b,R,725276,.075),e.tri(b,V,R,I,.16),e.quad(V,R,S,i,U),e.quad(t,m,b,s,I,.11),e.quad(s,b,V,c,461076,.1),e.quad(c,V,[0,-.278,.187],i,I),e.pole(m,b,.01,F,.43),e.pole(b,V,.014,U,.25),e.pole(m,h,.007,W,.24),e.pole([o*.028,.31,.399],[.26*o,.299,.128],.0058,F,.15),e.pole([o*.262,.296,.116],[o*.316,.128,-.212],.007,U,.17),e.pole([o*.35,.179,.253],[o*.341,.127,.238],.013,N,.83),e.pole([o*.18,-.122,.286],[o*.015,-.249,.308],.006,0xd09a5f,.66,.003),e.tri([o*.045,.091,.401],[o*.135,.16,.359],[o*.146,.156,.35],0xe7c394,.56)}e.pole([0,.37,.064],[0,.344,-.213],.015,F,.2)}(t),t.bone=K,e)t.box(0,.402,-.255,.243,.039,.023,0xff552f,2),t.box(0,.476,.191,.22,.045,.05,M,1),t.box(.155,.567,-.085,.092,.191,.079,G),t.pole([.155,.642,-.085],[.17,.885,-.096],.012,rt),t.bone=la,t.box(0,0,0,.11,.13,.045,j,1,0,0,k/4);else{t.orb(0,.567,0,.348,.124,.293,di,.08,.12),t.orb(.012,.611,.029,.343,.098,.292,ln,.18,-.049,.09,-.144),t.orb(-.18,.597,-.221,.131,.108,.124,ea);for(let e of[-1,1])t.tri([e*.317,.639,.085],[e*.249,.507,.183],[.042,.421,.263],0xc33518,.15),t.tri([e*.317,.639,.085],[.042,.421,.263],[-.026,.555,.334],e>0?0xf34216:0xe83510,.12),t.tri([e*.317,.639,.085],[-.026,.555,.334],[.024,.636,.313],e>0?0xff561c:0xe93b0a,.16);t.pole([-.273,.598,.202],[.04,.471,.293],.009,0xff9c42,.22,.003),t.pole([.289,.616,.148],[.04,.471,.293],.013,di,.13,.009);for(let e=0;e<6;e++){t.bone=sa+e;let n=e<3?.135:.094,r=e<3?.327:.229,i=e%3==2?n*.74:n;t.quad([-n,0,0],[0,.035,0],[0,.035,-r],[-i,0,-r],0xdf3510,.055),t.quad([0,.035,0],[n,0,0],[i,0,-r],[0,.035,-r],ln,.18),t.quad([n*.74,.013,0],[n*.83,.01,0],[i*.83,.01,-r],[i*.74,.013,-r],0xffbb4b,.21),e%3==2&&(t.tri([-i,0,-r],[0,.035,-r],[-i*.64,-.015,-r-.066],di,.05),t.tri([0,.035,-r],[i,0,-r],[i*.86,-.017,-r-.137],ea,.1))}t.bone=ca,cr(t,0,0,0,.157,4123391,!0)}for(let r=0;r<2;r++){let i=r===1?1:-1;t.bone=ra+r,t.pole([0,.01,0],[0,-.395,0],.121,n,.08,.094,9),t.orb(0,-.135,0,.132,.178,.12,n),t.cyl(0,-.249,0,.126,.12,.057,G,.24,9),r===0&&t.box(-.098,-.177,.027,.077,.151,.148,W,.27),t.bone=ia+r,t.orb(0,-.022,.054,.104,.108,.096,W,.51),t.pole([0,-.019,0],[0,-.364,0],.103,G,.14,.083,9),t.cyl(0,-.162,0,.104,.11,.069,F,.4,8),t.bone=it+r,t.orb(0,0,.064,.112,.091,.189,G,.24),t.box(0,-.064,.059,.178,.043,.29,W,.18),t.box(0,-.016,.112,.164,.057,.143,U,.32,.14),t.box(0,.017,.123,.138,.021,.018,F,.37,.12),t.cyl(0,.036,0,.096,.102,.047,W,.35,9),t.bone=aa+r,t.orb(.014*i,0,0,.139,.14,.15,n,.12),t.pole([0,0,0],[i*.03,-.289,0],.112,n,.06,.078,9),t.cyl(i*.017,-.102,0,.116,.109,.06,e?M:W,.27,8),t.cyl(i*.025,-.101,0,.122,.116,.016,e?N:F,.78,10),t.box(i*.134,-.034,.029,.026,.094,.076,e?N:F,.68,.22,0,-i*.05),t.box(i*.15,-.032,.03,.018,.039,.038,e?M:N,.7,.78),t.bone=oa+r,t.pole([0,0,0],[0,-.262,0],.094,W,.25,.072,8),t.cyl(0,-.168,0,.095,.087,.086,G,.43,8),t.orb(0,-.285,.026,.086,.116,.097,ui,.12),t.orb(-i*.058,-.256,.065,.046,.065,.048,ui),t.box(i*.069,-.156,.039,.053,.097,.07,W,.41,.04,.21),t.box(i*.088,-.166,.054,.026,.038,.049,N,.8,.04,.21);for(let e=0;e<3;e++)t.orb(i*.027,-.255-e*.04,.097,.057,.028,.041,W,.18);e&&r===1&&(t.cyl(.012,-.311,.031,.074,.053,.347,F,.86,9),t.cyl(.012,-.115,.031,.102,.077,.078,I,.5,9),t.cyl(.012,-.068,.031,.083,.083,.036,L,2,9))}return t.geometry(!0)}var no=new w,ro=new n,io=class{bones=Array.from({length:20},()=>new w);mesh;guard;constructor(e,t=!1,n=!1){this.guard=t,this.mesh=new E(e,or(this.bones,n)),this.mesh.frustumCulled=!1}bone(e,t,n,r,i,a=0,o=0,s=0){no.makeRotationFromEuler(ro.set(a,o,s,`YXZ`)).setPosition(n,r,i),t<0?this.bones[e].copy(no):this.bones[e].multiplyMatrices(this.bones[t],no)}place(e,t,n=1,r=!1,i=0,a=!1){let o=this.guard,{mesh:s}=this;if(s.visible=n>.001,!s.visible)return;s.position.set(e.x,.018,e.z),s.rotation.y=e.yaw,s.material.uniforms.clock.value=t,s.material.uniforms.opacity.value=n,s.material.uniforms.alarm.value=i;let c=Math.min(1,e.speed/4.2),l=e.stride,u=Math.sin(l)*c,d=e.dashing,f=Math.sin(t*3.36),p=O((e.speed-1.2)/3.6,0,1),m=O(e.speed/1.35,0,1),h=(o?.813:.775)+.008*f,g=.728-.029*p-(.022+.013*p)*Math.cos(l*2),_=d?.51:h+(g-h)*m,v=d?.92:a?.53:(o?.069:.207)+c*.202;this.bone(K,-1,0,_,0,v,u*.19,u*.058),this.bone(na,K,0,.884,.026,-v-(o?.066:.196)+.056*f,a?t*1.94:.139*Math.sin(t*2.03)*(1-c),0),this.bone(la,K,-.113,.36,.22);for(let t=0;t<2;t++){let n=t===0?-1:1,r=(l+k*(t+1))%(2*k)-k,i=1.64-.45*p,a=ct(e.speed),s=Math.abs(r)<=i,f=(r<0?r+2*k:r)-i,h=s?0:f/(2*(k-i)),g=Math.sin(k*h),v=s?-r/a:-i*Math.cos(h*k)/a,R=n*.064*(1-m)+m*v,b=m*g*(.23+.59*p)*Math.cos(k*h*.84),V=m*g*(.164+.126*p+.065*Math.cos(k*h)),S=_-.079-V,ee=(R*R+S*S-da*da-eo*eo)/(2*da*eo),C=d?t===0?.79:1.11:Math.acos(O(ee,-.99,.999)),w=d?t===0?-1.45:.83:-Math.atan2(R,S)-Math.atan2(eo*Math.sin(C),da+eo*Math.cos(C));this.bone(ra+t,-1,n*.129,_,0,w,0,n*.042),this.bone(ia+t,ra+t,0,-.394,0,C),this.bone(it+t,ia+t,0,-.353,0,d?t===0?.45:-.59:b-w-C,0,-n*.042);let T=o&&t===1?-.1:(o?.83:1.02)*u*n;this.bone(aa+t,K,n*.302,.461,0,d?.83:T+.23,0,n*(.172+c*.135)),this.bone(oa+t,aa+t,.029*n,-.29,0,o&&t===1?-1.49:d?-.12:-.57-c*.84)}if(!o){for(let e=0;e<6;e++){let n=e%3,r=e<3?.327:.229,i=Math.sin(t*6+e*.81);n===0?this.bone(sa+e,K,-.154,.61,-.169,-v-.76+c*.88+i*.1,e===0?.623:.23,e===0?-.35:.4):this.bone(sa+e,sa+e-1,0,0,-r,.29*i+.035,.24*Math.cos(t*4-e),.24*i)}this.bone(ca,K,0,.318,-.292,0,t*3.46),r||this.bones[ca].makeScale(0,0,0)}}},ao=new w,oo=new ua,so=new h,co=new h,lo=new n,uo=class{texture;mesh;constructor(){let e=lr(64,112);e.fillStyle=`#fff`,e.beginPath(),e.ellipse(32,85,20,19,0,0,Math.PI*2),e.fill(),e.beginPath(),e.ellipse(32,34,22,31,0,0,Math.PI*2),e.fill(),e.globalCompositeOperation=`destination-out`,e.strokeStyle=`#fff`,e.lineWidth=5;for(let t=0;t<8;t++)e.beginPath(),e.moveTo(9,7+t*14),e.lineTo(32,15+t*14),e.lineTo(55,7+t*14),e.stroke();this.texture=new nt(e.canvas);let t=new v({map:this.texture,transparent:!0,depthWrite:!1,blending:2,opacity:.56});this.mesh=new ee(new T(1,1),t,84),this.mesh.frustumCulled=!1,this.mesh.renderOrder=3,this.mesh.instanceMatrix.setUsage(te)}draw(e){let t=0,n=new et(2084607);for(let r of e.echoes){let i=r.track.frames,a=1,o=-100;for(let r=Math.min(i.length-1,e.tick-3);r>=Math.max(0,e.tick-165);r--){let s=i[r];if(s.speed<.3||Math.abs(s.stride-o)<2.63||t===84)continue;let c=Math.max(0,1-(e.tick-r)/165);o=s.stride;let l=.117*Math.cos(s.yaw)*a,u=-.117*Math.sin(s.yaw)*a;a*=-1,co.set(s.x+l,.031,s.z+u),oo.setFromEuler(lo.set(-Math.PI/2,s.yaw+Math.PI,0,`YXZ`)),so.set(.265,.435,1),this.mesh.setMatrixAt(t,ao.compose(co,oo,so)),this.mesh.setColorAt(t,n.setHex(2802939).multiplyScalar(c*.75)),t++}}this.mesh.count=t,this.mesh.instanceMatrix.needsUpdate=!0,this.mesh.instanceColor&&(this.mesh.instanceColor.needsUpdate=!0)}},q=3333631,es=0xff5221,J=5111745,Y=0xffbf4a,X=0xff311a,ts=.024,ns=class{motes;treads=new uo;hero;guard;ghosts;gem;loot;light=new ci;spill;aura;shadow;bursts=[];constructor(e,t,n){this.motes=function(e){let t=un(e.seed),n=new Float32Array(2880),r=new Float32Array(2880),i=new V;for(let e=0;e<960;e++){let i=e>531;n.set([t()*26-13,t()*5.9,i?-6.92:t()*13-6.71],e*3),r.set([t(),t(),+i],e*3)}i.setAttribute(`position`,new ic(n,3)),i.setAttribute(`life`,new ic(r,3));let a=new D({transparent:!0,blending:2,depthWrite:!1,uniforms:{clock:{value:0},mode:{value:e.sky===`reef`?1:e.sky===`royal`?2:0},height:{value:810}},vertexShader:`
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
      }`,fragmentShader:`
      varying vec3 light;
      varying float streak;
      void main(){
        vec2 p=gl_PointCoord-.5;
        if(streak>.5)p.x=(p.x+p.y*.19)*9.;
        float a=max(0.,1.-4.*dot(p,p));
        gl_FragColor=vec4(light,a*a);
      }`}),o=new ta(i,a);return o.renderOrder=6,o.frustumCulled=!1,o}(t),e.add(this.motes,this.treads.mesh,function(e){let t=new tt;if(e.sky===`royal`)return t;let n=new D({name:`Waves`,side:2,vertexShader:`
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
    `,fragmentShader:rn+`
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
      }`});for(let e of[-1,1]){let r=new E(new T(6,19,46,106),n);r.position.set(e*14.68,-.21,.17);let i=new E(new T(10.22,3.03,62,18),n);i.position.set(e*6.8,-.28,8.21);for(let e of[r,i])e.frustumCulled=!1,t.add(e)}return t}(t));let r=to(),i=to(!0);this.hero=new io(r),this.guard=t.routes.map(()=>new io(i,!0)),this.ghosts=Array.from({length:4},()=>new io(r,!1,!0)),this.spill=new oi(n),this.aura=new oi(n,!1,!0),this.shadow=new oi(n,!0),e.add(this.hero.mesh,...this.guard.map(e=>e.mesh),...this.ghosts.map(e=>e.mesh),this.light.mesh,this.spill.mesh,this.aura.mesh,this.shadow.mesh);let a=new sr;cr(a,0,0,0,.579,t.color,!0),this.gem=a.mesh();let o=new sr;o.cyl(0,0,0,.27,.27,.116,0xf59a22,1,12,k/2),o.ring(0,0,0,.252,.032,0xffdf68,2,0,0,0,12);for(let e of[-1,1])o.box(0,0,.066*e,.191,.191,.032,0xfff393,2,0,0,k*.25);let s=o.mesh();this.loot=t.loot.map(()=>s.clone()),e.add(this.gem,...this.loot)}burst(e,t,n){e!==`alert`&&e!==`reset`&&this.bursts.push({x:t.x,z:t.z,y:e===`open`?1.5:.94,birth:n,color:e===`loot`||e===`gem`||e===`escape`?Y:e===`captured`||e===`laser`||e===`timeout`?X:e===`dash`?es:q})}atmosphere(e,t,n){let r=n===`reef`;for(let e=-3;e<=3;e++){let t=e*4.16;this.aura.put(t,2.27,-5.92,2.38,3.64,r?2411261:0xff6e28,.26)}for(let e of[-1,1])for(let t of[-4.5,0,4.5])this.aura.put(11.72*e,1.89,t,2.9,3.25,0xff852f,.62),this.aura.put(11.72*e,1.85,t,1.3,1.45,0xffd389,.77)}shadowAt(e,t=!1){let n=ts;t?this.spill.put(e.x,n,e.z,1.85,1.62,q,.44):(this.shadow.put(e.x+.18,n,e.z+.39,1.68,2.35,132628),this.shadow.put(e.x,n,e.z+.052,1.45,.97,777))}trail(e,t,n,r,i,a){let o=this.light;for(let s=t;s>Math.max(0,t-i);s--){let c=e[s],l=e[s-1],u=1-(t-s)/i;(c.x!==l.x||c.z!==l.z)&&(o.line([c.x,r,c.z],[l.x,r,l.z],.145*u,n,u*a),s%3==0&&o.line([l.x-.23,r+.07,l.z],[c.x+.23,r+.07,c.z],.023,n,u*a*.52))}}vault(e,t){let{gem:n}=this,r=e.job,{gem:i,color:a}=r,{x:o,z:s}=i,c=this.light,l=1.83+.13*Math.sin(t*2.42);if(n.position.set(o,l,s),n.rotation.set(.12,t*1.31,.1),n.visible=!e.carrying,!e.carrying){c.ring(i,.922,.58,.05,a),this.aura.put(o,l,s,3.56,3.56,a,.38),this.aura.put(o,l,s,1.62,1.62,a,.31),this.spill.put(o,.935,s,2.36,2.36,a,.63),c.spark(o-.29,l+.186,s+.228,.7,a,.75+.36*Math.sin(t*4));for(let e=0;e<6;e++){let n=t*.6+A*e/6,r=o+Math.cos(n)*.86,i=s+Math.sin(n)*.86;c.line([r,.95,i],[r,2.28,i],.11,a,.17,0)}if(e.open)c.ring(i,.017,1.76,.057,J,.9),this.aura.put(o,l,s,4.89,4.89,a,.21);else{for(let e=0;e<8;e++){let t=A*e/8,n=.925*Math.cos(t),r=.925*Math.sin(t),i=[o+n,2.38,s+r],a=[o+n,.216,s+r];c.line(i,a,.038,X,.86),c.line(i,a,.14,X,.095)}c.ring(i,2.38,.904,.05,X,.83),c.ring(i,.36,.914,.054,X,.74)}}for(let n=0;n<this.loot.length;n++){let i=this.loot[n],a=r.loot[n];if(i.visible=!e.picked[n],!i.visible)continue;let o=.625+.115*Math.sin(t*2.45+n*4);i.position.set(a.x,o,a.z),i.rotation.set(-.38,t*2+n*k/4,0),this.aura.put(a.x,o,a.z,1.56,1.56,Y,.53),this.spill.put(a.x,.021,a.z,1.68,1.36,Y,.24),c.ring(a,.041,.33,.034,Y,.58);let s=Math.max(0,Math.cos(t*3.8+n))**5;s>.02&&c.spark(a.x+.174,o+.1,a.z+.095,.51,Y,s)}}locks(e,t){let n=this.light;e.job.plates.forEach((r,i)=>{let a=e.plates[i],o=a?J:q;if(n.ring(r,.168,.89,.058,o,.96,k/8,A,8),n.ring(r,.171,.673,.024,o,.79,0,A,36),n.ring(r,.174,.397,.058,o,.93,0,A,4),a||n.ring(r,.183,1.05+t*.52%.54,.044,o,(1-t*.52%.54/.54)*.78),e.onPlate===i&&n.ring(r,.198,.751,.096,0xffffff,1,k,A*O(e.charge/tn,0,1)),this.spill.put(r.x,.192,r.z,2.66,2.66,o,a?.77:.41),a||e.charge>0&&e.onPlate===i)for(let e=0;e<8;e++){let i=t+e*k/4,a=r.x+Math.sin(i)*.84,s=r.z+Math.cos(i)*.84;n.line([a,.16,s],[a,1.3,s],.056,o,.69,0)}});for(let r of e.job.lasers){let i=nn(r,e.time),a=r.start,o=r.end,s=i<.58,c=s?X:i>.88?Y:J,l=s?.98:.14+.06*Math.sin(t*15),u=[a.x,.64,a.z],d=[o.x,.64,o.z];s&&(n.line(u,d,.055,0xff4e40,1),n.line(u,d,.214,X,.32),n.quad(u,d,[o.x,.03,o.z],[a.x,.03,a.z],X,.116,.03)),n.line([a.x,.035,a.z],[o.x,.035,o.z],.075,c,l);for(let e of[a,o])this.aura.put(e.x,.68,e.z,1.06,1.06,c,.62)}if(e.carrying){let{x:r,z:i}=e.job.start;for(let e=0;e<3;e++){let a=i-.34+e*.51,o=.77+.23*Math.sin(t*5.1-e);for(let e of[-1,1])n.line([r+e*.86,.079,a],[r,.079,a+.36],.135,J,o)}for(let e of[-1,1])this.aura.put(1.76*e,.72,6.39,2.43,2.43,J,.93),n.line([1.76*e,.69,6.41],[1.76*e,3.3,6.41],.18,J,.56,0)}}draw(e,t,n,r){this.motes.material.uniforms.clock.value=n,this.motes.visible=!r,this.treads.draw(e);let i=this.light,a=e.player;i.start(),this.shadow.start(t),this.aura.start(t),this.spill.start(t),this.atmosphere(n,r,e.job.sky),this.vault(e,n),this.locks(e,n),this.guard.forEach((t,r)=>{let a=e.guards[r];t.place(a,n,1,!1,a.focus,a.stun>0),i.sight(a,e.job.blocks),this.shadowAt(a);let o=a.lure>=0?q:a.aggro>0?X:es;if(this.aura.put(a.x+Math.sin(a.yaw)*.25,1.51,a.z+Math.cos(a.yaw)*.25,.81,.68,o,.41),a.stun>0)for(let e=0;e<3;e++)i.spark(a.x+.41*Math.cos(n*4+e*A/3),2.14,a.z+.41*Math.sin(n*4+e*A/3),.196,q,.9);else if(a.lure>=0)i.ring(a,.052,.53,.069,q),i.line([a.x,1.2,a.z],[a.target.x,1.13,a.target.z],.044,q,.51);else if(a.focus>0||a.aggro>0){let e=a.aggro>0?1:Math.max(.09,a.focus);i.line([a.x,2.1,a.z],[a.x,2.1+.59*e,a.z],.134,0xff4b20,1),this.aura.put(a.x,2.1,a.z,1.48,1.75,X,e*.72)}}),this.ghosts.forEach((t,r)=>{let i=e.echoes[r];!i||i.alpha<=.01||e.tick===0?t.mesh.visible=!1:(t.place(i.pose,n,i.alpha*.93),this.shadowAt(i.pose,!0),this.aura.put(i.pose.x,1.05,i.pose.z,2.72,3.24,q,.27*i.alpha),this.trail(i.track.frames,Math.min(e.tick,i.track.frames.length-1),q,.65,23,.55*i.alpha))});let o=O(e.tick/9,0,1),s=-.44+en(a.yaw+.44)*(o*o*(3-2*o));this.hero.place(o<1?{...a,yaw:s}:a,n,1,e.carrying,e.seen*.24),this.shadowAt(a);let c=a.dashing?0xffec87:es;i.ring(a,e.onPlate>=0?.191:.054,.49,.045,c,.89),this.aura.put(a.x,1.43,a.z,1.37,1.13,c,.24),e.phase===`rewind`?(this.trail(e.frames,e.frames.length-1,q,.24,100,.74),i.ring(a,.22,.52+e.travel*2,.073,q,.81),this.aura.put(a.x,1,a.z,3.16,3.92,q,.56)):e.cooldown>1.28&&this.trail(e.frames,e.tick,c,.74,13,(e.cooldown-1.28)*2.4);for(let e=this.bursts.length-1;e>=0;e--){let t=this.bursts[e],r=(n-t.birth)/.71;if(r>=1)this.bursts.splice(e,1);else{for(let e=0;e<17;e++){let n=A*e/17,a=(.67+e%6*.22)*Math.sqrt(r),o=t.x+Math.sin(n)*a,s=t.z+Math.cos(n)*a,c=t.y+r*(1.66+e%4)-r*r*3.2;i.line([o,c,s],[o+Math.sin(n)*.087,c+.142,s+Math.cos(n)*.087],.058,t.color,1-r)}this.aura.put(t.x,t.y,t.z,3.6,3.6,t.color,.74*(1-r))}}i.end(),this.shadow.finish(),this.aura.finish(),this.spill.finish()}},Z=e=>[e,e,e],rs=new h(-.57,1,-.88).normalize(),is=class{casters=new i;linked=[];sky;volume;material=function(){let e=new Uint8Array(589824),t=new Float32Array(147456),n=353,r=()=>((n=Math.imul(n,1664525)+0x3c6ef35f)>>>0)/4294967296,i=e=>{let t=Float32Array.from({length:e*e},()=>r()*2-1);return(n,r)=>{let i=Math.floor(n*e),a=Math.floor(r*e),o=n*e-i,s=r*e-a,c=o*o*(3-2*o),l=s*s*(3-2*s),u=(i+e*8)%e,d=(a+e*8)%e,f=(u+1)%e,p=(d+1)%e;return(t[d*e+u]*(1-c)+t[d*e+f]*c)*(1-l)+(t[p*e+u]*(1-c)+t[p*e+f]*c)*l}},o=i(4),s=i(13),c=i(34),l=i(97);for(let n=0;n<384;n++)for(let i=0;i<384;i++){let a=i/384,u=n/384,d=i+n*384,f=o(a,u),p=s(a,u),m=c(a,u),h=l(a,u),g=r()-.5,_=Math.abs(o(a+.15*p,u+.07*m)+.46*p+.19*m+.07*h),v=.52*Math.exp(-_*71)+.17*Math.exp(-_*8)+.13*p+.035*h;t[d]=.44*f+.14*p+.055*m+.015*h+.016*g+.023*v,e[d*4+2]=Math.min(255,Math.max(0,118+42*p+26*m+15*h+61*g+28*f)),e[d*4+3]=Math.min(255,Math.max(0,65+225*v))}for(let n=0;n<384;n++)for(let r=0;r<384;r++){let i=r+n*384,a=t[(r+384-1)%384+n*384]-t[(r+1)%384+n*384],o=t[r+(n+384-1)%384*384]-t[r+(n+1)%384*384];e[i*4]=Math.min(255,Math.max(0,128+a*1310)),e[i*4+1]=Math.min(255,Math.max(0,128+o*1310))}let u=new _(e,384,384,ne);return u.wrapS=u.wrapT=ae,u.minFilter=de,u.magFilter=a,u.generateMipmaps=!0,u.needsUpdate=!0,u}();depth=new u(1536,1536,{depthBuffer:!0});sun=new l(-15.3,15.3,12.1,-12.1,1,50);mat=new w;clock={value:0};mirrorPass={value:0};lean={value:0};shadowStep={value:1/1536};common;direction=rs;constructor(e,t,n,r){let s=t.sky===`reef`,c=t.sky===`royal`;this.volume=function(e){let t=[],n=e.sky===`reef`?[.11,1.16,1.56]:e.sky===`royal`?[1.1,.45,.74]:[.33,.72,1.34],r=e.sky===`reef`?[.29,1.41,1.86]:[1.55,.54,.159];for(let r=-6;r<6;r++)for(let i=-3;i<=3;i++){let a=r*2+1,o=i*2,s=Math.abs(a)<1.2?[.31,.025,.052]:[.11,.16,.22],c=Z(0),l=e.blocks.some(e=>Math.abs(e.x-a)<e.w*.56&&Math.abs(e.z-o)<e.d*.56);for(let e=0;e<3;e++)c[e]=l?0:s[e]*(.46+.48*n[e]+1.3*Math.max(0,-o/7)*n[e]);t.push({x:a,y:0,z:o,normal:[0,1,0],area:4,flux:c,albedo:s}),t.push({x:a,y:6.55,z:o,normal:[0,-1,0],area:4,flux:[.054,.069,.114],albedo:[.4,.38,.3]})}for(let e=-3;e<=3;e++)e<3&&t.push({x:e*4.16+2.08,y:2.7,z:-6.66,normal:[0,0,1],albedo:Z(.08),flux:n,area:11}),t.push({x:e*4.16,y:2.22,z:-6,normal:[0,0,1],albedo:Z(.13),flux:r,area:1.45});for(let e of[-1,1])for(let n=-1;n<=1;n++)t.push({x:e*11.64,y:1.81,z:n*4.5,normal:[-e,0,0],albedo:Z(.13),flux:r,area:2.03});for(let n of e.blocks){let e=n.type===`leaf`?[.06,.19,.11]:[.23,.19,.14];t.push({x:n.x,y:1,z:n.z,normal:[0,1,0],albedo:e,flux:[.078,.054,.034],area:n.w*n.d})}function i(e,n,r,i,a){let o=Z(0);for(let s=0;s<t.length;s++){let c=t[s],l=e-c.x,u=n-c.y,d=r-c.z,f=l*c.normal[0]+u*c.normal[1]+d*c.normal[2];if(f<=0)continue;let p=l*l+u*u+d*d,m=Math.sqrt(p),h=f*c.area/(m*(Math.PI*p+c.area));a&&(h*=Math.max(0,-(l*a[0]+u*a[1]+d*a[2])/m));let g=i[s];o[0]+=h*g[0],o[1]+=h*g[1],o[2]+=h*g[2]}return o}let o=t.map(e=>e.flux);for(let e=0;e<2;e++)o=t.map(e=>{let t=i(e.x,e.y,e.z,o,e.normal);return e.flux.map((n,r)=>n+e.albedo[r]*t[r])});let s=new Uint8Array(9408),c=0;for(let t=0;t<14;t++)for(let n=0;n<7;n++)for(let r=0;r<24;r++){let a=r-11.5,l=n+.33,u=t-6.5,d=i(a,l,u,o),f=1;for(let t of e.blocks){let e=Math.max(0,Math.abs(a-t.x)-t.w/2),n=Math.max(0,Math.abs(u-t.z)-t.d/2);f*=1-.56*Math.max(0,1-(e*e+n*n+l*l*.33)*.67)}for(let e=0;e<3;e++)s[c++]=Math.min(255,d[e]*f*118);s[c++]=f*255}let l=new ue(s,24,7,14);return l.minFilter=l.magFilter=a,l.needsUpdate=!0,l}(t),this.sky=function(e,t,n,r){let s=new p(192,{type:r?g:o,minFilter:ce,magFilter:a,generateMipmaps:!0,depthBuffer:!1}),c=new D({depthWrite:!1,depthTest:!1,side:1,uniforms:{sky:{value:t},ice:{value:+(n.sky===`reef`)}},vertexShader:`
      varying vec3 dir;
      void main(){
        dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,fragmentShader:`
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
      }`}),l=new E(new R(8,8,8),c),u=new se(.1,12,s),d=new i;return d.add(l),u.update(e,d),l.geometry.dispose(),c.dispose(),s}(e,n,t,r),this.sun.position.copy(rs).multiplyScalar(23),this.sun.lookAt(0,0,0),this.sun.updateMatrixWorld(),this.mat.multiplyMatrices(this.sun.projectionMatrix,this.sun.matrixWorldInverse);let l=new S(1536,1536,le);l.compareFunction=515,l.minFilter=l.magFilter=a,this.depth.depthTexture=l,this.common={clock:this.clock,panorama:{value:this.sky.texture},bounce:{value:this.volume},relief:{value:this.material},depthSun:{value:l},sunProjection:{value:this.mat},keyLight:{value:this.direction},mirrorPass:this.mirrorPass,shadowStep:this.shadowStep,lean:this.lean,water:{value:+!!s},daylight:{value:s?new h(1.26,4.26,5.6):c?new h(4.62,2.17,2.38):new h(2.54,3.72,5.35)},practical:{value:s?new h(2.13,9,10.1):new h(11.1,4.24,1.23)}}}bind(e){e.traverse(e=>{if(!(e instanceof E))return;let t=e.material;if(!(t instanceof D)||![`Interior PBR`,`Floor PBR`,`Waves`].includes(t.name)||(Object.assign(t.uniforms,this.common),t.name!==`Interior PBR`)||(e.layers.enable(2),t.defines.ECHO))return;let n=new D({name:`Rig and vegetation shadow`,defines:t.defines,uniforms:{clock:this.clock,bones:t.uniforms.bones},side:2,colorWrite:!1,vertexShader:an+`
          void main(){
            gl_Position=projectionMatrix*modelViewMatrix*vec4(adjust(position),1.);
          }`,fragmentShader:`void main(){gl_FragColor=vec4(0.);}`}),r=new E(e.geometry,n);r.matrixAutoUpdate=!1,r.frustumCulled=!1,this.casters.add(r),this.linked.push({mesh:e,copy:r})})}update(e,t,n,r){this.clock.value=t,this.lean.value=+!!n,this.shadowStep.value=1/r,this.depth.width!==r&&this.depth.setSize(r,r);for(let{mesh:e,copy:t}of this.linked)t.visible=e.visible,t.matrix.copy(e.matrixWorld),t.matrixWorldNeedsUpdate=!0;e.setRenderTarget(this.depth),e.render(this.casters,this.sun)}reflecting(e){this.mirrorPass.value=+!!e}destroy(){this.linked.forEach(({copy:e})=>e.material.dispose()),this.casters.clear(),this.material.dispose(),this.sky.dispose(),this.volume.dispose(),this.depth.dispose()}},as=new h,os=new t,ss=new w,Q=new t,cs=new t,ls=class{projection=new w;target;camera=new C;constructor(e){this.target=new u(768,432,{type:e?g:o,minFilter:ce,generateMipmaps:!0}),this.camera.layers.set(2)}draw(e,t,n,r,i){let a=this.camera;this.target.setSize(r,i),a.position.copy(t.position),a.position.y*=-1,t.getWorldDirection(as),as.y*=-1,a.up.set(0,-1,0),a.lookAt(as.add(a.position)),a.projectionMatrix.copy(t.projectionMatrix),a.updateMatrixWorld();let o=a.projectionMatrix.elements;os.set(0,1,0,-.01),Q.copy(os).applyMatrix4(ss.copy(a.matrixWorld).transpose()),cs.set((Math.sign(Q.x)+o[8])/o[0],(Math.sign(Q.y)+o[9])/o[5],-1,(1+o[10])/o[14]),Q.multiplyScalar(2/Q.dot(cs)),o[2]=Q.x,o[6]=Q.y,o[10]=Q.z+1,o[14]=Q.w,this.projection.multiplyMatrices(a.projectionMatrix,a.matrixWorldInverse),e.setRenderTarget(this.target),e.render(n,a)}destroy(){this.target.dispose()}},us=`
  varying vec2 st;
  void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
`,ds=`
  precision highp sampler2DShadow;
  varying vec2 st;
  uniform sampler2D zMap,relief;
  uniform sampler2DShadow depthSun;
  uniform mat4 fromClip,sunProjection;
  uniform vec3 eye,daylight,keyLight;
  uniform float clock,water,stepCount;
  void main(){
    float depth=texture2D(zMap,st).r;
    vec4 pos=fromClip*vec4(st*2.-1.,2.*depth-1.,1.);
    vec3 end=pos.xyz/pos.w;
    vec3 dir=normalize(eye-end);
    float lengthToEye=distance(end,eye);
    float start=max(0.,(0.-end.y)/max(.02,dir.y));
    float span=min(min(10.,lengthToEye),(6.3-end.y)/max(.02,dir.y))-start;
    if(depth>=1. || span<.002 || end.z< -10.){
      gl_FragColor=vec4(0.);return;
    }
    float dt=span/stepCount;
    float offset=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    vec3 w=end+(start+dt*offset)*dir;
    vec3 d=dir*dt;
    vec3 sc=(sunProjection*vec4(w,1.)).xyz*.5+.5;
    vec3 ds=(sunProjection*vec4(d,0.)).xyz*.5;
    float optical=0.,lit=0.;
    #pragma unroll_loop_start
    for ( int i = 0; i < 14; i ++ ) {
      {
      float enabled=step(float(UNROLLED_LOOP_INDEX)+.5,stepCount);
      float free=textureLod(depthSun,sc,0.)*enabled;
      float fog=textureLod(relief,w.xz*.066+vec2(.009,-.006)*clock+w.y*.063,2.).b;
      float smoke=smoothstep(.25,.83,fog)*.28+.39;
      float density=smoke*exp(-.23*w.y)*(1.-smoothstep(5.4,7.,w.z))*dt;
      optical+=density*enabled;
      lit+=free*density;
      w+=d;
      sc+=ds;
      }
    }
    #pragma unroll_loop_end
    float cosTheta=max(0.,dot(-dir,keyLight));
    float phase=.00256+.0078*pow(cosTheta,2.);
    vec3 cloud=daylight*lit*phase*(.65+.35*water);
    gl_FragColor=vec4(cloud,1.-exp(-.013*optical));
  }
`,ec=`
  varying vec2 st;
  uniform sampler2D image;
  uniform vec2 delta;
  uniform float first;
  vec3 gather(vec2 uv){
    vec3 rgb=texture2D(image,uv).rgb;
    float l=max(rgb.r,max(rgb.g,rgb.b));
    float bright=smoothstep(.68,1.91,l)*.94;
    return rgb*mix(1.,bright,first);
  }
  void main(){
    vec2 s=delta;
    vec3 d=gather(st)*4.;
    d+=gather(st+s)+gather(st-s)+gather(st+vec2(s.x,-s.y))+gather(st+vec2(-s.x,s.y));
    d+=2.*(gather(st+vec2(s.x,0.))+gather(st-vec2(s.x,0.))+gather(st+vec2(0.,s.y))+gather(st-vec2(0.,s.y)));
    gl_FragColor=vec4(d*.0625,1.);
  }
`,tc=`
  varying vec2 st;
  uniform sampler2D frame,zMap,glow0,glow1,glow2,haze;
  uniform vec3 balance,accent;
  uniform vec2 inverse;
  uniform float cinema,focus,nearClip,farClip,grade,bloom,exposure,grit;
  float saturate1(float x){return clamp(x,0.,1.);}
  float zDist(vec2 p){
    return nearClip*farClip/(farClip-(farClip-nearClip)*textureLod(zMap,p,0.).r);
  }
  vec3 aces(vec3 x){
    // Fitted ACES film response. Compress high luminance before display output.
    x=max(vec3(0.),x*exposure);
    return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);
  }
  vec3 lens(vec3 c,float depth){
    float coc=abs(depth-focus)/max(.7,depth);
    float radius=clamp(10.*coc-.58,.0,4.66);
    if(radius<=.3)return c;
    vec3 col=c;
    float total=1.;
    vec2 rot=vec2(1.,0.);
    for(int i=0;i<22;i++){
      vec2 coord=st+inverse*rot*(radius*sqrt((float(i)+.5)/22.));
      vec3 sampleColor=textureLod(frame,coord,0.).rgb;
      float w=1.+.24*min(luminance(sampleColor),1.85);
      w*=mix(.19,1.,step(focus-.52,zDist(coord))+step(depth,focus)-step(focus-.52,zDist(coord))*step(depth,focus));
      col+=sampleColor*w;total+=w;
      rot=mat2(-.73737,.67549,-.67549,-.73737)*rot;
    }
    return col/total;
  }
  // Contrast-limited edge filtering. Never filter the HTML controls.
  vec3 edge(vec3 c){
    vec3 l=texture2D(frame,st-vec2(inverse.x,0.)).rgb;
    vec3 r=texture2D(frame,st+vec2(inverse.x,0.)).rgb;
    vec3 a=texture2D(frame,st-vec2(0.,inverse.y)).rgb;
    vec3 b=texture2D(frame,st+vec2(0.,inverse.y)).rgb;
    float dx=luminance(abs(r-l)),dy=luminance(abs(a-b));
    float strength=smoothstep(.044,.21,max(dx,dy));
    vec2 axis=normalize(vec2(-luminance(a-b),luminance(r-l))+vec2(.000001))*inverse*.59;
    vec3 across=.5*(texture2D(frame,st+axis).rgb+texture2D(frame,st-axis).rgb);
    return mix(c,across,strength*.77);
  }
  void main(){
    vec3 c=texture2D(frame,st).rgb;
    c=edge(c);
    if(cinema>.5)c=lens(c,zDist(st));
    vec4 fog=texture2D(haze,st);
    c=c*(1.-fog.a)+fog.rgb;
    vec3 glow=texture2D(glow0,st).rgb*.23+texture2D(glow1,st).rgb*.37+texture2D(glow2,st).rgb*.66;
    c+=glow*bloom;
    float l=luminance(c);
    vec3 mapped=aces(c*balance);
    vec3 graded=mix(vec3(luminance(mapped)),mapped,1.086);
    graded*=mix(vec3(.85,.969,1.097),accent,smoothstep(.015,.65,l));
    vec2 q=st*2.-1.;
    graded*=1.-.16*dot(q,q)*.61;
    graded+=vec3(.0028,.004,.009)*(1.-smoothstep(.0,.09,l));
    vec3 display=pow(max(mix(mapped,graded,grade),vec3(0.)),vec3(.454545));
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
    gl_FragColor=vec4(display+vec3(grain*.011*grit),1.);
  }
`;function nc(e,t){return new D({vertexShader:us,fragmentShader:e,uniforms:t,depthWrite:!1,depthTest:!1})}var rc=class{quad=new E(new T(2,2),new D);camera=new l(-1,1,1,-1,0,1);color;fog;samples;glow;blur;merge;fogShader;inverse=new w;pixel=new f;eye=new h;constructor(e,t,n){let r=e?g:o,i=()=>new u(2,2,{type:r,depthBuffer:!1}),a=this.color=new u(2,2,{type:r,depthBuffer:!0});a.depthTexture=new S(2,2,le),this.fog=i(),this.glow=[i(),i(),i()],this.quad.frustumCulled=!1,this.quad.material.dispose(),this.blur=nc(ec,{image:{value:null},delta:{value:new f},first:{value:1}}),this.fogShader=nc(ds,{...t.common,fromClip:{value:this.inverse},eye:{value:this.eye},zMap:{value:a.depthTexture},stepCount:{value:9}});let s=n.sky===`reef`,c=n.sky===`royal`;this.merge=nc(tc,{frame:{value:a.texture},zMap:{value:a.depthTexture},glow0:{value:this.glow[0].texture},glow1:{value:this.glow[1].texture},glow2:{value:this.glow[2].texture},haze:{value:this.fog.texture},nearClip:{value:0},farClip:{value:0},inverse:{value:this.pixel},grade:{value:1},cinema:{value:0},grit:{value:1},focus:{value:0},bloom:{value:e?.172:.29},exposure:{value:e?.704:.92},balance:{value:s?new h(.91,1.1,1.06):c?new h(1.1,.92,1.09):new h(1,.98,1.034)},accent:{value:s?new h(.965,1.05,1.098):c?new h(1.08,.96,1.027):new h(1.053,1,.92)}})}render(e,t,n,r,i){let a=e.domElement.width,o=e.domElement.height,s=(t,n)=>{this.quad.material=n,e.setRenderTarget(t),e.render(this.quad,this.camera)};if(this.samples===void 0){let t=e.getContext(),n=e=>t.getInternalformatParameter(t.RENDERBUFFER,e,t.SAMPLES),r=n(this.color.texture.type===1016?t.RGBA16F:t.RGBA8),i=n(t.DEPTH_COMPONENT24);this.samples=[4,2].find(e=>r?.includes(e)&&i?.includes(e))??0}let c=r===2?this.samples:0;this.color.samples!==c&&(this.color.dispose(),this.color.samples=c),this.color.setSize(a,o),e.setRenderTarget(this.color),e.render(t,n),this.eye.copy(n.position),this.inverse.multiplyMatrices(n.matrixWorld,n.projectionMatrixInverse),this.fogShader.uniforms.stepCount.value=r===2?14:r===1?9:5;let l=r===2?3:r===1?4:6;this.fog.setSize(Math.ceil(a/l),Math.ceil(o/l)),s(this.fog,this.fogShader);let u=this.color,d=this.blur.uniforms;for(let e=0;e<3;e++){let t=this.glow[e],n=e===0&&r===2?2:3;t.setSize(Math.ceil(u.width/n),Math.ceil(u.height/n)),d.image.value=u.texture,d.first.value=+(e===0),d.delta.value.set((e>0?1.56:1.03)/u.width,(e>0?1.56:1.03)/u.height),this.blur.uniformsNeedUpdate=!0,s(t,this.blur),u=t}let f=this.merge.uniforms;this.pixel.set(1/a,1/o),f.cinema.value=+(i>0&&r>0),f.focus.value=i,f.nearClip.value=n.near,f.farClip.value=n.far,s(null,this.merge)}destroy(){for(let e of[...this.glow,this.fog,this.color])e.dispose();this.quad.geometry.dispose(),this.merge.dispose(),this.fogShader.dispose(),this.blur.dispose()}},$=new h,r=30;function ac(e,t,n){let r=t/n;e.aspect=r;let i=Math.max(15.9,26.53/Math.max(r,1.29));e.fov=m.radToDeg(2*Math.atan(i/60)),e.position.set(0,23.194000000000003,19.682),e.lookAt(0,.64,-.1),e.updateProjectionMatrix(),e.updateMatrixWorld()}function oc(e){let t=new Set;e.traverse(e=>{if(e instanceof E||e instanceof ta||e instanceof s){e instanceof ee&&e.dispose(),t.add(e.geometry);for(let n of[e.material].flat())t.add(n)}else e instanceof d&&t.add(e.material)}),t.forEach(e=>e.dispose()),e.clear()}var sc=class{renderer;scene=new i;camera=new C(30,1,.4,82);art=new tt;bay;halo=function(){let e=lr(128,128),t=e.createRadialGradient(64,64,0,64,64,64);for(let[e,n]of[[0,1],[.09,.87],[.24,.52],[.53,.17],[.85,.024],[1,0]])t.addColorStop(e,`rgba(255,255,255,`+n+`)`);return e.fillStyle=t,e.fillRect(0,0,128,128),new nt(e.canvas)}();hdr;mirror;lighting;finish;lastFilm=-10;follow=!1;intro=0;motion=!0;cameraMix=0;current=new h;base=new C;direction=new h;lastCameraX=0;frame=0;look=new h;ground;stage;width=0;height=0;dpr=1;quality=`auto`;maxDpr=1;constructor(e,t){this.bay=t,t.colorSpace=at,this.renderer=new b({canvas:e,powerPreference:`high-performance`,antialias:!1,alpha:!1}),this.renderer.info.autoReset=!1,this.hdr=this.renderer.extensions.has(`EXT_color_buffer_float`)||this.renderer.extensions.has(`EXT_color_buffer_half_float`),this.mirror=new ls(this.hdr),this.renderer.setClearColor(528157),this.resize()}resize(){let e=this.width=window.innerWidth,t=this.height=window.innerHeight;ac(this.camera,e,t),ac(this.base,e,t),this.setQuality(this.quality)}setQuality(e){this.quality=e,this.maxDpr=Math.min(window.devicePixelRatio,2,Math.sqrt(318e4/(this.width*this.height))),this.resolution(e===`high`?this.maxDpr:e===`eco`?Math.min(1,this.maxDpr*.76):Math.min(1.4,this.maxDpr))}resolution(e){this.dpr=O(e,Math.min(this.maxDpr,.62),this.maxDpr),this.renderer.setDrawingBufferSize(this.width,this.height,this.dpr)}setup(e){this.ground?.material.uniforms.stone.value.dispose(),this.stage?.treads.texture.dispose(),oc(this.scene),this.art=function(e,t){let n=new tt,r=new sr;(function(e,t){let n=t.sky===`reef`?0x98f5ff:t.sky===`royal`?0xffbb9f:cn,r=-6.74;e.box(0,.28,r,32,.56,.48,I);for(let t of[.12,.49,.62])e.box(0,t,-6.720000000000001,32,.055,.55,t===.49?j:N,1);e.box(0,5.9,r,32,.8,.48,P);for(let t of[5.57,5.78,6.1])e.box(0,t,-6.720000000000001,32,.06,.61,H,1);for(let i=-3;i<=3;i++){let a=i*4.16;e.box(a,3,r,.86,6,.64,x);for(let t of[-1,1])e.box(a+t*.39,3,-6.42,.06,5.8,.12,H,.88),e.cyl(a+t*.266,2.85,-6.42,.046,.058,4.28,F,.36,8),e.box(a+t*.146,3.58,-6.390000000000001,.023,2.54,.08,N,1);for(let[t,n,i,o]of[[.14,1.22,.28,P],[.31,1.16,.05,j],[.55,1.01,.42,F],[.78,1.06,.08,N],[.88,.97,.09,j],[4.55,1,.1,j],[4.88,1.12,.55,P],[5.18,1.32,.11,j],[5.36,1.54,.22,x],[5.52,1.7,.09,H]])e.box(a,t,r,n,i,n*.89,o,.86);for(let t of[1.2,2.23,3.27])e.box(a,t,-6.34,.23,.23,.09,H,1,0,0,k*.25);e.box(a,2.23,-6.3,.27,1.49,.24,I),e.cyl(a,2.23,-6.1000000000000005,.097,.097,1.26,n,2);for(let t of[1.54,2.92])e.cyl(a,t,-6.1000000000000005,.176,.16,.12,j,1);for(let t of[-1,1])e.box(a+t*.126,2.23,-6.050000000000001,.019,1.31,.04,j,1);let o=a+2.08;if(i===3)break;for(let t of[-1,1]){e.box(o+t*1.47,1.97,-6.640000000000001,.068,2.92,.09,j,1),e.box(o+t*.82,2.32,r,.054,3.58,.09,P,1),e.box(o+t*.76,2.32,r,.018,3.58,.08,j,.88);for(let n=0;n<3;n++)e.pole([o+t*(.5+.19*n),.65,-6.66],[o+t*1.54,1.52+.23*n,-6.66],.016,H,.9)}t.sky!==`reef`&&e.box(o,2.83,r,.05,4.45,.095,P,.86);for(let n of t.sky===`reef`?[1.15]:[1.15,3.32])e.box(o,n,r,3.36,.042,.086,H,1);for(let n of[1.32,1.47,1.59])for(let i=0;i<22;i++){let a=e=>[o+n*Math.cos(k*e/22),3.32+n*1.16*Math.sin(k*e/22),-6.640000000000001];e.pole(a(i),a(i+1),n===1.47?.062:.023,n===1.32?H:j,.91,n===1.47?.064:.024,5),i%2==0&&n===1.32&&t.sky!==`reef`&&e.pole([o,3.32,r],a(i),.017,P,.76)}if(t.sky!==`reef`&&(e.ring(o,3.32,-6.62,.31,.031,H,1,0),e.box(o,3.32,-6.59,.23,.23,.046,M,.92,0,0,k/4)),t.sky===`royal`)for(let t of[-1,1]){let n=o+t*1.18;e.pole([n,4.93,-6.51],[n,2.68,-6.51],.022,j,1),e.orb(n,2.49,-6.51,.133,.264,.138,0xff9857,2);for(let t of[-1,1])e.cyl(n,2.49+t*.178,-6.51,.133,.141,.089,H,1,8)}for(let t of[-1,1])e.quad([o,5.6,-6.8],[o+t*1.68,5.6,-6.8],[o+t*1.68,3.33,-6.8],[o+t*1.42,4.22,-6.8],x)}})(r,e),function(e){for(let t of[-1,1]){let n=11.72*t;e.box(n+t*2.16,-.94,0,4.5,.86,17,x),e.box(n,.21,0,.37,.43,13.45,P),e.box(n,.42,0,.46,.06,13.45,H,.94),e.box(n,1.02,0,.15,.076,13.45,j,1);for(let t=-14;t<=14;t++)e.cyl(n,.72,t*.462,.035,.052,.58,H,.75,6);for(let t of[-4.5,0,4.5]){e.box(n,.7,t,.78,1.38,.78,P,.6);for(let r of[.08,.28,1.32,1.46])e.box(n,r,t,.85,.077,.85,j,.93);e.cyl(n,1.78,t,.24,.24,.61,cn,2,8);for(let r=0;r<8;r++)e.cyl(n+Math.cos(r*k/4)*.24,1.78,t+Math.sin(r*k/4)*.24,.022,.025,.64,H,1,6);e.cyl(n,2.17,t,.13,.38,.21,N,1,8),e.orb(n,2.31,t,.09,.14,.09,j,1)}for(let n=-2;n<=2;n++){let r=n*3.1;e.box(14*t,1.6,r,1.28,3.2,1.24,I);for(let n of[0,.3,2.7,3.28])e.box(14*t,n,r,1.45,.1,1.44,dr,.67)}let r=t*6.79;e.box(r,.064,6.51,9.48,.129,.48,P,.3);for(let t of[6.32,6.68])e.box(r,.15,t,9.51,.05,.056,j,.9);for(let n=0;n<10;n++)e.box(t*(2.18+n),.14,6.5,.12,.12,.12,H,1,0,k/4);e.box(t*1.76,.26,6.43,.56,.52,.56,P),e.box(t*1.76,.55,6.43,.65,.079,.65,H,1),e.orb(t*1.76,.71,6.43,.105,.105,.105,cn,2)}e.box(0,-.47,6.94,28,.8,.51,I);for(let t=0;t<6;t++)e.box(0,-.1-t*.164,6.8+t*.4,3.33,.14,.52,F),e.box(0,-.034-t*.164,6.935+t*.4,3.27,.022,.046,j,1);for(let t of[-8.5,-5.1,5.1,8.5])e.box(t,-.78,6.93,2.93,1.24,.2,x),e.box(t,-.94,7.02,2.84,.037,.05,H,.84)}(r),e.blocks.forEach(e=>function(e,t){let{x:n,z:r,w:i,d:a,type:o}=t;if(o===`leaf`){let t=n,i=r,a=un(n*987+r*67|0);e.cyl(t,.4,i,.49,.31,.79,ei,.25,10),e.cyl(t,.79,i,.52,.5,.095,j,.86,10),e.cyl(t,.83,i,.466,.47,.04,I,.25,10),e.cyl(t,.14,i,.38,.41,.1,H,.9,10);for(let n=0;n<10;n++){let r=n*A/10;e.pole([t+Math.sin(r)*.35,.15,i+Math.cos(r)*.35],[t+Math.sin(r)*.49,.75,i+Math.cos(r)*.49],.014,H,.93)}for(let n=0;n<18;n++){let r=A*(n*.382+a()*.1),o=Math.cos(r),s=Math.sin(r),c=(n<7?.47:1.16)+a()*.56,l=(n<7?.67:.28)+a()*.39,u=[2386004,1331780,4425566,1528665,4221755][n%5],d=(e,n,r=0)=>[t+o*e*l-s*n,.75+Math.sin(e*2.04)*c+r,i+s*e*l+o*n];for(let t=0;t<6;t++){let n=t/6,r=(t+1)/6;for(let t of[-1,1]){let i=e=>t*Math.sin(k*e)*(.104+l*.07);e.quad(d(n,0),d(r,0),d(r,i(r),-.061),d(n,i(n),-.04),t===1?u:2322019,-1)}}}}else{for(let[t,o,s,c]of[[1,.06,.12,I],[.96,.16,.082,H],[.88,.49,.59,P],[.94,.79,.042,N],[1,.86,.1,F],[.96,.918,.027,j]])e.box(n,o,r,i*t,s,a*t,c,.6);for(let t of[-1,1]){for(let o of[-1,1])e.box(n+.42*t*i,.49,r+.42*a*o,.056,.56,.064,H,1);e.box(n,.48,r+.45*a*t,i*.39,.163,.044,N,1),e.box(n,.515,r+.457*a*t,i*.32,.022,.047,M,1)}if(o===`urn`){e.cyl(n,.99,r,.33,.37,.096,I,1),e.cyl(n,1.085,r,.18,.28,.144,j,1),e.orb(n,1.423,r,.345,.39,.345,2319230,1);for(let t of[1.24,1.29,1.415,1.56])e.ring(n,t,r,t===1.24?.321:.343,.015,j,1,k/2,0,0,14);e.cyl(n,1.78,r,.161,.26,.29,H,1),e.cyl(n,1.94,r,.258,.17,.118,j,.99);for(let t of[-1,1])e.ring(n+t*.29,1.67,r,.139,.036,j,1,0,0,0,12)}else if(o===`case`){e.box(n,.94,r,i*.87,.046,a*.86,6559013);let t=i>a;for(let o of[-1,1]){for(let t of[-1,1])e.box(n+i*o*.423,1.33,r+t*a*.42,.028,.79,.028,M,1);e.box(n,1.74,r+o*.42*a,i*.86,.023,.025,M,1),e.box(n+i*o*.425,1.74,r,.024,.023,a*.86,M,1);for(let i=0;i<3;i++){let a=n+(t?o*(i*.255+.28):0),s=r+(t?0:o*(i*.37+.31));e.cyl(a,1.01,s,.093,.13,.108,I),e.orb(a,1.235,s,.106,i===1?.28:.171,.105,i===1?M:L,.87,0,0,.2*o)}}}else if(e.box(n,.96,r,i*.87,.047,a*.84,I),a>2)for(let t=-1;t<=1;t++)e.cyl(n,1.24,r+t*.94,.358,.387,.5,H,1),e.cyl(n,1.512,r+t*.94,.236,.238,.055,cn,2);else{let t=n,i=r,a=-Math.sign(n),o=(e,n,r)=>[t+a*e,.95+n,i+a*r];e.pole(o(0,.06,0),o(-.09,.48,.02),.039,N,.97,.022),e.orb(t,1.45,i,.37,.155,.16,j,.9,.19,0,.15*a),e.pole(o(.25,.58,0),o(.31,.94,.08),.081,j,.95,.039),e.pole(o(.31,.94,.08),o(.52,1.13,.05),.039,j,.97,.069),e.orb(...o(.52,1.13,.05),.105,.071,.079,M,.92),e.pole(o(.6,1.115,.06),o(.86,1.04,0),.04,H,1,.002);for(let t of[-1,1]){let n=o(.19,.57,.048*t),r=o(-.43,1.18,t*.47);for(let i=0;i<7;i++){let a=i/7,s=e=>o(-.3-e*.48,1.47-e*.88,(.62-e*.49)*t);e.tri(n,s(a),s(a+.16),i%2==0?j:H,1),e.tri(n,s(a+.16),r,M,.88)}}}}}(r,e));let{x:i,z:a}=e.gem;r.cyl(i,.094,a,1.06,1.14,.18,P,.45,24),r.cyl(i,.196,a,1.01,1.09,.042,j,.92,24),r.cyl(i,.473,a,.64,.84,.54,I,.65,12),r.cyl(i,.77,a,.83,.72,.097,H,.89,16),r.cyl(i,.848,a,.76,.79,.08,F,.4,16),r.ring(i,.9,a,.7,.027,M,1);for(let e=0;e<12;e++){let t=Math.cos(e*A/12),n=Math.sin(e*A/12);r.pole([i+t*.84,.25,a+n*.84],[i+t*.65,.72,a+n*.65],.034,j,.89)}for(let t of e.plates)r.cyl(t.x,.032,t.z,1.01,1.075,.072,I,.4,8),r.cyl(t.x,.08,t.z,.86,.98,.07,F,.56,8),r.cyl(t.x,.137,t.z,.79,.85,.05,1588564,.58,8);for(let t of e.lasers)for(let e of[t.start,t.end])r.cyl(e.x,.33,e.z,.1,.12,.63,P,.72,8),r.cyl(e.x,.675,e.z,.095,.109,.08,0xff4926,2,8);n.add(r.mesh());let o=new E(new T(33,e.sky===`bay`?8.25:7.55),new v({map:t,side:2}));o.position.set(0,e.sky===`bay`?3.08:e.sky===`reef`?2.52:2.45,-7.17),o.layers.enable(2),n.add(o);let s=new v({color:9629439,transparent:!0,opacity:.12,depthWrite:!1});for(let{type:t,x:r,z:i,w:a,d:o}of e.blocks){if(t!==`case`)continue;let e=new E(new R(a*.847,.79,o*.84),s);e.position.set(r,1.35,i),n.add(e)}return n}(e,this.bay),this.lighting?.destroy(),this.finish?.destroy(),this.lighting=new is(this.renderer,e,this.bay,this.hdr),this.finish=new rc(this.hdr,this.lighting,e),this.ground=function(e,t,n){let r=new D({name:`Floor PBR`,uniforms:{stone:{value:ur(e)},glass:{value:t},projection:{value:n},grade:{value:e.sky===`royal`?new h(1.18,.81,1.07):e.sky===`reef`?new h(.69,1.12,1.1):new h(1,1,1)},siren:{value:0},thief:{value:new h},gem:{value:new f(e.gem.x,e.gem.z)},left:{value:new f(e.plates[0].x,e.plates[0].z)},right:{value:new f(e.plates[1]?.x??100,e.plates[1]?.z??100)},exitGlow:{value:0},tint:{value:new et(e.color).convertLinearToSRGB()}},vertexShader:`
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
      }`,fragmentShader:rn+`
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
      }`}),i=new E(new T(24,14),r);return i.rotation.x=-k/2,i}(e,this.mirror.target.texture,this.mirror.projection),this.scene.add(this.art,this.ground),this.stage=new ns(this.scene,e,this.halo),this.lighting.bind(this.scene),this.frame=0,this.camera.position.x=0}project(e,t=0){return $.set(e.x,t,e.z).project(this.camera),{x:($.x+1)*this.width*.5,y:(1-$.y)*this.height*.5}}resetCamera(){this.intro=0,this.cameraMix=+!!this.follow,this.look.set(0,.64,-.1),this.current.set(0,0,5),this.lastCameraX=0,this.lastFilm=-10,ac(this.camera,this.width,this.height),this.camera.position.x=0}chase(e,t,n){let r=e.player,i=this.camera,a=Math.max(0,1.24-i.aspect),o=this.motion?1-Math.exp(-n*9.5):1,s=this.motion?1-Math.exp(-n*6.2):1;this.current.lerp($.set(r.x,0,r.z),o),this.cameraMix+=(+!!this.follow-this.cameraMix)*s,this.cameraMix<5e-4&&(this.cameraMix=0),this.cameraMix>.9995&&(this.cameraMix=1),this.lastCameraX+=(t-this.lastCameraX)*o;let c=this.cameraMix,l=O(.46-this.current.z*.122,0,1),u=7.15+1.58*l+a*3.94,d=5.18+2.94*l+a*2.35,f=this.current.x*.818;i.position.copy(this.base.position),i.position.x=this.lastCameraX,i.position.lerp($.set(f,d,this.current.z+u),c),this.direction.set(this.lastCameraX,.64,-.1),this.direction.lerp($.set(f,.5,this.current.z-1.1+l*.86),c);let p=this.base.fov+(46+a*9-this.base.fov)*c,m=this.intro>0,h=this.motion&&e.phase===`rewind`?Math.sin(Math.PI*e.travel):0;if(m){let e=O(this.intro/1.72,0,1),t=e*e*(3-2*e);i.position.lerp($.set(.57+1.26*e,2.22,9.64+a*3),t),this.direction.lerp($.set(0,1.1,4.59),t),i.fov=p+(36+a*20-p)*t,this.intro=Math.max(0,this.intro-n)}else i.fov=p,h>0&&(i.position.lerp($.set(f,6.8,this.current.z+8),h*.43),this.direction.lerp($.set(f,1,this.current.z),h*.49));i.lookAt(this.direction),i.updateProjectionMatrix()}render(e,t,n,r=!1){if(!this.ground||!this.finish||!this.lighting)return;this.renderer.info.reset();let i=this.ground.material.uniforms;i.thief.value.set(e.player.x,0,e.player.z),i.exitGlow.value=+!!e.carrying,i.siren.value=e.seen*(.7+.3*Math.sin(t*12));let a=Math.max(0,12.65-9.12*this.camera.aspect),o=O(e.player.x,-a,a);if(r){let r=e.player,i=this.camera,a=Math.sin(t*.51-.64),o=1-O((i.aspect-.58)/1.1,0,1),s=1-O((r.z+3)*.25,0,1),c=6.2+o*3.3+s*2.8,l=O(r.x*.88+a*3.9,-9.52,9.52),u=Math.abs(t-this.lastFilm)>.1||t<=this.lastFilm?1:1-Math.exp(-n*8.7);i.position.lerp($.set(l,3.45+s*2.36+o*2.3,r.z+c),u),this.look.lerp($.set(r.x*.87,1.06,r.z-.88),Math.min(1,u*1.55)),i.lookAt(this.look),this.lastFilm=t,i.fov=39+o*14,i.updateProjectionMatrix()}else this.chase(e,o,n);let s=this.quality===`high`?2:this.quality===`eco`?0:1;if(this.camera.updateMatrixWorld(),this.stage&&(this.stage.motes.material.uniforms.height.value=this.renderer.domElement.height),this.stage?.draw(e,this.camera,t,s===0),this.scene.updateMatrixWorld(),this.lighting.update(this.renderer,t,s===0,s===2?2048:s===1?1280:768),s>0||this.frame%3==0||r){this.lighting.reflecting(!0);let e=s===2?.63:s===1?.418:.31,t=Math.max(128,Math.floor(this.renderer.domElement.width*e));this.mirror.draw(this.renderer,this.camera,this.scene,t,Math.max(96,Math.floor(t/this.camera.aspect))),this.lighting.reflecting(!1)}this.frame++;let c=r||this.intro>.43?$.set(e.player.x,1.16,e.player.z).distanceTo(this.camera.position):0;this.finish.render(this.renderer,this.scene,this.camera,s,c)}destroy(){this.stage?.treads.texture.dispose(),this.ground?.material.uniforms.stone.value.dispose(),oc(this.scene),this.bay.dispose(),this.halo.dispose(),this.mirror.destroy(),this.lighting?.destroy(),this.finish?.destroy(),this.renderer.dispose()}};export{sc as View,r as camDistance};