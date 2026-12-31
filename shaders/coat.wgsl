fn lcCoat(p: vec3f, geom: vec3f, eye: vec3f, ink: vec4f, art: vec4f, grit: vec4f, shadow: vec4f, fx: vec4f, lamp: vec4f, clerk: vec4f) -> vec3f {
    let k = i32(ink.w+0.5);
    if (k==15 && art.a < 0.39) { discard; }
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
    let light = lcSpill(p,power);
    let spill = light*(.56+.47*n.y);
    let ambient = mix(vec3f(.0011,.0034,.0056),vec3f(.016,.034,.047),power);
    let indirect = ambient*(.48+.48*n.y)+spill;
    let side = max(dot(n,moon),0.);
    let sky = vec3f(.072,.149,.234)*((.13+.87*power)*max(n.y,0.)*.26+flare*(side+.04));
    let headlights = vec3f(1.,.51,.188)*fx.y*(.06+max(dot(n,torch),.0))*2.42;
    let reflected = reflect(-v,n);
    let cold = smoothstep(-.07,.39,reflected.y);
    let bar = exp(-lcRepeat(reflected.x*4.+reflected.z*3.+p.z*.08,1.9)*35.);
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
        base = vec3f(.82,.52,.125)*fold*(.83+.37*grit.b);
    }
    if (k==15) { base = vec3f(.069,.043,.035)+art.rgb*vec3f(.41,.27,.188); }
    if (k==5 || k==1 || k==0) {
        let stain = smoothstep(.28,.65,grit.b);
        base *= (.53+.46*stain)*(.42+.58*smoothstep(0.,.72,p.y));
    }
    let crown = max(0.,dot(n,normalize(vec3f(-.57,.82,.17))));
    let bounce = max(0.,dot(n,normalize(vec3f(.84,.51,-.41))));
    let key = vec3f(.61,.312,.14)*crown*crown+vec3f(.058,.256,.36)*bounce*bounce;
    let actor = inCart*(key+vec3f(.049,.043,.037));
    let copper = k==2 || k==3;
    let albedo = pow(max(vec3f(.0),base),vec3f(2.16));
    var color = albedo*(indirect+sky+headlights+actor+glow);
    if(k==4 || k==1) {
        color += (0.35+grit.b)*vec3f(.166,.104,.059)*polish;
    }
    if (copper) {
        let shine = vec3f(.022,.068,.089)*cold+(light+vec3f(.065,.123,.152))*(.6*rim+1.9*bar);
        color = color*.31+base*shine*(.105+.4*power+.34*inCart)+base*(gloss*.17+polish*1.15);
    } else if (k==6 || k==20) {
        let grime = .39+grit.b*.84;
        color = vec3f(.069,.151,.237)*grime*(.19+.81*art.rgb)*select(.58,1.,p.x< -20.);
    } else if (k==8 || k==9 || k==7) {
        let disabled = p.y>4.45 || (p.y>3.5 && abs(p.z)>8.5);
        let tube = select(1.3,.013,disabled);
        color = albedo*(.002+power*select(tube,1.69,k==8))+.16*headlights;
    } else if (k==10 || k==11 || k==19 || k==21 || k==22 || k==25) {
        var strength = select(1.24,6.5,k==25 || k==22);
        if (k==19 && p.y>3.7) { strength = .33; }
        if (k==11 && p.y<.1) { strength = .114; }
        if (k==21) { strength = .087; }
        color = albedo*strength;
    } else if (k==34) {
        color = albedo * (2.34*power+.006);
    } else if (k==16) {
        color += base*(.45+1.9*rim);
    } else if (k==26) {
        color += vec3f(.099,.079,.055)*(.72+.42*rim+fx.y);
    } else if (k==12 || k==15 || k==13 || k==14) {
        color += base*rim*(.013+.047*power+.13*flare);
        color += (key*.72+vec3f(.016,.027,.032))*pow(rim,.76)*inCart;
    } else {
        color += vec3f(.009,.032,.046)*cold*(.14*rim+.08*max(0.,n.y))*(.13+power)+light*gloss*.4;
    }
    if (k==4 || k==27) {
        color += albedo*select(.021,.146,k==27)*(.02+.98*power);
    }
    // A narrow cold edge holds the silhouette separately from the stock behind it.
    let edge = vec3f(.039,.145,.194)*(rim+.11*max(0.,n.y))*body;
    color = color*(1.-.65*body)+edge+glow*(.07+rim);
    if (k>=28 && k<=32) {
        let gritMask = .68+.48*grit.b;
        let pallor = max(0.,dot(n,normalize(vec3f(-.68,.66,.69))));
        let sculpt = .093+.32*pallor+.092*max(-n.y,0.);
        let skin = vec3f(.72,.86,.835)*sculpt;
        let cool = vec3f(.097,.271,.32)*(.16+.84*power);
        let stain = select(vec3f(1.74,1.29,1.14),vec3f(.94,.72,.56),k==32);
        let matte = select(skin,stain*sculpt,k==29 || k==31 || k==32);
        let scatter = select(.41,1.,k==28||k==32);
        let sideLight = max(0.,dot(n,normalize(vec3f(1.,.51,-.23))));
        let ghostly = cool * (.28*rim+.119*sideLight*sideLight)*scatter;
        color = albedo*gritMask*(matte+headlights*.197+glow*.36)+ghostly+glow*(.053+rim);
        if(k==30){ color=color*.18+cool*.039*rim; }
        if(k==31){
            color = mix(vec3f(.011,.063,.087),color,smoothstep(.05,.89,p.y+.16*grit.b));
        }
    }
    if (k==25) { color = vec3f(2.3,5.2,4.4); }
    return lcHaze(p,eye,color,fx);
}
