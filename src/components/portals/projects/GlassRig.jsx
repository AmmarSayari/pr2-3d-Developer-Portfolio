import { useEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import {
  Color, DirectionalLight, Group, HemisphereLight, MathUtils, OrthographicCamera,
  PMREMGenerator, Scene, ShaderMaterial, DoubleSide, Vector2,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { modelUrl } from "../portalLayout";
import { clampCue, motorCue } from "../sound";
import { workshopLens } from "./WorkshopLens";

// Local sample coordinates are independent of document scroll or camera position.
const vertexShader = `
  varying vec3 p,n;
  void main() {
    p = position;
    n = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }`;
const fragmentShader = `
  varying vec3 p,n;
  uniform vec3 tint;
  uniform sampler2D workshop;
  uniform vec2 screen;
  uniform float clock, picked, power;
  uniform int layer;
  void main(){
    vec2 v = p.xy / vec2(4.,2.25);
    vec3 N = normalize(n);
    vec2 uv=gl_FragCoord.xy/screen;
    vec3 room=texture2D(workshop,clamp(uv+N.xy*.04,.001,.999)).rgb;
    float d = v.x - v.y*.44 + .12*sin(clock*.55);
    float glint = pow(abs(sin(3.54*d+.04)),52.);
    float strip = pow(abs(sin(3.54*d+.04)),128.);
    float lit = .5+.5*cos(v.x*10.+v.y*7.+clock*.45);
    vec3 col;
    if(layer==0) {
      float edge = max(abs(v.x),abs(v.y));
      float reflection = smoothstep(.42,.99,v.y)*(.4+.6*glint);
      float contact = smoothstep(.68,.86,abs(v.x))*smoothstep(.23,.4,abs(v.y));
      col=vec3(.003,.006,.009)+tint*(.009+.035*pow(edge,5.)+.065*reflection);
      col+=vec3(.024)*reflection+vec3(.004)*glint+min(room,vec3(.17))*.15;
      col*=1.-.92*contact*picked;
    } else if(layer==1) {
      float facet = abs(dot(N,normalize(vec3(-1.,.9,.43))));
      float light = (.11+.83*lit+.92*glint)*(.08+1.25*facet);
      col=tint*light+vec3(.018+.28*glint+.85*strip)*facet;
      float ray=pow(.5+.5*sin(8.5*v.x+3.8*v.y+N.z*4.+clock*.22),7.);
      col*=.46+.29*cos(41.*p.z)+.22*facet;
      col+=mix(tint,vec3(1.),.32)*ray*facet*1.4;
      col+=room*(.22+1.8*facet);
    } else {
      col=mix(tint,vec3(1.),.35+.65*glint)*(.65+lit);
    }
    gl_FragColor = vec4(col*power,1.);
    #include <colorspace_fragment>
  }`;

function newSample(source,rig) {
  const object = source.clone();
  const uniforms = { clock:{value:0}, picked:{value:0}, power:{value:1}, tint:{value:new Color()} };
  object.traverse(o => {
    if (!o.isMesh) return;
    // Apply Blender's joined-mesh origin so the shader sees centred positions.
    o.updateWorldMatrix(true,false);
    o.geometry = o.geometry.clone().applyMatrix4(o.matrixWorld);
    const layer = ["Tint","Optical","Rim"].indexOf(o.material.name);
    o.material = new ShaderMaterial({
      uniforms:{ ...uniforms, layer:{value:layer},workshop:{value:rig.lens.texture},screen:{value:rig.size} }, vertexShader, fragmentShader, side:DoubleSide,
    });
  });
  object.traverse(o => {
    o.position.setScalar(0);
    o.quaternion.identity();
  });
  return {object,uniforms};
}

export default function GlassRig() {
  const { nodes } = useGLTF(modelUrl("project-grip"));
  const {nodes:studio}=useGLTF("/portals/projects-studio.glb?v=10");
  const gl = useThree(s=>s.gl);
  const reduced = useReducedMotion();
  const rig = useMemo(() => {
    const stage = new Scene(), camera = new OrthographicCamera(-1,1,1,-1,.1,10000);
    camera.position.z = 4000;
    const hand = new Group(), left = studio.Studio_jaws.clone(), right = left.clone();
    right.scale.x=-1;
    const arm=studio.Studio_actuator.clone();
    arm.position.z=-.52;
    hand.add(left,right,arm);
    const key = new DirectionalLight(0xffead4,2.35), rim = new DirectionalLight(0x9cddff,3.2);
    key.position.set(-3,6,4);
    rim.position.set(4,1,-2);
    stage.add(hand,key,rim,new HemisphereLight(0xd4eaff,0xffdec1,.64));
    return {stage,camera,hand,left,right,arm,samples:[],lens:workshopLens(),size:gl.getDrawingBufferSize(new Vector2())};
  },[studio,gl]);

  useEffect(()=>{
    const pmrem = new PMREMGenerator(gl);
    const env = new RoomEnvironment();
    const map = pmrem.fromScene(env,.035);
    rig.stage.environment = map.texture;
    pmrem.dispose();
    env.dispose();
    return ()=>{
      document.querySelector(".gem-workshop")?.removeAttribute("data-rig");
      map.dispose();
      rig.lens.dispose();
      rig.samples.forEach(({object})=>{
        rig.stage.remove(object);
        object.traverse(o=>{
          if(o.isMesh) {o.geometry.dispose();o.material.dispose();}
        });
      });
      rig.samples.length=0;
    };
  },[rig,gl]);

  // Orthographic foreground pass in CSS pixels. WebGL depth handles the
  // four contact pads in front of the glass and the support shaft behind it.
  useFrame(({scene,camera,size,clock})=>{
    rig.lens.draw(gl,scene,camera,size);
    gl.getDrawingBufferSize(rig.size);
    const section = document.querySelector(".gem-workshop");
    if (!section) return;
    const {stage,camera:ortho,hand,left,right,arm,samples} = rig;
    Object.assign(ortho,{left:0,right:size.width,top:size.height,bottom:0});
    ortho.updateProjectionMatrix();
    const lift = section.querySelector(".gem-lift");
    const p=lift?.getAnimations()[0]?.effect.getComputedTiming().progress??0;
    if(lift!==rig.lift){
      rig.lift=lift;
      rig.returning=lift?.parentElement.dataset.phase==="return";
      rig.clicked=false;
      if(lift&&!reduced)motorCue(rig.returning);
    }
    if(lift&&!reduced&&!rig.clicked&&(rig.returning?p<.3:p>=.31)){
      rig.clicked=true;
      clampCue();
    }
    const reading = section.querySelector(".gem-frame");
    const time = reduced ? 0 : clock.elapsedTime;
    hand.visible = false;
    samples.forEach(s=>{s.object.visible=false;});
    if (reading) {
      // Stay at the inspection position behind the expanded details, without
      // competing with project media or leaving other capsules visible.
      hand.visible = true;
      hand.position.set(size.width/2,size.height/2,1500);
      hand.rotation.set(.035,0,0);
      hand.scale.setScalar(size.width*.62/8);
      left.position.x=right.position.x=0;
      arm.position.x=0;
    } else section.querySelectorAll(".gem-tile,.gem-lift").forEach((el,i)=>{
      if (el.dataset.picked==="true") return;
      const rect=el.getBoundingClientRect();
      if (rect.bottom<0 || rect.top>size.height || !rect.width) return;
      if (!samples[i]) {
        samples[i] = newSample(nodes.Crystal,rig);
        stage.add(samples[i].object);
      }
      const {object,uniforms} = samples[i];
      const moving = lift===el;
      const focused = el.matches(":hover,:focus-visible");
      object.visible = true;
      object.position.set(rect.left+rect.width/2,size.height-rect.top-rect.height/2,moving?1500:0);
      object.scale.setScalar(rect.width/8);
      object.rotation.set(.035, reduced ? 0 : Math.sin(time*.6+i)*.044,0);
      uniforms.tint.value.set((moving?el.closest(".gem-layer"):el).style.getPropertyValue("--gem"));
      const recession=lift&&!moving?MathUtils.smoothstep(p,.22,.67):0;
      uniforms.power.value = recession ? 1-.68*recession : focused ? 1.18 : 1;
      uniforms.clock.value = time+i;
      uniforms.picked.value=0;
      if (!moving) {
        // Keep the other blocks in the room, outside the inspection area.
        if(recession){
          const scale=1-.36*recession;
          const dx=(size.width*.02-.36*object.position.x)*recession;
          const dy=(size.height*.18-.36*object.position.y)*recession;
          object.scale.multiplyScalar(scale);
          object.position.x+=dx;
          object.position.y+=dy;

          el.style.setProperty("--recede",`translate(${dx}px,${-dy}px) scale(${scale})`);
        }else if(el.style.getPropertyValue("--recede")){
          el.style.removeProperty("--recede");

        }
        return;
      }
      const reach = 1-MathUtils.smoothstep(p,0,.22);
      const lock = MathUtils.smoothstep(p,.21,.34);
      uniforms.picked.value=lock;
      object.rotation.y=.13*Math.sin(MathUtils.smoothstep(p,.34,.89)*Math.PI);
      hand.visible=true;
      hand.position.copy(object.position);
      // Align the open jaw gap before descending over the two vertical faces.
      hand.position.x+=reach*size.width*.84;
      hand.position.y+=reach*(rect.height)*.82;
      hand.quaternion.copy(object.quaternion);
      hand.scale.copy(object.scale);
      left.position.x=-.91*(1-lock);
      right.position.x=-left.position.x;
      arm.position.x=right.position.x;
    });
    const auto=gl.autoClear;
    gl.autoClear=false;
    gl.clearDepth();
    gl.render(stage,ortho);
    gl.autoClear=auto;
    if (!section.dataset.rig) section.dataset.rig="ready";
  },1);
  return null;
}
