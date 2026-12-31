// Runtime shader assembly for the WebGL 2 backend. Every lc* material function
// comes from the WGSL used by the primary renderer (see tools/glsl.mjs).
import {chunks as src} from './materials-gl.js?v=140dee1d0bde'

const header=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
float lcChoose(float a,float b,bool test){return test?b:a;}
uint lcChoose(uint a,uint b,bool test){return test?b:a;}
vec3 lcChoose(vec3 a,vec3 b,bool test){return test?b:a;}
vec4 lcChoose(vec4 a,vec4 b,bool test){return test?b:a;}
`
const lights=`
uniform vec4 uLight[15];
uniform int uKind;
uniform vec3 uEye;
// Each vector is supplied by game/view.blood.
#define Fault uLight[0]
#define ExitSign uLight[1]
#define Rider uLight[2]
#define Haunt uLight[3]
#define Lamp uLight[4]
#define Clock uLight[5]
#define Clerk uLight[6]
`
const mesh=[header,lights,src.riderPose,src.sway,src.floaters,src.ribbonPath,`
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUV;
layout(location=3) in vec4 aInk;
// LCM uses row-major, three-row instance transforms.
layout(location=4) in vec4 aRow0;
layout(location=5) in vec4 aRow1;
layout(location=6) in vec4 aRow2;
uniform mat4 uModel;
uniform mat4 uCamera;
uniform vec4 uLens;
uniform float uMirror;
out vec3 vWorld;
out vec3 vLocal;
out vec3 vNormal;
out vec2 vUV;
out vec4 vInk;
void main(){
    vec3 p=aPosition;
    if(uKind==4) p=lcRide(p,aInk,Clock,Rider);
    else if(uKind>=7 && uKind<=9) p=lcSway(p,aInk,Clock,Haunt);
    else if(uKind==2 || uKind==15) p=lcFloaters(p,aInk,Clock);
    else if(uKind==17 || uKind==18) p=lcRibbonPath(p,aInk,Fault,Clock,Rider);
    mat3 m=transpose(mat3(aRow0.xyz,aRow1.xyz,aRow2.xyz));
    vec3 instance=m*p+vec3(aRow0.w,aRow1.w,aRow2.w);
    vec3 scale2=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
    vWorld=(uModel*vec4(instance,1.)).xyz;
    vLocal=aPosition;
    vNormal=mat3(uModel)*m*(aNormal/max(scale2,vec3(.000001)));
    vUV=aUV;
    vInk=aInk;
    vec3 view=(vWorld-uEye)*vec3(1.,uMirror,1.)*mat3(uCamera);
    gl_Position=vec4(view.xy*uLens.xy,view.z*uLens.z+uLens.w,-view.z);
}`].join('\n')

const display=`
// The same exposure and ACES input and output primaries as the main camera.
vec3 lcOutput(vec3 hdr){
    mat3 inputPrimaries=mat3(.59719,.07600,.02840, .35458,.90834,.13383, .04823,.01566,.83777);
    mat3 outputPrimaries=mat3(1.60475,-.10208,-.00327, -.53108,1.10813,-.07276, -.07367,-.00605,1.07602);
    vec3 v=inputPrimaries*max(hdr,vec3(0.))*(1.03/.6);
    vec3 fit=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);
    vec3 c=clamp(outputPrimaries*fit,0.,1.);
    return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));
}`
const scene=[header,lights,display,src.common,src.beamDepth,src.atmosphere,src.grainUV,src.lightUV,src.probeUV,src.probeBlend,`
uniform sampler2D uAtlas;
uniform sampler2D uNoise;
uniform sampler2D uMask;
uniform sampler2D uProbes;
uniform sampler2D uTile;
uniform sampler2D uReflection;
uniform vec2 uInvSize;
uniform bool uDirect;
in vec3 vWorld;
in vec3 vLocal;
in vec3 vNormal;
in vec2 vUV;
in vec4 vInk;
out vec4 outPixel;
vec3 lampStops(){
    return lcDepth(vWorld,Lamp,uLight[7],uLight[8],uLight[9],uLight[10],uLight[11],uLight[12],uLight[13],uLight[14]);
}
vec4 atmosphere(){
    return lcAtmosphere(vWorld,uEye,Lamp,Clock,Clerk,lampStops(),Fault);
}
vec4 outputPixel(vec3 c,float a){
    return vec4(uDirect?lcOutput(c):c,a);
}`].join('\n')
const opaque=[scene,src.coat,`
void main(){
    vec4 trim=texture(uAtlas,vUV);
    #ifdef HAIR
    if(abs(vInk.w-15.)<.5 && trim.a<.39) discard;
    #endif
    vec3 n=normalize(vNormal);
    vec4 coords=lcProbeUV(vWorld,n);
    vec2 shift=vec2(0.,.5);
    vec3 light=lcProbeBlend(vWorld,n,
        textureLod(uProbes,coords.xy,0.),textureLod(uProbes,coords.zw,0.),
        textureLod(uProbes,coords.xy+shift,0.),textureLod(uProbes,coords.zw+shift,0.));
    vec4 grit=texture(uNoise,lcGrain(vWorld));
    vec4 shadow=texture(uMask,lcLit(vWorld));
    vec3 c=lcCoat(vWorld,n,vLocal,uEye,vInk,trim,light,grit,shadow,atmosphere(),Lamp,Clerk,Clock);
    outPixel=outputPixel(c,1.);
}`].join('\n')
const floor=[scene,src.floorUV,src.ripples,src.spread,src.polish,`
vec3 reflection(vec2 uv){return min(texture(uReflection,uv).rgb,vec3(1.35));}
void main(){
    vec2 coords=lcProbeUV(vWorld,vec3(.0,1.,.0)).xy;
    vec4 light=textureLod(uProbes,coords,0.);
    vec4 axis=textureLod(uProbes,coords+vec2(0.,.5),0.);
    vec4 mask=texture(uMask,lcGround(vWorld));
    vec4 tile=texture(uTile,vWorld.xz*.146);
    vec4 bump=texture(uNoise,vWorld.xz*.322);
    vec3 mirror=vec3(.006,.014,.018);
    if(!uDirect){
        vec4 film=texture(uNoise,vWorld.xz*.322,2.6);
        vec2 uv=gl_FragCoord.xy*uInvSize+lcRipples(film,tile,vWorld,uEye)*vec2(1.,-1.);
        vec4 w=lcSpread(film,vWorld,uEye);
        mirror=reflection(uv)*.30+
            (reflection(uv+w.xy)+reflection(uv-w.xy))*.225+
            (reflection(uv+w.zw)+reflection(uv-w.zw))*.125;
    }
    outPixel=outputPixel(lcPolish(vWorld,uEye,tile,bump,mask,light,axis,atmosphere(),ExitSign,mirror,Lamp,Clerk,Clock),1.);
}`].join('\n')
const veil=[scene,src.glass,src.halo,src.eddy,src.ribbonLight,`
void main(){
    if(uKind==16){
        vec4 clearcoat=lcGlass(vWorld,uEye,texture(uAtlas,vUV),texture(uNoise,lcGrain(vWorld)),vInk,atmosphere(),Clock);
        outPixel=outputPixel(clearcoat.rgb,clearcoat.a);
    }else if(uKind==17 || uKind==18){
        outPixel=outputPixel(lcRibbonLight(vUV,vInk,Fault,Rider,Clock),1.);
    }else{
        vec4 wisps=texture(uNoise,lcEddy(vWorld,Clock));
        outPixel=outputPixel(lcHalo(vWorld,uEye,vInk,vUV,Lamp,Clock,wisps,Clerk,lampStops()),1.);
    }
}`].join('\n')

const triangle=header+`
out vec2 vUV;
void main(){
    vUV=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
    gl_Position=vec4(vUV*2.-1.,0.,1.);
}`
const post=header+`
uniform sampler2D uSource;
uniform vec2 uStep;
in vec2 vUV;
out vec4 outPixel;
vec3 tap(vec2 d){return texture(uSource,vUV+d).rgb;}
`
const extract=post+`
void main(){
    vec2 a=vec2(uStep.x,-uStep.y);
    vec3 col=.25*(tap(uStep)+tap(-uStep)+tap(a)+tap(-a));
    float luma=dot(col,vec3(.21,.72,.07));
    outPixel=vec4(min(col,vec3(4.))*smoothstep(.39,.94,luma),1.);
}`
const blur=post+`
void main(){
    vec3 sum=.227027*tap(vec2(0.));
    sum+=.316216*(tap(1.384615*uStep)+tap(-1.384615*uStep));
    sum+=.070270*(tap(3.230769*uStep)+tap(-3.230769*uStep));
    outPixel=vec4(sum,1.);
}`
const develop=[post,display,src.grade,src.contact,`
uniform sampler2D uBloom;
uniform sampler2D uDepth;
uniform bool uFine;
uniform vec4 uTime;
float distanceAt(vec2 at){
    return 9.9/(132.-texture(uDepth,at).r*(132.-.075));
}
vec4 around(vec2 x,vec2 y){
    return vec4(distanceAt(vUV+x),distanceAt(vUV-x),distanceAt(vUV+y),distanceAt(vUV-y));
}
void main(){
    float occlusion=1.;
    if(uFine){
        float center=distanceAt(vUV);
        vec2 r=clamp(.068/center,.0015,.0095)*uStep/uStep.y;
        vec2 x=vec2(r.x,0.),y=vec2(0.,r.y);
        occlusion=lcContact(center,around(x,y),around((x+y)*1.11,(x-y)*1.11));
    }
    vec4 glow=texture(uBloom,vUV)*.257;
    vec3 rgb=lcGrade(texture(uSource,vUV),glow,vUV,uTime,occlusion).rgb;
    outPixel=vec4(lcOutput(rgb),1.);
}`].join('\n')
const smooth=post+`
float y(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){
    vec2 halfStep=uStep*.5;
    vec2 dx=vec2(halfStep.x,-halfStep.y);
    vec3 rgb=tap(vec2(0.));
    float mid=y(rgb),nw=y(tap(-dx)),ne=y(tap(halfStep)),sw=y(tap(-halfStep)),se=y(tap(dx));
    float lo=min(mid,min(min(nw,ne),min(sw,se)));
    float hi=max(mid,max(max(nw,ne),max(sw,se)));
    if(hi-lo<max(.042,hi*.117)){outPixel=vec4(rgb,1.);return;}
    vec2 dir=vec2((sw+se)-(nw+ne),(ne+se)-(nw+sw));
    dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+max(.006,(nw+ne+sw+se)*.03125)),-6.,6.)*uStep;
    vec3 a=.5*(tap(dir/6.)+tap(-dir/6.));
    vec3 b=.5*a+.25*(tap(dir*.5)+tap(-dir*.5));
    outPixel=vec4((y(b)<lo || y(b)>hi)?a:b,1.);
}`
export const shaders={
  opaque:[mesh,opaque],
  hair:[mesh,opaque.replace('#version 300 es','#version 300 es\n#define HAIR')],
  floor:[mesh,floor],
  veil:[mesh,veil],
  extract:[triangle,extract],blur:[triangle,blur],develop:[triangle,develop],smooth:[triangle,smooth]
}
