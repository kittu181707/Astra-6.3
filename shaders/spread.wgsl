fn lcSpread(n: vec4f, p: vec3f, eye: vec3f) -> vec4f {
    // Two opposed taps for a five-tap floor blur, mostly along the view. Dry
    // terrazzo scatters more than the standing water.
    let wet = smoothstep(.38,.6,n.z);
    let width = mix(.0028,.0014,wet)*(.55+.45/(1.+.07*distance(p,eye)));
    return vec4f(.36*width,width,-.31*width,1.95*width);
}
