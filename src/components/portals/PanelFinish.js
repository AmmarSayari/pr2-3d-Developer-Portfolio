// Fine-scale finish on the actual panels. Fade scratches before they become
// smaller than the drawing-buffer sample interval during pointer travel.
const finish = `
  varying vec3 finishPosition;
  float cell(vec2 p){
    vec3 q=fract(p.xyx*.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float mottling(vec2 p){
    vec2 f=fract(p),i=floor(p);
    f=f*f*(3.-2.*f);
    return mix(mix(cell(i),cell(i+vec2(1,0)),f.x),
      mix(cell(i+vec2(0,1)),cell(i+1.),f.x),f.y);
  }`;
const grain=`
  vec3 p=finishPosition;
  vec2 film=p.xy+p.z*vec2(.43,.71);
  float footprint=length(fwidth(film));
  float wear=mottling(film*8.)*.6+mottling(film*27.)*.4;
  float brush=mottling(film*vec2(8.,91.));
  outgoingLight*=1.+.14*(wear-.5)+.16*(brush-.5)*(1.-smoothstep(.005,.028,footprint));`;
const cabin=`
  float edge=smoothstep(3.8,8.9,abs(p.x));
  float top=smoothstep(2.8,5.8,p.y);
  float left=length((p.xy-vec2(-7.5,1.7))*vec2(1.,.62));
  float right=length((p.xy-vec2(7.32,-1.95))*vec2(1.,.72));
  float upper=length((p.xy-vec2(3.82,4.8))*vec2(.38,1.));
  float spill=exp(-1.85*min(left,min(right,upper)));
  outgoingLight*=.73+.15*top+.12*edge;
  outgoingLight+=vec3(.36,.143,.052)*spill*(.72+.25*wear);
  outgoingLight+=vec3(.01,.022,.054)*max(0.,normal.x)*edge;`;
const hangar=`
  float overhead=exp(-abs(10.9-p.y)*.69)*exp(-abs(p.x)*.092);
  float ambient=.34+.42*smoothstep(0.,11.,p.y);
  outgoingLight*=ambient+overhead*.7;
  outgoingLight+=vec3(.036,.052,.074)*overhead;
  outgoingLight+=vec3(.085,.030,.005)*exp(-abs(abs(p.x)-13.)*.72-abs(p.y-1.)*.65);`;
export function finishPanels(part,spacecraft){
  part.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const m=mesh.material;
    if(/lens|honey|return|ice$|diffuser|amber|cyan/i.test(m.name))return;
    m.customProgramCacheKey=()=>spacecraft?"brushed-cabin-v3":"brushed-hangar-v3";
    m.onBeforeCompile=shader=>{
      shader.vertexShader="varying vec3 finishPosition;\n"+shader.vertexShader.replace(
        "#include <begin_vertex>","#include <begin_vertex>\nfinishPosition=position;");
      shader.fragmentShader=finish+"\n"+shader.fragmentShader.replace("#include <opaque_fragment>",
        grain+(spacecraft?cabin:hangar)+"\n#include <opaque_fragment>");
    };
    m.needsUpdate=true;
  });
}
