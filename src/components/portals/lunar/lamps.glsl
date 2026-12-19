vec3 shade() {
    // Linear values use pow(byte / 255, 2.2). Keep the light visible with zero emit.
    const vec3 whiteHot = vec3(14.0,11.9,8.7);
    const vec3 amberHot = vec3(5.6,1.55,0.17);
    if (P.y > -1.6 && base.r > 0.95) {
        // FFE0A0 sconce and FFF9EC downlight sit inside FF8C32 rims.
        return max(emit,base.g > 0.60 ? whiteHot : amberHot);
    }
    vec3 n = normalize(N);
    vec3 v = normalize(cameraPosition - P);
    vec3 r = reflect(-v,n);
    float rim = 1.0-clamp(dot(n,v),0.0,1.0);
    rim *= rim;
    rim *= rim;
    float sky = smoothstep(0.20,0.92,r.y);
    float metal = smoothstep(0.009,0.15,base.r);
    float key = max(dot(n,vec3(-0.38,0.84,0.38)),0.0);
    vec3 col = base*(0.21+0.48*key);
    col += (0.32+metal)*vec3(0.025,0.036,0.055)*sky;
    col += rim*mix(vec3(0.019,0.015,0.012),vec3(0.13,0.17,0.23),sky);
    vec3 strip = r-vec3(0.42,0.89,-0.16);
    float d = dot(strip*vec3(32.0,20.0,7.0),strip);
    float spec = 1.0/(1.0+d);
    col += vec3(0.52,0.65,0.87)*spec*spec;
    float warm = max(dot(r,vec3(-0.48*sign(P.x),0.59,0.645)),0.0);
    col += vec3(0.52,0.32,0.18)*pow(warm,48.0);
    float floorBand = 25.0*(r.y+0.19);
    col += vec3(0.086,0.051,0.029)*(0.24+metal)/(1.0+floorBand*floorBand);
    if (P.y < -1.6) {
        bool leftSide = P.x < 0.0;
        vec3 delta = P - (leftSide ? vec3(-7.413327,-2.06595,-5.026649)
                                   : vec3(9.861331,-2.06595,-5.042061));
        vec2 tangent = leftSide ? vec2(0.720,-0.695) : vec2(0.656,0.755);
        vec2 q = abs(vec2(dot(delta.xz,tangent),delta.y));
        // The diffuser and its inner bevel are now actual luminous faces.
        if (base.r > 0.95) {
            if (base.g < 0.60) return vec3(1.85,0.527,0.077);
            float falloff = smoothstep(0.019,0.079,length(delta));
            return mix(vec3(5.60,4.29,2.39),vec3(2.69,1.09,0.207),falloff);
        }
        float spill = max(0.0,1.0-48.0*dot(delta,delta));
        col += vec3(0.155,0.051,0.010)*spill*spill;
        // Fixed studio strips reflected by the black shell and pedestal only.
        if (base.r > 0.016 && base.r < 0.038 && base.g < 0.038) {
            vec3 cool = r-vec3(-0.674,0.12,-0.729);
            vec3 gold = r-vec3(0.572,0.04,-0.818);
            float a = 1.0/(1.0+dot(cool*vec3(46.0,4.8,46.0),cool));
            float b = 1.0/(1.0+dot(gold*vec3(62.0,6.5,62.0),gold));
            float shoulder = smoothstep(-2.61,-2.09,P.y);
            // Break up the cool return near grazing incidence.
            float rolloff = smoothstep(0.06,0.49,max(dot(n,v),0.0));
            col *= mix(0.46,1.0,rolloff);
            col += vec3(0.19,0.245,0.33)*a*a*(0.14+0.68*shoulder)*(0.34+0.66*rolloff);
            col += vec3(0.55,0.28,0.12)*b*b*(0.46+0.22*shoulder);
        }
        // Reflected deck light follows the rolled shoe, with no mid-body seam.
        float shoe = 1.0-smoothstep(0.0,0.095,abs(P.y+2.622));
        float streak = 1.0-smoothstep(0.008,0.115,q.x);
        float facing = smoothstep(0.07,0.19,dot(delta.xz,vec2(-tangent.y,tangent.x))+0.241);
        col += vec3(0.108,0.045,0.014)*shoe*(0.23+0.77*streak*facing);
        col += vec3(0.048,0.023,0.010)*streak*facing*smoothstep(-2.64,-2.14,P.y);
        col *= 0.28+0.72*smoothstep(-2.655,-2.638,P.y);

    }
    return col+emit;
}
