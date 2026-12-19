/* eslint-disable react/prop-types, react/no-unknown-property */
import { Suspense, lazy } from "react";
import { Canvas } from "@react-three/fiber";

const LunarChamber = lazy(() => import("./LunarChamber"));
const scenes = {
  experience: lazy(() => import("./ExperienceStudio")),
  // projects: lazy(() => import("./Workshop")),
  projects: lazy(() => import("./WorkshopStudio")),
  // contact: lazy(() => import("./Polar")),
  contact: lazy(() => import("./Observatory")),
  // education: lazy(() => import("./Campus")),
  education: lazy(() => import("./Courtyard")),
};
export default function Worlds({active,hover,reduce,ready}){
  const Scene=scenes[active];
  return <Canvas shadows={active==="education"} key={active} camera={{position:[0,0,16],near:.05,far:2000,fov:32.775}}
    gl={{alpha:true,antialias:true}} dpr={[1,active==="education" || active==="experience"?2:1.5]} eventSource={document.getElementById("root")} eventPrefix="client">
    <Suspense fallback={null}>
      {Scene?<Scene/>:<LunarChamber {...{active,hover,reduce,ready}}/>}
    </Suspense>
  </Canvas>;
}
