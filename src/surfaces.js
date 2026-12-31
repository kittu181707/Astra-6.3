import * as T from 'three'

export async function details(loader) {
  const maps = {}
  const names = [
    'marble',
    'tailoring',
    'quiff',
    'quiff-n',
    'portrait',
    'oxford',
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
      if (
        ['marble', 'portrait', 'tailoring', 'quiff', 'oxford', 'bark', 'plane-tree', 'arcade'].includes(
          name,
        )
      )
        t.colorSpace = T.SRGBColorSpace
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
    s.uniforms.twilight = maps.twilight || { value: 0 }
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
      'varying vec3 agePos;varying vec2 ageTex;uniform sampler2D ageMap,grit;uniform float strength,surfaceKind,twilight;\n' +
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
     if(surfaceKind==1.&&twilight>.0){
        vec2 unit=ageTex*vec2(4.,4.);
        vec2 glass=abs(fract(unit)-vec2(.5,.44));
        float light=step(.57,fract(sin(dot(floor(unit)+floor((agePos.xz+32.)/64.),vec2(57.47,91.77)))*3917.29));
        float window=1.-smoothstep(.93,1.,max(glass.x/.187,glass.y/.3));
        float edge=.25+.75*smoothstep(.003,.04,min(abs(glass.x),abs(glass.y-.126)));
        outgoingLight+=vec3(1.,.468,.128)*window*twilight*light*edge*(.26+worn.r*.47);
     }
     if(surfaceKind==2.){
        vec2 grid=abs(mod(agePos.xz+32.,64.)-32.);
        float setback=10.-min(grid.x,grid.y);
        float along=max(grid.x,grid.y)-10.;
        float intensity=.63-.36*cos(along*1.7136);
        float bounce=exp(-.73*abs(setback))*intensity;
        outgoingLight*=.61+.39*smoothstep(.0,.87,abs(setback));
        outgoingLight+=vec3(.127,.055,.021)*bounce*(.26+worn.g)*(1.+1.96*twilight);
        vec2 toLamp=vec2(min(grid.x,grid.y)-6.54,min(abs(along-.93),abs(along-22.)));
        float foot=1./(1.+.156*dot(toLamp,toLamp));
        outgoingLight+=vec3(.49,.255,.093)*foot*foot*(.23+twilight)*(.55+worn.g);
     }
     #include <opaque_fragment>`,
        )
  }
  return m
}
export function wetStreet(m, maps, mirrorTex, screen, wet) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      twilight: maps.twilight || { value: 0 },
      mirrorTex: { value: mirrorTex },
      screen,
      wet,
      ageMap: { value: maps.patina },
    })
    s.fragmentShader =
      'uniform sampler2D mirrorTex,ageMap; uniform vec2 screen; uniform float wet,twilight;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
     // The road lies in X/-Z tangent space. Estimate the local parallax
     // twice from measured height, fading before distant mortar can alias.
     vec3 towardEye=normalize(vViewPosition)*mat3(viewMatrix);
     float relief=wet*(1.-smoothstep(5.,16.,length(vViewPosition)));
     vec2 slope=vec2(towardEye.x,-towardEye.z)*relief*.0062/max(.29,towardEye.y);
     vec2 uvRoad=vMapUv;
     if(relief>.01){
       float stepA=texture2D(roughnessMap,vMapUv).b-.56;
       float stepB=texture2D(roughnessMap,vMapUv+slope*stepA).b-.56;
       uvRoad+=slope*mix(stepA,stepB,.62);
     }
     diffuseColor*=texture2D(map,uvRoad);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
     vec4 texelRoughness=texture2D(roughnessMap,uvRoad);
     float roughnessFactor;
     // The blue channel is the measured depth of each stone. Water fills
     // the worn joints first and only spreads across the tops in low spots.
     float grit=texture2D(ageMap,uvRoad*.72).g;
     float pool=texture2D(ageMap,uvRoad*.17+vec2(.21,-.42)).b;
     float slab=texelRoughness.b;
     float basin=pool*.83+.17*grit;
     float puddle=(1.-smoothstep(.396,.523,basin))*(1.-smoothstep(.392,.748,slab+pool*.38-.143));
     float dry=1.-puddle;
     roughnessFactor=mix(.12,.172+.271*texelRoughness.g+.176*slab,dry);
     float faded=texture2D(ageMap,uvRoad*.305-.31).r;
     diffuseColor.rgb*=mix(vec3(.59,.64,.68),vec3(.95,1.,1.05),dry)
        *(.45+.55*texelRoughness.r)*clamp(.94+(grit-.52)*.76+(faded-.564)*1.13,.6,1.33);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
     vec3 measured=texture2D(normalMap,uvRoad).xyz*2.-1.;
     measured.xy*=normalScale;
     normal=normalize(mix(normal,normalize(tbn*measured),.047+.953*dry));
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
     vec2 coords=gl_FragCoord.xy/screen;
     coords.y=1.-coords.y;
     vec2 ripple=.5*measured.rg;
     coords+=ripple*vec2(.033,.105)*(.055+dry*dry);
     vec3 reflected=texture2D(mirrorTex,clamp(coords,vec2(.002),vec2(.998))).rgb;
     float fres=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.7);
     float gloss=mix(.014,.32,puddle)+fres*(.042+.473*puddle);
     outgoingLight=mix(outgoingLight,min(vec3(8.),reflected),wet*gloss);
     vec3 groundAt=cameraPosition-vViewPosition*mat3(viewMatrix);
     vec2 street=abs(mod(groundAt.xz+32.,64.)-32.);
     float curb=max(0.,6.-min(street.x,street.y));
     outgoingLight*=1.-.48*exp(-6.5*curb);
     float along=max(street.x,street.y);
     vec2 lamp=vec2(min(street.x,street.y)-6.54,min(abs(along-10.93),abs(along-32.)));
     float poolLight=1./(1.+.148*dot(lamp,lamp));
     outgoingLight+=vec3(.39,.211,.085)*poolLight*poolLight*(.109+twilight)*(.34+slab);
     #include <opaque_fragment>`,
        )
  }
}
