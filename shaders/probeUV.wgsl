fn lcProbeUV(p: vec3f, normal: vec3f) -> vec4f {
    let s = p + normal * .089;
    let uv = clamp((s.xz + vec2f(24.,52.5))/vec2f(48.,82.5),vec2f(.0021),vec2f(.9979));
    let h = clamp(min(s.y,4.)+max(s.y-4.,0.)*.4,.0,7.);
    let lo = min(6.,floor(h));
    let hi = lo+1.;
    let v = floor(vec2f(lo,hi)*.25);
    let u = vec2f(lo,hi)-4.*v;
    return (uv.xyxy + vec4f(u.x,v.x,u.y,v.y))*.25;
}
