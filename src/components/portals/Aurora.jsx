/* eslint-disable react/no-unknown-property, react/prop-types */
import {useMemo, useRef} from "react";
import {useFrame} from "@react-three/fiber";
import {AdditiveBlending,DoubleSide} from "three";
import {curtainGeometry,paths} from "./curtainGeometry";

const vertex=`
  uniform float seconds, phase;
  varying vec2 band;
  varying vec3 viewPos;
  varying float weight;
  void main(){
    // Feather each fold across a shallow volume, not a paper-thin edge.
    float layer=float(gl_InstanceID)-2.;
    weight=layer == 0. ? .35 : (abs(layer) == 1. ? .235 : .09);
    band=uv;
    float t=seconds;
    float u=uv.x;
    vec3 p=position;
    p.x+=2.1*sin(13.*u+phase+.193*t)+.62*sin(41.*u-.34*t);
    p.y+=1.69*sin(21.*u+phase+.29*t)+.71*sin(47.*u-.37*t)+.24*sin(119.*u+.51*t);
    p.z+=2.7*sin(27.*u-.21*t+phase);
    p.x+=layer*1.26;
    p.y+=layer*.54;
    viewPos=(modelViewMatrix*vec4(p,1.)).xyz;
    gl_Position=projectionMatrix*vec4(viewPos,1.);
  }`;
const fragment=`
  uniform float seconds,phase;
  varying vec2 band;
  varying vec3 viewPos;
  varying float weight;
  float noise(float t){
    vec2 h=fract(vec2(floor(t),floor(t)+1.)*.1031);
    h=fract((h+33.33)*h*(h+7.17));
    return mix(h.x,h.y,smoothstep(0.,1.,fract(t)));
  }
  void main(){
    float u=band.x;
    float t=seconds;
    float slice=u*313.+band.y*2.4+sin(11.*u+.24*t)*2.8+phase;
    float ray=noise(slice+.72*t);
    float fine=noise(slice*2.92-.43*t);
    float curtain=.32+.68*noise(u*39.+phase-.46*t);
    float d=band.y+.022-.031*noise(slice*.29+t*.21)-.021*ray;
    float edge=exp(-abs(d)*(d<0.?54.:20.));
    float ripple=.79+.21*sin(t*.53+u*37.+phase);
    float strength=(.20+ray*.65+.28*fine)*curtain*ripple;
    float intensity=(edge+.132*exp(-abs(d)*8.))*strength;
    intensity*=mix(.74,1.16,noise(42.*u-.23*t));
    // The folded surface has almost zero area at a grazing angle. Fade
    // those ends rather than exposing the silhouette of the mesh.
    // Use the viewing angle in each pass (including the mirrored camera).
    // UV slopes alone also grow along the folds and leave hard cutoffs.
    vec3 sheet=normalize(cross(dFdx(viewPos),dFdy(viewPos)));
    float grazing=smoothstep(.055,.58,abs(dot(sheet,normalize(viewPos))));
    float fade=.81*grazing*smoothstep(0.,.15,min(u,1.-u))*smoothstep(-.22,-.1,d)*(1.-smoothstep(.39,.7,d));
    vec3 hue=phase>3.?vec3(.64,.017,.96):vec3(.005,.89,.38);
    vec3 color=hue*intensity+vec3(.28,.48,.38)*pow(intensity,3.);
    gl_FragColor=vec4(color,fade*weight);
    #include <colorspace_fragment>
  }`;

function Curtain({path,index,reduce}){
  const material=useRef();
  const geometry=useMemo(()=>curtainGeometry(path),[path]);
  const uniforms=useMemo(()=>({seconds:{value:0},phase:{value:index*2}}),[index]);
  useFrame(({clock})=>{material.current.uniforms.seconds.value=reduce?0:clock.elapsedTime;});
  return <instancedMesh args={[geometry,undefined,5]} frustumCulled={false} renderOrder={-6+index}>
    <shaderMaterial ref={material} vertexShader={vertex} fragmentShader={fragment}
      uniforms={uniforms} depthWrite={false} transparent side={DoubleSide}
      forceSinglePass blending={AdditiveBlending}/>
  </instancedMesh>;
}

export default function Aurora({sign,reduce}){
  return <group scale-x={sign}>
    {paths.map((path,index)=><Curtain key={index} {...{path,index,reduce}}/>)}
  </group>;
}
