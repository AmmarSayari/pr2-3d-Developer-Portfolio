// The local camera can translate and turn slightly to look around the platform.
// Cancel both transforms for the distant sky, not just camera translation.
export function positionSky({sky,globe,aura},camera,time,mobile,scaleX){
  const orbit=time*(Math.PI*2/405);
  const radius=mobile ? .445 : 1;
  const x=((mobile ? 2.75 : 5.45)+(mobile ? .055 : .12)*Math.sin(orbit))*scaleX;
  const y=(mobile ? 10.02 : 8.85)+(mobile ? .016 : .028)*Math.sin(2*orbit);
  sky.position.copy(camera.position);
  sky.quaternion.copy(camera.quaternion);
  // The sphere centers in Blender are at (5.45, 8.97, -22) in glTF space.
  globe.position.set(x-5.45,y-8.97,-16);
  aura.position.set(x,y,-40.3);
  aura.scale.set(radius,radius,1);
  return radius;
}
