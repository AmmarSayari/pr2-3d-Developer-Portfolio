/* eslint-disable react/prop-types, react/no-unknown-property */
import {earthPose} from "./orbit";
import {useRef} from "react";
import {useFrame} from "@react-three/fiber";
import {useTexture} from "@react-three/drei";
import {SRGBColorSpace,BackSide,AdditiveBlending} from "three";
import {useReducedMotion} from "framer-motion";

const vertexShader=`
varying vec3 N,V;
varying vec2 st;
void main(){
  N=normalMatrix*normal;
  st=uv;
  vec4 p=modelViewMatrix*vec4(position,1.);
  V=-p.xyz;
  gl_Position=projectionMatrix*p;
}`;
const fragmentShader=`
uniform sampler2D earth,cloud,city;
uniform float aspect,drift;
varying vec3 N,V;
varying vec2 st;
float hash(vec2 p){return fract(sin(dot(p,vec2(73.13,43.73)))*34279.3);}
float noiseAt(vec2 p){
  vec2 i=floor(p),a=fract(p);
  a=a*a*(3.-2.*a);
  return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),a.x),a.y);
}
vec3 night(float u, float depth){
  float x=.19+.72*u;
  float horizon=.289-.46*(x-.585)*(x-.585);
  float allowance=max(.015,horizon-(.079+.096*x));
  float d=allowance*(1.-exp(-depth/allowance));
  return texture2D(city,vec2(x,horizon-d)).rgb;
}
void main(){
  vec3 n=normalize(N);
  float incidence=clamp(dot(normalize(V),n),0.,1.);
  vec3 map=texture2D(earth,st).rgb;
  vec2 at=st*vec2(1700.,850.);
  float low=noiseAt(at*.32);
  float high=noiseAt(at*2.)*.6+noiseAt(at*5.)*.27+noiseAt(at*14.)*.13;
  float clouds=texture2D(cloud,st+vec2(low,high)*.004).r;
  clouds=smoothstep(.52,1.15,.38*clouds+.18*low+.62*high);
  float land=smoothstep(.001,.019,map.r-map.b*.7);
  vec2 p=st*vec2(8700.,4700.);
  float hubs=noiseAt(p*.045);
  float windows=smoothstep(.48,1.,hash(floor(p)))*pow(hubs,3.);
  float sun=smoothstep(-.36,.54,dot(n,normalize(vec3(.75,.24,-.76))));
  vec3 c=map*(.045+.13*sun)+vec3(.004,.013,.032);
  c+=vec3(1.,.53,.17)*windows*max(land,.12)*3.4;
  c=mix(c,vec3(.58,.69,.88),.47*clouds);
  c+=vec3(.025,.21,.85)*exp(-16.*incidence);
  c+=vec3(.72,.92,1.)*exp(-55.*incidence);
  // Recover distance below the limb from the incidence angle on the
  // rotating sphere. Avoid sampling the cabin sill beneath the cities.
  float screenX=.5-V.x/(V.z*.625*max(1.777,aspect));
  float depth=incidence*incidence*.81;
  // Two staggered strips crossfade at the edges of the finite city texture.
  float u=fract(.5+(screenX-.56)*1.08+drift);
  float w=smoothstep(.035,.19,min(u,1.-u));
  vec3 cities=mix(night(fract(u+.5),depth),night(u,depth),w);
  float fade=smoothstep(.09,.24,depth);
  c=mix(cities,c*.36,.07+.93*fade);
  c+=vec3(.01,.10,.35)*exp(-40.*incidence);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;

export default function Earthrise({plate,framing}){
  const surface=useRef();
  const globe=useRef();
  const reduce=useReducedMotion();
  const [earth,cloud]=useTexture(["/portals/earth_atmos_2048.jpg","/portals/earth_clouds_1024.png"]);
  earth.colorSpace=SRGBColorSpace;
  useFrame(({clock,camera})=>{
    const uniforms=surface.current.uniforms;
    uniforms.drift.value=earthPose(globe.current,camera,clock.elapsedTime,reduce);
    uniforms.aspect.value=framing.value;
  });
  return <mesh ref={globe} position={[1,-48.15,-30]}>
    <sphereGeometry args={[42,192,128]}/>
    <mesh>
      <sphereGeometry args={[42.36,192,128]}/>
      <shaderMaterial transparent depthWrite={false} side={BackSide} blending={AdditiveBlending}
        vertexShader={vertexShader} fragmentShader={`
          varying vec3 N,V;
          void main(){
            float edge=abs(dot(normalize(V),normalize(N)));
            gl_FragColor=vec4(vec3(.13,.41,1.),.64*smoothstep(.012,.14,edge));
          }`}/>
    </mesh>
    <shaderMaterial ref={surface} uniforms={{city:{value:plate},aspect:{value:1},drift:{value:0},earth:{value:earth},cloud:{value:cloud}}} vertexShader={vertexShader} fragmentShader={fragmentShader}/>
  </mesh>;
}
