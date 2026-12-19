import {BufferGeometry,Float32BufferAttribute,CatmullRomCurve3,Vector3} from "three";

// Each curve doubles back at a different physical depth. Mesh points are
// world-space, so the lake's reflected camera sees the opposite elevation.
export const paths=[
  [[.08,.99,165],[.32,.91,140],[.51,.80,115],[.606,.69,98],[.637,.631,114],[.608,.572,155],[.52,.503,180],[.38,.592,190],[.2,.695,179]],
  [[.66,1.18,98],[.73,.984,112],[.785,.825,126],[.755,.69,138],[.655,.622,166],[.574,.548,180],[.495,.494,194]],
  [[.48,1.23,172],[.60,.925,130],[.675,.775,109],[.686,.68,106],[.65,.56,138],[.77,.557,163],[.91,.673,111],[1.12,.963,88]],
];
export function curtainGeometry(points){
  const spine=new CatmullRomCurve3(points.map(([x,y,d])=>
    new Vector3((x-.5)*d*1.365,3+(y-.5)*d*.768,16-d)));
  const positions=[],uv=[],indices=[];
  const n=360,m=10;
  for(let i=0;i<=n;i++){
    const p=spine.getPointAt(i/n);
    for(let j=0;j<=m;j++){
      const h=j/m-.22;
      positions.push(p.x-h*7,p.y+h*57,p.z+h*6);
      uv.push(i/n,h);
      const a=i*(m+1)+j,b=a+m+1;
      if(i<n&&j<m)indices.push(a,b,a+1,a+1,b,b+1);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute("position",new Float32BufferAttribute(positions,3));
  g.setAttribute("uv",new Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  return g;
}
