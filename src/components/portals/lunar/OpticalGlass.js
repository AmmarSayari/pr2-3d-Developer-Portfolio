import { FrontSide, ShaderMaterial } from "three";
import { polishedFacets } from "./polish.js";

import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { MeshBVH, MeshBVHUniformStruct, shaderStructs, shaderIntersectFunction } from "three-mesh-bvh";

// The table and all the cleavage faces share a single projected coordinate
// system. The change of surface normal, not an edge mask, bends the image.
const vertexShader=`
#ifdef FRACTURE
  attribute vec3 edgeDistance,across0,across1,across2;
  varying vec3 distances,other0,other1,other2;
#endif
varying vec2 st;
varying vec3 point,plane;
varying float thickness;
void main(){
  st=vec2(uv.x,1.-uv.y);
  point=(modelMatrix*vec4(position,1.)).xyz;
  plane=vec3(vec4(normalMatrix*normal,0.)*viewMatrix);
  #ifdef FRACTURE
    distances=edgeDistance;
    other0=vec3(vec4(normalMatrix*across0,0.)*viewMatrix);
    other1=vec3(vec4(normalMatrix*across1,0.)*viewMatrix);
    other2=vec3(vec4(normalMatrix*across2,0.)*viewMatrix);
  #endif
  thickness=-position.z;
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}`;

const fragmentShader=`
#ifdef FRACTURE
  varying vec3 distances,other0,other1,other2;
#endif
uniform sampler2D art;
uniform vec4 crop;
uniform float over;
varying vec2 st;
varying vec3 point,plane;
varying float thickness;

vec3 imageAt(vec2 p){
  vec2 uv=crop.xy+(p-.5)*crop.zw*(1.-.045*over);
  return texture2D(art,clamp(uv,.001,.999)).rgb;
}
#ifdef TRACE
  precision highp usampler2D;
  precision highp isampler2D;
  ${shaderStructs}
  ${shaderIntersectFunction}
  uniform BVH solid;
  uniform mat4 placement;
  // Trace from the fractured sides. The polished preview is at the entry
  // plane, so we must never draw a ray exiting the back on top of it.
  vec3 exitRay(vec3 direction, inout vec2 coord, out float distanceInside, out vec3 rearLight, out float frontHit){
    mat3 world=mat3(placement);
    mat3 local=inverse(world);
    vec3 start=vec3((st-.5)*DIMENSIONS,-thickness);
    vec3 dir=normalize(local*direction);
    distanceInside=0.;
    rearLight=vec3(0.);
    frontHit=0.;
    for(int i=0;i<3;i++){
      uvec4 ids=uvec4(0u);
      vec3 normalHit=vec3(0.),bc=vec3(0.);
      float side=0.,dist=0.;
      if(!bvhIntersectFirstHit(solid,start+dir*.0004,dir,ids,normalHit,bc,side,dist))break;
      start+=dir*(dist+.0004);
      distanceInside+=dist*length(world*dir);
      vec3 worldNormal=normalize(normalHit*local);
      // The rear bevels see the roof and floor strips through the crystal.
      // Parallel entry/exit faces transmit the scene without this edge light.
      float slope=length(normalHit.xy);
      vec3 returned=reflect(direction,worldNormal);
      float catchLight=exp(-10.*abs(returned.z-.76))+.32*abs(returned.y);
      rearLight+=smoothstep(.045,.65,slope)*(.025+.19*catchLight)
        *vec3(.88,.96,1.);
      vec3 outside=refract(direction,worldNormal,1.50);
      if(dot(outside,outside)>.1){
        coord=.5+start.xy/DIMENSIONS;
        frontHit=1.-smoothstep(.002,.042,abs(start.z));
        return outside;
      }
      direction=returned;
      dir=normalize(local*direction);
    }
    coord=.5+start.xy/DIMENSIONS;
    return direction;
  }
#endif
uniform samplerCube studio;
// Rectangular light rig from the Experience dielectric study. Coordinates
// are relative to the glass, converted from Blender Z-up to glTF Y-up.
float softbox(vec3 start,vec3 ray,vec3 center,vec3 x,vec3 y,vec2 size){
  vec3 normal=cross(x,y);
  float denom=dot(normal,ray);
  if(abs(denom)<.0001)return 0.;
  float d=dot(center-start,normal)/denom;
  if(d<0.)return 0.;
  vec3 hit=start+ray*d-center;
  vec2 uv=abs(vec2(dot(hit,x),dot(hit,y)))/size;
  return 1.-smoothstep(.68,1.25,max(uv.x,uv.y));
}
vec3 environment(vec3 origin,vec3 r){
  vec3 l=textureCube(studio,r).rgb;
  vec3 footColor=vec3(1.6,1.16,.84);
  l+=vec3(4.45,4.86,5.24)*softbox(origin,r,vec3(-1.9600,2.0400,1.3500),vec3(0.8082,0.0000,0.5889),vec3(0.2260,0.9234,-0.3102),vec2(0.195,0.86));
  l+=vec3(5.46,5.79,6.1)*softbox(origin,r,vec3(3.2900,1.9100,-1.0300),vec3(-0.5075,0.0000,-0.8617),vec3(0.0726,0.9964,-0.0428),vec2(0.27,1.075));
  l+=vec3(6.95,7.3,7.66)*softbox(origin,r,vec3(1.0400,3.8200,-1.3500),vec3(-0.8745,0.0000,0.4851),vec3(0.3193,0.7528,0.5757),vec2(0.625,0.185));
  l+=vec3(5.12,5.32,5.48)*softbox(origin,r,vec3(-0.6800,2.8400,1.2600),vec3(0.9937,-0.0000,-0.1121),vec3(-0.0799,0.7014,-0.7082),vec2(0.675,0.16));
  l+=footColor*softbox(origin,r,vec3(-2.3200,-2.2900,-0.6200),vec3(-0.6540,0.0000,0.7565),vec3(0.1879,0.9687,0.1625),vec2(0.16,0.34));
  l+=vec3(02.03,1.68,1.29)*softbox(origin,r,vec3(0.0000,-2.4500,-1.7000),vec3(-1.0000,-0.0000,0.0000),vec3(-0.0000,0.9832,-0.1826),vec2(2.25,0.0325));
  // A narrow strip overhead and broad side fills are visible in grazing
  // reflections and internal reflections, never applied as a face overlay.
  vec3 dir=normalize(r);
  float side=pow(max(0.,1.-abs(dir.z-.085)),4.);
  float top=pow(max(0.,dir.y),4.);
  float band=exp(-55.*abs(dir.z-.18))+exp(-24.*abs(dir.z+.48));
  l+=vec3(.75,.9,1.)*(side*(.38+2.1*top)+5.*band);
  l+=footColor*pow(max(0.,-dir.y),6.)*1.45;
  return .53*l/(1.+.15*l);
}
void main(){
  vec3 v=normalize(cameraPosition-point);
  vec3 n=normalize(plane);
  #ifdef FRACTURE
    vec3 bevel=.5*(1.-smoothstep(vec3(0.),vec3(.016),distances));
    vec3 curve=(other0-plane)*bevel.x+(other1-plane)*bevel.y+(other2-plane)*bevel.z;
    n=normalize(plane+curve);
  #endif
  if(dot(n,v)<0.) n=-n;
  float incidence=clamp(dot(n,v),0.,1.);
  const float r0=(1.505-1.)/(1.505+1.);
  float fresnel=r0*r0+(1.-r0*r0)*pow(1.-incidence,5.);
  vec3 reflection=reflect(-v,n);
  vec3 ray=refract(-v,n,.667);
  float travel=max(.08,DEPTH-thickness)/max(.26,-ray.z);
  // The preview is on the outside polished surface. Only a ray inside a cut
  // may sample another point on the front; never shift the front itself.
  vec2 p=st;
  vec3 view=imageAt(st);
  float label=smoothstep(.08,.36,st.y);
  vec3 color=view*mix(.084,1.37+.14*over,label);
  vec3 origin=vec3((st-.5)*DIMENSIONS,-thickness);
  #ifdef FRACTURE
    vec3 tint=vec3(.964,.981,.992);
    float lengthInGlass=travel;
    vec3 outRay=ray;
    vec3 rearLight=vec3(0.);
    float frontHit=0.;
    #ifdef TRACE
      outRay=exitRay(ray,p,lengthInGlass,rearLight,frontHit);
    #endif
    float depth=clamp(lengthInGlass/DEPTH,0.,2.);
    vec3 environmentLight=environment(origin+ray*lengthInGlass,outRay);
    vec2 spread=clamp((outRay+v).xy,-1.,1.)*.005;
    vec3 transmitted=vec3(imageAt(p-spread).r,imageAt(p).g,imageAt(p+spread).b);
    float through=frontHit;
    vec3 path=mix(environmentLight,transmitted*1.23,through);
    path*=exp(-depth*1.48*(1.-tint));
    vec3 reflected=environment(origin,reflection);
    float cut=smoothstep(.012,.52,length(outRay+v)*2.1+1.-incidence);
    // At a bevel the nearest coloured light is the destination itself.
    vec3 bounce=imageAt(clamp(st,.08,.92));
    vec3 light=mix(path+bounce*.33*(1.-through),reflected,fresnel);
    color+=reflected*fresnel;
    light+=tint*(depth*.005+rearLight*.37);
    float raking=1.-incidence;
    float ceiling=pow(max(0.,reflection.y),3.);
    float highlight=exp(-14.*abs(reflection.z-.63));
    light+=tint*sqrt(raking)*(.008+.12*ceiling+.16*highlight);
    float lip=1.-smoothstep(.013,.06,thickness);
    float narrow=exp(-abs(incidence-.84)*23.);
    light+=mix(tint,vec3(1.),.22)*lip*(.81*narrow+.014*raking);
    // Preserve the spectrum of bright reflections, particularly under the
    // amber heels, instead of clipping entire triangles to the same white.
    float peak=max(light.r,max(light.g,light.b));
    light/=1.+.75*max(0.,peak-.62);
    color=mix(color,light,max(cut,lip*smoothstep(.014,.125,raking)));
  #else
    color+=environment(origin,reflection)*fresnel;
    float pass=st.x-.36*st.y-mix(-.62,1.36,over*over);
    color+=vec3(.055,.057,.06)*exp(-48.*pass*pass)*label;
  #endif
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}`;

const sizes=[[3.6,3.32,.56],[3.62,5.16,.65],[2.9,4.25,.59],[2.81,4.03,.54]];
export function glassPair(map,index,crop,rim,face,studio,trace){
  const [w,h,depth]=sizes[index];
  const uniforms={art:{value:map},crop:{value:[...crop]},over:{value:0},clock:{value:0}};
  uniforms.studio={value:studio};
  if(trace){
    const geometry=mergeGeometries([rim.geometry,face.geometry]);
    const solid=new MeshBVHUniformStruct();
    solid.updateFrom(new MeshBVH(geometry));
    geometry.dispose();
    uniforms.solid={value:solid};
    uniforms.placement={value:rim.matrixWorld};
  }
  rim.geometry=polishedFacets(rim.geometry,face.geometry);
  return [true,false].map(side=>new ShaderMaterial({
    side:FrontSide,uniforms,vertexShader,fragmentShader,
    defines:{DEPTH:depth,DIMENSIONS:`vec2(${w},${h})`,...(side?{FRACTURE:1}:{}),...(side&&trace?{TRACE:1}:{})},
  }));
}
