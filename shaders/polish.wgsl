fn lcPolish(p: vec3f, eye: vec3f, tile: vec4f, micro: vec4f, mask: vec4f, lightData: vec4f, axisData: vec4f, fx: vec4f, beacon: vec4f, mirror: vec3f, lamp: vec4f, clerk: vec4f, tick: vec4f) -> vec3f {
    let v = normalize(eye-p);
    let n = normalize(vec3f((micro.r-0.5)*0.11,1.0,(micro.g-0.5)*0.11));
    let wet = smoothstep(0.37,0.67,micro.b);
    let fresnel = pow(1.0-clamp(dot(n,v),0.,1.),4.1);
    let silver = (.063+.151*wet)+fresnel*.428;
    let spot = vec3f(1.,.5,.175)*fx.y;
    let moment = (axisData.rgb-.5)*2.;
    let concentration = min(length(moment),1.);
    let incident = 4.*lightData.rgb*lightData.rgb;
    let reflected = reflect(-v,n);
    let highlight = max(0.,dot(reflected,moment)/max(.01,concentration));
    var base = pow(tile.rgb,vec3f(2.12))*(0.84+micro.b*0.26);
    let around = abs(length((p.xz-vec2f(0.,12.95))*vec2f(.78,1.0))-3.72);
    let lanes = min(abs(abs(p.x)-9.28),abs(p.z+9.18));
    let inlay = min(lanes,around);
    let grain = smoothstep(.215,.49,micro.z);
    let line = (1.-smoothstep(.143,.17,inlay))+.75*(1.-smoothstep(.023,.036,abs(inlay-.235)));
    base = mix(base,base*vec3f(.19,.5,.43),line*(0.69+.26*grain));
    let marks = (1.-smoothstep(.075,.1,abs(inlay-.332)))*step(0.69,micro.b);
    base *= 1.-0.19*marks;
    let seams = min(lcRepeat(p.x,1.7123),lcRepeat(p.z,1.7123));
    base *= .75+.25*smoothstep(.004,.013,seams);
    let local = incident*(.35+.49*max(0.,moment.y))*fx.x+vec3f(.028,.057,.077)*fx.x;
    let gloss = incident * fx.x * concentration * (.175+.34*wet)*pow(highlight,21.+33.*wet);
    let sun = mask.r*(.25+.75*fx.x+2.45*lcSkyPulse(tick))*vec3f(.19,.421,.62);
    let reflection = min(mirror,vec3f(1.1));
    let nearLamp = p.xz-lamp.xy;
    let fwd = vec2f(sin(lamp.z),-cos(lamp.z));
    let a = dot(nearLamp,fwd);
    let b = dot(nearLamp,vec2f(-fwd.y,fwd.x));
    let feet = a+0.81;
    let wheelShade = (1.-0.89*exp(-1.6*a*a-3.32*b*b))*(1.0-0.76*exp(-1.8*feet*feet-4.26*b*b));
    let person = lamp.xy-fwd*.84;
    let ray = p.xz-person;
    let shadowReach = dot(ray,vec2f(0.972,0.233));
    let perp = dot(ray,vec2f(-0.233,0.972));
    let projected = exp(-perp*perp*6.4)*smoothstep(-.5,.1,shadowReach)*(1.-smoothstep(2.8,4.19,shadowReach));
    base *= (1.-projected*mask.r*.77);
    let path = lcPool(p.xz,clerk.xy,vec2f(1.6,.84));
    let bleed = lcPool(p.xz,clerk.xy,vec2f(.41,.32));
    let frost = smoothstep(.1,.8,clerk.z);
    let shade = (1.-.985*path);
    let surface = base*(local+sun+vec3f(.002,.006,.009)+spot*1.22+vec3f(.043,.136,.18)*bleed*(.5+.5*frost));
    let steel = max(dot(reflect(-v,n),vec3f(-0.888,0.409,-0.213)),0.);
    let beam = pow(steel,96.)*sun*1.8;
    var ground = (mix(surface,reflection,silver)+spot*(.017+.074*wet)+beam+gloss)*mask.g*wheelShade*shade;
    // Green emergency spill stays visible in wet tiles with reflections off.
    ground += vec3f(.025,.275,.171)*lcRefuge(p)*(.31+base.g+.25*wet)*wheelShade;
    // Recessed wayfinding strips illuminate only when the order is complete.
    if(beacon.x>.5 && p.z>16.6 && p.z<26.3 && abs(p.x)<3.6) {
        let t = tick.x*tick.w;
        let x = abs(p.x);
        let inner = p.z+.67*x;
        let range = smoothstep(16.6,18.9,p.z)*(1.-smoothstep(23.4,25.1,p.z));
        let groove = lcRepeat(inner-.36,1.24);
        let chevron = (1.-smoothstep(.05,.089,groove))*(1.-smoothstep(.91,.974,x));
        let wash = exp(-1.56*x*x-8.*groove*groove);
        let rails = exp(-5.1*(x-2.89)*(x-2.89));
        let packet = pow(.5+.5*cos(inner*2.537-5.413*t),2.);
        let rush = mix(.66,.47+.53*packet,tick.w);
        let jade = vec3f(.058,1.032,.546);
        ground += jade*((.65*chevron+.084*wash)*range*rush + rails*.062*smoothstep(19.,22.3,p.z))*wheelShade;
    }
    return lcHaze(p,eye,ground,fx);
}
