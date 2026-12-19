// Signed distances outside a strip's angular and vertical limits, in scene units.
float daisStrip(float c, vec2 limits, float scale, float h, float halfWidth) {
    float endGap = max(0.0,max(limits.x-c,c-limits.y))*scale;
    return length(vec2(endGap,max(abs(h)-halfWidth,0.0)));
}

vec4 daisPools(vec4 dx, float width) {
    vec4 t = dx/width;
    vec4 r2 = t*t;
    vec4 shoulder = 1.0/(1.0+0.16*r2);
    return 2.12/(1.0+r2)+0.32*shoulder*shoulder;
}

vec3 shade() {
    // Project onto the filament crown so even a foreground lip can catch the core.
    float depth = -2.44-P.y;
    float k = 16.0/max(16.0-P.z,1.0);
    vec2 localXZ = P.xz-vec2(0.70,-1.0);
    vec2 axes = vec2(7.5265,3.8775);
    vec2 oval = localXZ/axes;
    float distanceToRail = abs(dot(oval,oval)-1.0)/max(0.001,2.0*length(oval/axes));
    float line = 0.0;
    if (distanceToRail<0.25 && depth<0.03) {
        vec2 ray = (P.xz-vec2(0.0,16.0))*(2.432/(-P.y));
        vec2 ring = (ray+vec2(-0.70,17.0))/axes;
        vec2 g = ring/axes;
        vec2 slope = vec2(g.x,dot(g,ray)/2.432);
        float px = 50.0*k*abs(dot(ring,ring)-1.0)/max(0.001,length(slope));
        float radius = 0.57+1.03*ring.x*ring.x;
        line = 1.0-smoothstep(radius-0.44,radius+0.58,px);
    }
    vec3 whiteHot = vec3(3.85,2.94,2.17);
    if (emit.r>0.01) {
        if (depth<0.03) {
            return mix(vec3(1.57,0.50,0.095),whiteHot,line);
        }
        float core = smoothstep(0.18,0.44,emit.g/emit.r);
        vec3 lamp = mix(vec3(1.18,0.36,0.068),vec3(2.18,0.86,0.43),core);
        return lamp*(emit.r/(emit.r+0.65));
    }
    vec3 v = normalize(vec3(0.0,0.0,16.0) - P);
    vec3 n = normalize(N);
    float grazing = 1.0 - clamp(dot(n,v),0.0,1.0);
    float fres = grazing*grazing;
    fres *= fres;
    float deck = smoothstep(0.52,0.96,n.y);
    float travel = max(0.0,-P.y*k-2.25);
    float x = P.x*k;
    // Surface-space brushing. Warp the fine scores with the coarser grain.
    float grain = noise3(P*vec3(3.8,3.0,12.0))-0.5;
    float row = P.z*6.4+0.39*grain;
    vec2 cell = vec2(P.x*3.05+floor(row)*0.618,row);
    float seed = hash3(vec3(floor(cell),3.0));
    vec2 st = fract(cell);
    float taper = 1.0-smoothstep(0.13,0.50,abs(st.x-0.5));
    float across = abs(st.y-0.32-0.36*seed);
    float stroke = taper*(1.0-smoothstep(0.025,0.31,across));
    float scratch = smoothstep(0.57,0.91,seed)*stroke;
    float brush = (seed-0.5)*stroke;
    // Dampen large deflections without muting the short brushed marks.
    float ripple = 0.63*grain+0.43*brush;
    float scuff = smoothstep(0.03,0.35,grain+0.45*brush);
    float roughBand = clamp(smoothstep(-0.13,0.29,0.85*grain+0.35*brush)+0.48*scratch,0.0,1.0);
    vec2 uv = vec2(0.008*ripple,0.019*ripple+0.005*brush);
    vec2 spread = vec2(0.00085+0.0024*roughBand,0.003+0.002*travel);
    // Anchor the center sample to the direct mirror. Only the side taps drift.
    vec3 directMirror = reflected(vec2(0.0));
    vec3 brushedMirror = 0.5*(reflected(uv+1.6*spread)+reflected(uv-1.6*spread));
    vec3 m = 0.46*directMirror+0.54*brushedMirror;

    // Preserve the two independent perimeter lamps. No procedural portal colors.
    float q = x+0.135*ripple+0.035*brush;
    vec2 markers = (vec2(q)-vec2(-5.69,7.48))/0.043;
    float marker = dot(1.0/(1.0+markers*markers),vec2(1.0));
    marker *= smoothstep(1.84,2.03,-P.y*k)*(1.0-smoothstep(2.26,2.71,-P.y*k));
    vec3 glow = marker*vec3(1.54,0.61,0.095);
    float strong = smoothstep(0.11,0.57,max(glow.r,max(glow.g,glow.b)));
    glow *= (1.0+0.78*strong)*clamp(0.98-0.62*grain+0.6*brush-0.69*scratch,0.16,1.45);

    // Keep reflections off the joint beds and separate the two rails.
    float gap = max(0.0,distanceToRail-0.034);
    float spill = (0.53+0.65*oval.x*oval.x)*(0.82*exp(-29.0*gap)+0.18*exp(-13.0*gap));
    spill *= 1.0-smoothstep(0.008,0.030,depth);
    // Match the original ramp's taper and keep a hairline down each joint.
    float t = clamp((P.z-3.61262)/3.73738,0.0,1.0);
    float halfWidth = mix(2.44741,2.75,t);
    float joint = abs(abs(P.x-0.70+0.46*t)-0.335*halfWidth);
    float feather = step(3.613,P.z)*(1.0-smoothstep(0.009,0.012,joint))
                  * smoothstep(0.001,0.0055,joint)*(1.0-smoothstep(0.007,0.018,base.g));
    vec3 metalColor = mix(base,vec3(0.036,0.045,0.060),feather);
    // Carry reflected light across the flat radial joints, leaving the ramp alone.
    float front = smoothstep(0.1,2.1,P.z)*(1.0-smoothstep(3.60,3.613,P.z));
    float jointFill = front*deck*(1.0-smoothstep(0.007,0.021,base.g))
                    * (1.0-smoothstep(0.002,0.006,abs(depth)));
    metalColor = mix(metalColor,vec3(0.039,0.049,0.062),0.57*jointFill);
    float polish = smoothstep(0.006,0.030,metalColor.g);
    float lip = smoothstep(0.009,0.017,-depth);
    float textureGain = 1.0+0.46*grain+0.16*brush;
    vec3 steel = 0.55*(metalColor*vec3(0.38,0.4,0.43)+vec3(0.016,0.023,0.031)*polish)*textureGain;
    // Suppress diffuse portal color while retaining the brightest mirror details.
    float peak = max(m.r,max(m.g,m.b));
    vec3 sheen = m*vec3(0.52,0.64,0.78)*(0.12+0.18*fres+0.17*smoothstep(0.65,1.8,peak));
    sheen *= (1.0+smoothstep(0.48,1.45,peak))*(1.0+0.58*ripple)*(1.0-0.42*roughBand);
    // Fade along the approach, with no hard-coded pane centers or hues.
    float footY = -P.y*k;
    float localReturn = deck*smoothstep(2.10,2.36,footY)
                      * (1.0-smoothstep(2.85,4.55,footY))
                      * smoothstep(0.08,0.24,distanceToRail);
    // Longer vertical kernel, keeping the original direct and brushed mirror.
    vec2 streak = vec2(0.0015*ripple,0.009+0.009*roughBand+0.004*travel);
    vec3 tails = 0.5*(reflected(uv+streak)+reflected(uv-streak));
    vec3 sampleRGB = 0.28*directMirror+0.42*brushedMirror+0.30*tails;
    float energy = dot(sampleRGB,vec3(0.2126,0.7152,0.0722));
    float response = localReturn*smoothstep(0.038,0.26,energy)
                   * (1.0-0.34*roughBand)*(1.0-0.43*scratch);
    sheen += sampleRGB*(1.35*response/(1.0+0.58*energy));
    steel += polish*(scratch*vec3(0.044,0.056,0.07)+scuff*vec3(0.023,0.032,0.046));
    steel += (sheen*polish+glow*(0.89+0.26*fres)*mix(0.24,1.0,polish))*(1.0-0.65*lip);

    float groove = smoothstep(0.106,0.116,depth)*(1.0-smoothstep(0.134,0.143,depth));
    float rim = 1.0-smoothstep(0.01,0.022,abs(depth-0.137));
    vec3 side = base*vec3(0.34,0.29,0.26)*textureGain;
    side += polish*(m*(0.045+0.12*fres)+vec3(0.047,0.038,0.029)*rim);
    side *= 1.0-0.84*groove;
    // The fascia runs stop at different angles on either side of the approach.
    vec2 wall = localXZ/vec2(7.92,4.85);
    float wallR = length(wall);
    if (wallR>0.975 && wallR<1.005 && depth>=0.0) {
        float c = wall.y/wallR;
        float rightSide = step(0.0,wall.x);
        float upper = daisStrip(c,vec2(-0.11754,mix(0.79335,0.80125,rightSide)),
                                10.5,depth-0.067,0.020);
        vec2 ends = mix(vec2(0.80902,0.85941),vec2(0.77715,0.83147),rightSide);
        float lower = daisStrip(c,ends,12.0,depth-0.1715,0.0235);
        spill += 0.72*exp(-28.0*min(upper,lower))*(1.0-0.84*groove);
    }
    // Approximate lip occlusion using the inner and outer edges of the housing.
    vec2 inner = localXZ/vec2(7.313,3.75);
    vec2 outer = localXZ/vec2(7.702,4.023);
    float seam = min(abs(dot(inner,inner)-1.0),abs(dot(outer,outer)-1.0));
    float bed = (1.0-smoothstep(0.002,0.018,seam))*deck*(1.0-lip);
    float visibility = (1.0-0.34*bed)*(1.0-0.67*groove);
    // Exchange a fraction of the environment for warm lamp radiance. Keep
    // the direct mirror and attenuate the incident term in recessed metal.
    vec3 surface = mix(side,steel,deck);
    float reflectance = mix(0.38,1.0,smoothstep(0.007,0.09,base.g));
    float coverage = clamp(spill*(0.26+0.14*fres)*(1.0+0.09*brush),0.0,0.42);
    vec3 warm = reflectance*vec3(1.18,0.46,0.125);
    return mix(visibility*mix(surface,warm,coverage),whiteHot,line);
}
