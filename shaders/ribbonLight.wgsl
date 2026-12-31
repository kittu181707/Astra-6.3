fn lcRibbonLight(uv: vec2f, seed: vec4f, fault: vec4f, ride: vec4f, tick: vec4f) -> vec3f {
    let d = uv*2.-1.;
    let fade = max(.0,1.-dot(d,d));
    let noise = .76+.24*sin(seed.z*18.97+tick.x*10.4);
    if (seed.w>1.5) {
        let force = smoothstep(.36,1.34,ride.y)+tick.z*.46;
        let intensity = force*noise*fade*(.135+.4*seed.g);
        return vec3f(.41,.71,.86)*intensity;
    }
    let decay = 1.-smoothstep(.21,1.22,fault.w);
    let hue = mix(vec3f(1.,.225,.031),vec3f(1.,.86,.465),seed.b*.74+decay*.26);
    let shine = select(2.91,.571,seed.w>.5);
    return hue*shine*noise*fade*(.16+.84*decay);
}
