// The material library is a small set of pure numeric WGSL functions.
// Keep the math in shaders/*.wgsl. GLSL ES needs explicit local types, so
// list its non-scalar locals here. Changes are compiled against real GL in
// verify-webgl.mjs. No shader translation or external dependency at runtime.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

const library={
 common:{lcHash:{vec3:'q'},lcPower:{uint:'bit'},lcAperture:{vec2:'depth fall'},
   lcBeam:{vec2:'f d r'},lcPool:{vec2:'delta'},lcEmergency:{vec3:'d'},lcHaze:{vec3:'gloom streak'}},
 grainUV:{}, lightUV:{}, floorUV:{}, eddy:{}, cutout:{}, spread:{},
 probeUV:{lcProbeUV:{vec2:'uv v u',vec3:'s'}},
 probeBlend:{lcProbeBlend:{vec3:'moment energy'}},
 beamDepth:{lcDepth:{vec2:'f d',uint:'i j',bool:'right',vec4:'a b c e'}},
 atmosphere:{lcAtmosphere:{vec2:'bay border h radii',vec3:'ray center d q source sep pointOnRay near',int:'i'}},
 coat:{lcCoat:{int:'k',bool:'slick copper disabled',vec2:'bump pane',
   vec3:'v n moon torch light spill ambient indirect sky headlights reflected glow base key actor albedo color viewHalf outside shine edge skin cool matte ghostly spot'}},
 polish:{lcPolish:{vec2:'nearLamp fwd person ray',
   vec3:'v n spot moment incident reflected base local gloss sun reflection surface beam ground jade'}},
 ripples:{lcRipples:{vec2:'r'}},
 contact:{lcContact:{vec4:'a b lightA lightB nearA nearB',vec2:'ax bx'}},
 grade:{lcGrade:{vec2:'d',vec3:'c col'}},
 riderPose:{lcRide:{vec2:'shoulder u',vec3:'q',bool:'fibre'}},
 sway:{lcSway:{vec3:'q',int:'k',vec2:'az xz'}},
 ribbonPath:{lcRibbonPath:{vec3:'origin velocity center vel strand side'}},
 ribbonLight:{lcRibbonLight:{vec2:'d',vec3:'hue'}},
 floaters:{lcFloaters:{vec3:'wind swirl shift'}},
 halo:{lcHalo:{vec2:'d',vec3:'haze headlamp'}},
 glass:{lcGlass:{vec2:'pos n frame squares',vec3:'v color',bool:'warm'}}
}
function convert(name,code){
 const declarations=library[name]
 const type=s=>({f32:'float',i32:'int',u32:'uint',vec2f:'vec2',vec3f:'vec3',vec4f:'vec4',inverseSqrt:'inversesqrt',select:'lcChoose'})[s]||s
 let fn
 const result=code.replace(/\/\/[^\n]*/g,'').replace(/\b(?:[iu]32|f32|vec[234]f|inverseSqrt|select)\b/g,type)
 .replace(/fn\s+(\w+)\(([^)]*)\)\s*->\s*(\w+)|\b(?:let|var)\s+(\w+)\s*=\s*([^;]+);/g,
   (_,functionName,params,returns,variable,expr)=>{
     if(functionName){
       fn=functionName
       return returns+' '+fn+'('+params.replace(/(\w+)\s*:\s*(\w+)/g,'$2 $1')+')'
     }
     // Two functions shadow a scalar/vector local inside a nested block.
     let kind=Object.entries(declarations[fn]||{}).find(([,fields])=>fields.split(' ').includes(variable))?.[0]||'float'
     if(fn==='lcAtmosphere'&&variable==='r')kind=expr.includes('xz')?'vec2':'vec3'
     if(fn==='lcCoat'&&variable==='stain'&&expr.includes('lcChoose'))kind='vec3'
     return kind+' '+variable+' = '+expr+';'
   })
 if(!fn||/\b(?:let|var|fn|f32|u32|i32)\b/.test(result))throw Error('Unsupported material in '+name)
 return result.trim().replace(/\n\s*\n/g,'\n')+'\n'
}

export function glsl(out){
 const chunks={}
 for(const name of Object.keys(library)){
    const source=readFileSync('shaders/'+name+'.wgsl','utf8').replaceAll('\r','')
    chunks[name]=convert(name,source)
 }
 writeFileSync(join(out,'materials-gl.js'),'// Generated from the shared market shaders.\nexport const chunks='+JSON.stringify(chunks,null,1)+'\n')
}
