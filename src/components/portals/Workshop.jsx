/* eslint-disable react/no-unknown-property */
import { useEffect, useMemo } from "react";
import { PerspectiveCamera, useGLTF, useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { ShaderMaterial, SRGBColorSpace } from "three";
import GlassRig from "./projects/GlassRig";
import { modelUrl } from "./portalLayout";

// Project the room photograph from the reference camera. Unlike stretching
// floor UVs this keeps the specular reflections in perspective as we move.
const vertexShader = `
  varying vec3 positionInRoom;
  void main() {
    positionInRoom = (modelMatrix * vec4(position, 1.)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(positionInRoom, 1.);
  }`;
const fragmentShader = `
  uniform sampler2D plate;
  uniform float time;
  varying vec3 positionInRoom;
  void main() {
    vec2 ray = (positionInRoom.xy - vec2(0.,1.1)) / (16. - positionInRoom.z);
    vec2 uv = .5 + ray / vec2(1.365,.768);
    vec3 c = texture2D(plate, uv).rgb;
    float reflection = (1.-smoothstep(.05,.44,uv.y)) * sin(time*1.8 + uv.x*18.);
    gl_FragColor = vec4(c * (.98 + .14 * reflection), 1.);
    #include <colorspace_fragment>
  }`;

export default function Workshop() {
  const { scene } = useGLTF(modelUrl("projects"));
  const plate = useTexture("/portals/projects.webp");
  const { width, height } = useThree(state => state.size);
  const reduced = useReducedMotion();
  const { room, skin } = useMemo(() => {
    plate.colorSpace = SRGBColorSpace;
    const room = scene.clone(true);
    const skin = new ShaderMaterial({
      uniforms: { plate: { value: plate }, time: { value: 0 } },
      vertexShader, fragmentShader,
    });
    const loader = room.getObjectByName("Loader");
    loader.visible = false;
    for (const child of room.children) {
      if (child === loader) continue;
      child.traverse(node => {
        if (node.isMesh) {
          node.material = skin;
        }
      });
    }
    return { room, skin };
  }, [scene, plate]);
  useEffect(() => () => skin.dispose(), [skin]);
  useFrame(({clock, camera, pointer}) => {
    if (reduced) return;
    const time = clock.elapsedTime;
    skin.uniforms.time.value = time;
    camera.position.x += (.12 * pointer.x - camera.position.x) * .06;
    camera.position.y += (1.1 + .055 * pointer.y - camera.position.y) * .06;
  });
  const fov = 360 / Math.PI * Math.atan(Math.min(.384, .6825 * height / width));
  return <>
    <PerspectiveCamera makeDefault position={[0,1.1,16]} fov={fov} near={.05} far={120} />
    <ambientLight intensity={.5} />
    <directionalLight position={[4,8,4]} color="#ffdaba" intensity={1.8} />
    <pointLight position={[-7,3,3]} color="#7cebff" intensity={4} distance={5} />
    <primitive object={room} dispose={null} />
    <GlassRig />
  </>;
}
