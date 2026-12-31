fn lcRide(p: vec3f, ink: vec4f, tick: vec4f, ride: vec4f) -> vec3f {
    // One continuous deformation field, in trolley coordinates. The masks overlap
    // at the waist, neck and knees. Sleeves blend back to the stationary grips.
    let t = tick.x;
    let lean = ride.x;
    let vel = min(ride.y,1.32);
    let jolt = clamp(ride.w*3.15,0.,1.)*tick.w;
    let dash = smoothstep(.0,.42,tick.z);
    let force = vel*.62 + dash*.27 + jolt*.21;
    let foot = smoothstep(.36,.962,p.y);
    let fingers = 1.-smoothstep(.677,.914,p.z);
    let elbow = smoothstep(.179,.258,abs(p.x))*(1.-smoothstep(1.16,1.368,p.y));
    let hand = fingers*max(elbow,1.-smoothstep(1.1,1.21,p.y))*smoothstep(.924,1.01,p.y);
    let weight = foot*(1.-hand);
    let neck = smoothstep(1.425,1.577,p.y);
    let upper = smoothstep(.91,1.55,p.y);
    let breath = tick.w*sin(2.78*t+.2*sin(t))*(.006+.003*vel);
    let chatter = tick.w*vel*(.0028*sin(31.7*t)+.0021*sin(41.11*t));
    let rest = (1.-smoothstep(.0,.44,vel))*sin(t*1.36)*.017*tick.w;
    let tilt = (.169*lean + rest)*smoothstep(.78,1.36,p.y);
    let shoulder = vec2f(p.x,p.y-1.052);
    var q = p;
    q.x = shoulder.x*cos(tilt)+shoulder.y*sin(tilt);
    q.y = 1.052+shoulder.y*cos(tilt)-shoulder.x*sin(tilt);
    q.x += (.094+.036*upper)*lean + rest;
    q.y += breath + chatter - .056*force - .026*lean*lean - .098*jolt;
    q.z -= (.037+.065*upper)*force + (1.-upper)*.029*lean*lean + .155*jolt + breath*.6;
    // Turn the neck independently and counter-roll the head in the corner.
    let turn = (.52*lean+.55*ride.z+rest*3.26)*neck;
    let u = vec2f(p.x,p.z-.846);
    q.x += (cos(turn)-1.)*u.x - sin(turn)*u.y;
    q.z += sin(turn)*u.x+(cos(turn)-1.)*u.y;
    q.y += .065*lean*p.x*neck;
    let nod = .079*neck*(sin(.64*t)*tick.w-vel);
    q.y += nod*(p.z-.847);
    q.z -= nod*(p.y-1.54);
    // Wind lifts the tips, but leaves the scrunchie attached.
    let fibre = abs(ink.w-15.)<.5 || abs(ink.w-43.)<.5;
    let hair = select(.0,1.,fibre)*smoothstep(.865,.946,p.z)*(1.-smoothstep(1.457,1.682,p.y));
    q.x += hair*(tick.w*(.018+.035*vel)*sin(t*5.83+9.*p.y)-.056*lean);
    q.z += hair*(.19*vel+.057*dash+.009*sin(t*5.5)*tick.w);
    q.y += hair*(.057*force+.012*vel*tick.w*cos(t*10.41));
    // The coat moves away from the thighs in the slipstream.
    let cloth = select(.0,1.,abs(ink.w-14.)<.5);
    q.z += smoothstep(1.12,1.252,p.z)*(1.-smoothstep(.92,1.067,p.y))*cloth*vel*(.026+tick.w*.011*sin(42.*p.x+12.*t));
    return mix(p,q,weight);
}
