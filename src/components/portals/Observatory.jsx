/* eslint-disable react/no-unknown-property */
import {useMemo,useLayoutEffect} from "react";
import {useFrame,useThree} from "@react-three/fiber";
import {useReducedMotion} from "framer-motion";
import {iceMirror} from "./IceMirror";
import {AdditiveBlending,BackSide,ShaderMaterial} from "three";
import {usePortfolioLocaleV1} from "../../i18n/PortfolioLocaleProviderV1";
import {useStudio} from "./Studio";
import Aurora from "./Aurora";
import Firmament from "./lunar/Firmament";

const lights=`
uniform float signX;
float grain(vec2 q){
  vec3 a=fract(q.xyx*vec3(.1071,.0913,.1139));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float noise2(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),mix(grain(i+vec2(0,1)),grain(i+1.),f.x),f.y);
}
vec2 project(vec3 ray){
  return .5+vec2(signX,1.)*ray.xy/(max(.001,-ray.z)*vec2(1.365,.768));
}
vec3 skyAt(vec2 p){
  float haze=exp(-abs(p.y-.468)*14.);
  float cloud=noise2(p*vec2(13.,11.))*.56+noise2(p*38.)*.29+noise2(p*98.)*.15;
  vec3 c=mix(vec3(.0005,.0019,.006),vec3(.014,.054,.145),haze);
  c+=vec3(.019,.007,.041)*smoothstep(.43,.85,p.x)*(.25+cloud);
  c+=vec3(.008,.016,.019)*smoothstep(.32,.81,cloud);
  return c;
}
`;

export default function Observatory(){
  const {room,materials,parts}=useStudio("/portals/contact-studio.glb?v=13");
  const {isArabic}=usePortfolioLocaleV1();
  const reduce=useReducedMotion();
  const {width,height}=useThree(s=>s.size);
  const camera=useThree(s=>s.camera);
  const sign=isArabic?-1:1;
  const uniforms=useMemo(()=>({signX:{value:1}}),[]);
  const ice=useMemo(iceMirror,[]);
  const sky=useMemo(()=>new ShaderMaterial({uniforms,side:BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      }`,
    fragmentShader:lights+`
      varying vec3 ray;
      void main(){
        gl_FragColor=vec4(skyAt(project(ray)),1.);
        #include <colorspace_fragment>
      }`}),[uniforms]);
  useLayoutEffect(()=>{
    const compact=width<=780 && width<height;
    const full=Math.max(width,height*1.777*(compact?1.27:1));
    const tall=full/1.777;
    const offset=Math.min(full-width,.866*full-width*(compact?.61:.78));
    camera.far=2000;
    camera.fov=360/Math.PI*Math.atan(.384);
    camera.position.set(0,3,16);
    camera.setViewOffset(full,tall,sign>0?offset:full-width-offset,(tall-height)*(compact?.97:.5),width,height);
    uniforms.signX.value=sign;
    ice.material.uniforms.signX.value=sign;
    room.scale.x=sign;
  },[width,height,sign,room,camera,uniforms,ice]);
  useLayoutEffect(()=>{
    const cliff=new Set();
    parts.cliff.traverse(m=>{if(m.isMesh)cliff.add(m.material);});
    for(const mat of materials){
      if(/IceSurface/.test(mat.name)){
        mat.envMapIntensity=.04;
        mat.roughness=.43;
      }
      if(!cliff.has(mat)&&!/Glacial|Firn|Gneiss|Slate|Wind|crust|basalt|Feldspar|Anthracite|Blue ice/.test(mat.name))continue;
      mat.needsUpdate=true;
      mat.onBeforeCompile=shader=>{
        shader.uniforms.carved={value:cliff.has(mat)};
        shader.fragmentShader="uniform bool carved;\n"+lights+shader.fragmentShader.replace("#include <opaque_fragment>",`
          vec3 q=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
          vec2 rock=vec2(q.x+q.y*.11,q.z-q.y*.72);
          float erosion=noise2(rock*4.3)*.58+noise2(rock*13.)*.27+noise2(rock*39.)*.15;
          float strata=noise2(rock*vec2(1.4,21.)+erosion*2.6);
          float dust=grain(floor(rock*88.));
          outgoingLight*=.42+.53*erosion+.43*strata+.26*dust;
          outgoingLight+=vec3(.024,.048,.086)*smoothstep(.53,.83,erosion)*max(.0,normal.y);
          // Snow catches on shelves and leaves steep faces bare. Use world
          // normals so the mirrored camera sees the same snow line.
          vec3 slope=normalize(normal*mat3(viewMatrix));
          float shelf=slope.y+(erosion-.5)*.56+(strata-.5)*.21;
          float cover=smoothstep(.46,.79,shelf);
          if(carved){
            // This assembly already separates rock and snow in Blender.
            outgoingLight*=.68+.28*erosion;
            outgoingLight+=vec3(.016,.036,.069)*cover*(.43+erosion);
          }else{
            outgoingLight*=mix(vec3(.13,.17,.23),vec3(.74,.84,.96),cover);
            outgoingLight+=vec3(.034,.079,.124)*cover*(.45+erosion);
          }
          #include <opaque_fragment>
        `);
      };
    }
    return ()=>{sky.dispose();ice.geometry.dispose();ice.getRenderTarget().dispose();ice.material.dispose();};
  },[materials,parts,ice,sky]);
  useFrame(({pointer},dt)=>{

    const follow=reduce?1:1-Math.exp(-dt*3);
    camera.position.x+=((reduce?0:pointer.x*.91)-camera.position.x)*follow;
    camera.position.y+=(3+(reduce?0:pointer.y*.42)-camera.position.y)*follow;
  });
  return <>
    <mesh renderOrder={-100} material={sky}><sphereGeometry args={[170,44,24]}/></mesh>
    <Firmament reduce={reduce} wide/>
    <Aurora sign={sign} reduce={reduce}/>
    <hemisphereLight args={["#94baff","#221940",.36]}/>
    <directionalLight position={[-12*sign,15,8]} intensity={1.05} color="#a4c5ff"/>
    <directionalLight position={[8*sign,9,-12]} intensity={2.7} color="#beb2ff"/>
    <pointLight position={[18*sign,6,-19]} intensity={3} distance={4} color="#ff9f50"/>
    <mesh position={[18*sign,5.87,-18.54]} renderOrder={2}>
      <planeGeometry args={[5.45,1.64]}/>
      <shaderMaterial depthWrite={false} transparent blending={AdditiveBlending}
        vertexShader={`varying vec2 coord;
          void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying vec2 coord;
          void main(){
            vec2 d=(coord-.5);
            vec2 cell=vec2(fract(d.x*8.38+.5)-.5,d.y*2.52);
            float sparkle=exp(-length(cell)*7.)*(1.-smoothstep(.25,.287,abs(d.x)));
            float warm=1.3*sparkle+.38*exp(-dot(d,d*vec2(16.,39.)));
            gl_FragColor=vec4(1.,.42,.095,warm);
          }`}/>
    </mesh>
    <primitive object={ice}/>
    <primitive object={room} dispose={null}/>
  </>;
}
