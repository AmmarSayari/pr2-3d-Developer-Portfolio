import {PlaneGeometry} from "three";
import {Reflector} from "three/examples/jsm/objects/Reflector.js";

// Rough clearcoat: only the physical workshop is mirrored here. The glass
// blocks are in their own camera pass and their spill is shaded on the deck.
export function deckMirror(){
  const base=Reflector.ReflectorShader;
  const shader={...base,fragmentShader:base.fragmentShader.replace(
    /vec4 base = texture2DProj[\s\S]*?#include <tonemapping_fragment>/,`
      vec2 p=vUv.xy/vUv.w;
      float grind=fract(sin(dot(floor(gl_FragCoord.xy),vec2(78.29,41.32)))*1325.36);
      float r=.006+.021*(1.-p.y);
      p+=vec2(.21,1.)*(grind-.5)*r;
      vec3 c=.32*texture2D(tDiffuse,p).rgb;
      for(int i=1;i<=4;i++){
        vec2 d=vec2(.13*sin(2.4*float(i)),.42*float(i))*r;
        c+=.085*(texture2D(tDiffuse,p+d).rgb+texture2D(tDiffuse,p-d).rgb);
      }
      float grazing=smoothstep(.05,.49,p.y);
      gl_FragColor=vec4(min(c,vec3(1.8)),(.055+.21*grazing)*(.68+.55*grind));
    `)};
  const mesh=new Reflector(new PlaneGeometry(84,29),{
    shader,textureWidth:512,textureHeight:288,multisample:0,clipBias:.0003,
  });
  mesh.rotation.x=-Math.PI/2;
  mesh.position.set(0,.001,1.5);
  mesh.material.transparent=true;
  mesh.material.depthWrite=false;
  return mesh;
}
