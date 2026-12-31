fn lcProbeBlend(p: vec3f, normal: vec3f, a: vec4f, b: vec4f, ax: vec4f, bx: vec4f) -> vec3f {
    let y = p.y+normal.y*.089;
    let h = clamp(min(y,4.)+max(y-4.,0.)*.4,.0,7.);
    let t = h-min(6.,floor(h));
    let moment = (mix(ax.rgb,bx.rgb,t)-.5)*2.;
    let energy = 4.*mix(a.rgb*a.rgb,b.rgb*b.rgb,t);
    // First moment scaled by the concentration. Soft reflected light fills the
    // side away from the fixture; grazing surfaces receive a glancing highlight.
    let lambert = max(0.,dot(normal,moment));
    let diffuse = .41-.19*length(moment)+.67*lambert;
    return energy*diffuse;
}
