fn lcCoat(p: vec3f, geom: vec3f, local: vec3f, eye: vec3f, ink: vec4f, art: vec4f, radiance: vec3f, grit: vec4f, shadow: vec4f, fx: vec4f, lamp: vec4f, clerk: vec4f, tick: vec4f) -> vec3f {
    let k = i32(ink.w+0.5);
    let v = normalize(eye-p);
    let bump = grit.rg-.5;
    let slick = k==2 || k==3 || k==4 || k==8 || k==9;
    let n = normalize(geom+select(.35,.064,slick)*vec3f(bump.x,bump.y,bump.x-bump.y));
    let ndv = clamp(dot(v,n),0.,1.);
    let rim = pow(1.-ndv,3.6);
    let moon = vec3f(-.888,.409,-.213);
    let shade = 1.-smoothstep(.001,.013,(p.x+24.)/48.-shadow.b);
    let flare = lcWindow(p)*shade;
    let power = fx.x;
    let torch = normalize(vec3f(lamp.x,.96,lamp.y)-p);
    let light = radiance*(1.07*power) + (1.-power)*lcEmergency(p);
    let spill = light;
    let ambient = mix(vec3f(.0011,.0034,.0056),vec3f(.045,.073,.103),power);
    let indirect = ambient*(.48+.48*n.y)+spill;
    let side = max(dot(n,moon),0.);
    let flash = lcSkyPulse(tick);
    let sky = vec3f(.114,.243,.367)*((.13+.87*power)*max(n.y,0.)*.31+flare*(side+.04)+flash*(.53+2.06*flare));
    let headlights = vec3f(1.,.51,.188)*fx.y*(.06+max(dot(n,torch),.0))*2.42;
    let reflected = reflect(-v,n);
    let cold = smoothstep(-.07,.39,reflected.y);
    // Tube reflections. Widen each stripe to the pixel footprint and hold its
    // energy, otherwise the thin trolley wires break up into white dots.
    let phase = reflected.x*4.+reflected.z*3.+p.z*.08;
    let tight = 1./(1.+15.*min(fwidth(phase),1.9));
    let bar = max(exp(-lcRepeat(phase,1.9)*35.*tight)*tight,.0301*(1.-tight));
    let polish = pow(max(0.,dot(torch,reflected)),26.)*fx.y;
    let gloss = pow(max(0.,dot(moon,reflected)),46.)*flare;
    let inCart = 1.-smoothstep(1.15,1.62,distance(p.xz,lamp.xy));
    let body = 1.-smoothstep(.47,.927,distance(p.xz,clerk.xy));
    let frost = smoothstep(.1,.8,clerk.z)*body;
    let glow = vec3f(.085,.318,.375)*frost;
    var base = ink.rgb*art.rgb;
    if (k==14) {
        let cloth = dot(art.rgb,vec3f(.25,.63,.12));
        let fold = clamp(.215+cloth*2.32,.23,1.09);
        let jacket = .96+.03*sin(local.y*1254.)+.03*sin((local.x+local.z)*1024.);
        let wear = lcHash(floor(local.xy*133.)+floor(local.z*168.));
        base = vec3f(.98,.612,.143)*fold*jacket*(.894+.142*wear)*ink.r;
    }
    if (k==15) { base = vec3f(.088,.052,.043)+art.rgb*vec3f(.44,.30,.21); }
    if (k==5 || k==1 || k==0) {
        let stain = smoothstep(.28,.65,grit.b);
        base *= (.53+.46*stain)*(.42+.58*smoothstep(0.,.72,p.y));
    }
    let crown = max(0.,dot(n,normalize(vec3f(-.57,.82,.17))));
    let bounce = max(0.,dot(n,normalize(vec3f(.84,.51,-.41))));
    let key = vec3f(.61,.312,.14)*crown*crown+vec3f(.058,.256,.36)*bounce*bounce;
    let actor = inCart*(key+vec3f(.089,.081,.072));
    let copper = k==2 || k==3;
    let albedo = pow(max(vec3f(.0),base),vec3f(2.16));
    var color = albedo*(indirect+sky+headlights+actor+glow);
    let viewHalf = normalize(vec3f(-.39,.87,.38)+v);
    if(k==35){
        // Waxed orchard skin. A small clear lobe over warmer subsurface light.
        let s = max(.0,dot(viewHalf,n));
        let freckle = smoothstep(.939,.989,lcHash(floor(p.xz*245.+p.y*197.)));
        let mottled = .73+.46*grit.b+.31*freckle;
        let trans = pow(max(.0,dot(-v,moon)),3.)*(.14+rim);
        color = color*mottled+base*(vec3f(.15,.12,.041)*power+.072*trans+.052*fx.y);
        color += (.068*pow(s,11.)+.36*pow(s,67.)+.072*rim)*(vec3f(.051,.073,.091)+light+.27*headlights);
    }
    if(k==36){
        let crust = smoothstep(.153,.62,grit.b*.75+lcHash(floor(p.xy*211.+p.z*170.))*.22);
        color = (color+albedo*vec3f(.27,.138,.052)*power)*(.53+.61*crust)+power*.025*crust;
    }
    if(k==37){
        let age = clamp(.45+grit.b,.51,1.);
        color = (color+albedo*(.096*power+.012))*age + light*.093*rim;
    }
    if(k==38){
        // Exterior plate lies behind three-dimensional bars and door handles.
        let speed = tick.x*tick.w;
        let pane = p.xy*vec2f(87.,8.6);
        let cell = lcHash(vec2f(floor(pane.x),.41));
        let streak = fract(pane.y+cell*7.+speed*(.32+cell*2.3));
        let rivulet = pow(1.-abs(fract(pane.x+n.y*.22)-.5),14.)*smoothstep(.71,.91,cell)*pow(streak,5.);
        let outside = vec3f(.019,.036,.055)+albedo*(1.15+1.57*flash);
        color = outside+vec3f(.12,.275,.38)*(rivulet+.31*flash)+.068*headlights;
    }
    if(k==4 || k==1) {
        color += (0.35+grit.b)*vec3f(.166,.104,.059)*polish;
    }
    if (copper) {
        let shine = vec3f(.022,.068,.089)*cold+(min(light,vec3f(.9))+vec3f(.165,.23,.287))*(.6*rim+1.9*bar);
        color = color*.55+base*shine*(.105+.54*power+.42*inCart)+base*(gloss*.17+polish*1.15);
    } else if (k==6 || k==20) {
        let grime = .39+grit.b*.84;
        color = vec3f(.117,.268,.38)*grime*(.33+.67*art.rgb)*select(.71,1.,p.x< -20.)*(1.+flash*3.45);
        color += vec3f(.008,.018,.032)*smoothstep(4.,9.,p.y);
    } else if (k==8 || k==9 || k==7) {
        let disabled = p.y>4.45;
        let tube = select(1.3,.013,disabled);
        color = albedo*(.002+power*select(tube,1.69,k==8))+.16*headlights;
    } else if (k==10 || k==11 || k==19 || k==21 || k==22 || k==25) {
        var strength = select(1.24,6.5,k==25 || k==22);
        if (k==19 && p.y>3.7) { strength = .57; }
        if (k==11 && p.y<.1) { strength = .47*(.41+.91*grit.b); }
        if (k==21) { strength = .087; }
        color = albedo*strength;
    } else if (k==34) {
        color = albedo * (2.78*power+.006);
    } else if (k==16) {
        color += base*(.45+1.9*rim);
    } else if (k==26) {
        color += vec3f(.065,.057,.041)*(.76+.36*rim+fx.y);
    } else if (k==12 || k==15 || k==13 || k==14) {
        color += base*rim*(.013+.047*power+.13*flare);
        color += (key*.72+vec3f(.016,.027,.032))*pow(rim,.76)*inCart;
    } else {
        color += vec3f(.009,.032,.046)*cold*(.14*rim+.08*max(0.,n.y))*(.13+power)+light*gloss*.4;
    }
    if(k==41){
        color = albedo*(.001+2.42*power);
    }
    if (k==4 || k==27) {
        color += albedo*select(.023,.162,k==27)*(.02+.98*power);
        if(k==4 && p.y<2.48 && p.y>.09 && abs(p.z)<22. && abs(p.x)>4.){
            let clearance = fract((p.y-.16)/.46);
            let contact = .46+.54*smoothstep(.027,.241,clearance);
            color *= contact*(1.-.31*smoothstep(.69,.99,clearance));
        }
    }
    // A narrow cold edge holds the silhouette separately from the stock behind it.
    let edge = vec3f(.039,.145,.194)*(rim+.11*max(0.,n.y))*body;
    color = color*(1.-.62*body)+edge+glow*(.07+rim);
    if(k==12 && inCart>.5){
        let sc = smoothstep(1.43,1.55,local.y);
        color = color*vec3f(1.,.912,.9)+sc*inCart*albedo*vec3f(.12,.079,.053);
    }
    if(k==13 && local.y<1.11 && inCart>.51){
        color += albedo*(.091+.101*rim)*inCart;
    }
    if (k>=28 && k<=32) {
        let fine = lcHash(floor(local.xy*206.)+floor(local.z*157.));
        let gritMask = (.69+.47*grit.b)*(.896+.21*fine);
        let pallor = max(0.,dot(n,normalize(vec3f(-.68,.66,.69))));
        let sculpt = .113+.416*pallor+.068*max(-n.y,0.);
        let skin = vec3f(.72,.86,.835)*sculpt;
        let cool = vec3f(.097,.271,.32)*(.16+.84*power);
        let stain = select(vec3f(1.74,1.29,1.14),vec3f(.94,.72,.56),k==32);
        let matte = select(skin,stain*sculpt,k==29 || k==31 || k==32);
        let scatter = select(.41,1.,k==28||k==32);
        let sideLight = max(0.,dot(n,normalize(vec3f(1.,.51,-.23))));
        let ghostly = cool * (.28*rim+.119*sideLight*sideLight)*scatter;
        color = albedo*gritMask*(matte+headlights*.177+light*.116+glow*.27)+ghostly+glow*(.053+rim);
        if(k==28 || k==32){
            let wax = pow(max(.0,dot(viewHalf,n)),37.);
            let spot = vec3f(.12,.171,.174)*wax;
            color += spot + albedo*.071*pow(1.-ndv,2.2);
        }
        if(k==30){ color=color*.18+cool*.039*rim; }
        if(k==31){
            color = mix(vec3f(.011,.063,.087),color,smoothstep(.05,.89,p.y+.16*grit.b));
        }
    }
    if (k==25) {
        let pulse = .84+.16*sin(tick.x*4.07+local.x*9.)*tick.w;
        color = albedo*vec3f(2.36,3.48,3.01)*pulse;
    }
    if(k==42){
        // A raised, stitched cotton patch or striped ankle cuff.
        let weave = .95+.051*cos(local.y*1485.);
        color = color*weave+albedo*(.072+.243*power)+.13*key*rim;
    }
    if(k==43){
        let silk = pow(max(.0,dot(viewHalf,n)),24.);
        color = color*.65 + vec3f(.81,.53,.27)*(.027+.096*silk+.069*rim);
    }
    if(k==44){
        color = albedo*(vec3f(.39,.355,.33)+.37*actor)+light*.016;
    }
    if(k==45){
        let sheen = pow(max(.0,dot(viewHalf,n)),38.);
        color = albedo*.14+vec3f(.135,.282,.29)*(.31*rim+.041+.37*sheen);
    }
    return lcHaze(p,eye,color,fx);
}
