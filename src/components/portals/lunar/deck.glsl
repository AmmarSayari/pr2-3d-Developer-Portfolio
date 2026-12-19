float deckHairline(vec2 d, float slope, float halfLength) {
    vec2 t = vec2(d.x/halfLength,35.0*(d.y-slope*d.x));
    return max(0.0,1.0-length(t));
}

float deckScore(vec2 p, float angleSlope, float station, float halfLength) {
    // Signed distance across a short cut radiating from the dais center.
    float d = p.x-0.70-angleSlope*p.y;
    float taper = max(0.0,1.0-abs(p.y-station)/halfLength);
    return taper*(1.0-smoothstep(0.001,0.012,abs(d)));
}

vec3 shade() {
    vec2 q = P.xz;
    vec3 V = normalize(cameraPosition - P);
    vec3 n = normalize(N);
    float f = 1.0 - clamp(abs(dot(n,V)),0.0,1.0);
    float grazing = f*f*f*f;

    // Each plate spans one UV square. Trim and the joint lining use zero UV.
    vec2 border = min(vUv,1.0-vUv);
    float edge = min(border.x,border.y);
    float roll = 1.0-smoothstep(0.0,0.005,edge);
    float land = smoothstep(0.046,0.048,base.g)*(1.0-step(0.00001,dot(vUv,vUv)));
    float recess = 1.0-smoothstep(0.016,0.021,base.g);
    recess = max(recess,1.0-smoothstep(0.78,0.98,n.y));

    vec2 sheet = vec2(q.x,-q.y);
    float brush = noise3(vec3(sheet*vec2(2.1,35.2),7.3));
    float grain = noise3(vec3(sheet*vec2(6.8,12.0),3.8));
    float film = noise3(vec3(sheet*vec2(1.55,2.45)+0.38*grain,1.3));
    float oil = smoothstep(0.48,0.82,film*0.84+brush*0.16);
    float scratch = 0.0;
    if(q.y > 3.8 && q.y < 6.5) {
        scratch = max(deckHairline(sheet-vec2(-3.36,-5.62),0.18,0.68),
                      deckHairline(sheet-vec2(-3.51,-5.70),0.175,0.39));
        scratch = max(scratch,deckHairline(sheet-vec2(4.11,-6.12),-0.23,0.53));
        scratch = max(scratch,deckHairline(sheet-vec2(3.50,-4.17),0.12,0.71));
    }
    float wear = clamp(0.42+0.38*brush+0.15*grain-0.49*oil+0.5*scratch,0.0,1.0);
    // At master row 940 the deck reaches Z 6.945 and the incline reaches 6.961.
    float approach = (1.0-smoothstep(2.42,2.73,abs(q.x-0.70)))*
                     smoothstep(3.81,4.15,q.y)*(1.0-smoothstep(7.0,7.17,q.y));
    approach *= (1.0-recess)*(1.0-land);
    float scoring = 0.0;
    float abrasion = 0.0;
    float tooth = 0.0;
    if (approach > 0.0) {
        // Vary the finish in world space independently of the mirror resolution.
        // Keep the transverse brush and patchy polish independent of plate UVs.
        float fine = noise3(vec3(sheet*vec2(4.84,31.9)+vec2(0.0,0.42*film),5.72));
        tooth = approach*(0.47*(fine-0.5)+0.32*(brush-0.5)+0.21*(grain-0.5));
        float plate = clamp((base.g-0.032)*38.0,-0.5,0.5);
        float polish = 0.52+0.042*plate+0.48*(0.5-film)+0.22*(0.5-grain)-0.13*oil;
        wear = clamp(mix(wear,polish,approach)-0.42*tooth,0.12,0.92);
        scoring = max(deckScore(q,-0.205,5.45,0.69),deckScore(q,0.19,6.03,0.65));
        scoring *= approach*(0.50+0.65*fine);
        abrasion = max(deckHairline(sheet-vec2(-1.23,-5.62),0.135,0.20),
                       deckHairline(sheet-vec2(0.13,-6.25),-0.18,0.21));
        abrasion = max(abrasion,deckHairline(sheet-vec2(1.61,-5.12),0.12,0.34));
        abrasion = max(abrasion,deckHairline(sheet-vec2(2.45,-6.52),-0.105,0.19));
        abrasion *= approach*(0.45+0.85*fine);
    }
    // Sample an elongated footprint without a sharp central image.
    vec2 warp = vec2(0.009*(film-0.5),0.032*(brush-0.5)+0.014*(grain-0.5));
    vec2 spread = mix(vec2(0.006,0.019),vec2(0.018,0.052),wear);
    // Narrow across the light track and lengthen along it at grazing angles.
    spread *= mix(vec2(1.0),vec2(0.49+0.14*wear,1.08+0.46*grazing),approach);
    warp *= mix(vec2(1.0),vec2(0.29,0.49),approach);
    vec3 m = 0.30*(reflected(warp+spread*vec2(-0.52,0.34))+
                   reflected(warp+spread*vec2(0.57,-0.31)));
    m += 0.20*(reflected(warp+spread*vec2(0.34,1.05))+
               reflected(warp+spread*vec2(-0.32,-1.14)));
    float peak = max(m.r,max(m.g,m.b));
    m *= 1.0/(1.0+1.65*peak);
    vec3 steel = mix(vec3(0.021,0.028,0.038),base,0.64-0.27*approach);
    steel *= 0.80+0.26*brush+0.18*grain-0.21*oil;
    steel += vec3(0.048,0.054,0.061)*scratch;
    float center = 1.0-smoothstep(1.45,3.55,abs(q.x-0.70));
    vec3 col = steel*(1.0-0.22*center)+m*(0.105+0.17*grazing)*
               (1.20-0.52*wear)*(1.0-0.39*center);

    float breakup = 0.67+0.24*brush+0.20*grain+0.20*oil-0.33*scratch;
    float reach = smoothstep(-4.5,0.4,q.y)*exp(-0.29*max(q.y-1.0,0.0));
    reach *= (1.0-0.50*center)*(1.0+approach*(0.12+0.085*max(q.y-4.0,0.0)));
    col += reach*breakup*m*.37;
    // Blender y = -3.94 projects to Three.js z = +3.94.
    float dz = max(q.y-3.94,0.0);
    float axis = 1.0-dz/12.06;
    float lamp = min(abs(q.x+3.40*axis),abs(q.x-4.93*axis));
    float t = (lamp+0.018*(grain-0.5))/(0.145+0.035*dz);
    float pool = 1.65*exp(-t*t-1.42*dz)+0.27*exp(-0.15*t*t-0.77*dz);
    col += vec3(1.0,0.44,0.115)*pool*breakup*smoothstep(3.93,4.34,q.y);

    float glint = 0.48+0.85*grazing+0.26*oil;
    col *= 1.0+0.47*tooth+approach*0.24*(0.50-wear);
    col += glint*(vec3(0.125,0.069,0.028)*abrasion+
                  vec3(0.032,0.024,0.016)*scoring);
    col *= 1.0-(0.16-0.07*approach)*roll*(1.0-land);
    col += land*vec3(0.008,0.010,0.012)*(0.6+grain);
    return max(mix(col,0.67*col+vec3(0.004,0.005,0.006),recess)+emit,vec3(0.0));
}
