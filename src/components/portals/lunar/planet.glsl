// For EarthClouds only. Pass straight PNG alpha and GLTFLoader's north-at-zero V.
float earthCloudAlpha(float a, float gltfV, float opacity) {
    float density = 0.051 * smoothstep(0.07, 0.24, a)
                  + 0.194 * smoothstep(0.24, 0.46, a)
                  + 0.395 * smoothstep(0.46, 0.69, a)
                  + 0.200 * smoothstep(0.69, 0.95, a);
    float polar = mix(0.14, 1.0, smoothstep(0.025, 0.152, gltfV));
    return clamp(opacity * density * polar, 0.0, 1.0);
}

// EarthAtmosphere only. Straight alpha, front faces, normal blending.
vec4 earthAtmosphere(vec3 normalWorld, vec3 toCamera) {
    vec3 n = normalize(normalWorld);
    float nv = dot(n, normalize(toCamera));
    // Project the 2.02 surface tangent onto the 2.078 shell.
    float d = nv - 0.2346;
    float line = 1.0 - smoothstep(0.0, 0.058, abs(d));
    float veil = smoothstep(0.12, 0.235, nv) * (1.0 - smoothstep(0.235, 0.42, nv));
    float light = smoothstep(-0.02, 0.91, dot(n, vec3(0.56, 1.02, 0.04)));
    return vec4(0.39, 0.65, 0.86, light * (0.48 * line + 0.055 * veil));
}

vec3 shade() {
    vec3 n = normalize(N);
    vec3 v = normalize(cameraPosition - P);
    // World-fixed sunlight. Rotation is entirely in the mesh transforms.
    vec3 l = normalize(vec3(0.85, 1.78, 0.57));
    float nv = clamp(dot(n, v), 0.0, 1.0);
    float nl = dot(n, l);
    // Keep the terminator continuous while tightening direct light.
    float day = smoothstep(-0.09, 0.115, nl);
    float sun = 0.5 * (nl + sqrt(nl * nl + 0.016)) * day;
    float dusk = smoothstep(-0.26, 0.0, nl) * (1.0 - smoothstep(0.0, 0.26, nl));

    // Preserve the sampled coastline and regional albedo variation.
    float lum = dot(base, vec3(0.2126, 0.7152, 0.0722));
    float sea = smoothstep(0.003, 0.025, base.b - 0.5 * (base.r + base.g));
    float white = smoothstep(0.39, 0.82, min(min(base.r, base.g), base.b));
    sea *= 1.0 - white;
    // Keep warm ground detail while rolling off bright sand.
    vec3 land = mix(base, vec3(lum), 0.14) * vec3(0.708, 0.68, 0.624);
    land /= 1.0 + 0.32 * max(lum - 0.25, 0.0);
    vec3 water = base * vec3(0.24, 0.64, 1.12) + vec3(0.0036, 0.036, 0.112);
    vec3 color = mix(land, water, sea);
    color = mix(color, vec3(0.206, 0.216, 0.232) * lum, white);
    float fill = max(dot(n, normalize(vec3(-1.2, 1.4, -0.26))), 0.0);
    vec3 rgb = color * (vec3(0.013, 0.024, 0.043) + vec3(1.83, 1.87, 1.91) * sun
                      + vec3(0.14, 0.17, 0.20) * fill);
    rgb += vec3(0.00134, 0.00588, 0.01344);
    rgb += vec3(0.003, 0.010, 0.023) * dusk;

    float nh = clamp(dot(n, normalize(l + v)), 0.0, 1.0);
    rgb += vec3(0.030, 0.060, 0.102) * pow(nh, 144.0) * sea * day;
    float lit = smoothstep(-0.08, 0.74, dot(n, vec3(0.56, 1.02, 0.04)));
    float edge = 1.0 - nv;
    float e2 = edge * edge;
    float haze = e2 * e2;
    // Schlick reflectance for water, confined to the ocean mask.
    float fresnel = 0.0204 + 0.9796 * haze * edge;
    rgb += sea * (vec3(0.00038, 0.00168, 0.00384)
                + vec3(0.00691, 0.02592, 0.04644) * fresnel);
    // Keep only soft aerial perspective here. The shell owns the highlight.
    vec3 scatter = mix(vec3(0.032, 0.094, 0.164), vec3(0.057, 0.071, 0.087), white);
    rgb += lit * scatter * haze;
    return rgb + emit;
}
