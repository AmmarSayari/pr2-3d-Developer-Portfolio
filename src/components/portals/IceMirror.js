import {PlaneGeometry} from "three";
import {Reflector} from "three/examples/jsm/objects/Reflector.js";

// Thin specular layer just above the Blender ice. The camera reflected
// across the lake samples the actual receiver, rock faces and moving sky.
export function iceMirror(){
  const original=Reflector.ReflectorShader;
  const shader={...original,
    uniforms:{...original.uniforms,signX:{value:1}},
    vertexShader:original.vertexShader.replace("void main()", "varying vec2 ground; void main()")
      .replace("vUv =","ground=position.xy; vUv ="),
    fragmentShader:original.fragmentShader.replace("void main()", "uniform float signX; varying vec2 ground; void main()")
      .replace(/vec4 base = texture2DProj[\s\S]*?#include <tonemapping_fragment>/,`
        vec2 q=ground*vec2(18.,116.);
        float scratch=fract(sin(floor(q.y+sin(q.x*.6)*.29))*731.18);
        float grit=fract(sin(dot(floor(q),vec2(56.29,72.15)))*3218.);
        vec2 p=vUv.xy/vUv.w;
        p.y+=(scratch-.5)*.009+(grit-.5)*.004;
        p.x+=(grit-.5)*.002;
        vec3 c=.56*texture2D(tDiffuse,p).rgb+
          .22*(texture2D(tDiffuse,p+vec2(.0,.004)).rgb+
               texture2D(tDiffuse,p-vec2(.0,.004)).rgb);
        c=c*vec3(.65,.82,1.)*(.74+.32*grit+.22*scratch)+vec3(.002,.011,.025);
        // Long grazing specular off the amber floodlights at the foot
        // of the dish. Break the streak along individual ice scratches.
        float surfaceZ=ground.y+23.;
        float streak=abs(signX*ground.x-surfaceZ*.514+(grit-.5)*.68);
        float glitter=pow(scratch,4.)*(.18+.82*grit);
        float glint=exp(-streak*4.)+.11*exp(-streak*.72);
        c+=vec3(2.7,.94,.23)*glint*(.05+glitter)*smoothstep(2.,9.,surfaceZ);
        gl_FragColor=vec4(c,.79);
      `)
  };
  const mirror=new Reflector(new PlaneGeometry(78,46),{
    shader,textureWidth:960,textureHeight:540,multisample:0,clipBias:.0002,
  });
  mirror.rotation.x=-Math.PI/2;
  mirror.position.set(0,.002,-7);
  mirror.material.transparent=true;
  mirror.material.depthWrite=false;
  return mirror;
}
