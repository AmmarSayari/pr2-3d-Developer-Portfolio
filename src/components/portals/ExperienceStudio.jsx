/* eslint-disable react/no-unknown-property */
import {useFrame,useThree} from "@react-three/fiber";
import {finishPanels} from "./PanelFinish";
import {useLayoutEffect,useMemo} from "react";
import {SRGBColorSpace} from "three";
import {PerspectiveCamera,useTexture} from "@react-three/drei";
import {useReducedMotion} from "framer-motion";
import {useStudio} from "./Studio";
import Earthrise from "./Earthrise";
import Firmament from "./lunar/Firmament";

const placements=[
  // part, screen anchor in tenths, scale, own depth
  ["visor",.15,3.63,.63,1],
  ["blocks",-6.66,2.94,.58,.36],
  ["badge",-2.91,3.44,.65,.95],
  ["book",-6.54,-1.73,.75,1.46],
  ["conference",-1.72,-1.55,.52,.39],
  ["tools",2.97,-1.52,.87,.92],
  ["map",6.15,-1.62,.98,1.35],
  ["laptop",6.96,1.55,.77,.9],
  ["pencil",3.02,3.38,.43,.68],
];
export default function ExperienceStudio(){
  const {room,parts}=useStudio("/portals/experience-studio.glb?v=12");
  useLayoutEffect(()=>finishPanels(parts.cabin,true),[parts]);
  const aspect=useThree(s=>s.size.width/s.size.height);
  const plate=useTexture("/portals/experience.webp");
  plate.colorSpace=SRGBColorSpace;
  const framing=useMemo(()=>({value:1}),[]);
  const reduce=useReducedMotion();
  useFrame(({clock,camera,pointer},dt)=>{
    const follow=1-Math.exp(-dt*3.2);
    const t=reduce?0:clock.elapsedTime;
    camera.position.x+=((reduce?0:pointer.x*.31)-camera.position.x)*follow;
    camera.position.y+=((reduce?0:pointer.y*.155)-camera.position.y)*follow;
    framing.value=aspect;
    const width=aspect/1.778;
    parts.cabin.scale.set(width*1.019,1.012,1);
    placements.forEach(([name,x,y,s,z],i)=>{
      const obj=parts[name],phase=i*2.39;
      if(name==='pencil')obj.visible=width>.6;
      const amount=Math.min(1,Math.pow(width,.72));
      const perspective=1-z/16;
      obj.scale.setScalar(s*amount*perspective);
      obj.position.set((width*x*(width<.6?.84:1)+amount*.22*Math.sin(t*.12+phase))*perspective,
        ((width<.6 && y>0?3.33:y)+.18*Math.sin(.18*t+i))*perspective,z+.16*Math.sin(.14*t+i));
      obj.rotation.set(.08*Math.sin(.14*t+i),.12*Math.sin(.17*t+phase),.10*Math.cos(.19*t+phase));
    });
  });
  return <>
    <PerspectiveCamera makeDefault position={[0,0,16]} fov={34.71} near={.05} far={2000}/>
    <color attach="background" args={["#03060d"]}/>
    <hemisphereLight args={["#ffe6d0","#7c91bb",1.04]}/>
    <directionalLight position={[5,7,4]} intensity={1.6} color="#ffdfbd"/>
    <directionalLight position={[-3,1,-3]} intensity={2.7} color="#ffd399"/>
    <pointLight position={[-6,3,3]} intensity={24} color="#ffac62"/>
    <pointLight position={[7,3,3]} intensity={21} color="#ffd5b0"/>
    <primitive object={room} dispose={null}/>
    <Earthrise plate={plate} framing={framing}/>
    <Firmament reduce={reduce} wide/>
  </>;
}
