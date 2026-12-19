float shellBounce(vec3 offset) {
    float falloff = 1.0 / (1.0 + dot(offset, offset));
    return falloff * falloff;
}

vec3 shade() {
    vec3 n = normalize(N);
    vec3 v = normalize(cameraPosition - P);
    // Recover the panel radius before the shell's width adjustment.
    float width = 0.91 * (1.0 + 0.58 * (1.0 - smoothstep(-0.65,2.9,P.y)));
    vec2 radial = vec2((P.x - 1.1865) / width, P.z - 3.1);
    float r = length(radial);
    float roof = 1.0 - smoothstep(10.18, 10.26, r);
    float inside = 1.0 - smoothstep(5.53, 5.58, r);
    float bed = smoothstep(0.0055, 0.0090, base.g);
    float edge = smoothstep(0.035, 0.12, abs(dot(n.xz * vec2(width,1.0), vec2(-radial.y, radial.x))) / max(r, 1.0));

    vec3 q = P * mix(vec3(3.7, 1.6, 3.7), vec3(7.9, 1.0, 3.6), roof);
    float cloud = noise3(P * mix(vec3(0.72,0.98,0.72),vec3(2.95,1.0,1.28),roof)) - 0.5;
    float rub = noise3(q + vec3(1.6,0.6,-1.2) * cloud) - 0.5;
    float grain = noise3(q * 2.37 + rub) - 0.5;
    float spring = 1.0 - smoothstep(0.08, 0.84, abs(n.y));
    float wear = cloud * (0.28 + 0.17 * spring) + rub * 0.26 + grain * 0.11;

    float roll = clamp(abs(n.y), 0.0, 1.0);
    float side = abs(radial.x) / max(r, 1.0);
    float glint = 1.0 - clamp(abs(dot(n, v)), 0.0, 1.0);
    // Diffuse returns from the low port side and high starboard shoulder.
    float port = shellBounce((P - vec3(-9.1,-0.85,-7.5)) * vec3(0.26,0.52,0.23));
    float star = shellBounce((P - vec3(10.6,1.85,-5.2)) * vec3(0.23,0.44,0.24));
    float sky = shellBounce((P - vec3(-1.0,1.05,-10.8)) * vec3(0.135,0.34,0.24));
    vec3 slate = base * vec3(0.31, 0.35, 0.37) * (1.0 - 0.39 * roll);
    slate += vec3(0.0016,0.0018,0.0021) * side * side;
    slate += vec3(0.0033,0.0014,0.0005) * (port + 0.36 * star);
    slate += vec3(0.00040,0.00135,0.00140) * sky;
    float coal = dot(base,vec3(0.2126,0.7152,0.0722));
    // Worn metallic islands and warmer, more diffuse mineral deposits.
    float oxide = smoothstep(-0.22,0.23,cloud*0.58 + rub*0.42 + grain*0.14);
    float contrast = 0.65 + 0.15 * smoothstep(0.35,0.95,side);
    oxide = mix(0.5,oxide,contrast);
    vec3 graphite = mix(vec3(coal),base,0.18) * (0.346 - 0.065 * inside);
    graphite *= mix(vec3(0.56,0.62,0.68),vec3(1.60,1.39,1.23),oxide);
    graphite += vec3(0.0023,0.0024,0.0025) * glint * glint * (1.2 - 0.55*oxide);
    // Narrow grazing return, rolled off before the first panel joint.
    float rim = (0.12 + 0.88*smoothstep(4.89,5.10,r)) * (1.0-smoothstep(5.10,5.54,r));
    float lap = smoothstep(5.48,5.54,r) * (1.0 - smoothstep(5.58,5.68,r));
    float grazing = glint * (0.64 + 0.36*side) * (0.94 + 0.32*rub + 0.24*cloud);
    graphite += vec3(0.0095,0.0045,0.0020) * rim * grazing;
    graphite *= (1.0 - 0.54*lap) * (1.0 + grain*0.23*contrast);
    vec3 finish = mix(slate * (1.0 + wear),graphite,roof);
    finish += vec3(0.0012,0.0014,0.0016) * edge * (0.7 + rub);
    float contact = smoothstep(9.1,10.2,r) * (1.0 - smoothstep(10.2,11.7,r));
    finish *= 1.0 - 0.48 * contact;
    // Light falloff stays in transformed world space at the verified mount.
    float lamp = shellBounce((P - vec3(10.124178,2.603002,-4.023096)) * 1.14);
    finish += vec3(0.015,0.0084,0.0048) * lamp * (1.0 + 0.09*rub);
    float recess = mix(0.54, 0.15, max(roof, smoothstep(0.15,0.7,side)));
    vec3 result = mix(base * recess, finish, bed);
    // Deepen existing scores without widening them or touching wall seams.
    float roofJoint = smoothstep(2.955,2.96,P.y) * (1.0-bed);
    result = mix(result,vec3(0.0016,0.0017,0.0019)*(1.0-0.48*contact),roofJoint);
    result *= 1.0 - 0.55*edge*bed*smoothstep(2.959,2.96,P.y);
    if (P.y < 2.96) {
        // Follow the existing raked bays in the shell's original coordinates.
        float t = clamp((P.y+1.45)/4.41,0.0,1.0);
        float a = atan(-radial.x,-radial.y);
        float b = a;
        for (int j=0; j<3; ++j) {
            float c = -sin(b);
            b = a - (0.14 - 0.038*c)*c*t*t;
        }
        float d = b - (b < -0.5535 ? -0.797 : b < -0.0625 ? -0.31 :
                       b < 0.4555 ? 0.185 : b < 0.837 ? 0.726 : 0.948);
        float shoulder = 1.0 - 0.16*(1.0-smoothstep(0.0,0.058,abs(d)))
                       + 0.21*(1.0-smoothstep(0.0,0.115,abs(d-0.052)));
        float wall = 1.0 - smoothstep(2.63,2.96,P.y);
        float wash = 0.35 + 0.65*smoothstep(0.04,0.64,side);
        wash *= 0.68 + 0.32*(1.0-smoothstep(0.0,2.95,abs(P.y-0.38)));
        vec2 west = vec2((P.x+6.8-0.35*P.y)/3.85,(P.y-0.95)/2.7);
        vec2 east = vec2((P.x-6.1+0.28*P.y)/3.25,(P.y-1.35)/2.4);
        wash += 0.42*exp(-dot(west,west)) + 0.36*exp(-dot(east,east));
        vec3 bounce = vec3(0.0032,0.0040,0.0047)*wash*(1.0+0.22*cloud+0.12*rub);
        vec3 panel = (finish + bounce)*shoulder;
        float score = abs(P.x-0.42)*(1.0+P.y*(0.013+0.008*max(P.y,0.0)));
        float dx = score - (score < 6.975 ? 4.6 : score < 10.625 ? 9.35 : 11.9);
        float lip = (1.0-smoothstep(0.0,0.57,abs(dx+0.15))) * (1.0-smoothstep(-0.15,0.0,dx));
        float cut = 1.0-smoothstep(0.0,0.029,abs(dx));
        panel += bounce*(0.20*lip-0.54*cut);
        // Bound the contrast of the bevel and recessed bed against graphite.
        vec3 seam = (vec3(0.0034,0.0043,0.0050)*(1.0-0.29*roll) + bounce);
        panel = mix(panel,seam*0.90,edge*0.82);
        result = mix(result,mix(seam*0.66,panel,bed),wall);
    }
    return result + emit;
}
