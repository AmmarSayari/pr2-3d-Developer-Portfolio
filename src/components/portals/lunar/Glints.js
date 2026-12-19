import {AdditiveBlending, BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial, Vector3} from "three";

// Lens scatter from the three outermost chipped tips, located on the exported
// glass itself. Nothing is drawn along the straight edges between them.
export function tipScatter(mesh,index){
  const src=mesh.geometry.attributes.position;
  const scores=[-Infinity,-Infinity,-Infinity], tips=[new Vector3(),new Vector3(),new Vector3()];
  for(let i=0;i<src.count;i++){
    const z=src.getZ(i);
    if(z<-.09||z>=0)continue;
    const x=src.getX(i),y=src.getY(i);
    const values=[y+x*.22,y-x*1.15,-y+(index===3?x:-x)*.26];
    values.forEach((score,j)=>{
      if(score>scores[j]){
        scores[j]=score;
        tips[j].set(x,y,z);
      }
    });
  }
  const points=new BufferGeometry();
  points.setAttribute("position",new Float32BufferAttribute(tips.flatMap(p=>p.toArray()),3));
  points.setAttribute("strength",new Float32BufferAttribute([1,.49,.72],1));
  const cool=[.83,.92,1],warm=[1,.83,.62];
  const tints=[[warm,cool,warm],[cool,warm,cool],[cool,cool,warm],[warm,cool,warm]];
  points.setAttribute("hue",new Float32BufferAttribute(tints[index].flat(),3));
  const material=new ShaderMaterial({
    uniforms:{resolution:{value:1}},
    transparent:true,depthWrite:false,blending:AdditiveBlending,
    vertexShader:`
      attribute float strength;
      attribute vec3 hue;
      uniform float resolution;
      varying vec3 tint;
      varying float energy;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        vec3 facing=normalize(normalMatrix*vec3(0.,0.,1.));
        float angle=dot(facing,normalize(-p.xyz));
        energy=.38*strength*(.32+.68*smoothstep(.78,.99,angle));
        tint=hue;
        gl_PointSize=resolution*(.69+.31*strength);
        gl_Position=projectionMatrix*p;
        gl_Position.z-=.001;
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying float energy;
      void main(){
        vec2 q=abs(mat2(.968,.25,-.25,.968)*(gl_PointCoord-.5));
        float r=length(q);
        float streak=exp(-min(q.x,q.y)*145.-r*9.);
        float light=energy*(.33*exp(-r*9.)+.76*streak+exp(-r*39.));
        gl_FragColor=vec4(mix(tint,vec3(1.),exp(-r*16.)),light);
      }`
  });
  const scatter=new Points(points,material);
  scatter.renderOrder=4;
  mesh.add(scatter);
  return scatter;
}
