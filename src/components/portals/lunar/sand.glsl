vec3 shade() {
    // Three.js Y is height. The two step glows sit just inside the drifts.
    vec3 n = normalize(N);
    vec3 rock = vec3(P.x, P.y+2.66, P.z);
    float bed = noise3(rock*vec3(5.1,8.0,7.6));
    float grit = noise3(rock*38.0+vec3(2.4,5.1,0.9));
    float dust = noise3(rock*71.0);
    bool mantle = base.g > 0.019 && base.g < 0.036;
    float toe = mantle ? clamp(vUv.x,0.0,1.0) : 0.0;
    float west = P.x < 0.0 ? 1.0 : 0.0;
    float height = smoothstep(0.0,0.046,rock.y);
    float pits = smoothstep(0.18,0.47,grit);
    float fleck = smoothstep(0.68,0.88,dust)*pits;
    vec3 slope = normalize(n+vec3(grit-0.5,0.0,dust-0.5)*1.38);
    vec3 mineral = mix(base,vec3(0.035,0.037,0.043),0.19);
    mineral *= (0.48+0.8*bed)*(0.25+0.57*pits+0.58*dust)*(1.0+0.38*toe);
    vec3 sky = vec3(0.39,0.49,0.65)*(0.4+0.6*max(n.y,0.0));
    vec3 lamp = vec3(P.x<0.0 ? -3.40 : 4.93,-2.36,3.94)-P;
    float key = max(0.0,dot(n,normalize(lamp))+0.42*(grit-0.5));
    vec3 rim = vec3(1.0,0.57,0.28)*(6.0*key/(0.8+dot(lamp,lamp)));
    vec3 side = normalize(vec3(sign(P.x),0.23,0.07));
    vec3 light = sky+rim+vec3(0.36,0.49,0.68)*max(0.0,dot(side,slope));
    // Low fill from the step side. Retain grey in the shadowed hollows.
    float raking = max(0.0,dot(slope,normalize(vec3(0.88,0.17,-0.46))));
    light += west*(vec3(0.22,0.23,0.25)+vec3(1.0,0.71,0.48)*raking);
    mineral *= 1.0+west*(mantle ? 0.42 : 0.12);
    vec3 color = (mineral+0.063*fleck)*light*(0.71+0.43*height);
    // The thinnest patches show graphite and a trace of the step-light spill.
    float cover = smoothstep(0.0,0.016,rock.y+0.012*(grit-0.5)+0.006*(dust-0.5)+0.008*toe+0.003*west);
    // A stable world-space grain threshold opens gaps only at the shallow rim.
    // Only the mantle (#282C34 in linear sRGB) can shed pixels. Keep chips solid.
    if (mantle && rock.y < 0.011 && rock.y*90.0+0.58*grit+0.42*dust+0.46*toe < 0.73-0.11*west) discard;
    float axis = (P.x<0.0 ? -3.40 : 4.93)*(16.0-P.z)/12.06;
    float offset = (P.x-axis)/0.39;
    float spill = exp(-offset*offset-0.88*max(0.0,P.z-3.94));
    vec3 dusted = vec3(0.016,0.022,0.031)*(0.78+0.38*bed);
    dusted += vec3(0.24,0.107,0.034)*spill;
    if (mantle) color = mix(dusted,color,0.12+0.88*cover);
    return max(color+emit,vec3(0.0));
}
