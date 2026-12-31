fn lcSway(p: vec3f, ink: vec4f, tick: vec4f) -> vec3f {
    var q = p;
    if (ink.w > 14.5 && ink.w < 15.5) {
        let loose = (1.0-smoothstep(1.47,1.69,p.y))*smoothstep(0.85,0.93,p.z);
        let arc = 0.012 + tick.z*0.045;
        q.x += sin(tick.x*4.29)*arc*loose;
        q.z += (0.006+0.054*tick.z)*loose;
        q.y += cos(tick.x*9.23)*0.007*loose;
    }
    if (ink.w > 11.5 && ink.w < 12.5 && p.y<0.) {
        let lean = sin(tick.x*1.63+ink.g)*0.071;
        q.z += lean*(-p.y);
    }
    if(p.y>2.49 && ink.w>24.5 && ink.w<32.5) {
        let phase = tick.x*.74;
        let snap = smoothstep(.925,.989,sin(phase));
        let neck = smoothstep(2.49,2.758,p.y)*tick.w;
        let tilt = (.082*sin(phase*2.33)+.245*snap)*neck;
        let peer = .166*neck*sin(phase*2.12);
        let az = p.xy-vec2f(0.,2.58);
        q.x = az.x*cos(tilt)-az.y*sin(tilt);
        q.y = 2.58+az.y*cos(tilt)+az.x*sin(tilt);
        let xz = q.xz-vec2f(0.,.302);
        q.x = xz.x*cos(peer)+xz.y*sin(peer);
        q.z = .302+xz.y*cos(peer)-xz.x*sin(peer)+neck*.024*sin(phase*3.1);
    }
    if (ink.w>30.5 && ink.w<31.5) {
        let loose = (1.-smoothstep(.12,1.67,p.y))*tick.w;
        q.x += loose * (.11*sin(3.1*tick.x+4.4*p.z+3.*p.y)+.046*sin(10.*p.x+2.2*tick.x));
        q.z += loose * .127*cos(9.*p.x+2.6*tick.x);
        q.y += loose * (.044*sin(16.*p.x+3.43*tick.x)+.026*sin(p.z*13.+4.3*tick.x));
    }
    return q;
}
