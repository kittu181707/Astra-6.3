fn lcContact(depth: f32, horizontal: vec4f, diagonal: vec4f) -> f32 {
    // Opposed taps cancel the slope of a continuous surface. Reject large
    // changes in view-space depth to avoid a black outline around the rider.
    let radius = clamp(depth*.013,.024,.14);
    let a = vec4f(depth)-horizontal;
    let b = vec4f(depth)-diagonal;
    let lightA = a*inverseSqrt(a*a+vec4f(radius*radius));
    let lightB = b*inverseSqrt(b*b+vec4f(radius*radius*2.25));
    let nearA = 1. - smoothstep(vec4f(.16),vec4f(.56),abs(a));
    let nearB = 1. - smoothstep(vec4f(.23),vec4f(.69),abs(b));
    let ax = max(vec2f(.0),lightA.xz+lightA.yw-.075)*min(nearA.xz,nearA.yw);
    let bx = max(vec2f(.0),lightB.xz+lightB.yw-.095)*min(nearB.xz,nearB.yw);
    let occ = dot(ax+.77*bx,vec2f(.114));
    return 1.-min(.415,occ)*(1.-smoothstep(12.,31.,depth));
}
