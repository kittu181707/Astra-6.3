fn lcHalo(p: vec3f, eye: vec3f, tint: vec4f, uv: vec2f, lamp: vec4f, time: vec4f, grit: vec4f, clerk: vec4f, stops: vec3f) -> vec3f {
    let d = uv-.5;
    let shape = max(.0,1.-4.*dot(d,d));
    let dist = distance(eye,p);
    let arc = smoothstep(.1,1.32,dist)*(1.-smoothstep(10.,32.,dist));
    let power = lcPower(p,time);
    let beam = lcBeam(p,lamp,stops);
    if (tint.w>2.5) {
        let clouds = smoothstep(.15,.87,grit.b)*(.42+.58*grit.b);
        let density = smoothstep(.0,.83,shape)*clouds*arc;
        let aura = lcPool(p.xz,clerk.xy,vec2f(.396,.461));
        let ice = .14+.86*smoothstep(10.,19.,p.x);
        let haze = tint.rgb*(.009+.021*power+.036*ice+.32*aura);
        let headlamp = vec3f(1.,.537,.222)*.175*beam;
        return (haze+headlamp)*density;
    }
    let steady = select(.28,1.,tint.w>1.5);
    let drift = select(.1+.09*sin(time.x*1.67+tint.r*16.),steady,tint.w<.5||tint.w>1.5);
    let energy = select(.0035+power*.48+.29*beam,.83,tint.w>1.5);
    return tint.rgb * pow(shape,select(3.,4.,tint.w>1.5)) * drift * energy * arc;
}
