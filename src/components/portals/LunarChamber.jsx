/* eslint-disable react/prop-types, react/no-unknown-property */
import { useEffect, useMemo, lazy } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF, useTexture } from "@react-three/drei";
import { DoubleSide, ShaderMaterial, Color, SRGBColorSpace } from "three";
import { placements, scenery, stops, modelUrl } from "./portalLayout";
import { prismLights } from "./PrismLight";
import Hall from "./lunar/Hall";
import { glassPair } from "./lunar/OpticalGlass";
import { tipScatter } from "./lunar/Glints";

const Props = lazy(() => import("./ExperienceProps"));
const vertexShader = `
varying vec3 refPos;
varying vec2 tex;
varying vec3 norm;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  refPos=p.xyz;
  tex=vec2(uv.x,1.-uv.y);
  norm=normalize(normalMatrix*normal);
  gl_Position=projectionMatrix*viewMatrix*p;
}`;
// Each destination uses its own focal point, not the centre of a stretched panorama.
const optics = [
  [.51,.5,.77,.73], [.365,.235,.32,.45], [.70,.48,.5,.91], [.823,.50,.35,.86],
];
function surface(map,kind,color,index=0){
  return new ShaderMaterial({
    side:DoubleSide,vertexShader,
    uniforms:{crop:{value:[...optics[index]]},art:{value:map},clock:{value:0},tint:{value:new Color(color)},over:{value:0},fit:{value:1}},
    fragmentShader:`
    uniform sampler2D art;
    uniform vec4 crop;
    uniform float clock,over,fit;
    uniform vec3 tint;
    varying vec3 norm;
    varying vec3 refPos;
    varying vec2 tex;
    void main(){
      vec2 p=.5+refPos.xy*16.*fit/(vec2(16.72,9.41)*max(0.05,16.-refPos.z));
      ${kind==="earth" ? "p.x+=.036*sin(clock*.08)*smoothstep(.1,.19,p.y);":""}
      vec3 rgb=texture2D(art,p).rgb;
      ${kind==="rim" ? `
      // Seven polished cuts with different transmitted and reflected light paths.
      float d=tex.y*7.;
      float edge=fract(d);
      float thin=pow(abs(edge*2.-1.),14.);
      float corner=pow(abs(tex.x*2.-1.),11.);
      float a=tex.x*7.4+clock*.32+norm.x*3.1+norm.y*1.7;
      float beam=pow(.5+.5*cos(a),10.);
      float flare=pow(.5+.5*sin(a*2.5+edge*.5),14.);
      vec2 refracted=fract(vec2(tex.x+.18*norm.x,.36+.28*norm.y+.32*edge));
      vec3 reflected=texture2D(art,refracted).rgb;
      float facet=.12+.65*abs(cos(floor(d)*2.1+edge*1.1+norm.y));
      vec3 spectrum=mix(tint,vec3(.94,.98,1.),.18+.28*sin(a+edge));
      rgb=reflected*.44+spectrum*(facet*(.34+beam*2.+corner)+over*.34);
      rgb+=vec3(.72,.91,1.)*(thin*(.17+.35*beam)+flare*.7+corner*beam*2.);
      rgb+=tint*(1.-smoothstep(.0,.18,abs(d-5.)))*.44;
      ` : kind==="portal" ? `
      vec2 coord=(tex-.5)*crop.zw*(1.-over*.065)+crop.xy;
      coord.x+=.009*sin(clock*.21)+.008*over;
      vec3 view=texture2D(art,coord).rgb;
      float shade=smoothstep(.095,.38,tex.y);
      rgb=mix(view*.09+tint*.014,view*(1.31+over*.32),shade);
      float slash=tex.x-.51*tex.y;
      rgb+=tint*(.022+.052*over)*smoothstep(.33,.35,slash)*(1.-smoothstep(.35,.48,slash));
      rgb+=vec3(.08,.1,.12)*pow(max(0.,tex.y),9.);
      float line=1.-smoothstep(0.,.055,abs(fract(tex.x*.37+tex.y*.32-clock*.047)-.5));
      rgb+=tint*(.035+.11*over)*line;
      ` : `
      float sky=step(.84,p.y);
      rgb+=sky*vec3(.1,.18,.23)*smoothstep(.55,.9,rgb.b)*sin(clock+80.*p.x);
      `}
      gl_FragColor=vec4(rgb,1.);
      #include <colorspace_fragment>
    }`
  });
}

function Room({active,hover,reduce,ready}){
  const {scene}=useGLTF(modelUrl(active));
  const map=useTexture(scenery(active));
  const {room,materials}=useMemo(()=>{
    map.colorSpace=SRGBColorSpace;
    const room=scene.clone(true);
    const wall=surface(map,"wall"),earth=surface(map,"earth");
    room.traverse(o=>{
      if(o.isMesh)o.material=o.name==="Earth"?earth:wall;
    });
    const array=room.getObjectByName("PortalArray");
    if(array)array.visible=false;
    return {room,materials:[wall,earth]};
  },[map,scene]);
  useEffect(()=>()=>materials.forEach(m=>m.dispose()),[materials]);
  useFrame(({clock,camera,pointer,size})=>{
    const t=reduce?0:clock.elapsedTime;
    for(const m of materials){
      m.uniforms.clock.value=t;
      m.uniforms.fit.value=.985*Math.min(1,1.777*size.height/size.width);
    }
    const scale=Math.min(1,size.width/size.height/1.77);
    room.scale.x=scale;
    // Keep the floor below both rows of gates on portrait screens.
    room.scale.y=active==="home"&&size.width/size.height<1.14?1.65:1;
    camera.position.x+=((reduce?0:pointer.x*.13)*scale-camera.position.x)*.055;
    camera.position.y+=((reduce?0:pointer.y*.065)+Math.sin(t*.22)*.025-camera.position.y)*.055;
    camera.lookAt(0,0,0);
  });
  return <>
    <primitive object={room} dispose={null}/>
    {active==="home"?<Gates scene={scene} hover={hover} reduce={reduce} ready={ready}/>:<Props/>}
  </>;
}
function Gates({scene,hover,reduce,ready,lunar=false,studio}){
  const trace=useThree(s=>s.gl.capabilities.isWebGL2);
  const maps=useTexture(stops.map(id=>id==="projects"?"/portals/projects-portal.webp":scenery(id)+"?portal"));
  const size=useThree(s=>s.size);
  const gates=useMemo(()=>stops.map((id,i)=>{
    const face=scene.getObjectByName(id+"View").clone();
    const rim=scene.getObjectByName(id+"Rim").clone();
    maps[i].colorSpace=SRGBColorSpace;
    const color=["#24eaff","#61ffd6","#ffd7ad","#ffb764"][i];
    if(lunar){
      [rim.material,face.material]=glassPair(maps[i],i,optics[i],rim,face,studio,trace);
    }else{
      rim.material=surface(maps[i],"rim",color,i);
      face.material=surface(maps[i],"portal",color,i);
    }
    face.position.set(0,0,0);
    rim.position.set(0,0,0);
    rim.add(face);
    if(lunar)tipScatter(rim,i);
    else prismLights(rim,color,.09);
    return rim;
  }),[scene,lunar,studio,trace,...maps]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{
    ready(true);
    return ()=>{ready(false);gates.forEach(g=>{
      g.material.uniforms.solid?.value.dispose();
      if(g.material.uniforms.studio)g.geometry.dispose();
      g.traverse(m=>{
        if(m.isPoints)m.geometry.dispose();
        m.material.dispose();
      });
    })};
  },[gates,ready]);
  useFrame(({clock,gl},dt)=>{
    const t=reduce?0:clock.elapsedTime,aspect=size.width/size.height;
    const bounds=placements(aspect);
    gates.forEach((g,i)=>{
      const [x,y,w,h]=bounds[i];
      const [, ,ow,oh]=placements(1.78)[i];
      const k=hover===stops[i]?1:0;
      const u=g.material.uniforms;
      u.over.value+=(k-u.over.value)*(reduce?1:1-Math.exp(-dt*(k?5.7:8)));
      u.clock.value=t;
      const face=g.children[0].material.uniforms;
      const crop=face.crop.value;
      const shape=w*aspect/h*maps[i].image.height/maps[i].image.width;
      // Window aspect changes on rotation. Preserve the destination's proportions.
      crop[3]=Math.min(optics[i][2]/shape, i===0 ? .97 : optics[i][3]);
      crop[2]=crop[3]*shape;
      for(let j=0;j<2;j++){
        const margin=crop[j+2]*.5;
        crop[j]=Math.max(margin,Math.min(1-margin,optics[i][j]));
      }
      face.over.value=u.over.value;face.clock.value=t;
      for(let j=1;j<g.children.length;j++){
        if(g.children[j].isPoints){
          g.children[j].material.uniforms.resolution.value=Math.min(95,size.width*.067)*gl.getPixelRatio();
          continue;
        }
        g.children[j].material.uniforms.power.value=.76+.43*Math.sin(t*.8+i+2*j)+u.over.value*.45;
      }
      g.position.set(((x+w/2)/100-.5)*9.41*aspect,(.5-(y+h/2)/100)*9.41+.035*Math.sin(t+i)+(reduce?0:.09*u.over.value),reduce?0:.35*u.over.value);
      g.scale.set(w/ow*aspect/1.777,h/oh,1);
      // A slight static rake exposes the real side faces even at rest.
      const rake=lunar?[.385,.26,.105,-.055][i]:0;
      g.rotation.x=lunar?[-.183,-.175,-.162,-.155][i]:0;
      g.rotation.y=rake+(reduce?0:Math.sin(.56*t+i)*.03-.08*u.over.value);
    });
  });
  return gates.map(g=><primitive key={g.uuid} object={g} dispose={null}/>);
}
export default function LunarChamber(props){
  return props.active==="home"?<Hall Gates={Gates} {...props}/>:<Room {...props}/>;
}
