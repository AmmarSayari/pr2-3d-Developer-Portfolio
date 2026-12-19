import { Color, DoubleSide, ShaderMaterial, FrontSide, AdditiveBlending, NormalBlending } from "three";
import oculus from "./oculus.glsl?raw";
import shell from "./shell.glsl?raw";
import ridge from "./ridge.glsl?raw";
import stones from "./stones.glsl?raw";
import dais from "./dais.glsl?raw";
import deck from "./deck.glsl?raw";
import sand from "./sand.glsl?raw";
import lamps from "./lamps.glsl?raw";
import planet from "./planet.glsl?raw";
import crystal from "./crystal.glsl?raw";

const shaders = {oculus,shell,ridge,stones,dais,deck,lamps,planet,crystal};
const vertexShader = `
varying vec3 P;
varying vec3 N;
varying vec2 vUv;
varying vec4 reflection;
uniform mat4 reflectedView;
uniform vec3 roomScale;
void main(){
  vec3 local=position;
  #ifdef PRESSURE_WALL
    // Flare out the bottom of the pressure wall behind the mountains,
    // leaving the mating faces of the ceiling and skylight unchanged.
    local.x+=(position.x-1.15)*.58*(1.-smoothstep(-.65,2.9,position.y));
  #endif
  vec4 world=modelMatrix*vec4(local,1.);
  P=world.xyz;
  #ifdef STATIC_ROOM
    P/=roomScale;
  #endif
  N=normalize(vec3(vec4(normalMatrix*normal,0.)*viewMatrix));
  #ifdef CANOPY
    // Panel seams and fasteners use the unscaled object-space angles.
    P=position;
    N=normal;
  #endif
  vUv=vec2(uv.x,1.-uv.y);
  reflection=reflectedView*world;
  gl_Position=projectionMatrix*viewMatrix*world;
}`;
const lib = `
varying vec3 P;
varying vec3 N;
varying vec2 vUv;
varying vec4 reflection;
uniform sampler2D mirror;
uniform sampler2D art;
uniform float time,hover;
uniform vec3 albedo,emit;
vec3 base;
vec3 reflected(vec2 dx){
  vec2 tc=.5+.5*reflection.xy/reflection.w;
  return texture2D(mirror,clamp(tc+dx,.002,.998)).rgb;
}
float hash3(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float noise3(vec3 p){
  vec3 a=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  vec2 xy=vec2(1.,0.);
  return mix(mix(mix(hash3(a),hash3(a+xy.xyy),u.x),
                 mix(hash3(a+xy.yxy),hash3(a+xy.xxy),u.x),u.y),
             mix(mix(hash3(a+xy.yyx),hash3(a+xy.xyx),u.x),
                 mix(hash3(a+xy.yxx),hash3(a+xy.xxx),u.x),u.y),u.z);
}`;
const opticalLayers = planet.slice(0,planet.indexOf("vec3 shade()"));
const cloud = opticalLayers+`
vec3 shade(){
  float cloud=earthCloudAlpha(texture2D(art,vUv).a,1.-vUv.y,1.);
  float day=smoothstep(-.12,.87,dot(normalize(N),normalize(vec3(.85,1.78,.57))));
  return vec3(.79,.88,1.)*day*cloud;
}`;
const haze = opticalLayers+`
void main(){
  gl_FragColor=earthAtmosphere(N,cameraPosition-P);
  #include <colorspace_fragment>
}`;

export function finish(part,obj,shared,texture=null,tint=null) {
  const source=obj.material;
  const surface=obj.name==="EarthSurface";
  const overlay=part==="planet"&&!surface;
  const atmosphere=obj.name==="EarthAtmosphere";
  if(overlay)obj.renderOrder=atmosphere?2:1;
  const code=overlay?(obj.name==="EarthClouds"?cloud:haze):
    obj.name.startsWith("Regolith")?sand:shaders[part];
  return new ShaderMaterial({
    defines:["lamps","dais","deck","stones"].includes(part)?{STATIC_ROOM:1}:
      part==="oculus"?{CANOPY:1}:part==="shell"?{CANOPY:1,PRESSURE_WALL:1}:{},
    uniforms:{...shared,art:{value:texture},albedo:{value:tint?new Color(tint):source.color},
      emit:{value:source.emissive.clone().multiplyScalar(source.emissiveIntensity)},hover:{value:0}},
    side:part==="planet"?FrontSide:DoubleSide,
    ...(overlay?{transparent:true,blending:atmosphere?NormalBlending:AdditiveBlending,depthWrite:false}:{}),
    vertexShader,
    fragmentShader:(lib+code+(atmosphere?"":`
    void main(){
      base=${surface?"texture2D(art,vUv).rgb":"albedo"};
      vec3 color=shade();
      gl_FragColor=vec4(max(color,vec3(0.)),1.);
      #include <colorspace_fragment>
    }`)).replaceAll("noise3(","lunarNoise(")
  });
}
