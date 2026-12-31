fn lcDepth(p: vec3f, lamp: vec4f, l0: vec4f, l1: vec4f, l2: vec4f, l3: vec4f, r0: vec4f, r1: vec4f, r2: vec4f, r3: vec4f) -> vec3f {
    let f = vec2f(sin(lamp.z),-cos(lamp.z));
    let d = p.xz-lamp.xy;
    let z = dot(d,f)-0.635;
    let side = dot(vec2f(-f.y,f.x),d);
    let slope = (abs(side)-0.245)/max(z,.38);
    let slot = clamp((slope+.2)*20.,.0,15.);
    let right = side>.0;
    let i = u32(slot);
    let j = min(15u,i+1u);
    let a = select(l0,r0,right);
    let b = select(l1,r1,right);
    let c = select(l2,r2,right);
    let e = select(l3,r3,right);
    let da = select(select(a,b,i>=4u),select(c,e,i>=12u),i>=8u)[i&3u];
    let db = select(select(a,b,j>=4u),select(c,e,j>=12u),j>=8u)[j&3u];
    // Interpolate a continuous wall, compare both samples at a silhouette.
    let wallDepth = mix(da,db,fract(slot));
    let edge = smoothstep(.4,1.41,abs(da-db));
    return vec3f(mix(vec2f(wallDepth),vec2f(da,db),edge),smoothstep(.04,.96,fract(slot)));
}
