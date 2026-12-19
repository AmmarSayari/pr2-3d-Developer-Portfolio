import {test} from "node:test";
import assert from "node:assert/strict";
import {isAudible,toggleSound,enterScene,motorCue,clampCue,hoverCue} from "../src/components/portals/sound.js";

test("audio starts on demand, ducks under videos and resumes at the new destination",async()=>{
  const events={},starts=[],levels=[];
  let context,playing=false;
  const param=()=>({
    value:0,cancelScheduledValues(){},setValueAtTime(){},exponentialRampToValueAtTime(){},
    linearRampToValueAtTime(){},setTargetAtTime:v=>levels.push(v)
  });
  const node=()=>({
    frequency:param(),gain:param(),Q:param(),connect(next){return next},
    start(){starts.push(this.frequency.value)},stop(){}
  });
  globalThis.AudioContext=class {
    constructor(){context=this;this.currentTime=0;this.state="running";this.sampleRate=8000}
    createGain=node; createOscillator=node; createBufferSource=node; createBiquadFilter=node;
    createBuffer(){return {getChannelData:()=>new Float32Array(64)}}
    async suspend(){this.state="suspended"}
    async resume(){this.state="running"}
  };
  globalThis.document={hidden:false,addEventListener:(k,v)=>{events[k]=v},
    querySelectorAll:()=>[{paused:!playing,muted:false}]};
  enterScene("experience");
  assert.equal(context,undefined);
  assert.equal(isAudible(),false);
  assert.equal(await toggleSound(),true);
  assert.ok(starts.includes(65.41));
  playing=true;events.play();
  assert.equal(levels.at(-1),.035);
  playing=false;events.pause();
  assert.equal(levels.at(-1),.34);
  enterScene("projects");
  const n=starts.length;
  motorCue(false);clampCue();
  assert.equal(starts.length,n+5);
  hoverCue({pointerType:"touch"});
  assert.equal(starts.length,n+5);
  await toggleSound();
  enterScene("contact");motorCue(true);
  assert.equal(starts.length,n+5);
  await new Promise(resolve=>setTimeout(resolve,650));
  assert.equal(context.state,"suspended");
  await toggleSound();
  assert.ok(starts.includes(46.25));
  assert.equal(context.state,"running");
  document.hidden=true;events.visibilitychange();
  assert.equal(levels.at(-1),0);
  document.hidden=false;events.visibilitychange();
  delete globalThis.AudioContext;
  delete globalThis.document;
});
