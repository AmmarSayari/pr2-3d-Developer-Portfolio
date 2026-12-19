/* eslint-disable react/no-unknown-property, react/prop-types */
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending } from "three";

// A seeded catalogue of distant point sources. Camera translation and the
// small aim adjustment made for pointer parallax are local to the room.
function catalogue() {
  let seed=0x1ebbd7;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const points=[],flux=[];
  // All azimuths are covered. Stars simply rotate out of view without resets.
  for(let i=0;i<15400;i++){
    const a=random()*Math.PI*2;
    const band=i>=12500;
    const y=band ? .222+.051*Math.sin(a*2)+.071*(random()+random()-1) : .12+.215*random();
    points.push(Math.sin(a)*900,y*900,-Math.cos(a)*900);
    flux.push(random()**6*(band ? .14 : 1),random(),random()*6.283,random());
  }
  return {points:new Float32Array(points),flux:new Float32Array(flux)};
}
const vertexShader=`
  attribute vec4 flux;
  uniform float time,dpr,field;
  varying vec3 radiance;
  varying float brilliance,falloff;
  void main(){
    float a=time*mix(.00185,.00057,field);
    vec3 sky=position;
    sky.y=mix(sky.y,(sky.y-202.)*3.9,field);
    sky.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*sky.xz;
    gl_Position=projectionMatrix*vec4(sky,1.);
    float lum=flux.x;
    float t=time*(.35+flux.y*.44)+flux.z;
    float subtle=1.+(.037+.038*flux.y)*sin(t)+.023*sin(t*2.37+flux.z);
    brilliance=lum*lum*.29;
    vec3 white=vec3(1.,.97,.93);
    vec3 hue=mix(white,vec3(1.,.68,.42),smoothstep(.80,1.,flux.w));
    hue=mix(hue,vec3(.63,.77,1.),1.-smoothstep(0.,.17,flux.w));
    radiance=mix(1.,.65,field)*hue*(.044+1.16*lum+brilliance)*subtle;
    gl_PointSize=dpr*mix(3.65+lum*3.35,2.86+lum*2.55,field);
    falloff=117./(1.+19.5/(gl_PointSize*gl_PointSize));
  }`;
const fragmentShader=`
  varying vec3 radiance;
  varying float brilliance,falloff;
  void main(){
    vec2 delta=gl_PointCoord-.5;
    float r2=dot(delta,delta);
    // Widen tiny cores by the pixel footprint. A subpixel crossing should
    // not make a faint star disappear between two neighboring pixels.
    float energy=falloff/117.*exp(-r2*falloff)+.043*brilliance*exp(-r2*17.);
    // Only the brightest point sources get a faint diffraction glimmer.
    vec2 spike=abs(delta);
    energy+=.16*brilliance*exp(-min(spike.x,spike.y)*56.-r2*28.);
    gl_FragColor=vec4(radiance*energy,1.);
    #include <colorspace_fragment>
  }`;

export default function Firmament({reduce,wide=false}){
  const material=useRef(null);
  const dpr=useThree(s=>s.viewport.dpr);
  const stars=useMemo(catalogue,[]);
  const uniforms=useMemo(()=>({time:{value:0},dpr:{value:dpr},field:{value:wide?1:0}}),[dpr,wide]);
  useFrame(({clock})=>{
    // Update the mounted material, not the uniforms object provided at creation.
    material.current.uniforms.time.value=reduce?0:clock.elapsedTime;
  });
  return <points frustumCulled={false} renderOrder={-10}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[stars.points,3]}/>
      <bufferAttribute attach="attributes-flux" args={[stars.flux,4]}/>
    </bufferGeometry>
    <shaderMaterial ref={material} transparent depthWrite={false} blending={AdditiveBlending}
      vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms}/>
  </points>;
}
