import test from "node:test";
import assert from "node:assert/strict";
import {Group,PerspectiveCamera} from "three";
import {earthPose} from "../src/components/portals/orbit.js";
import {curtainGeometry,paths} from "../src/components/portals/curtainGeometry.js";
import {deckMirror} from "../src/components/portals/DeckMirror.js";
import {iceMirror} from "../src/components/portals/IceMirror.js";

test("Workshop and polar reflectors keep their camera and surface shaders separate",()=>{
  const deck=deckMirror(),lake=iceMirror();
  try{
    assert.notEqual(deck.getRenderTarget(),lake.getRenderTarget());
    for(const mesh of [deck,lake]){
      assert.ok(mesh.isReflector);
      assert.equal(mesh.rotation.x,-Math.PI/2);
      assert.equal(mesh.material.depthWrite,false);
      assert.doesNotMatch(mesh.material.fragmentShader,/gl_FragColor = vec4\( blendOverlay/);
    }
    assert.match(deck.material.fragmentShader,/float grazing=/);
    assert.match(lake.material.fragmentShader,/signX\*ground.x/);
    lake.material.uniforms.signX.value=-1;
    assert.equal(deck.material.uniforms.signX,undefined);
  }finally{
    for(const mesh of [deck,lake]){
      mesh.geometry.dispose();
      mesh.dispose();
    }
  }
});

test("Experience orbit advances uniformly through each wrap and ignores pointer travel",()=>{
  const camera=new PerspectiveCamera(),globe=new Group();
  let last=0;
  for(let i=0;i<=1300;i++){
    const t=i/4;
    camera.position.set(0,0,16);
    const phase=earthPose(globe,camera,t,false);
    const position=globe.position.clone().sub(camera.position);
    const rotation=globe.quaternion.clone();
    camera.position.set(.31*Math.sin(i),.155*Math.cos(i),16);
    assert.equal(earthPose(globe,camera,t,false),phase);
    assert.ok(globe.position.clone().sub(camera.position).distanceTo(position)<1e-9);
    assert.ok(rotation.equals(globe.quaternion));
    if(i>0)assert.ok(Math.abs((phase-last+1)%1-1/624)<1e-10);
    last=phase;
    assert.equal(earthPose(globe,camera,t,true),0);
  }
});

test("Aurora curtains fold in depth beyond the terrain and have finite bounds",()=>{
  assert.equal(paths.length,3);
  for (const path of paths) {
    const mesh=curtainGeometry(path);
    mesh.computeBoundingBox();
    assert.ok(mesh.attributes.position.array.every(Number.isFinite));
    assert.ok(mesh.boundingBox.max.z < -60);
    assert.ok(mesh.boundingBox.max.z-mesh.boundingBox.min.z>40);
    assert.ok(mesh.index.array.every(i=>i<mesh.attributes.position.count));
    mesh.dispose();
  }
});
