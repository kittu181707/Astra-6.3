fn lcGlass(p: vec3f, eye: vec3f, mark: vec4f, grime: vec4f, ink: vec4f, fx: vec4f, tick: vec4f) -> vec4f {
    // One transparent draw for the refrigerator doors, prints and bakery glass.
    let pos = p.zy;
    let v = normalize(eye-p);
    let rim = pow(1.-abs(v.x),2.7);
    let warm = p.x<0.;
    let n = vec2f(grime.r-.5,grime.g-.5);
    let frame = abs(fract(vec2f((p.z-.02)/3.04*3.,(p.y-.32)/2.51))-.5);
    let ice = smoothstep(.26,.62,max(frame.x,frame.y)+.13*(grime.b-.41));
    let condensation = smoothstep(.31,.84,grime.b)*(.29+ice);
    let squares = fract(pos * vec2f(91.,45.) + .24*n)-.5;
    let drops = (1.-smoothstep(.06,.205,dot(squares,squares)))*step(.65,lcHash(floor(pos*vec2f(91.,45.))));
    let neon = (.8+.2*grime.b)*exp(-45.*lcRepeat(p.z+v.z*3.7+n.x*.19,3.04));
    let glint = exp(-65.*lcRepeat(p.y+v.y*2.47+n.y*.14,2.69))*.64;
    let trace = select(0.,mark.a*clamp(.74+grime.b-.43,.0,1.),ink.w>1.5);
    let strength = .009+fx.x*(.29+.47*neon+glint+.25*trace)+.14*fx.y;
    let color = mix(vec3f(.44,.785,1.),vec3f(.94,.67,.41),select(0.,1.,warm));
    let alpha = .054+.27*rim+.12*neon+.13*glint+.074*drops+.39*trace+select(.16,.073,warm)*condensation;
    return vec4f(color*strength, min(.68,alpha)*select(1.,mark.a,ink.w>1.5));
}
