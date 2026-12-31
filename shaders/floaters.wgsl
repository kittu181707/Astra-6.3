fn lcFloaters(p: vec3f, tint: vec4f, time: vec4f) -> vec3f {
    let v = time.x*.56+tint.r*6.28;
    let wind = vec3f(sin(v)*.56,cos(v*.63)*.24,sin(v*.5)*.36);
    let swirl = vec3f(sin(v*.34)*.61,cos(v*.39)*.061,sin(v*.32)*.351);
    let shift = select(vec3f(0.),wind,tint.w>.5 && tint.w<1.5);
    return p+time.w*select(shift,swirl,tint.w>2.5);
}
