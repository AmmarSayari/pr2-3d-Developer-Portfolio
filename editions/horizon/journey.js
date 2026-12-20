import { canvasDisk, field, starField, homeView } from "./light.js";
import { createDisk, optics } from "./orbit.js";
import { soundTravel } from "../sound.js";

export const duration = 1500;
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = v => Math.max(0,Math.min(1,v));
const ease = v => { const x=clamp(v); return x*x*(3-2*x); };

function surface(parent,tag="div",over=false) {
  const node = document.createElement(tag);
  node.setAttribute("aria-hidden","true");
  node.style.cssText = "position:absolute;pointer-events:none;display:block;" +
    (over ? "inset:-4%;width:108%;height:108%" : "inset:0;width:100%;height:100%");
  parent.append(node);
  return node;
}

// Coordinates include the overscan used by the Home star and lens layers.
function camera(id,w,h) {
  const mobile = w<720 || w<h*.85;
  const rtl = document.documentElement.dir==="rtl";
  const unit = Math.min(w,h);
  if (id==="hero") return homeView(w,h);
  const views = {
    // Looking almost along the plane, above the lower limb.
    education: [.52,1.13,unit*(mobile ? .76 : .49),.052,.025],
    // The approaching edge climbs up the outside of the dossier.
    experience: [mobile ? .94 : .90,mobile ? .23 : .255,unit*.218,1.17,.31],
    // High inclination reveals the annular near side against the gallery.
    projects: [mobile ? .82 : .79,mobile ? .115 : .075,unit*(mobile ? .31 : .336),-.55,.96],
    // Extreme close pass under the shadow; only its lower limb is visible.
    contact: rtl && !mobile
      ? [.315,-.47,unit*.80,-.29,.48]
      : [mobile ? .28 : .24,-.36,unit*(mobile ? 1.21 : .80),-.39,.48]
  };
  const [x,y,r,tilt,lift]=views[id];
  return {x:((rtl?1-x:x)+.04)/1.08,y:(y+.04)/1.08,r,tilt:rtl?-tilt:tilt,lift};
}

let current, swap, cleanup, gpu;
function stop() {
  current?.();
  current = undefined;
}

function mount(layer,id,reduced) {
  const world=surface(layer);
  world.style.background="#000";
  world.style.overflow="hidden";
  const stars=surface(world,"canvas",true);
  const lens=surface(world,"div",true);
  if (!gpu) {
    const canvas=document.createElement("canvas");
    const renderer=createDisk(canvas,field);
    if (renderer) gpu={canvas,renderer};
  }
  const disk=gpu?.canvas ?? document.createElement("canvas");
  lens.append(disk);
  const renderer=gpu?.renderer ?? canvasDisk(disk);
  const shade=surface(world);
  let frame, timer, drawStars, last, seconds=0, size;
  let still=reduced || motion.matches;
  function draw() {
    drawStars(seconds);
    renderer.draw(seconds);
  }
  function tick(now) {
    if (document.hidden || still || !world.isConnected) return;
    frame=requestAnimationFrame(tick);
    if (optics.flying) { last=now; return; }
    if (now-last<39) return;
    seconds+=Math.min(now-last,100)/1000;
    last=now;
    draw();
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (document.hidden) return;
    const w=innerWidth,h=innerHeight,dir=document.documentElement.dir;
    const next=[w,h,dir,devicePixelRatio].join("/");
    if (size!==next) {
      const view=camera(id,w,h);
      const scale=Math.min(devicePixelRatio,1.75,Math.sqrt(1250000/(w*h)));
      drawStars=starField(stars,w,h,Math.max(1,scale),view);
      renderer.resize(w,h,scale,view);
      if (!gpu) {
        const ratio=view.r/Math.min(w*.309,h*(w>h*1.2 ? .205 : .187));
        lens.style.transformOrigin="50% 53.5%";
        lens.style.transform=`translate(${(view.x-.5)*100}%,${(view.y-.535)*100}%) rotate(${(w>h ? .121 : .18)-view.tilt}rad) scale(${ratio})`;
      }
      const end=dir==="rtl"?"left":"right";
      // Preserve the open space outside the reading column.
      shade.style.background=id==="education"
        ? "linear-gradient(#0001,#0004 42%,#0008 78%,#0002)"
        : id==="contact"
          ? "linear-gradient(0deg,#0001,#0009 47%,#0003 89%)"
          : `linear-gradient(to ${end},#0002,#0008 42%,#0001 93%),linear-gradient(#0001 15%,#0006 60%,#0002)`;
      size=next;
    }
    draw();
    last=performance.now();
    if (!still) frame=requestAnimationFrame(tick);
  }
  function resize() { clearTimeout(timer); timer=setTimeout(sync,125); }
  function preference() { still=motion.matches; sync(); }
  const language=new MutationObserver(sync);
  language.observe(document.documentElement,{attributes:true,attributeFilter:["dir"]});
  window.addEventListener("resize",resize);
  document.addEventListener("visibilitychange",sync);
  motion.addEventListener("change",preference);
  optics.chapter=()=>({
    disk,stars,seconds,gpu:!renderer.fallback,
    draw(time,view) {
      seconds=time;
      drawStars(time,view);
      renderer.draw(time,view);
    }
  });
  current=()=>{
    optics.chapter=undefined;
    language.disconnect();
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    window.removeEventListener("resize",resize);
    document.removeEventListener("visibilitychange",sync);
    motion.removeEventListener("change",preference);
    world.remove();
  };
  sync();
}

export function scene({from,to,layer,duration:ms=0,reduced=false}) {
  clearTimeout(swap);
  clearTimeout(cleanup);
  const delay=reduced||motion.matches ? 0 : ms;
  soundTravel(to, delay);
  function change() {
    stop();
    if (to!=="hero") mount(layer,to,reduced);
    else if (gpu) {
      // Keep the compiled program for the next trip, release its framebuffer.
      gpu.canvas.remove();
      gpu.canvas.width=gpu.canvas.height=1;
    }
  }
  if (delay && from!==to) swap=setTimeout(change,delay*.47);
  else change();
  if (to==="hero" && delay) cleanup=setTimeout(stop,delay);
}

let endFlight;

function bearing(id,w,h) {
  const sight=document.querySelector('main nav a[href="#'+id+'"] svg');
  const rect=sight?.getBoundingClientRect();
  return rect?.width
    ? {x:(rect.left+rect.width/2)/w,y:(rect.top+rect.height/2)/h}
    : {x:.5,y:.5};
}

// Aim first, then bank around the shadow. The four paths share exact
// endpoints with their resting projections, including the mobile cameras.
function path(from,to,w,h) {
  const a=camera(from,w,h),b=camera(to,w,h);
  const point=bearing(to==="hero"?from:to,w,h);
  const reverse=to==="hero"?-1:1;
  const dx=(point.x-.5)*reverse,dy=(point.y-.535)*reverse;
  const turn=Math.sign(dx || .01);
  const mix=(x,y,t)=>x+(y-x)*t;
  return t=>{
    const progress=ease((t-.12)/.83);
    const steer=ease(t/.34)*(1-ease((t-.34)/.54));
    const arc=Math.sin(progress*Math.PI);
    const surge=ease((t-.16)/.37)*(1-ease((t-.53)/.45));
    return {
      x:mix(a.x,b.x,progress)-dx*.45*steer+dy*.16*arc,
      y:mix(a.y,b.y,progress)-dy*.53*steer-dx*.29*arc,
      tilt:mix(a.tilt,b.tilt,progress)+turn*(.19*steer+.21*arc),
      lift:clamp(mix(a.lift,b.lift,progress)+.13*arc),
      r:Math.exp(mix(Math.log(a.r),Math.log(b.r),progress))*(1-.085*steer),
      ax:(point.x+.04)/1.08,ay:(point.y+.04)/1.08,
      panX:-dx*(.38*steer+.72*surge),
      panY:-dy*(.38*steer+.72*surge),
      roll:turn*.58,
      push:.32*surge,streak:.145*surge
    };
  };
}

export function transit({from,to,layer,duration:ms,reduced}) {
  endFlight?.();
  if (!ms || reduced || motion.matches) return;
  const w=innerWidth,h=innerHeight;
  const route=path(from,to,w,h);
  const canvas=surface(layer,"canvas");
  const ctx=canvas.getContext("2d",{alpha:false});
  const scale=Math.min(devicePixelRatio,1.4,Math.sqrt(1440000/(w*h)));
  canvas.width=Math.round(w*scale);
  canvas.height=Math.round(h*scale);
  canvas.style.opacity="0";
  ctx.scale(scale,scale);
  const start=performance.now();
  const source=()=>optics.chapter?.() ?? optics.hero?.();
  const phase=source()?.seconds ?? 0;
  let frame,last=-Infinity;
  optics.flying=true;
  const end=()=>{
    cancelAnimationFrame(frame);
    optics.flying=false;
    canvas.remove();
    motion.removeEventListener("change",end);
    document.removeEventListener("visibilitychange",end);
    endFlight=undefined;
    if (!document.hidden) source()?.draw(phase+Math.min(ms,performance.now()-start)*.001);
  };
  endFlight=end;
  document.addEventListener("visibilitychange",end);
  motion.addEventListener("change",end);
  function fly(now) {
    const t=clamp((now-start)/ms);
    if (!canvas.isConnected || t>=1 || document.hidden || motion.matches) {end();return;}
    frame=requestAnimationFrame(fly);
    if (now-last<15) return;
    last=now;
    const live=source();
    if (!live) return;
    const v=route(t);
    // Render the *same* physical disk and stars on both sides of the host
    // swap. Copy the GL buffer immediately, before the browser discards it.
    live.draw(phase+t*ms*.001,v);
    ctx.fillStyle="#000";
    ctx.fillRect(0,0,w,h);
    const composite=image=>ctx.drawImage(image,-w*.04,-h*.04,w*1.08,h*1.08);
    composite(live.stars);
    if (live.gpu) composite(live.disk);
    else {
      const home=camera("hero",w,h);
      ctx.save();
      ctx.translate(w*(v.x*1.08-.04),h*(v.y*1.08-.04));
      ctx.rotate(home.tilt-v.tilt);
      ctx.scale(v.r/home.r,v.r/home.r);
      ctx.translate(-w*.5,-h*(live.disk.id==="disk" ? home.y*1.08-.04 : .5378));
      composite(live.disk);
      if (live.disk.nextElementSibling) composite(live.disk.nextElementSibling);
      ctx.restore();
    }
    canvas.style.opacity=String(ease(t/.31)*(1-ease((t-.65)/.35)));
  }
  frame=requestAnimationFrame(fly);
}
