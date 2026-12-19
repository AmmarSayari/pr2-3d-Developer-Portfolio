/* eslint-disable react/no-unknown-property */
import {PerspectiveCamera} from "@react-three/drei";
import {useFrame,useThree} from "@react-three/fiber";
import {useReducedMotion} from "framer-motion";
import {deckMirror} from "./DeckMirror";
import {useLayoutEffect,useMemo,useRef} from "react";
import {useStudio} from "./Studio";
import {finishPanels} from "./PanelFinish";
import GlassRig from "./projects/GlassRig";

export default function WorkshopStudio(){
  const {parts,room}=useStudio("/portals/projects-studio.glb?v=12");
  const aspect=useThree(s=>s.size.width/s.size.height);
  const widthFactor=Math.min(1.65,Math.max(.68,aspect/1.778));
  const widthUniform=useRef({value:widthFactor});
  const gloss=useMemo(deckMirror,[]);
  useLayoutEffect(()=>()=>{gloss.geometry.dispose();gloss.dispose();},[gloss]);
  const still=useReducedMotion();
  useLayoutEffect(()=>{
    for(const piece of [parts.bay,parts.struts,parts.aperture])finishPanels(piece,false);
    parts.jaws.visible=parts.actuator.visible=false;
    parts.moon.scale.setScalar(.76);
    parts.moon.position.set(3.52,.77,-4.3);
    parts.bay.position.x=-1.8;
    parts.lights.position.y=.44;
    parts.aperture.position.x=-.6;
    parts.deck.traverse(m=>{
      if(!m.isMesh)return;
      m.material.onBeforeCompile=shader=>{
        shader.uniforms.roomWidth=widthUniform.current;
        shader.fragmentShader="uniform float roomWidth;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
          vec3 q=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
          vec2 p=q.xz;
          float grain=fract(sin(dot(floor(p*vec2(130.,500.)),vec2(23.8,71.4)))*4537.);
          float grooves=sin(81.*p.y+2.*sin(4.*p.x)+grain)*.05;
          outgoingLight*=.55+grain*.31+grooves;
          float contact=length((p-vec2(12.*roomWidth,-4.))*vec2(1.,.84));
          outgoingLight*=.42+.58*smoothstep(.53,1.85,contact);
          float u=p.x/max(1.,16.-p.y)+.017*(grain-.5);
          float v=exp(-.084*abs(p.y-11.5));
          outgoingLight+=v*(vec3(.04,.47,.46)*exp(-pow(abs(u+.24)*12.,2.))
                          +vec3(.33,.055,.49)*exp(-pow(abs(u-.24)*13.,2.))
                          +vec3(.44,.22,.09)*exp(-pow(abs(abs(u)-.54)*31.,2.)))*(.46+.34*grain);
          #include <opaque_fragment>`);
      };
    });
  },[parts]);
  useFrame(({camera,pointer})=>{
    camera.position.x+=((still?0:pointer.x*.46)-camera.position.x)*.055;
    camera.position.y+=(1.1+(still?0:pointer.y*.18)-camera.position.y)*.055;
    widthUniform.current.value=widthFactor;
    room.scale.x=widthFactor;
  });
  return <>
    <fog attach="fog" args={["#11151d",18,86]}/>
    <color attach="background" args={["#0f131a"]}/>
    <PerspectiveCamera makeDefault position={[0,1.1,16]} fov={42} near={.1} far={90}/>
    <hemisphereLight args={["#c6dafa","#534739",.46]}/>
    <directionalLight position={[-8,9,4]} intensity={1.85}/>
    <pointLight position={[0,8,-4]} color="#e3ecff" intensity={65} distance={21}/>
    <pointLight position={[11,3,-1]} color="#ffd2a2" intensity={8} distance={9}/>
    <pointLight position={[-12,3,-2]} color="#ff9442" intensity={10} distance={8}/>
    <primitive object={room} dispose={null}/>
    <primitive object={gloss}/>
    <GlassRig/>
  </>;
}
