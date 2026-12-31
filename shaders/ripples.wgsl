fn lcRipples(n: vec4f, tile: vec4f, p: vec3f, eye: vec3f) -> vec2f {
    let r = n.xy - 0.5;
    let damp = smoothstep(0.38,0.6,n.z);
    return (r * vec2f(0.055,0.103) + (tile.r - 0.48) * vec2f(0.003,0.015)) * (1.15-0.68*damp) / (1.0+distance(p,eye)*0.035);
}
