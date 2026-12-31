fn lcHash(p: vec2f) -> f32 {
    var q = fract(vec3f(p.xyx) * vec3f(0.1099,0.1031,0.1075));
    q += dot(q,q.yzx + 33.33);
    return fract((q.x+q.y)*q.z);
}
// Only the independent green lamps remain safe after their bay goes dark.
// Half intensity coincides with the painted ring and the simulation boundary.
fn lcRefuge(p: vec3f) -> f32 {
    let dz = min(abs(p.z),min(abs(p.z+16.6),abs(p.z+36.4)));
    let r = length(vec2f(abs(p.x)-9.47,dz));
    return (1.-smoothstep(1.77,2.39,r))*(1.-smoothstep(4.12,4.76,p.y));
}
fn lcPower(p: vec3f, time: vec4f) -> f32 {
    if (p.z >= 20.35) { return 1.; }
    let bit = select(select(3u,0u,p.z>6.35),6u,p.z< -9.3) + select(select(1u,0u,p.x< -10.),2u,p.x>10.);
    return select(1.0,lcRefuge(p)*.72,((u32(time.y) >> bit) & 1u) == 1u);
}
fn lcRepeat(t: f32, span: f32) -> f32 {
    return abs(fract(t/span+0.5)-0.5)*span;
}
// Lightning on the station glass. One rolling swell per storm, no strobe.
fn lcSkyPulse(tick: vec4f) -> f32 {
    let t = max(.0,tick.x-3.1);
    let dt = fract((t-13.5)/33.7)*33.7;
    return smoothstep(.0,.126,dt)*exp(-1.94*dt)*tick.w;
}
fn lcAperture(z: f32, stops: vec3f) -> f32 {
    let depth = stops.xy+vec2f(.2)+.009*stops.xy;
    let fall = 1.-smoothstep(depth,depth+vec2f(.34),vec2f(z));
    return mix(fall.x,fall.y,stops.z);
}
fn lcBeam(p: vec3f, beam: vec4f, stops: vec3f) -> f32 {
    let f = vec2f(sin(beam.z),-cos(beam.z));
    let d = p.xz - beam.xy;
    let z = dot(f,d)-0.635;
    let h = abs(dot(vec2f(-f.y,f.x),d));
    let r = vec2f((h-0.245)*0.71,p.y-0.88+0.086*z);
    let cone = dot(r,r)/(0.016+0.102*z*z);
    let spot = ((1.-smoothstep(0.18,1.29,cone))*0.57+0.89*exp(-cone*4.2))*smoothstep(-0.025,0.22,z);
    // The emergency pulse is an omnidirectional electrical burst.
    return (spot*lcAperture(z,stops)+3.7*beam.w) / (1.+dot(d,d)*0.034);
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

fn lcPool(p: vec2f, center: vec2f, falloff: vec2f) -> f32 {
    let delta = (p-center)*falloff;
    return exp(-dot(delta,delta));
}
// Red battery lamps and the beacon have a separate circuit.
fn lcEmergency(p: vec3f) -> vec3f {
    let dz = min(min(abs(p.z-18.4),abs(p.z-6.8)),min(abs(p.z+9.25),abs(p.z+24.1)));
    let d = vec3f(abs(p.x)-11.06,p.y-4.09,min(dz,abs(p.z+43.5)));
    return vec3f(.38,.022,.007)*exp(-.125*dot(d,d)) + vec3f(.046,.54,.317)*lcRefuge(p);
}
fn lcHaze(p: vec3f, eye: vec3f, source: vec3f, fx: vec4f) -> vec3f {
    let d = distance(p,eye);
    let height = smoothstep(0.0,8.4,p.y);
    let gloom = vec3f(.014,.031,.047) * (.34+.66*fx.x) * (1.-.34*height);
    let fog = 1.0-exp(-0.0088*d-0.00067*d*d);
    let streak = vec3f(.092,.216,.31)*fx.z+vec3f(1.2,.69,.28)*fx.w;
    return mix(source,gloom,fog)+streak;
}
