fn lcSway(p: vec3f, ink: vec4f, tick: vec4f, haunt: vec4f) -> vec3f {
    var q = p;
    let k = i32(ink.w+.5);
    let reach = haunt.x;
    let t = tick.x;
    let frost = smoothstep(.0,.47,haunt.y);
    let live = haunt.w*(1.-.966*frost);
    let phase = t*.867 + .067*haunt.z;
    let spasm = pow(max(.0,sin(phase*1.794+.863)),17.);
    // The two forearms have local coordinates beneath their shoulder pivots.
    if (p.y < -.064) {
        let forward = smoothstep(.18,.77,p.z);
        let down = 1.-smoothstep(-1.68,-.83,p.y);
        let up = forward*(1.-down);
        let lower = smoothstep(-.27,.06,-p.y-.41);
        let twitch = (.019*sin(3.81*t+6.4*p.x)+.031*spasm)*live;
        let grab = smoothstep(.85,1.251,p.z);
        let curl = (.094*sin(t*3.48+8.*p.x)*live+.174*reach)*grab;
        q.z += up*(twitch + .165*reach) + .104*down*reach;
        q.y += up*(.143*reach+twitch)-curl;
        q.x += grab*(.046*reach-2.31*twitch) - down*(.043*sin(phase*2.579)*live + .064*reach);
        q.x += live*.015*lower*sin(p.y*16.+t*3.164);
        q.z += live*.067*down*sin(t*2.821-4.6*p.x+p.y);
        let drag = 1.-smoothstep(-2.13,-1.71,p.y);
        q.y += drag*(.026*live*sin(t*3.843+p.x*16.)+.08*reach);
        q.z += drag*(.056*live*cos(t*3.12+p.x*18.)+.209*reach);
        return q;
    }
    let rib = smoothstep(1.52,1.94,p.y)*(1.-smoothstep(2.08,2.39,p.y));
    q.x *= 1.+rib*.043*live*sin(t*3.56);
    q.z += rib*live*.021*sin(t*3.56);
    if (p.y>2.34 && (k>=25 || k==3)){
        let snap = smoothstep(.912,.983,sin(phase));
        let neck = smoothstep(2.368,2.735,p.y);
        let tilt = (.087*sin(phase*2.13)+.178*snap)*neck*live - reach*.21*neck;
        let peer = neck*live*(.211*sin(phase*1.934)+.051*spasm);
        let jaw = (1.-smoothstep(2.513,2.762,p.y))*smoothstep(.318,.466,p.z);
        q.y += jaw*(.031*sin(4.91*t)*live-.089*reach);
        q.z += jaw*.026*spasm*live;
        let az = q.xy-vec2f(0.,2.546);
        q.x = az.x*cos(tilt)-az.y*sin(tilt);
        q.y = 2.546+az.y*cos(tilt)+az.x*sin(tilt);
        let xz = q.xz-vec2f(0.,.302);
        q.x = xz.x*cos(peer)+xz.y*sin(peer);
        q.z = .302+xz.y*cos(peer)-xz.x*sin(peer)+neck*(.036*sin(phase*3.4)*live+.128*reach);
        q.y += neck*(.076*frost-.089*reach);
    }
    if(k==30 || k==45){
        let locks = smoothstep(.116,.269,abs(p.x))*(1.-smoothstep(2.215,2.866,p.y));
        q.x += locks*.063*sin(t*2.51+3.1*p.y+p.x*3.)*live;
        q.z += locks*(.066*cos(t*1.93+4.51*p.x+p.y*4.7)*live-.113*reach);
    }
    if (k==31){
        let loose = (1.-smoothstep(.12,1.67,p.y))*live;
        q.x += loose * (.15*sin(2.64*t+4.4*p.z+3.*p.y)+.051*sin(10.*p.x+2.2*t));
        q.z += loose * (.167*cos(9.*p.x+2.6*t)-.208*reach);
        q.y += loose * (.061*sin(16.*p.x+3.43*t)+.037*sin(p.z*13.+4.3*t));
        q.y += frost * (1.-smoothstep(.41,1.7,p.y))*.17;
    }
    return q;
}
