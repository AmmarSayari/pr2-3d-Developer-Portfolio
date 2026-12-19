import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {glassPair} from "../src/components/portals/lunar/OpticalGlass.js";
import {Group, PerspectiveCamera, Vector3} from "three";
import {positionSky} from "../src/components/portals/lunar/sky.js";
import {placements,stops,scenery} from "../src/components/portals/portalLayout.js";

function model(name) {
  const b=readFileSync(new URL("../public/portals/"+name+".glb",import.meta.url));
  assert.equal(b.toString("ascii",0,4),"glTF");
  assert.equal(b.readUInt32LE(8),b.length);
  const data=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
  assert.ok(data.meshes.length);
  return data.nodes.map(n=>n.name);
}

test("Home destinations have matching Blender frames, faces and preview textures",()=>{
  const names=model("home");
  for(const id of stops){
    assert.ok(names.includes(id+"Rim")&&names.includes(id+"View"));
    const image=readFileSync(new URL("../public"+scenery(id),import.meta.url));
    assert.equal(image.toString("ascii",8,12),"WEBP");
  }
});
test("Lunar Home has nine separate assemblies and usable portal and Earth UVs",()=>{
  const glb=readFileSync(new URL("../public/portals/lunar.glb",import.meta.url));
  const data=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));
  const find=name=>data.nodes.find(node=>node.name===name);
  const parts="oculus shell ridge stones dais deck lamps planet crystal".split(" ");
  for(const part of parts)assert.ok(find("Lunar_"+part)?.children?.length,part);
  const portals=stops.flatMap(id=>[id+"Rim",id+"View"]);
  for(const name of [...portals,"EarthSurface","EarthClouds","EarthAtmosphere"]){
    const node=find(name);
    assert.ok(node,name);
    for(const {attributes} of data.meshes[node.mesh].primitives){
      const positions=data.accessors[attributes.POSITION];
      const coords=data.accessors[attributes.TEXCOORD_0];
      assert.equal(positions.count,coords?.count,name);
      assert.equal(positions.count,data.accessors[attributes.NORMAL]?.count,name);
      if(name.endsWith("Rim"))assert.ok(positions.max[2]-positions.min[2]>.25,name);
    }
  }
});

test("The Home panes are sealed solids with continuous image coordinates", async()=>{
  const bytes=readFileSync(new URL("../public/portals/lunar.glb",import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,"");
  for(const id of stops){
    const edges=new Map(), uvByPoint=new Map();
    for(const suffix of ["View","Rim"]){
      const geometry=scene.getObjectByName(id+suffix).geometry;
      const {position,uv}=geometry.attributes;
      const vertex=i=>{
        const p=geometry.index.getX(i);
        const key=[position.getX(p),position.getY(p),position.getZ(p)].join(",");
        const coord=[uv.getX(p),uv.getY(p)];
        if(uvByPoint.has(key))assert.deepEqual(coord,uvByPoint.get(key),id+" UV discontinuity");
        uvByPoint.set(key,coord);
        return key;
      };
      for(let i=0;i<geometry.index.count;i+=3){
        const tri=[vertex(i),vertex(i+1),vertex(i+2)];
        assert.equal(new Set(tri).size,3,id+" collapsed facet");
        tri.forEach((a,j)=>{
          const b=tri[(j+1)%3],edge=[a,b].sort().join(":");
          if(!edges.has(edge))edges.set(edge,[]);
          edges.get(edge).push(a<b?1:-1);
        });
      }
    }
    for(const directions of edges.values()){
      assert.deepEqual(directions.sort(),[-1,1],id+" unsealed or reversed edge");
    }
  }
});

test("Portal images occupy the outermost face; no cut projects in front",async()=>{
  const bytes=readFileSync(new URL("../public/portals/lunar.glb",import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,"");
  for(const id of stops){
    const face=scene.getObjectByName(id+"View");
    const cuts=scene.getObjectByName(id+"Rim");
    assert.ok(face.matrix.equals(cuts.matrix),id+" separate transforms");
    const positions=face.geometry.attributes.position;
    const seam=new Set();
    for(let i=0;i<positions.count;i++){
      assert.ok(Math.abs(positions.getZ(i))<1e-6,id+" recessed image plane");
      seam.add([positions.getX(i),positions.getY(i)].join(","));
    }
    const p=cuts.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      const onSeam=seam.has([p.getX(i),p.getY(i)].join(","));
      assert.ok(p.getZ(i)<0 || (onSeam && p.getZ(i)===0),id+" cut over preview");
    }
    const indices=cuts.geometry.index;
    for(let i=0;i<indices.count;i+=3){
      assert.ok([0,1,2].some(j=>p.getZ(indices.getX(i+j))<0),id+" coplanar triangle");
    }
  }
});

test("Glass shading can trace the sealed mesh without mutating cached geometry",async()=>{
  const bytes=readFileSync(new URL("../public/portals/lunar.glb",import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,"");
  for(const [index,id] of stops.entries()){
    const source=scene.getObjectByName(id+"Rim");
    for(const trace of [true,false]){
      const rim=source.clone(),table=scene.getObjectByName(id+"View").clone();
      const pair=glassPair(null,index,[.5,.5,1,1],rim,table,null,trace);
      assert.notEqual(rim.geometry,source.geometry);
      assert.equal(pair[0].uniforms,pair[1].uniforms);
      assert.equal(Boolean(pair[0].uniforms.solid),trace);
      for(const attr of ["across0","across1","across2"]){
        const normals=rim.geometry.attributes[attr];
        for(let i=0;i<normals.count;i++){
          assert.ok(Math.hypot(normals.getX(i),normals.getY(i),normals.getZ(i))>.98,id+" missing adjacent surface");
        }
      }
      rim.geometry.dispose();
      pair[0].uniforms.solid?.value.dispose();
      pair.forEach(material=>material.dispose());
    }
  }
});

for (const [destination, names] of Object.entries({
  projects: "bay struts lights deck aperture moon robot jaws actuator rail socket",
  experience: "cabin visor blocks badge book conference tools map laptop pencil",
  education: "faculty library horizon plaza fountain palm tree shrub terrace planter bench shrubs border",
  contact: "mountains glacier cliff shore ice pedestal dish outpost west boulder lamps",
})) {
  test(destination+" has all reviewed Blender assemblies and no missing dependencies", async () => {
    const file=new URL("../public/portals/"+destination+"-studio.glb",import.meta.url);
    const bytes=readFileSync(file);
    const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),"");
    assert.equal(scene.children.length,names.split(" ").length);
    for(const id of names.split(" ")){
      const group=scene.getObjectByName("Studio_"+id);
      assert.ok(group,id);
      if(["bay","mountains","faculty","cliff"].includes(id)){
        let contrast=0;
        group.traverse(mesh=>{
          const colors=mesh.geometry?.attributes.color;
          if(!colors)return;
          let lo=1,hi=0;
          for(let j=0;j<colors.count;j++){
            const value=colors.getX(j);
            lo=Math.min(lo,value);
            hi=Math.max(hi,value);
          }
          contrast=Math.max(contrast,hi-lo);
        });
        assert.ok(contrast>.04,id+" lost its baked vertex shading on assembly");
      }
      let count=0;
      group.traverse(child=>{
        if(!child.isMesh)return;
        const {position,normal}=child.geometry.attributes;
        assert.equal(position.count,normal?.count,id);
        assert.ok(position.array.every(Number.isFinite),id);
        count+=position.count;
      });
      assert.ok(count>=3,id);
    }
  });
}

test("Section GLBs keep animated parts addressable",()=>{
  for(const [id,parts] of Object.entries({
    projects:["Loader","Wrist","Elbow"],experience:["Earth","ObservationDeck"],
    education:["Jet","Fronds","Pool","Colonnade","Stairs","Skyline"],contact:["Polar_Reflector","Polar_Ridge","Polar_Observatory"],
    "project-grip":["Crystal","Actuator","PortJaw","StarboardJaw"],
    props:["Headset","Blocks","Laptop","Badge","Files","Tool","Pencil","Map","Cable","Speaker","Workbook","LaptopLCD","MapPrint","WorkbookPrint"]
  })){
    const names=model(id);
    for(const part of parts)assert.ok(names.includes(part),part);
  }
});
test("Home pointer parallax moves the room but not Earth or its glow",()=>{
  for(const aspect of [390/844,1672/941]){
    const camera=new PerspectiveCamera(32.775,aspect,.05,2000);
    const sky=new Group(),globe=new Group(),aura=new Group();
    sky.add(globe,aura);
    function frame(dx,dy,t){
      camera.position.set(dx,dy,16);
      camera.lookAt(0,0,0);
      camera.updateMatrixWorld();
      positionSky({sky,globe,aura},camera,t,aspect<=1.14,Math.max(.54,aspect/1.777));
      sky.updateMatrixWorld();
      return [globe.localToWorld(new Vector3(5.45,8.97,-22)),aura.getWorldPosition(new Vector3()),
        new Vector3(0,1,-5)].map(p=>p.project(camera));
    }
    const base=frame(0,0,30);
    for(const dx of [-.14,.14])for(const dy of [-.06,.06]){
      const corner=frame(dx,dy,30);
      assert.ok(corner[0].distanceTo(base[0])<1e-10);
      assert.ok(corner[1].distanceTo(base[1])<1e-10);
      assert.ok(corner[2].distanceTo(base[2])>.001);
    }
    assert.ok(frame(0,0,90)[0].distanceTo(base[0])>.0001);
  }
});

test("Home hit boxes stay on screen and have distinct centers",()=>{
  for(const aspect of [320/568,390/844,1,1.14,1366/768,21/9]){
    const rects=placements(aspect);
    assert.equal(rects.length,stops.length);
    for(const [x,y,w,h] of rects){
      assert.ok(x>=0&&y>=0&&x+w<=100&&y+h<=100);
      assert.equal(rects.filter(([a,b,c,d])=>x+w/2>a&&x+w/2<a+c&&y+h/2>b&&y+h/2<b+d).length,1);
    }
  }
});
