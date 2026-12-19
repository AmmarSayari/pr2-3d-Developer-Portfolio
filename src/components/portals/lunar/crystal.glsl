// Integrate a parabolic highlight over one pixel in depth UV.
// The smoothstep difference is its normalized integral, including subpixel lines.
float crystalBand(float d, float r, float px) {
    vec2 t = clamp(.5 + (.5/r)*(d + vec2(-.5,.5)*px),0.0,1.0);
    vec2 s = t*t*(3.0-2.0*t);
    return (s.y-s.x)*(1.33333333*r/px);
}

float crystalPool(vec2 offset, float inverseSize) {
    vec2 q = offset*inverseSize;
    float a = max(0.0,1.0-dot(q,q));
    return a*a;
}

vec3 shade() {
    vec3 V = normalize(cameraPosition-P);
    vec3 normalUnit = normalize(N);
    vec3 n = faceforward(normalUnit,-V,normalUnit);
    vec3 R = reflect(-V,n);
    vec3 T = refract(-V,n,.658);
    float g = 1.0-clamp(dot(n,V),0.0,1.0);
    float F = .043+.957*g*g*g*g*g;
    float v = vUv.y;
    float heel = 1.0-smoothstep(-1.85,-1.37,P.y);

    // World-space light pools at the four fixed portal placements.
    // The UV horizontal coordinate resets at every cut, so it cannot locate a tip.
    vec3 tint = base/max(.001,max(base.r,max(base.g,base.b)));
    float cool = 1.0-smoothstep(.22,.60,tint.r);
    float green = cool*smoothstep(.04,.19,tint.g-tint.b);
    float gold = smoothstep(.09,.37,tint.r-tint.b);
    vec2 upper = mix(vec2(2.156,.886),vec2(4.542,.523),gold);
    upper = mix(upper,mix(vec2(-4.322,.436),vec2(-.816,1.729),green),cool);
    vec2 apex = mix(vec2(4.260,1.871),vec2(7.244,1.677),gold);
    apex = mix(apex,mix(vec2(-1.397,1.223),vec2(1.938,2.762),green),cool);
    vec2 left = mix(vec2(1.833,-2.274),vec2(4.517,-1.858),gold);
    left = mix(left,mix(vec2(-4.783,-2.001),vec2(-1.523,-2.284),green),cool);
    vec2 right = mix(vec2(3.877,-1.855),vec2(6.459,-2.117),gold);
    right = mix(right,mix(vec2(-2.388,-1.666),vec2(.768,-1.864),green),cool);
    float top = crystalPool(P.xy-upper,2.55)+crystalPool(P.xy-apex,3.4);
    float foot = crystalPool(P.xy-left,2.18)+crystalPool(P.xy-right,2.85);
    float focus = top+foot;

    // Clear transmission in the valleys, with displaced, mip-biased art at the cuts.
    vec2 q = vec2(.50+.07*P.x,.47+.15*P.y)+T.xy*(.18+.11*focus);
    float warm = (1.0-cool)*heel*smoothstep(.28,.58,v);
    float cold = cool*heel*smoothstep(.34,.60,v);
    float u = vUv.x;
    // A pair of tapered wedges meets at different places on the two heels.
    float fold = 1.0-abs(2.0*fract(1.76*u+.21*gold+.12+.27*green)-1.0);
    float prism = clamp(.48+.41*R.y-.28*R.x+.34*(fold-.5),0.0,1.0);
    // Project onto the destination plane, then trace two offset paths through it.
    vec2 faceUV = .5+(P.xy-mix(vec2(2.82,-.24),vec2(5.85,-.325),gold))
                      /mix(vec2(2.90,4.25),vec2(2.81,4.03),gold);
    vec2 nearUV = vec2(.07+.86*faceUV.x,.15+.42*prism+.17*fold)
                  +.12*T.xy+.14*(v-.74)*vec2(1.0,-1.0);
    vec2 farUV = vec2(.91-.82*faceUV.x,.78-.41*fold-.17*prism)+.085*R.xy;
    vec2 q2 = vec2(1.0-q.x,.90-.63*q.y)+.13*R.xy;
    vec3 a = texture2D(art,clamp(mix(q,nearUV,warm),.004,.996),.75).rgb;
    vec3 b = texture2D(art,clamp(mix(q2,farUV,warm),.004,.996),.75).rgb;
    float facet = smoothstep(.12,.88,.5+.48*R.y-.31*R.x);
    vec3 through = mix(a,b,mix(.14+.7*facet,.08+.84*prism,warm));
    float glint = smoothstep(.06,.64,dot(through,vec3(.213,.715,.072)));
    vec3 silver = vec3(.43,.69,1.0);
    vec3 fire = mix(tint,vec3(.21,1.0,.024),green*heel);
    fire = mix(fire,mix(vec3(1.0,.38,.10),silver,
               smoothstep(.18,.82,.54*prism+.44*fold+.38*glint)),warm);
    vec3 ice = mix(fire,vec3(.72,.94,1.0),.86*top);
    vec3 col = through*mix(vec3(1.0),fire,.38)*(.14+.45*facet+.20*focus);
    // Preserve the art in shadow and let bright reflections carry the silver.
    col = mix(col,through*(.39+.67*prism+.34*glint)
                  +silver*(.009+.046*fold*fold),warm);
    col += mix(vec3(.008,.018,.032),ice*.32,F);

    // One continuous reflected strip changes direction across the polished steps.
    float sweep = dot(P.xy,vec2(3.24,2.37));
    float pool = .5+.5*sin(sweep+.72*sin(P.y*3.6-P.x));
    float bend = (warm+cold*(.62+.35*green))*(fold-.5);
    float slant = v-.757-.038*R.y-.032*sin(sweep+.65*R.x)+.124*bend;
    float broad = crystalBand(slant,.085+cold*(.059*fold-.017),max(.001,fwidth(slant)));
    float thick = 1.0+1.26*bend;
    float outer = v-.55+.037*bend;
    float inner = v-.981-.026*bend;
    float seamA = v-.75333+.087*bend;
    float seamB = v-.86667-.058*bend;
    float ridge = crystalBand(outer,.041*thick,max(.001,fwidth(outer)));
    float lip = crystalBand(inner,.041*(2.0-thick),max(.001,fwidth(inner)));
    float wire = crystalBand(seamA,.022*thick,max(.001,fwidth(seamA)))
                +crystalBand(seamB,.014*(2.0-thick),max(.001,fwidth(seamB)));
    float light = .32+.67*pool+1.65*focus;
    light *= mix(1.0,.19+.57*glint+.48*prism,warm);
    light *= mix(1.0,.44+.83*fold+.22*facet,cold);
    col += ice*((.66*ridge+1.43*lip)*light+.17*focus);
    col += mix(vec3(1.0,.81,.59),silver,prism)*ridge*warm*
           (2.7*foot+.52*glint);
    col += fire*broad*(.15+.76*facet+.53*heel)*light;
    col += mix(vec3(.91,.98,1.0),silver,warm*.46)*wire*
           ((.21+.73*pool)*mix(1.0,.12+.87*glint,warm)+3.15*focus);
    col += vec3(.79,.94,1.0)*top*(.68*broad+.85*ridge);
    // Long, offset catches on the silver planes. Keep the centerlines
    // independent of the UV reset at each short corner cut.
    float along = (P.x-left.x)/(right.x-left.x);
    float flareA = crystalPool(vec2(along-.48+.17*gold,0.0),7.3);
    float flareB = crystalPool(vec2(along-.81+.13*gold,0.0),10.0);
    float catchA = v-.806+.11*(along-.45)+.023*R.y;
    float catchB = v-.626-.19*(along-.76);
    float flash = flareA*crystalBand(catchA,.026,max(.001,fwidth(catchA)))
                + flareB*crystalBand(catchB,.019,max(.001,fwidth(catchB)));
    col += vec3(.93,.975,1.0)*(4.6*warm*flash);

    // A grazing strip follows the top chord, fading before the side walls.
    float t = (P.x-upper.x)/(apex.x-upper.x);
    float across = P.y-mix(upper.y,apex.y,t);
    float crown = 1.0-smoothstep(.054,.19,abs(across));
    float run = crystalPool(vec2(t-.74+.38*gold,0.0),4.8)
              + .54*crystalPool(vec2(t-.94,0.0),10.0);
    float skim = v-.694-.067*t+.032*R.x;
    float glancing = crystalBand(skim,.048,max(.001,fwidth(skim)));
    col += vec3(.83,.955,1.0)*crown*run*(2.9*glancing+.78*lip+.51*ridge);
    col = col*(1.0+.22*hover)+emit*(.08+.28*lip);
    float peak = max(col.r,max(col.g,col.b));
    return col/(1.0+.16*max(peak-1.8,0.0));
}
