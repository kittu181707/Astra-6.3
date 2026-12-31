fn lcGrade(src: vec4f, glow: vec4f, uv: vec2f, time: vec4f, contact: f32) -> vec4f {
    let d=uv-0.5;
    let vignette=1.-0.72*smoothstep(0.035,0.45,dot(d,d));
    let c=max(src.rgb*contact+glow.rgb,vec3f(0.));
    let mid=dot(c,vec3f(0.2126,0.7152,0.0722));
    let col=mix(vec3f(mid),c,0.94)*mix(vec3f(0.888,1.0,1.025),vec3f(1.075,1.025,0.966),smoothstep(0.,0.54,mid));
    let grain=fract(52.982*fract(dot(uv*1600.,vec2f(0.06711,0.00584))+floor(time.x*12.)*0.041))-0.5;
    return vec4f(max(vec3f(0.00006),col*(vignette+grain*0.026)+0.00013*grain),1.);
}
