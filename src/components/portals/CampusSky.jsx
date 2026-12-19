/* eslint-disable react/no-unknown-property */
import {BackSide} from "three";
const sky=`
varying vec3 ray;
float randomCell(vec2 p){
  vec3 a=fract(p.xyx*.103);
  a+=dot(a,a.yzx+31.7);
  return fract((a.x+a.y)*a.z);
}
float cloud(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(randomCell(i),randomCell(i+vec2(1,0)),f.x),
             mix(randomCell(i+vec2(0,1)),randomCell(i+1.),f.x),f.y);
}
void main(){
  vec3 r=normalize(ray);
  float d=distance(r,normalize(vec3(.202,.084,-1.)));
  float warm=exp(-5.*d);
  vec3 c=mix(vec3(1.1,.71,.48),vec3(.045,.148,.37),smoothstep(-.023,.19,r.y));
  vec2 uv=r.xz*vec2(2.8,3.35)/max(.018,r.y+.025);
  float n=0.;
  for(int i=0;i<6;++i){
    n+=(cloud(uv)-.49)*pow(.54,float(i));
    uv=mat2(1.9,.61,-.61,1.9)*uv+12.31;
  }
  c=mix(c,vec3(.855,.80,.81)+warm*vec3(.81,.37,.19),smoothstep(.151,.73,n)*smoothstep(.01,.125,r.y));
  c+=vec3(1.,.54,.19)*(.54*warm+1.5*exp(-32.*d))+2.1*(1.-smoothstep(.011,.018,d));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;
export default function CampusSky(){
  return <mesh renderOrder={-2}>
    <sphereGeometry args={[190,40,24]}/>
    <shaderMaterial side={BackSide} depthWrite={false} fragmentShader={sky} vertexShader={`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      }`}/>
  </mesh>;
}
