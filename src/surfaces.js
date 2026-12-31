import * as T from 'three'

export async function details(loader) {
  const maps = {}
  const names = [
    'bark',
    'bark-n',
    'plane-tree',
    'arcade',
    'patina',
    'patina-n',
    'hide',
    'hide-n',
    'tweed',
    'tweed-n',
  ]
  await Promise.all(
    names.map(async (name) => {
      const t = await loader.loadAsync('./' + name + '.webp')
      if (['bark', 'plane-tree', 'arcade'].includes(name)) t.colorSpace = T.SRGBColorSpace
      if (name !== 'plane-tree') t.wrapS = t.wrapT = T.RepeatWrapping
      t.anisotropy = name === 'plane-tree' ? 1 : 4
      if (name.startsWith('bark')) t.repeat.set(1.14, 2.6)
      maps[name] = t
    }),
  )
  return maps
}
// Sample grime at a constant size in world space across differently scaled instances.
export function weather(m, maps, strength = 1, finish = 'stone') {
  m.onBeforeCompile = (s) => {
    s.uniforms.ageMap = { value: maps.patina }
    s.uniforms.grit = { value: maps['patina-n'] }
    s.uniforms.strength = { value: strength }
    s.uniforms.surfaceKind = { value: { stone: 0, facade: 1, pavement: 2, paint: 3 }[finish] }
    s.vertexShader =
      'varying vec3 agePos;varying vec2 ageTex;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     vec4 ageLocal=vec4(transformed,1.);
     #ifdef USE_INSTANCING
       ageLocal=instanceMatrix*ageLocal;
     #endif
     ageTex=uv;agePos=(modelMatrix*ageLocal).xyz;`,
      )
    s.fragmentShader =
      'varying vec3 agePos;varying vec2 ageTex;uniform sampler2D ageMap,grit;uniform float strength,surfaceKind;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
     #include <map_fragment>
     vec2 ageUv=vec2(agePos.x+agePos.z*.9,agePos.y+agePos.z*.45-agePos.x*.35)*.49;
     vec3 worn=texture2D(ageMap,ageUv).rgb;
     float stain=texture2D(ageMap,ageUv*.28).g;
     float base=1.-smoothstep(.0,.84,agePos.y);
     float dirt=clamp(.97+(worn.g-.52)*1.89+(stain-.51)*.93-.28*base,.33,1.26);
     diffuseColor.rgb*=mix(vec3(1.),dirt*vec3(1.,.985,.962),strength);
     if(surfaceKind==1.){
       // Broad shade just beneath a balcony, then tighter occlusion at the seam.
       float lintel=1.-fract(ageTex.y*2.);
       diffuseColor.rgb*=1.-.49*exp(-lintel*14.)-.19*exp(-lintel*3.5);
     }
     if(surfaceKind==3.){
       float chips=texture2D(ageMap,agePos.xz*1.79).g;
       if(chips*.62+worn.b*.38<.372)discard;
       diffuseColor.rgb*=clamp(.59+2.*(chips-.39),.42,.91);
     }
     `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
     #include <normal_fragment_maps>
     vec3 pit=texture2D(grit,ageUv).xyz-.5;
     normal=normalize(normal+mat3(viewMatrix)*vec3(pit.x,pit.y,pit.x)*.39*strength);
     roughnessFactor=clamp(roughnessFactor+strength*(worn.g-.5),.15,1.);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
     if(surfaceKind==2.){
        vec2 grid=abs(mod(agePos.xz+32.,64.)-32.);
        float setback=10.-min(grid.x,grid.y);
        float along=max(grid.x,grid.y)-10.;
        float intensity=.63-.36*cos(along*1.7136);
        float bounce=exp(-.73*abs(setback))*intensity;
        outgoingLight*=.61+.39*smoothstep(.0,.87,abs(setback));
        outgoingLight+=vec3(.122,.054,.019)*bounce*(.26+worn.g);
     }
     #include <opaque_fragment>`,
        )
  }
  return m
}
export function wetStreet(m, maps, mirrorTex, screen, wet) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      mirrorTex: { value: mirrorTex },
      screen,
      wet,
      ageMap: { value: maps.patina },
    })
    s.fragmentShader =
      'uniform sampler2D mirrorTex,ageMap; uniform vec2 screen; uniform float wet;\n' +
      s.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
     #include <roughnessmap_fragment>
     vec2 uvRoad=vNormalMapUv;
     float grit=texture2D(ageMap,uvRoad*1.78).g;
     float patchiness=texture2D(ageMap,uvRoad*.43+vec2(.41,-.37)).r;
     float dips=texture2D(roughnessMap,uvRoad*.64+vec2(.35,.6)).g;
     // Combine shallow depressions at three scales so the puddle edge frays.
     float bowl=texture2D(ageMap,uvRoad*.92+vec2(.5,.28)).b;
     float height=.546+1.45*(dips-.873)+.42*(texelRoughness.g-.873)+.46*(patchiness-.57)+.23*(grit-.51)+.55*(bowl-.433);
     float puddle=1.-smoothstep(.455,.564,height);
     float dry=1.-puddle;
     roughnessFactor=mix(.134,.69,pow(dry,.74));
     diffuseColor.rgb*=clamp(.95+(grit-.52)*1.63+(patchiness-.56)*.91,.45,1.45)*(.68+.36*dry);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
     vec3 flatTar=normal;
     #include <normal_fragment_maps>
     normal=normalize(mix(flatTar,normal,.052+dry));
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
     vec2 coords=gl_FragCoord.xy/screen;
     coords.y=1.-coords.y;
     vec2 ripple=texture2D(normalMap,uvRoad).rg-.5;
     coords+=ripple*vec2(.033,.105)*(.055+dry*dry);
     vec3 reflected=texture2D(mirrorTex,clamp(coords,vec2(.002),vec2(.998))).rgb;
     float fres=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.7);
     float gloss=mix(.024,.32,puddle)+fres*(.056+.40*puddle);
     outgoingLight=mix(outgoingLight,min(vec3(8.),reflected),wet*gloss);
     #include <opaque_fragment>`,
        )
  }
}
