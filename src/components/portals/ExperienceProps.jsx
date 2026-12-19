/* eslint-disable react/no-unknown-property -- Three.js scene attributes */
import { useRef } from "react";
import { modelUrl } from "./portalLayout";
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";

// Locations in normalized screen coordinates, then depth, size, pose.
const clues = [
  ["Blocks", .13, .19, -.4, .76, -.12, .45, -.31],
  ["Badge", .32, .15, .4, .76, -.07, .42, .47],
  ["Headset", .50, .15, .1, .81, -.12, .73, -.17],
  ["Pencil", .66, .16, -.7, .76, .2, -.2, -.52],
  ["Files", .88, .22, .6, .96, -.09, -.56, .36],
  ["Tool", .07, .42, .7, .95, .1, .16, .38],
  ["Laptop", .916, .39, .3, .91, .26, -.92, .19],
  ["Workbook", .095, .59, .4, 1.04, .8, .76, -.37],
  ["Speaker", .38, .67, -.2, .88, .53, -.12, .14],
  ["Cable", .68, .67, -.6, .86, .15, -.43, .12],
  ["Map", .88, .62, .1, 1.15, .7, -.76, .48],
];

const phone=[[.1,.16],[.28,.14],[.49,.15],[.68,.17],[.87,.16],
             [.1,.68],[.88,.68],[.26,.68],[.45,.69],[.60,.68],[.74,.66]];

export default function ExperienceProps() {
  const { nodes } = useGLTF(modelUrl("props"));
  const { width, height } = useThree(state => state.size);
  const objects = useRef();
  const reduced = useReducedMotion();
  const ratio = width / height;
  const scale = Math.min(1, ratio * .7);

  useFrame(({ clock }) => {
    if (!objects.current) return;
    objects.current.children.forEach((item, i) => {
      const [,x,y,z,s,rx,ry,rz] = clues[i];
      const t = (reduced ? 0 : clock.elapsedTime * (.13 + .012 * (i % 5))) + i * 2.4;
      const drift = .015 * Math.sin(t);
      const lift = .022 * Math.sin(t * .86 + .4);
      // Keep the whole object in front of the sloping metal window frame.
      const depth = 3.1 + z + .34 * Math.cos(.71 * t);
      const h = 9.41 * (1 - depth / 16);
      const margin = Math.min(.17,.096/ratio*scale);
      const compact=ratio<.85;
      const [cx,cy]=compact?phone[i]:[x,y];
      const px = Math.min(1-margin, Math.max(margin, cx + drift));
      item.position.set((px - .5) * h * ratio, (.5 - cy + lift) * h, depth);
      item.rotation.set(rx + .105 * Math.sin(.61*t), ry + .19 * Math.cos(t), rz + .13 * Math.sin(.8*t));
      item.scale.setScalar(s * scale * h / 9.41);
    });
  });
  return <>
    <hemisphereLight args={["#ffe6cd", "#8f9bc1", .95]} />
    <directionalLight color="#ffd3af" intensity={.57} position={[-3, 0, 4]} />
    <directionalLight color="#ffdaad" intensity={1.64} position={[5, 4, 5]} />
    <directionalLight color="#a5cfff" intensity={2.6} position={[-3, 2, -4]} />
    <directionalLight color="#ffb568" intensity={2.75} position={[5, -2, -3]} />
    <group ref={objects} dispose={null}>
      {clues.map(([name]) =>
        <group key={name}>
          {[nodes[name], nodes[name+"LCD"], nodes[name+"Print"]].filter(Boolean).map(part =>
            <mesh key={part.name} geometry={part.geometry} material={part.material} />
          )}
        </group>
      )}
    </group>
  </>;
}
