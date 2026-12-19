/* eslint-disable react/no-unknown-property -- Three.js scene attributes */
import { useMemo } from "react";
import { AdditiveBlending } from "three";
import { modelUrl } from "./portalLayout";
import { OrthographicCamera, useGLTF, useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { usePortfolioLocaleV1 } from "../../i18n/PortfolioLocaleProviderV1";

const skyVertex = `
  varying vec2 screen;
  void main() {
    screen = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.);
  }
`;

const polarSky = `
  varying vec2 screen;
  uniform sampler2D panorama;
  uniform vec2 extent;
  uniform vec2 origin;
  uniform float clock;

  // Same wave field for the lights and the reflected light on the lake.
  vec3 lightAt(vec2 p) {
    float sway = sin(13. * p.x + clock * .41) + .43 * sin(24. * p.x - clock * .64);
    p.x += .017 * sway + .014 * sin(clock * .21 + 6. * p.y);
    p.y += .024 * sin(9. * p.x - clock * .48) + .009 * sway;
    // Keep moving samples out of the baked receiver silhouette.
    vec3 colour = texture2D(panorama, p).rgb;
    float pulse = .96 + .11 * sin(clock * .72 - 28. * p.x + 4. * sway);
    vec3 result = colour * pulse;
    vec2 d=(p-vec2(.867,.659))*vec2(1.72,1.);
    float ramp=1.-smoothstep(.093,.158,length(d));
    vec3 violet=mix(vec3(.27,.3,.54),vec3(.87,.43,.92),smoothstep(.77,.93,p.x));
    float plume=exp(-28.*abs(p.y-.66-.045*sin(p.x*39.+clock*.24)));
    result=mix(result,(violet+plume*vec3(.41,.27,.37))*pulse,ramp);
    return result;
  }

  void main() {
    vec2 p = origin + extent * screen;
    vec3 base = texture2D(panorama, p).rgb;
    float horizon = .55 + smoothstep(.45,.88,p.x)*.084 + smoothstep(.921,1.,p.x)*.054;
    float sky = smoothstep(horizon, horizon+.095, p.y);
    // Replace only the photographed dish with light from adjacent sky.
    float mask = (1.-smoothstep(.085,.129,length((p-vec2(.867,.659))*vec2(1.72,1.))))
                * smoothstep(.582,.591,p.y);
    vec3 moving = lightAt(p);
    vec3 col = mix(base, moving, max(sky,mask));
    if(p.y < .39) {
      vec2 mirror = vec2(p.x + .002*sin(334.*p.y), .61+(.39-p.y)*.96);
      vec3 light = lightAt(mirror);
      float ice = 1.-smoothstep(.28,.39,p.y);
      col += ice*(light-.35)*.27;
    }
    gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
  }
`;

export default function Polar() {
  const { isArabic } = usePortfolioLocaleV1();
  const reduced = useReducedMotion();
  const size = useThree(state => state.size);
  const { nodes } = useGLTF(modelUrl("contact"));
  const image = useTexture("/portals/contact.webp");

  // Crop toward the receiver on narrower screens. Keep overlay and 3D model
  // registered to the same background, including when mirrored for Arabic.
  const ratio = size.width / size.height;
  const span = Math.min(1, ratio / (1672 / 941));
  const height = Math.min(1, (1672 / 941) / ratio);
  const offset = Math.min(1 - span, .868 - span * .83);
  const originY = (1 - height) * .52;
  const sign = isArabic ? -1 : 1;
  const x = sign * ((915/1050 - offset) / span - .5) * ratio;
  const y = (1-245/591 - originY) / height - .5;
  const uniforms = useMemo(() => ({
    panorama: { value: image },
    clock: { value: 0 },
    origin: { value: [offset + (isArabic ? span : 0), originY] },
    extent: { value: [sign * span, height] },
  }), [image, isArabic, offset, originY, sign, span, height]);
  useFrame(({ clock }) => { if (!reduced) uniforms.clock.value = clock.elapsedTime; });

  return <>
    <OrthographicCamera makeDefault manual left={-ratio/2} right={ratio/2}
      top={.5} bottom={-.5} near={.05} far={20} position={[0, 0, 3]} />
    <mesh renderOrder={-100} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial vertexShader={skyVertex} fragmentShader={polarSky}
        uniforms={uniforms} depthWrite={false} toneMapped={false} />
    </mesh>
    <hemisphereLight args={["#c5ddff", "#36224e", .46]} />
    <directionalLight color="#92afff" intensity={1.4} position={[-sign * 3, 5, 1]} />
    <directionalLight color="#ffa9f9" intensity={3} position={[sign * 2, 4, -3]} />
    <group position={[x, y, 0]} scale={[sign*45/591/height,45/591/height,45/591/height]}>
      <group position={[0,-.045,0]} rotation-x={.09}>
        <primitive object={nodes.Polar_Observatory} dispose={null}/>
        <primitive object={nodes.Polar_Reflector} dispose={null}/>
        {[-.57,-.34,-.11,.13,.35,.59].map(dx=>
          <mesh key={dx} position={[dx,.2,1.05]} renderOrder={6}>
            <planeGeometry args={[.54,.4]}/>
            <shaderMaterial transparent depthWrite={false} blending={AdditiveBlending}
              vertexShader={`varying vec2 st;
                void main(){st=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
              fragmentShader={`varying vec2 st;
                void main(){float d=length(st);gl_FragColor=vec4(1.,.35+.55*exp(-18.*d),.09+.5*exp(-18.*d),exp(-7.*d)+exp(-22.*d));}`}/>
          </mesh>)}
      </group>
      <mesh geometry={nodes.Polar_Ridge.geometry}>
        <shaderMaterial uniforms={uniforms}
          vertexShader={`varying vec2 st;
            void main(){st=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={`varying vec2 st;uniform sampler2D panorama;uniform float clock;
            void main(){
              vec3 stone=texture2D(panorama,st).rgb;
              float snow=smoothstep(.25,.85,stone.b);
              stone+=snow*.045*vec3(.35,1.,.91)*sin(24.*st.x+clock*.4);
              gl_FragColor=vec4(stone,1.);
            }`}/>
      </mesh>
    </group>
  </>;
}
