fn lcRibbonPath(p: vec3f, seed: vec4f, fault: vec4f, tick: vec4f, ride: vec4f) -> vec3f {
    let a = seed.r;
    let b = seed.g;
    let c = seed.b;
    let t = tick.x;
    let u = sign(p.x);
    let v = sign(p.y);
    let spin = 6.283185*a;
    var origin = vec3f(0.);
    var velocity = vec3f(0.);
    var g = 10.91;
    var age = fault.w-.103-b*b*.29;
    var life = .71+.538*a;
    var width = .0042+.006*c;
    var lengthS = .019+.072*b;
    if (seed.w<1.5) {
        let speed = .74+2.4*c;
        origin = vec3f(.013*(2.*c-1.),.025,.016);
        velocity = vec3f(cos(spin)*speed,1.41-3.982*b,sin(spin)*speed+.81);
        if (seed.w>.5) {
            age = fault.w-.081-.13*c;
            velocity *= .48;
            g = 6.8;
            life = .191+.13*b;
            width = .019+.021*a;
            lengthS = .054;
        }
    } else {
        let wheel = select(-1.,1.,c>.5);
        let speed = clamp(ride.y,.0,1.43);
        let rate = 3.21+a*1.88;
        age = fract(t*rate+b*3.19+c*1.34)/rate;
        life = .108+.179*b;
        origin = vec3f(wheel*.296,.029,.514);
        velocity = vec3f(wheel*(a+.111)*.72+.81*ride.x,.42+.82*b,1.37+2.73*c)*speed;
        g = 8.32;
        width = .0022+.0043*b;
        lengthS = (.009+.046*a)*speed;
    }
    let k = max(.0,age);
    var center = origin + velocity*k - vec3f(0.,.5*g*k*k,0.);
    var vel = velocity - vec3f(0.,g*k,0.);
    let surface = select(.015-fault.y,.009,seed.w>1.5);
    let impactTime = (velocity.y+sqrt(max(.0,velocity.y*velocity.y+2.*g*(origin.y-surface))))/g;
    if (k>impactTime) {
        let dt = k-impactTime;
        let bounce = .26*(g*impactTime-velocity.y);
        center = vec3f(center.x,surface+dt*(bounce-.5*g*dt),center.z);
        vel = vec3f(vel.x,bounce-g*dt,vel.z);
        width *= .72;
        lengthS *= .46;
    }
    let strand = normalize(vel+vec3f(.0001,.00002,.00003));
    let side = normalize(cross(strand,vec3f(sin(spin),.21,cos(spin)))+vec3f(.001,.0,.0));
    let live = select(.0,1.,age>.0 && age<life && center.y>=surface-.011);
    return center+(strand*v*lengthS+side*u*width)*live*tick.w;
}
