fn lcHash(p: vec2f) -> f32 {
    var q = fract(vec3f(p.xyx) * vec3f(0.1099,0.1031,0.1075));
    q += dot(q,q.yzx + 33.33);
    return fract((q.x+q.y)*q.z);
}
fn lcPower(p: vec3f, time: vec4f) -> f32 {
    if (p.z > 20.35) { return 1.; }
    let bit = select(select(3u,0u,p.z>6.35),6u,p.z< -9.3) + select(select(1u,0u,p.x< -10.),2u,p.x>10.);
    return select(1.0,0.0,((u32(time.y) >> bit) & 1u) == 1u);
}
fn lcRepeat(t: f32, span: f32) -> f32 {
    return abs(fract(t/span+0.5)-0.5)*span;
}
fn lcBeam(p: vec3f, beam: vec4f) -> f32 {
    let f = vec2f(sin(beam.z),-cos(beam.z));
    let d = p.xz - beam.xy;
    let z = dot(f,d)-0.635;
    let h = abs(dot(vec2f(-f.y,f.x),d));
    let r = vec2f((h-0.245)*0.71,p.y-0.88+0.086*z);
    let cone = dot(r,r)/(0.016+0.102*z*z);
    let spot = ((1.-smoothstep(0.18,1.29,cone))*0.57+0.89*exp(-cone*4.2))*smoothstep(-0.025,0.22,z);
    return (spot+3.7*beam.w) / (1.+dot(d,d)*0.034);
}
fn lcWindow(p: vec3f) -> f32 {
    let depth = p.x+24.;
    let y = p.y + 0.46*depth;
    let a = lcRepeat(p.z-0.24*depth-3.75,7.5);
    let h = max(y-8.7,0.0);
    let arch = 1.-smoothstep(2.84,3.08,length(vec2f(a,h)));
    let grid = smoothstep(0.,0.08,lcRepeat(a,1.0))*smoothstep(0.,0.10,lcRepeat(y-3.7,1.25));
    return arch * smoothstep(3.55,3.84,y) * (0.20 + 0.80*grid);
}

// A few isolated pools of light instead of a uniform ambient term.
// Each department can shut down independently of emergency illumination.
fn lcPool(p: vec2f, center: vec2f, falloff: vec2f) -> f32 {
    let delta = (p-center)*falloff;
    return exp(-dot(delta,delta));
}
fn lcSpill(p: vec3f, power: f32) -> vec3f {
    let xz = p.xz;
    let amber = lcPool(xz, vec2f(-17.7,13.),vec2f(.268,.194))
        + .67*lcPool(xz,vec2f(-2.1,13.05),vec2f(.39,.57));
    let ice = lcPool(xz,vec2f(18.55,12.5),vec2f(.26,.127))
        + lcPool(xz,vec2f(18.51,-3.),vec2f(.34,.29));
    let exit = lcPool(xz,vec2f(.0,26.7),vec2f(.18,.245));
    let arc = lcPool(xz,vec2f(9.5,8.7),vec2f(.222,.26))
        + lcPool(xz,vec2f(-7.1,-13.1),vec2f(.18,.21))
        + lcPool(xz,vec2f(2.9,-22.7),vec2f(.21,.24));
    let red = lcPool(vec2f(abs(p.x),p.z),vec2f(11.1,18.4),vec2f(.34,.33))
        + lcPool(vec2f(abs(p.x),lcRepeat(p.z+.85,15.75)),vec2f(11.1,0.),vec2f(.35,.32));
    let cold = vec3f(.046,.21,.31)*arc + vec3f(.133,.42,.58)*ice;
    let bulb = vec3f(.75,.265,.074)*amber + cold;
    return (power*bulb + vec3f(.27,.009,.002)*red+vec3f(.014,.216,.186)*exit) * (1.-smoothstep(2.45,6.8,p.y));
}
fn lcHaze(p: vec3f, eye: vec3f, source: vec3f, fx: vec4f) -> vec3f {
    let d = distance(p,eye);
    let height = smoothstep(0.0,8.4,p.y);
    let gloom = vec3f(.011,.026,.043) * (.34+.66*fx.x) * (1.-.49*height);
    let fog = 1.0-exp(-0.009*d-0.00087*d*d);
    let streak = vec3f(.092,.216,.31)*fx.z+vec3f(1.2,.69,.28)*fx.w;
    return mix(source,gloom,fog)+streak;
}
