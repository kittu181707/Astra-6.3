fn lcEddy(p: vec3f, time: vec4f) -> vec2f {
    let t = time.x*time.w;
    return (p.xz + p.y * vec2f(.66,1.43))*vec2f(.177,.264) + vec2f(-.024,.019)*t;
}
