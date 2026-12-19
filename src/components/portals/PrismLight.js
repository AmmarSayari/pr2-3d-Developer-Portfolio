import { Mesh, ShaderMaterial, PlaneGeometry, AdditiveBlending, Color, Vector3 } from "three";

// Small camera-facing highlights anchored on the actual polished vertices.
const quad = new PlaneGeometry(1,1);
export function prismLights(rim, color, depth=.09){
  const points=rim.geometry.attributes.position;
  const corners=[];
  for(let i=0;i<points.count;i++){
    const p=new Vector3().fromBufferAttribute(points,i);
    if(Math.abs(p.z-depth)<.001&&!corners.some(v=>v.distanceToSquared(p)<.004)) corners.push(p);
  }
  corners.forEach((p,i)=>{
    const spark=new Mesh(quad,new ShaderMaterial({
      transparent:true,blending:AdditiveBlending,depthTest:false,depthWrite:false,
      uniforms:{tint:{value:new Color(color)},power:{value:1}},
      vertexShader:`varying vec2 st;
      void main(){
        st=uv*2.-1.;
        vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
        center.xy+=position.xy*.94;
        gl_Position=projectionMatrix*center;
      }`,
      fragmentShader:`uniform vec3 tint;uniform float power;varying vec2 st;
      void main(){
        vec2 q=abs(mat2(.96,.28,-.28,.96)*st);
        float r=length(q);
        float ray=exp(-min(q.x,q.y)*88.)*exp(-r*4.1);
        float halo=exp(-r*5.);
        float glow=power*(.45*halo+1.55*ray+exp(-r*28.));
        gl_FragColor=vec4(mix(tint,vec3(1.),exp(-r*6.)),glow);
      }`
    }));
    spark.position.copy(p);
    spark.renderOrder=5+i;
    rim.add(spark);
  });
}
