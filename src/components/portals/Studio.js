import {useGLTF} from "@react-three/drei";
import {useEffect, useMemo} from "react";
import {useThree} from "@react-three/fiber";
import {PMREMGenerator} from "three";
import {RoomEnvironment} from "three/examples/jsm/environments/RoomEnvironment.js";

// A scene owns its materials; the GLTF cache owns geometry and source textures.
export function useStudio(url) {
  const {scene}=useGLTF(url);
  const gl=useThree(state=>state.gl);
  const studio=useMemo(()=>{
    const room=scene.clone(true);
    const parts={}, materials=new Set();
    for(const group of room.children){
      parts[group.name.replace(/^Studio_/,"")]=group;
      group.traverse(mesh=>{
        if(!mesh.isMesh)return;
        mesh.material=mesh.material.clone();
        mesh.material.envMapIntensity=.25;
        materials.add(mesh.material);
      });
    }
    return {room,parts,materials};
  },[scene]);
  useEffect(()=>{
    const pmrem=new PMREMGenerator(gl);
    const env=new RoomEnvironment();
    const map=pmrem.fromScene(env,.032);
    env.dispose();
    pmrem.dispose();
    for(const m of studio.materials){
      m.envMap=map.texture;
      m.envMapIntensity=.25;
      m.needsUpdate=true;
    }
    return ()=>{
      map.dispose();
      for(const mat of studio.materials)mat.dispose();
    };
  },[studio,gl]);
  return studio;
}
