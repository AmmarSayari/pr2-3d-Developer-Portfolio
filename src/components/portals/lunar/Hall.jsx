/* eslint-disable react/prop-types, react/no-unknown-property */
import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF, useTexture } from "@react-three/drei";
import { Color, Group, Matrix4, PerspectiveCamera, SRGBColorSpace, WebGLRenderTarget,
  CubeCamera, WebGLCubeRenderTarget, HalfFloatType, UnsignedByteType, LinearMipmapLinearFilter,
  AdditiveBlending, ShaderMaterial, Mesh, PlaneGeometry, RepeatWrapping } from "three";
import { finish } from "./finish";

import Firmament from "./Firmament";
import { positionSky } from "./sky.js";
import { Vector3 } from "three";

// The equirectangular Earth's axis is baked into the Blender sphere.
const pole=new Vector3(-.07922553,.82980686,.55239832).normalize();
// Raycast against the deformed pressure shell at master pixel (1645,262).
const mount=new Vector3(10.124178,2.603002,-4.023096);
const inward=new Vector3(-.2700364,-.94467467,.18619925).normalize();

function halo(x,y,z,width,height,tint){
  const flare=new Mesh(new PlaneGeometry(width,height),new ShaderMaterial({
    transparent:true,depthWrite:false,blending:AdditiveBlending,
    uniforms:{tint:{value:new Color(tint)}},
    vertexShader:`varying vec2 p;void main(){
      p=uv*2.-1.;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 p;uniform vec3 tint;void main(){
      float d=length(p);
      gl_FragColor=vec4(tint,max(0.,exp(-d*d*5.)*.22+exp(-d*7.)*.38-.002));
    }`
  }));
  flare.position.set(x,y,z);
  return flare;
}

function assemble(source,earth,clouds,hdr){
  const room=source.clone(true);
  const target=new WebGLRenderTarget(896,504);
  const studio=new WebGLCubeRenderTarget(256,{
    type:hdr?HalfFloatType:UnsignedByteType,generateMipmaps:true,minFilter:LinearMipmapLinearFilter,
  });
  const probe=new CubeCamera(.05,120,studio);
  probe.position.set(.65,.08,.18);
  const reflectedView=new Matrix4();
  const shared={time:{value:0},mirror:{value:target.texture},reflectedView:{value:reflectedView},
    roomScale:{value:room.scale}};
  const all=[];
  const floor=[];
  const fitting=new Group();
  const array=room.getObjectByName("Lunar_crystal");
  array.visible=false;
  earth.colorSpace=SRGBColorSpace;
  earth.wrapS=clouds.wrapS=RepeatWrapping;
  earth.needsUpdate=clouds.needsUpdate=true;
  for(const assembly of room.children){
    if(!assembly.name.startsWith("Lunar_")||assembly===array)continue;
    const part=assembly.name.slice(6);
    if(part==="oculus"||part==="shell"){
      assembly.scale.x=.91;
      assembly.position.x=.14;
    }
    if(part==="ridge"){
      // Put even the front row of scree behind the two beacon housings.
      assembly.scale.set(.97,1,.48);
      assembly.position.set(0,.055,-3.22);
    }
    if(part==="lamps"){
      for(const obj of [...assembly.children]){
        // Bring the two practical lamps inside the tapered pressure shell.
        if(obj.name.startsWith("Sconce"))obj.position.set(1.03,.07,2.25);
        if(obj.name.startsWith("Downlight")){
          fitting.add(obj);
          obj.position.copy(mount);
          obj.quaternion.setFromUnitVectors(new Vector3(0,-1,0),inward);
          // The room already supplies the surrounding material.
          if(obj.name.startsWith("Downlight_02"))obj.visible=false;
        }
      }
      assembly.add(fitting);
    }
    if(part==="deck"||part==="dais")floor.push(assembly);
    assembly.traverse(obj=>{
      if(!obj.isMesh)return;
      const map=obj.name==="EarthSurface"?earth:clouds;
      obj.material=finish(part,obj,shared,map);
      all.push(obj.material);
    });
  }
  const glows=[
    halo(5.45,9.6,-24.3,9,9,0x458fff),
    halo(-7.32,-2.04,-4.78,1.35,1.3,0xff9d4b),
    halo(9.74,-2.04,-4.78,1.35,1.3,0xff9d4b),
    halo(-8.43,-.58,-3.22,1.7,2.1,0xff9d4b),
    halo(mount.x-.055,mount.y-.04,mount.z+.11,2.1,1.18,0xff9846)
  ];
  room.add(...glows);
  const globe=room.getObjectByName("Lunar_planet");
  // Keep the entire sky outside the scaled room, including the atmospheric glow.
  const sky=new Group();
  sky.add(globe,glows[0]);
  const canopy=[room.getObjectByName("Lunar_oculus"),room.getObjectByName("Lunar_shell"),fitting];
  return {room,sky,target,shared,reflectedView,floor,globe,canopy,aura:glows[0],eye:new PerspectiveCamera(),
    light:glows[4],studio,probe,
    dispose(){studio.dispose();target.dispose();all.forEach(m=>m.dispose());
      glows.forEach(m=>{m.material.dispose();m.geometry.dispose()})}};
}

export default function Hall({Gates,...props}){
  const {scene:source}=useGLTF("/portals/lunar.glb?v=13");
  const [earth,clouds]=useTexture(["/portals/earth_atmos_2048.jpg","/portals/earth_clouds_1024.png"]);
  const hdr=useThree(s=>s.gl.capabilities.isWebGL2 && s.gl.extensions.has("EXT_color_buffer_float"));
  const setup=useMemo(()=>assemble(source,earth,clouds,hdr),[source,earth,clouds,hdr]);
  useEffect(()=>()=>setup.dispose(),[setup]);
  useFrame(({camera,scene,gl,size,clock,pointer})=>{
    const {room,eye,target,reflectedView,floor,shared}=setup;
    const aspect=size.width/size.height;
    const mobile=aspect<=1.14;
    const time=props.reduce?0:clock.elapsedTime;
    shared.time.value=time;
    // The taller two-row layout needs clearance for the flared glass heels.
    room.scale.set(Math.min(1.4,Math.max(.54,aspect/1.777)),mobile?1.74:1,1);
    camera.position.x+=((props.reduce?0:pointer.x*.14)-camera.position.x)*.055;
    camera.position.y+=((props.reduce?0:pointer.y*.06)-camera.position.y)*.055;
    camera.lookAt(0,0,0);
    const radius=positionSky(setup,camera,time,mobile,room.scale.x);
    for(const sphere of setup.globe.children) {
      sphere.scale.setScalar(radius);
      const spin=time*(Math.PI*2/204)*(sphere.name==="EarthClouds"?1.035:1);
      sphere.quaternion.setFromAxisAngle(pole,spin);
    }
    for(const top of setup.canopy)top.scale.y=(mobile?1.176:1)/room.scale.y;
    const lampScale=setup.canopy[0].scale.y;
    setup.light.position.y=(mount.y-.04)*lampScale;
    // Capture just the room, never the portals sampling this texture.
    if(setup.probeAspect!==aspect){
      setup.probeAspect=aspect;
      setup.probe.update(gl,room);
    }
    // A second, lower resolution camera renders the real scene across the mirror plane.
    eye.copy(camera);
    const plane=-2.44*room.scale.y;
    eye.position.y=2*plane-camera.position.y;
    eye.lookAt(0,2*plane,0);
    eye.updateMatrixWorld();
    reflectedView.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
    const last=gl.getRenderTarget();
    floor.forEach(o=>o.visible=false);
    try{
      gl.setRenderTarget(target);
      gl.render(scene,eye);
    }finally{
      gl.setRenderTarget(last);
      floor.forEach(o=>o.visible=true);
    }
  });
  return <>
    <color attach="background" args={["#020a13"]}/>
    <Firmament reduce={props.reduce}/>
    <primitive object={setup.sky} dispose={null}/>
    <primitive object={setup.room} dispose={null}/>
    <Gates scene={source} {...props} lunar studio={setup.studio.texture}/>
  </>;
}
