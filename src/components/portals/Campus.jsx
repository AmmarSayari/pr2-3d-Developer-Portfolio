/* eslint-disable react/no-unknown-property */
import { useEffect, useMemo } from "react";
import { modelUrl } from "./portalLayout";
import { useGLTF, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { DoubleSide, ShaderMaterial, SRGBColorSpace } from "three";
import { usePortfolioLocaleV1 } from "../../i18n/PortfolioLocaleProviderV1";

// K01's architectural perspective, shared with tools/glass/campus.py.
// Project in local coordinates: moving the viewer reveals real depth while
// the baked tree shadows and window reflections stay locked to the model.
const vertexShader = `
  varying vec3 local;
  void main() {
    local = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }`;

const fragmentShader = `
  varying vec3 local;
  uniform sampler2D plate;
  uniform float seconds;
  void main() {
    vec2 px = vec2(1296.,349.) + vec2(local.x,7.-local.y) * (1000. / -local.z);
    vec2 toJet = px - vec2(1279.,618.);
    float radius = length(toJet * vec2(1.,4.5));
    float ripples = (1. - smoothstep(52.,96.,radius)) * sin(radius*.6 - seconds*4.);
    float spray = (1.-smoothstep(1.,11.,abs(toJet.x))) *
      smoothstep(-48.,-33.,toJet.y) * (1.-smoothstep(-7.,3.,toJet.y));
    px.y += .7 * ripples + spray * (1.45 * sin(seconds * 4.) + sin(seconds * 9. + px.y));
    vec2 uv = vec2(px.x/1672.,1.-px.y/941.);
    gl_FragColor = texture2D(plate,uv);
    #include <colorspace_fragment>
  }`;

export default function Campus() {
  const { scene } = useGLTF(modelUrl("education"));
  const plate = useTexture("/portals/education.webp");
  const { isArabic } = usePortfolioLocaleV1();
  const mirror = isArabic ? -1 : 1;
  const reduced = useReducedMotion();
  const material = useMemo(() => {
    if (plate.colorSpace !== SRGBColorSpace) {
      plate.colorSpace = SRGBColorSpace;
      plate.needsUpdate = true;
    }
    return new ShaderMaterial({
      vertexShader, fragmentShader, side: DoubleSide, toneMapped: false,
      uniforms: { plate: { value: plate }, seconds: { value: 0 } },
    });
  }, [plate]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ camera, clock, size }) => {
    const time = reduced ? 0 : clock.elapsedTime;
    material.uniforms.seconds.value = time;
    const t = time * Math.PI * 2 / 48;
    const rise = 1 - Math.cos(t);
    const aspect = size.width / size.height;
    // Crop toward the fountain in portrait, retaining bleed for the loop.
    const width = Math.min(1672, 941 * aspect) * (.986 - .036 * rise);
    const height = width / aspect;
    const centerX = 836 + Math.min(440, Math.max(0, 836 - 470.5 * aspect));
    camera.aspect = aspect;
    camera.fov = 2 * Math.atan(height / 2000) * 180 / Math.PI;
    camera.updateProjectionMatrix();
    // The camera looks down negative Z: the principal-point shift is subtracted.
    camera.projectionMatrix.elements[8] = mirror * 2 * (centerX - 1296) / width;
    camera.projectionMatrix.elements[9] = 2 * (349 - 470.5) / height;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.position.set(mirror * .05 * Math.sin(t), 7 + .035 * rise, -.042 * rise);
    camera.rotation.set(0, 0, 0);
  });

  return (
    <group scale={[mirror, 1, 1]}>
      {scene.children.filter(part => part.isMesh).map(part => (
        <mesh key={part.name} name={part.name} geometry={part.geometry} material={material} />
      ))}
    </group>
  );
}
