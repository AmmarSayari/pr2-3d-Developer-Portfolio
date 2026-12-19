float steelGlint(float offset, float widthInv) {
    float x = offset * widthInv;
    float k = 1.0 / (1.0 + x*x);
    return k*k;
}

float steelRoll(vec2 q, float seed) {
    vec3 cell = vec3(floor(q),seed);
    vec2 f = fract(q);
    f = f*f*(3.-2.*f);
    return mix(mix(hash3(cell),hash3(cell+vec3(1,0,0)),f.x),
               mix(hash3(cell+vec3(0,1,0)),hash3(cell+vec3(1,1,0)),f.x),f.y)-.5;
}

vec3 shade() {
    vec3 n = normalize(N);
    vec3 viewDir = normalize(cameraPosition - P);
    vec2 d = P.xz - vec2(1.15, 3.1);
    float a = atan(d.x, -d.y);
    float edge = 1.0 - clamp(abs(dot(n,viewDir)),0.0,1.0);
    float fres = edge*edge*edge;
    float value = max(base.r,max(base.g,base.b));
    // The heads follow the plate finish. Skip the grain on trim and sockets.
    if (value < .17 || P.y < 3.023 || P.y > 3.408) {
        float polished = smoothstep(.025,.13,value);
        vec3 trim = base*(.66+.4*fres);
        vec3 flash = vec3(.51,.38,.29)*steelGlint(a+.502,27.)
                   + vec3(.27,.35,.48)*steelGlint(a-.47,20.);
        trim += polished*mix(.28,.68,smoothstep(.16,.24,value))*(flash+vec3(.13,.18,.24)*fres);
        if (P.y<3.023) {
            trim *= .49;
            // Brushing radiates from the opening. Leave rubber and reveals dark.
            float radius = length(d);
            if (P.y<2.966 && radius>4.65 && polished>.4) {
                float brush = steelRoll(vec2(175.*a,3.*(radius-4.6)),8.);
                float gray = dot(trim,vec3(.2126,.7152,.0722));
                trim = mix(trim,gray*vec3(.97,1.,1.03),.84)*(1.+.18*brush);
            }
            // The continuous turned bead sits below the lower seal.
            float lip = smoothstep(2.981,2.987,P.y)*(1.-smoothstep(3.,3.003,P.y));
            lip *= polished*(1.-smoothstep(4.605,4.616,radius));
            trim += lip*(vec3(.135,.14,.147)*(.85+.15*fres)+.15*flash);
        }
        return max(trim*(1.-.79*smoothstep(.35,.94,-n.y))+emit,vec3(0.));
    }
    // Match the forty sections and the angular origin of the modeled joints.
    float sector = mod(-(a + .018) * 6.36619772,40.);
    float joint = abs(fract(sector + .5) - .5);
    float panel = floor(sector);
    float id = mod(panel*37.+11.,53.)/53.;
    float z = P.y - 2.95;
    float along = fract(sector) * .725;
    float y = z-.073;
    vec2 p = vec2(along,y);
    float broad = steelRoll(mat2(9.,-4.,3.,11.)*p,panel);
    float slope = .32+.73*id;
    float u = along+y*slope+.018*broad;
    float streak = steelRoll(vec2(64.*u,10.*(y-slope*along)),panel+40.);
    float transverse = steelRoll(vec2(32.*(along-.67*y),9.*(y+.67*along)),panel+80.);
    float hammer = steelRoll(mat2(17.,7.,-8.,14.)*p+vec2(.54,-.4)*broad,panel+120.);
    float fold = abs(hammer+.28*broad)-.19;
    float field = .16*broad+.27*hammer+.31*fold+.31*mix(transverse,streak,clamp(.47+1.8*broad,0.,1.));
    float clean = clamp((joint*.725-.05)*38.,0.,1.)*clamp((min(y,.385-y)-.013)*65.,0.,1.);
    float cut = clamp(.51+(.78+.22*clean)*field,0.,1.);
    float grain = .5+.6*streak+.4*transverse;
    float w = a + .056*hammer + .018*streak + .019*(id-.5);
    // Wide reflected light with a compact core. Share the reciprocal.
    float dw = (w+.502)*14.;
    float dc = (w-.47)*8.;
    float amber = 1./(1.+dw*dw);
    float ice = 1./(1.+dc*dc);
    float warm = amber*(.34+.66*amber*amber*amber) + .76*steelGlint(w+1.39,17.);
    float cold = ice*(.38+.62*ice*ice*ice) + .47*steelGlint(w-1.25,10.);
    vec3 light = vec3(1.08,.74,.51)*warm + vec3(.54,.71,.94)*cold;
    float shine = (.4+.95*smoothstep(.31,.7,cut+.14*broad))*(.83+.34*grain);
    float wear = clamp(1.+1.75*(cut-.52)+.72*(grain-.5),.29,1.55);
    vec3 sky = vec3(.018,.045,.086)*(.68+.58*smoothstep(.073,.458,z)+.42*broad);
    vec3 body = (base * vec3(.36,.42,.48)+sky) * wear * (.86+.24*id);
    body += light * shine + vec3(.12,.17,.23)*fres;
    // Straight gap, with a narrow reflection on the beveled return.
    float margin = joint - .00105*6.36619772;
    body *= .65 + .35*smoothstep(-.002,.007,margin);
    float facet = (1.-smoothstep(.004,.009,margin))*smoothstep(.2,.7,abs(dot(n.xz,vec2(d.y,-d.x))*.217));
    body += facet*(.065+.52*light);
    // Modeled hardware supplies the recesses. Vary the sheen along the roll.
    body += (.055+light*.28)*clean*smoothstep(.08,.39,hammer+.36*streak);
    return max(body + emit,vec3(0.0));
}
