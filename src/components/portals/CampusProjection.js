// Detail evaluated in metric, object space. No dependence on the viewport.
export function finishCampus(m,time){
  const water=/Water|Droplet|WaveGlint|Spray/i.test(m.name);
  const stone=/stone|ashlar|plaza|terrace|coping|soffit|reveal/i.test(m.name);
  const foliage=/Forest|Jade|Olive|Spring|Myrtle|Laurel|New growth|Lime|Date green|Sage|Fern/.test(m.name);
  const pane=/glass|glazing/i.test(m.name);
  m.envMapIntensity=pane?.6:.13;
  if(!foliage&&!water&&!stone&&!pane)return;
  m.customProgramCacheKey=()=>foliage?"leaf":water?"basin":pane?"window":"stone";
  m.onBeforeCompile=shader=>{
    shader.uniforms.seconds=time;
    shader.vertexShader="varying vec3 local; uniform float seconds;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      local=position;
      ${water?`float wave=length(local.xz+vec2(0.,6.))*29.-seconds*4.;
      transformed.y+=.011*sin(wave+local.y*18.);
      vNormal=normalize(vNormal+.107*vec3(sin(wave),cos(wave),0.));`:""}
    `);
    shader.fragmentShader="varying vec3 local;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
      ${foliage?`
        vec3 leafNormal=normalize(normal*mat3(viewMatrix));
        float backlight=dot(leafNormal,normalize(vec3(-33.,-33.,89.)));
        float crown=smoothstep(2.6,4.66,local.y+local.x*.33);
        float transmitted=pow(max(0.,backlight),2.)*(.03+.186*crown);
        outgoingLight+=vec3(.89,.55,.037)*transmitted;
      `:stone?`
        // Fade pore detail as it falls below a pixel rather than sparkling
        // when the automatic flight changes the projection.
        float footprint=length(fwidth(local));
        vec3 q=floor(local*78.);
        vec3 h=fract(q*.1031);
        h+=dot(h,h.yzx+33.33);
        float grain=fract((h.x+h.y)*h.z);
        float fine=(grain-.5)*.123+.024*sin(local.y*53.+sin(local.z*9.+local.x*5.));
        outgoingLight*=1.+fine*(1.-smoothstep(.005,.025,footprint));
        float rim=length(local.xz+vec2(0.,6.));
        float wall=abs(abs(local.x)-3.);
        float seat=length(vec2(abs(local.x)-4.25,mod(-local.z-14.+4.475,8.95)-4.475));
        float occlusion=max(exp(-max(0.,rim-2.19)*6.),exp(-wall*7.)*step(-12.,local.z));
        occlusion=max(occlusion,(1.-smoothstep(1.,1.86,seat))*step(local.z,-12.));
        outgoingLight*=1.-.64*occlusion*(1.-smoothstep(.05,.58,abs(local.y-max(0.,step(1.,-local.z-11.)))));
        outgoingLight*=mix(.84,1.,smoothstep(0.,.48,local.y));
      `:pane?`
        outgoingLight+=vec3(.036,.060,.084)*(.5+.5*sin(local.x*1.25+local.z*2.1))*(.6+normal.y);
      `:""}
      #include <opaque_fragment>
    `);
  };
  m.needsUpdate=true;
}
