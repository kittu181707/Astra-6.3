fn lcAtmosphere(p: vec3f, eye: vec3f, lamp: vec4f, time: vec4f, clerk: vec4f, stops: vec3f, fault: vec4f) -> vec4f {
    let on = lcPower(p,time);
    let bay = vec2f((p.z+3.5)/6.82,(p.x+4.4)/8.9);
    let phase = floor(bay.x)+floor(bay.y)*5.;
    // Fade each lamp's flicker before the edge of its bay. A bare cell border
    // drew a straight seam across signs and tiles.
    let border = smoothstep(vec2f(.0),vec2f(.22,.17),.5-abs(fract(bay)-.5));
    let dip = step(0.974,sin(time.x*1.16+phase*3.1))*step(-0.35,cos(time.x*28. + phase));
    let pulse = 0.965 + 0.035*sin(time.x*8.+phase) - .52*dip;
    let power = on*mix(1.,pulse,time.w*border.x*border.y*(1.-lcRefuge(p)));
    let glow = lcBeam(p,lamp,stops);
    let reach = distance(p,eye);
    let ray = (p-eye)/max(reach,0.001);
    let jitter = lcHash(floor(p.xz*38.0)+p.y*.81);
    var shaft = 0.0;
    var scatter = 0.0;
    let end = min(15.,reach);
    let stepSize = end/6.;
    let h = vec2f(sin(lamp.z),-cos(lamp.z));
    let center = vec3f(clerk.x,1.53,clerk.y);
    let depth = dot(center-eye,ray);
    let d = (eye+ray*max(0.,depth)-center)*vec3f(.67,.486,.67);
    let backlight = exp(-dot(d,d))*smoothstep(depth-.9,depth+3.4,reach)*smoothstep(.2,4.,depth);
    for(var i=0;i<6;i++){
        let q = eye+ray*((f32(i)+.17+.66*jitter)*stepSize);
        let r = q.xz-lamp.xy;
        let along = dot(h,r)-.645;
        let radii = vec2f(abs(dot(vec2f(-h.y,h.x),r))-.245,q.y-.88+.086*along);
        let cone = dot(radii,radii)/(0.026+.065*along*along);
        scatter += lcAperture(along,stops)*exp(-cone*2.1)*smoothstep(-.02,.26,along)/(1.+along*along*.29);
        shaft += lcWindow(q)*smoothstep(.0,3.1,q.y)*(1.-smoothstep(-5.,5.,q.x));
    }
    let shafts = shaft*(.0045+.0031*power+.026*lcSkyPulse(time))*stepSize+(.51+1.34*smoothstep(.49,.82,clerk.w))*backlight;
    var spill = scatter*.074*stepSize*(1.+lamp.w);
    // A brief, local arc, followed by heat bleeding off the failed relay.
    if (fault.w < 1.1 && time.w>.5) {
        let age = max(.0,fault.w-.076);
        let source = fault.xyz;
        let sep = source-eye;
        let pointOnRay = ray*clamp(dot(sep,ray),.0,reach);
        let r = sep-pointOnRay;
        let airborne = exp(-dot(r,r)*1.81);
        let near = p-source;
        let surface = 1./(.34+dot(near,near));
        let powerDrop = smoothstep(.0,.087,age)*exp(-age*4.81);
        spill += (.48*airborne+surface*.41)*powerDrop;
    }
    return vec4f(power,glow,shafts,spill);
}
