// Continuous across the wrap: narrow recess, weathered plane, bright lip.
float ridgeBed(float depth) {
    float f = fract(depth + 0.08);
    return 0.68 * (f - 0.5) + 0.31 * smoothstep(0.68, 0.96, f)
         - 0.99 * smoothstep(0.84, 1.0, f);
}

// Taper each shadow along the direction of the scree, with a broken
// distal edge instead of a circular footprint.
float ridgeShadow(vec2 p, vec2 foot, vec2 radius) {
    vec2 d = (p - foot) / radius;
    d.y += 0.19 * d.x;
    float side = abs(d.y) + 0.29 * abs(d.x - 0.17);
    float end = abs(d.x + 0.16 * d.y) + 0.32 * abs(d.y);
    return 1.0 - smoothstep(0.44, 1.0, max(side, end));
}

vec3 shade() {
    vec3 n = normalize(N);
    vec3 v = normalize(vec3(0.0, 0.0, 16.0) - P);
    vec3 l = normalize(vec3(8.0, 2.49, 0.56));
    float mass = noise3(P * vec3(1.3, 0.93, 1.6));
    float flank = smoothstep(3.2, 8.8, abs(P.x));
    float heightMask = smoothstep(-2.82, -1.34, P.y);
    float outcrop = flank * heightMask;
    float up = smoothstep(0.12, 0.92, n.y);
    // Fines lodge on shelves and gather around the feet of scarps.
    float drift = noise3(vec3(1.89 * P.x + 0.42 * P.y, 3.48 * P.y, 5.22 * P.z) + 0.64 * mass);
    float level = P.y - 0.68 * (drift - 0.5);
    float deposit = mix(0.99, 0.08, smoothstep(-2.78, -1.52, level));
    float retain = mix(0.05, 1.0, smoothstep(0.15, 0.86, n.y));
    float toe = 0.88 * (1.0 - smoothstep(-2.83, -2.26, level));
    float sand = max(toe, 0.91 * smoothstep(0.05, 0.97, (deposit + 0.27 * retain) * retain));
    // Preserve smooth regolith normals. Recover some of the underlying
    // triangle orientation on dry outcrops without changing their outline.
    float bare = (1.0 - sand) * mix(0.62, 1.0, flank);
    #if __VERSION__ >= 300
    vec3 face = cross(dFdx(P), dFdy(P));
    face *= inversesqrt(max(dot(face,face), 1.0e-14));
    if (dot(face,n) < 0.0) face = -face;
    n = normalize(mix(n,face,0.42 * bare));
    #endif
    float contact = ridgeShadow(P.xz,vec2(-9.46,-6.98),vec2(1.04,0.35));
    contact = max(contact,ridgeShadow(P.xz,vec2(-9.62,-6.49),vec2(0.51,0.16)));
    contact = max(contact,ridgeShadow(P.xz,vec2(-7.65,-6.85),vec2(0.46,0.16)));
    contact = max(contact,ridgeShadow(P.xz,vec2(11.38,-7.0),vec2(0.93,0.31)));
    contact = max(contact,ridgeShadow(P.xz,vec2(9.91,-6.76),vec2(0.63,0.21)));
    contact *= (0.28 + 0.72 * up) * mix(0.72,1.0,smoothstep(0.2,0.62,drift));
    // Oblique bedding in world coordinates, bent by broad geological noise.
    vec3 across = vec3(7.5, 13.5, -3.3);
    vec3 along = vec3(1.9, -1.2, 0.0);
    float layer = dot(P, across) + 1.18 * (mass - 0.5) + 0.48 * sin(1.7 * P.x + P.z);
    vec3 q = vec3(dot(P, along), 2.6 * P.z, layer);
    vec3 t = l - n * dot(n, l);
    vec3 stepQ = 0.015 * vec3(dot(t, along), 2.6 * t.z, dot(t, across));
    float vein = noise3(q);
    float nearVein = noise3(q + stepQ);
    float fine = noise3(q * vec3(3.6, 2.7, 1.82) + 4.7);
    float grain = noise3(P * 49.0) - 0.5;
    float bed = sin(2.52 * layer + 1.7 * vein + fine);
    vec3 dip = vec3(1.42,3.85,-0.86);
    float depth = dot(P,dip) + 0.66 * mass + 0.20 * vein;
    float advance = 0.015 * dot(t,dip) + 0.20 * (nearVein - vein);
    float slab = ridgeBed(depth);
    float leaf = 2.73 * depth + 0.38 * vein;
    float lamina = ridgeBed(leaf);
    float bedding = mix(0.33,1.03,smoothstep(0.19,0.74,mass));
    float seam = (1.0 - smoothstep(-0.33, -0.16, slab)) * bedding;
    float edgeLight = bedding * (slab - ridgeBed(depth + advance)
                      + 0.32 * (lamina - ridgeBed(leaf + 2.73 * advance)));
    float relief = (0.48 * (vein - nearVein) + 0.085 * (fine - 0.5))
                 * mix(0.55, 1.0, outcrop) + 0.61 * edgeLight + 0.065 * grain;
    // Restrict the second family of fractures to the exposed western spur.
    float west = 1.0 - smoothstep(-8.0, -6.95, P.x);
    float flute = 0.0;
    if (west > 0.0) {
        vec3 rib = vec3(8.2, 5.3, -2.1);
        vec3 crossBed = vec3(-1.1, 2.3, 0.0);
        vec3 p = vec3(dot(P,rib), -3.6 * P.z, dot(P,crossBed));
        p += vec3(1.31,0.21,0.43) * (mass - 0.5) + 0.22 * (fine - 0.5);
        vec3 dp = vec3(dot(t,rib), -3.6 * t.z, dot(t,crossBed)) * 0.014;
        vec3 joint = vec3(3.35,-1.67,0.47);
        float cut = dot(P,joint) + 0.64 * noise3(p);
        float cutNear = dot(P + 0.014 * t,joint) + 0.64 * noise3(p + dp);
        flute = 1.0 - smoothstep(0.012,0.122,abs(fract(cut) - 0.5));
        float adjacent = 1.0 - smoothstep(0.012,0.122,abs(fract(cutNear) - 0.5));
        relief += 0.19 * west * (adjacent - flute);
    }
    float film = west * sand;
    relief *= 1.0 - 0.53 * film;
    float incidence = dot(n, l) + mix(relief, 0.085 * grain * (1.0 - 0.44 * film), sand);
    float sun = max(incidence + mix(0.025,0.055,sand), 0.0) * smoothstep(-0.045,0.095,incidence);
    sun /= 1.0 + 0.52 * sun;
    float rim = max(dot(n, normalize(vec3(-2.0, 2.4, -6.0))), 0.0);
    float grazing = 1.0 - clamp(dot(n, v), 0.0, 1.0);
    float exposure = smoothstep(0.18, 0.73, mass);
    float dust = 0.92 + (0.54 * (vein - 0.5) + 0.31 * (fine - 0.5) + 0.049 * bed)
                        * mix(0.64, 1.0, outcrop) + 0.31 * grain;
    dust = mix(dust * (1.0 - 0.25 * seam), 1.02 + 0.31 * grain + 0.22 * (drift - 0.5), sand);
    dust *= 1.0 + bare * (bedding * (0.46 * slab + 0.22 * lamina) + west * (0.04 - 0.17 * flute));
    dust = mix(dust,1.01 + 0.15 * (drift - 0.5) + 0.11 * grain,0.60 * film);
    vec3 rock = base * mix(vec3(0.84, 0.91, 1.0), vec3(1.02, 1.0, 0.97), exposure);
    rock *= mix(vec3(0.93,0.95,0.98),vec3(1.16,1.12,1.06),sand);
    rock *= mix(vec3(1.0),mix(vec3(1.10,1.04,0.94),vec3(0.87,1.02,1.24),sand),west);
    vec3 sky = vec3(0.044, 0.055, 0.073) * (0.64 + 0.36 * max(n.y, 0.0));
    vec3 key = vec3(1.45, 1.51, 1.59) * sun * mix(0.66, 1.0, exposure);
    vec3 edge = vec3(0.22, 0.27, 0.34) * (rim + 0.14 * grazing * grazing);
    float shelter = mix(0.61, 1.0, 0.48 * flank + 0.52 * heightMask);
    float crest = smoothstep(-1.85, -0.9, P.y) * smoothstep(-0.12, 0.8, n.y);
    vec3 pale = vec3(0.13, 0.15, 0.18) * crest * (0.42 + grazing);
    float cavity = bare * (0.62 * seam + 0.38 * (1.0 - up) * (1.0 - exposure));
    float ao = (1.0 - 0.44 * cavity) * (1.0 - 0.33 * contact);
    vec3 scattered = vec3(0.049,0.055,0.064) * sand * (0.45 + grazing);
    vec3 light = sky + shelter * ((1.0 - 0.71 * contact) * key + edge) + pale + scattered;
    return rock * dust * light * ao + emit;
}
