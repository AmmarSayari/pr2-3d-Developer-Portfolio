// A periodic field stretched along the projected gas streams.
function generator(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const random = generator(972);
const field = Float32Array.from({ length: 65536 }, () => random() * 2 - 1);
const smooth = t => t * t * (3 - 2 * t);
const clamp = t => Math.max(0, Math.min(1, t));
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  const tx = smooth(x - i), ty = smooth(y - j);
  const a = (i & 255) + ((j & 255) << 8);
  const b = ((i + 1) & 255) + ((j & 255) << 8);
  return (field[a] * (1 - tx) + field[b] * tx) * (1 - ty)
    + (field[(a + 256) & 65535] * (1 - tx) + field[(b + 256) & 65535] * tx) * ty;
}

function stream(x, t) {
  const v = t + .033 * noise(x * 3, t * 6) + .009 * noise(x * 11, t * 14);
  const density = .66 * noise(x * 1.6, v * 24) + .58 * noise(x * 4, v * 68)
    + .41 * noise(x * 9, v * 130) + .25 * noise(x * 38, v * 210);
  return Math.exp(density);
}

export { field };

// One Home projection for the resting scene and both ends of a flight.
// Account for the 4% overscan on each side of the drawing surface.
export function homeView(w,h) {
  const portrait = w<=600 && w<=h;
  const landscape = w>h && w<=932 && h<=459 && w>=520;
  const y = portrait ? (.65+.04)/1.08 : landscape ? (.66+.04)/1.08 : .535;
  return {x:.5,y,r:Math.min(w*.309,h*(w>h*1.2 ? .205 : .187)),tilt:w>h ? .121 : .18,lift:0};
}

export function starField(canvas, width, height, scale, view) {
  const w = width*1.08, h = height*1.08;
  canvas.width = Math.round(w*scale);
  canvas.height = Math.round(h*scale);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const rand = generator(276);
  // Bake star cores and diffraction halos once, then draw subpixel sprites.
  const sprites = [.43, .62, .83, 1.06, 1.31].map((r, i) => {
    const sprite = document.createElement("canvas");
    const spread = [2,3,5,10,17][i];
    sprite.width = sprite.height = spread*4;
    const pen = sprite.getContext("2d");
    pen.setTransform(2,0,0,2,spread*2,spread*2);
    if (i > 1) {
      const glow = pen.createRadialGradient(0,0,0,0,0,spread);
      glow.addColorStop(0, "#fffceacc");
      glow.addColorStop(.18, i===3 ? "#bbe0ff35" : "#ffebc735");
      glow.addColorStop(.58, "#d1ecfa08");
      glow.addColorStop(1, "#d1ecfa00");
      pen.fillStyle = glow;
      pen.fillRect(-spread,-spread,spread*2,spread*2);
    }
    if (i===4) {
      pen.rotate(.26);
      for (let arm=0;arm<4;arm++) {
        pen.rotate(Math.PI/2);
        pen.fillStyle = "#fff7df52";
        pen.beginPath();
        pen.moveTo(-.56,0); pen.lineTo(0,8); pen.lineTo(.56,0); pen.fill();
      }
    }
    pen.fillStyle = ["#eee9da","#d8e4ec","#fff1cf","#e4f5ff","#fffef4"][i];
    pen.beginPath();
    pen.arc(0,0,r,0,Math.PI*2);
    pen.fill();
    return { sprite, spread };
  });
  // Faint, irregular concentrations cross the field at an oblique angle.
  const cloud = document.createElement("canvas");
  cloud.width = Math.ceil(w/6);
  cloud.height = Math.ceil(h/6);
  const fog = cloud.getContext("2d");
  const image = fog.createImageData(cloud.width,cloud.height);
  const haze = (x,y) => {
    const v = y+.52*x-.78+.12*noise(x*5,y*3);
    return Math.exp(-v*v*17)*clamp(.41+.33*noise(x*9,v*12)+.21*noise(x*26,v*31)+.13*noise(x*72,v*95));
  };
  for (let j=0,k=0;j<cloud.height;j++) {
    for (let i=0;i<cloud.width;i++,k+=4) {
      const d=haze(i/cloud.width,j/cloud.height);
      image.data.set([80,109,140,Math.round(28*d)],k);
    }
  }
  fog.putImageData(image,0,0);
  const points = Array.from({length: Math.ceil(w*h/490)}, () => {
    const depth = rand();
    const {sprite, spread} = sprites[depth < .6 ? 0 : depth < .89 ? 1 : depth < .978 ? 2 : depth < .996 ? 3 : 4];
    const x=rand()*w,y=rand()*h;
    return {
      sprite, spread: spread*(.75+.5*rand()), x, y,
      speed: 1.6 + depth*depth*(4+rand()*5), phase: rand()*Math.PI*2,
      alpha: Math.min(.92,.13+rand()*.24+depth**3*.54+haze(x/w,y/h)*.34), rate: .41+rand()*.95
    };
  });
  const radius = view?.r ?? Math.min(width*.309,height*(width>height*1.2 ? .205 : .187));
  return (seconds,travel) => {
    ctx.clearRect(0,0,w,h);
    ctx.globalAlpha = 1;
    ctx.drawImage(cloud,0,0,w,h);
    for (const star of points) {
      // Parallel drift at different depths. Wrap beyond the visible crop.
      let x = (star.x + seconds*star.speed)%w;
      let y = (star.y + seconds*star.speed*.23)%h;
      let vx=0, vy=0;
      if (travel) {
        const depth=star.speed*.105;
        const px=x-travel.ax*w,py=y-travel.ay*h;
        const push=depth*travel.push;
        vx=depth*travel.panX*w+push*(px-travel.roll*py);
        vy=depth*travel.panY*h+push*(py+travel.roll*px);
        x=((x+vx)%w+w)%w;
        y=((y+vy)%h+h)%h;
      }
      const camera=travel ?? view;
      const dx = x-w*(camera?.x ?? .5), dy = y-h*(camera?.y ?? .535);
      const r=camera?.r ?? radius;
      const distance = (dx*dx+dy*dy)/(r*r);
      if (distance < 1.05) continue;
      const {spread, sprite} = star;
      ctx.globalAlpha = star.alpha * (1+.08*Math.sin(star.phase+seconds*star.rate))
        * smooth(clamp((distance-1.05)/1.45));
      ctx.drawImage(sprite,x-spread,y-spread,spread*2,spread*2);
      if (travel && star.speed>5 && travel.streak>.01) {
        ctx.globalAlpha*=.54;
        ctx.strokeStyle=star.speed>8 ? "#ffddb6" : "#b7e7f6";
        ctx.lineWidth=star.speed*.098;
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.lineTo(x-vx*travel.streak,y-vy*travel.streak);
        ctx.stroke();
      }
    }
  };
}

// Approximate a lensed rear disk with two images on opposite sides of
// the shadow. The soft square root joins the crest to the distant plane.
function arch(x, radius) {
  const d = radius * radius - x * x;
  return Math.sqrt(.5 * (d + Math.sqrt(d * d + .104)));
}
const fall = x => 1 / (1 + x * x);

// Cache the base exposure once when WebGL 2 is unavailable.
export function paint(disk, width, height, center=.535) {
  const w = width * 1.08, h = height * 1.08;
  const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2400000 / (w * h)));
  disk.width = Math.round(w * scale);
  disk.height = Math.round(h * scale);
  const ctx = disk.getContext("2d");
  const frame = ctx.createImageData(disk.width, disk.height);
  const pixels = frame.data;
  const radius = Math.min(width * .309, height * (width > height * 1.2 ? .205 : .187)) * scale;
  const tilt = width > height ? .121 : .18;
  const cosine = Math.cos(tilt), sine = Math.sin(tilt);
  const grain = generator(51);
  const line = Math.max(.006, 1.1 / radius);
  for (let j = 0, p = 0; j < disk.height; j++) {
    const dy = (j - h * scale * center) / radius;
    for (let i = 0; i < disk.width; i++, p += 4) {
      const dx = (i - disk.width * .5) / radius;
      const x = dx * cosine - dy * sine;
      const y = dx * sine + dy * cosine;
      const u = Math.abs(x);
      const r = Math.sqrt(x * x + y * y);
      const edge = r - 1;
      const outside = smooth(clamp(edge / .05));
      const beam = 1 - .44 * x / Math.sqrt(.32 + x * x);
      const fade = fall(u * .49) * beam;
      const dust = .46 + .33 * noise(x * 3, y * 6) + .18 * noise(x * 13, y * 32);
      let light = .22 * fall(edge * 3.2) * dust * outside;
      // The photon ring has a narrow hot core with a broader aureole.
      light += (1.48 * fall(edge / line) + .16 * fall(edge * 28)) * (y < 0 ? 1.3 : .68) * beam;
      if (edge > 0) {
        const upper = y < 0;
        const crest = arch(u, upper ? 1.115 : 1.045);
        const t = (Math.abs(y) - crest) * (.48 + .52 * Math.min(1, crest));
        const distance = Math.abs(t);
        const strength = fade * (upper ? 1.5 : .39) * outside;
        light += strength * (.12 * fall(t * 3) + .36 * fall(t * 13)) * dust;
        if (distance < .72) {
          const gas = stream(x, t);
          light += strength * gas * (1.32 * fall(t * 46) + .46 * fall(t * 11)
            + .54 * fall((t - .074) * 86) + .11 * fall((t - .23) * 28))
            * smooth(clamp((.72 - distance) * 3));
        }
      }
      // The near side sweeps uninterrupted across the dark silhouette.
      const plane = y - .263 * fall(x * .66);
      const f = plane / (1 + .13 * u);
      const core = f + .014 * noise(1.6 * x, 8);
      const near = fade * (outside + (1 - outside) * fall(f * 5.8) ** 2);
      light += near * (.17 * fall(f * 4.5) + .51 * fall(f * 18));
      if (Math.abs(f) < .86) {
        const threads = stream(x, f * 1.3 + 22);
        light += near * threads * smooth(clamp((.86 - Math.abs(f)) * 3))
          * (3.7 * fall(core * 89) + 1.3 * fall(f * 23) + .62 * fall((f - .071) * 66)
            + .36 * fall((f + .056) * 84) + .17 * fall((f - .136) * 41)
            + .105 * fall(f * 4));
      }
      light *= (.85 + .3 * grain()) * smooth(clamp((2.5 - Math.abs(dy)) * 1.45));
      light = Math.max(0, light - .007);
      const cover = Math.max(1 - smooth(clamp((edge + .01) * 10)), clamp(light * 3));
      if (cover < .002) continue;
      // Exposure curves converge to ivory along the hottest filaments.
      pixels[p] = 2 + 253 * (1 - Math.exp(-1.87 * light)) / cover;
      pixels[p + 1] = 2 + 250 * (1 - Math.exp(-.89 * light)) / cover;
      pixels[p + 2] = 3 + 242 * (1 - Math.exp(-.394 * light)) / cover;
      pixels[p + 3] = cover * 255;
    }
  }
  ctx.putImageData(frame, 0, 0);
}

// Canvas fallback uses short ribbons sampled on the same projected curves.
export function canvasDisk(disk) {
  const layer = document.createElement("canvas");
  disk.after(layer);
  const ctx = layer.getContext("2d");
  return {
    fallback:true,
    resize(width,height,scale) {
      const center=disk.id==="disk" ? homeView(width,height).y : .535;
      paint(disk,width,height,center);
      layer.width = Math.round(width*scale*1.08);
      layer.height = Math.round(height*scale*1.08);
      const r = Math.min(width*.309,height*(width>height*1.2 ? .205 : .187))*scale;
      ctx.translate(layer.width*.5,layer.height*center);
      ctx.rotate(width > height ? -.121 : -.18);
      ctx.scale(r,r);
      ctx.lineCap = "round";
    },
    draw(seconds) {
      ctx.save();
      ctx.resetTransform();
      ctx.clearRect(0,0,layer.width,layer.height);
      ctx.restore();
      for (let i=0; i<110; i++) {
        const bright = i%19 === 0;
        const orbit = 1.37+(i%13)*.26;
        const angle = seconds*(.91/orbit)+i*2.4;
        const offset = .13*Math.sin(i*5.7);
        const front = Math.cos(angle)>0;
        ctx.beginPath();
        for (let j=0; j<=24; j++) {
          const x = orbit*Math.sin(angle-j*.014);
          const y = front ? .263*fall(x*.66)+offset : -arch(x,1.115)-offset;
          if (j===0) ctx.moveTo(x,y);
          else ctx.lineTo(x,y);
        }
        ctx.globalAlpha = Math.min(1,Math.abs(Math.cos(angle))*3);
        ctx.strokeStyle = bright ? "#ffbf5c44" : "#ffbc6b44";
        ctx.lineWidth = bright ? .054 : .007;
        ctx.stroke();
        if (bright) {
          ctx.strokeStyle = "#fff7d9b0";
          ctx.lineWidth = .012;
          ctx.stroke();
        }
      }
    }
  };
}
