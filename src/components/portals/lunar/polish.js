import { BufferAttribute, Vector3 } from "three";

// Store the adjoining plane across each triangle edge. A narrow portion
// of each cut can then reflect the room across the bevel between planes.
// Use a private geometry: the loader cache and the ray-tracing mesh stay intact.
export function polishedFacets(rim,front){
  const shell=rim.toNonIndexed();
  const faces=front.toNonIndexed();
  const vertices=shell.attributes.position;
  const edges=new Map();
  const weights=new Float32Array(vertices.count*3);
  const adjacent=Array.from({length:3},()=>new Float32Array(vertices.count*3));
  for(const geometry of [shell,faces]){
    const p=geometry.attributes.position;
    const n=geometry.attributes.normal;
    for(let i=0;i<p.count;i+=3){
      const points=[0,1,2].map(k=>new Vector3().fromBufferAttribute(p,i+k));
      const keys=points.map(v=>v.toArray().join(","));
      const normal=new Vector3().fromBufferAttribute(n,i);
      for(let j=0;j<3;j++){
        const a=(j+1)%3,b=(j+2)%3;
        const key=[keys[a],keys[b]].sort().join("|");
        const neighbor=edges.get(key);
        if(geometry===shell){
          const edge=points[b].clone().sub(points[a]);
          const offset=points[j].clone().sub(points[a]);
          weights[3*(i+j)+j]=offset.cross(edge).length()/edge.length();
        }
        if(!neighbor){edges.set(key,{i,j,normal,geometry});continue}
        for(let k=0;k<3;k++){
          if(geometry===shell)neighbor.normal.toArray(adjacent[j],3*(i+k));
          if(neighbor.geometry===shell)normal.toArray(adjacent[neighbor.j],3*(neighbor.i+k));
        }
      }
    }
  }
  faces.dispose();
  shell.setAttribute("edgeDistance",new BufferAttribute(weights,3));
  adjacent.forEach((v,j)=>shell.setAttribute("across"+j,new BufferAttribute(v,3)));
  return shell;
}
