/* eslint-disable react/no-unknown-property */
import {useLayoutEffect,useMemo,useRef} from "react";
import {useFrame,useThree} from "@react-three/fiber";
import {useReducedMotion} from "framer-motion";
import {finishCampus} from "./CampusProjection";
import {Group, InstancedMesh, Matrix4, Object3D} from "three";
import {useStudio} from "./Studio";
import CampusSky from "./CampusSky";

function landscape(parts){
  const garden=new Group(),dummy=new Object3D();
  const copies={palm:[],tree:[],shrub:[],shrubs:[],planter:[],bench:[],library:[],faculty:[],terrace:[]};
  function place(name,x,y,h,scale=1,turn=0,mirror=1){
    dummy.position.set(x,h,-y);
    dummy.rotation.y=turn;
    dummy.scale.set(scale*mirror,scale,scale);
    dummy.updateMatrix();
    copies[name].push(dummy.matrix.clone());
  }
  for(const sign of [-1,1]){
    place("tree",sign*8.72,-7.8,-.95,1.57,sign*.53);
    place("faculty",0,sign>0?2:0,0,1,0,-sign);
    place("terrace",0,0,0,1,0,-sign);
    for(let i=0;i<4;i++)place("library",0,i*17,1,1,0,-sign);
    for(let i=0;i<8;i++){
      const y=14+i*8.95;
      place("planter",sign*4.25,y,1);
      place("palm",sign*4.25,y,1.18,.84+.095*Math.cos(i*17+sign*1.32),i*3.75+sign*.86);
      place("tree",sign*6.42,y+3.74,1,1.19+.12*Math.sin(i*3.5+sign),i*4.7+sign);
      place("shrub",sign*4.25,y,1.16,1.15,i%2*Math.PI);
    }
    place("shrubs",sign*.82,12.9,1.36,.82,Math.PI/2);
    place("bench",sign*4.24,18.5,1,.9,sign*1.57);
    for(const y of [-8.5,-2,5,9.2])
      place("tree",sign*5.29,y,y<1?-.48:.31,1.19+.12*Math.sin(y+sign*1.4),sign*y);
    // Keep even the outermost leaves inside each bed, clear of the stair landing.
    for(const [i,y] of [-12.5,-10.1,-7.7,-5.3,-2.9,-.5,3.9,6.2,8.5].entries()){
      place("shrub",sign*4.85,y,y<1?-.4:.46,1.23,(i%2)*Math.PI+.055*Math.cos(i+4.35));
      place("shrubs",sign*3.82,y,y<1?-.43:.42,1.07,i%2*Math.PI);
    }
  }
  for(const [key,transforms] of Object.entries(copies)){
    if(!parts[key])continue;
    parts[key].updateMatrixWorld(true);
    parts[key].traverse(m=>{
      if(!m.isMesh)return;
      // Negative instance scales break normal orientation. Mirror buildings
      // with ordinary object transforms; batch the repeated foliage.
      if(["faculty","terrace","library"].includes(key)){
        for(const matrix of transforms){
          const c=m.clone();
          c.matrixAutoUpdate=false;
          c.matrix.multiplyMatrices(matrix,m.matrixWorld);
          garden.add(c);
        }
      }else{
        const instances=new InstancedMesh(m.geometry,m.material,transforms.length);
        transforms.forEach((mat,i)=>instances.setMatrixAt(i,new Matrix4().multiplyMatrices(mat,m.matrixWorld)));
        garden.add(instances);
      }
    });
  }
  if(parts.border)garden.add(parts.border.clone());
  const skyline=parts.horizon.clone();
  skyline.scale.set(.8,.72,1);
  garden.add(parts.plaza.clone(),skyline,parts.fountain.clone());

  return garden;
}

export default function Courtyard(){
  const {parts,materials}=useStudio("/portals/education-studio.glb?v=13");
  const garden=useMemo(()=>landscape(parts),[parts]);
  const still=useReducedMotion();
  const camera=useThree(s=>s.camera);
  const size=useThree(s=>s.size);
  const seconds=useRef({value:0});
  const sun=useRef();
  useLayoutEffect(()=>{
    for(const m of materials)finishCampus(m,seconds.current);
    garden.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});
    sun.current.shadow.needsUpdate=true;
  },[garden,materials]);
  useLayoutEffect(()=>{
    const {width:w,height:h}=size;
    // Crop, don't stretch the faculty and fountain on narrow devices.
    const fullW=Math.max(w,h*16/9)*1.046,fullH=fullW*9/16;
    const left=Math.min(fullW-w-fullW*.018,fullW*.765-w*(w<850?.54:.74));
    camera.fov=43;
    camera.position.set(0,6.42,17.55);
    camera.setViewOffset(fullW,fullH,left-.265*fullW,(fullH-h)*.55,w,h);

  },[camera,size]);
  useLayoutEffect(()=>()=>garden.traverse(m=>{if(m.isInstancedMesh)m.dispose()}),[garden]);
  useFrame(({clock,camera,pointer},dt)=>{
    const follow=1-Math.exp(-dt*3.2);
    seconds.current.value=still?0:clock.elapsedTime;
    const t=seconds.current.value*(Math.PI*2/62);
    const arc=1-Math.cos(t);
    const x=Math.sin(t)*.72;
    camera.position.x+=(x+(still?0:.61*pointer.x)-camera.position.x)*follow;
    camera.position.y+=(6.42+arc*.69+(still?0:pointer.y*.36)-camera.position.y)*follow;
    camera.position.z=17.55-arc*1.78;
    camera.lookAt(-.72*x,1,-25+arc*.5);
  });
  return <>
    <CampusSky/>
    <fogExp2 attach="fog" args={["#ccc4ba",.0064]}/>
    <hemisphereLight args={["#b8d4ff","#e1b492",.81]}/>
    <directionalLight ref={sun} color="#ffcf8e" intensity={5.45} position={[33,33,-89]} castShadow
      shadow-autoUpdate={false} shadow-normalBias={.012} shadow-bias={-.00016}
      shadow-mapSize-width={3072} shadow-mapSize-height={3072}
      shadow-camera-left={-19} shadow-camera-right={35} shadow-camera-top={19}
      shadow-camera-bottom={-35} shadow-camera-near={.1} shadow-camera-far={122}/>
    <primitive object={garden} dispose={null}/>
  </>;
}
