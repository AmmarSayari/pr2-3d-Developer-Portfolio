// Two independent photographic exposures. Build once, off the main thread.
let state = 8491
function random() {
  state = Math.imul(1664525, state) + 1013904223 | 0
  return (state >>> 0) / 4294967296
}
const lattice = Float32Array.from({length: 65536}, random)
const smooth = a => a*a*(3-2*a)
const mix = (a,b,t) => a+(b-a)*t
function noise(x,y) {
  const i = Math.floor(x), j = Math.floor(y)
  const u = smooth(x-i), v = smooth(y-j)
  const k = i+256*j
  return mix(mix(lattice[k&65535],lattice[(k+1)&65535],u),
    mix(lattice[(k+256)&65535],lattice[(k+257)&65535],u),v)
}
function cloud(x,y,levels) {
  let sum = 0, amp = .46
  for (let i=0; i<levels; i++) {
    sum += amp*(noise(x,y)-.5)
    const nx = 1.69*x-1.26*y+31
    y = 1.26*x+1.69*y+59
    x = nx
    amp *= .574
  }
  return sum
}
const bell = x => Math.exp(-x*x)
// Scatter a fraction of each channel through nearby dust. Two bidirectional
// passes keep the halo soft without filtering the stars or the sharp exposure.
function scatter(data,w,h,near) {
  const radius=Math.sqrt(w*h)*(near ? .015 : .004)
  const gain=1-Math.exp(-1.5/radius)
  const plane=new Float32Array(w*h)
  function sweep(start,step,length) {
    let p=start, light=plane[p]
    for(let n=1;n<length;n++) {
      p+=step
      light+=gain*(plane[p]-light)
      plane[p]=light
    }
    for(let n=1;n<length;n++) {
      p-=step
      light+=gain*(plane[p]-light)
      plane[p]=light
    }
  }
  for(let channel=0;channel<3;channel++) {
    for(let i=0;i<plane.length;i++) plane[i]=data[4*i+channel]
    for(let y=0;y<h;y++) sweep(y*w,1,w)
    for(let x=0;x<w;x++) sweep(x,w,h)
    for(let i=0,k=channel;i<plane.length;i++,k+=4) {
      data[k]=mix(data[k],plane[i],near ? .19 : .12)
    }
  }
}
function render(w,h,near,chapter=0) {
  const data = new Uint8ClampedArray(w*h*4)
  const aspect = w/h
  const scale = 4/Math.sqrt(aspect)
  for (let j=0,k=0;j<h;j++) {
    const v = j/h
    for (let i=0;i<w;i++,k+=4) {
      const u = i/w
      const x = u*scale*aspect+near*83+chapter*73, y = v*scale+near*23+chapter*12
      const a = cloud(x,y,5), b = cloud(x+12,y+51,5)
      const p = x+1.34*a, q = y+1.25*b
      const gas = cloud(p*1.8,q*1.8,7)
      const detail = cloud(p*5+gas,q*5+gas*2,5)
      // Fold the dust along two banks with a shadow lane between them.
      const spine = chapter===1 ? .16+.56*u*u :
        chapter===2 ? .43+.14*Math.cos(u*7) :
        chapter===3 ? .96-.82*u :
        chapter===4 ? .27+.35*Math.sin(u*4) :
        .5-.25*Math.cos(6.28*(u-.18))+.09*Math.sin(11*u)
      const d = v-spine+.48*a+.22*gas
      const bank = bell((d+.075)/.17)+.72*bell((d-.148)/.115)
      const wide = bell(d/.39)
      const fissure = gas+.47*detail+.11*a
      const dust = (.12+.88*bell((gas+.045)/.215))*(1-.67*bell((fissure+.062)*13))
      const grain = .9+random()*.2
      const t = .22+1.5*gas+.76*detail
      const core = bell((u-.5)*5)*bell((v-.5)*7)
      const f = (1-.84*core)*grain*(.58+.42*wide)
      if (near) {
        // Interrupt the narrow strands instead of outlining every density band.
        const wisp = cloud(p*2.6+.4*detail,q*7.2+gas,4)
        const knots = smooth(Math.min(1,Math.max(0,.5+3*wisp)))
        const filament = bell((fissure-.021+.075*wisp)*79)
          +.64*bell((detail-.3*gas)*95)
        const haze = .62*bell((gas+.38*detail-.034)*18)
          +.34*bell((detail+.3*b)*24)
        const veil = f*bank*dust*(.15+Math.max(0,t))*
          (.31+haze+(.22+1.05*knots)*filament+.36*wisp)*1.09
        const teal = smooth(Math.min(1,Math.max(0,1.45-1.94*u+.84*b)))
        data[k] = veil*(162-131*teal)
        data[k+1] = veil*(38+123*teal)
        data[k+2] = veil*(76+107*teal)
      } else {
        const light = f*(wide*.22+bank*(.38+gas+detail*.5))*dust
        const blue = f*wide*Math.max(0,.43+b+gas)
        const red = bell((u-.84)*4)+.45*bell((u-.03)*6)
        data[k] = 1+light*(29+red*99)+blue*16
        data[k+1] = 2+light*(56-34*red)+blue*12
        data[k+2] = 7+light*86+blue*67
      }
      data[k+3] = 255
    }
  }
  scatter(data,w,h,near)
  return data
}
if (typeof self !== 'undefined') self.onmessage = ({data:{w,h,chapter}}) => {
  const base=render(w,h,0,chapter)
  if(!chapter) self.postMessage({n:0,w,h,pixels:base},[base.buffer])
  const pixels=render(w,h,1,chapter)
  if(chapter) {
    for(let k=0;k<pixels.length;k+=4) {
      pixels[k]+=base[k]
      pixels[k+1]+=base[k+1]
      pixels[k+2]+=base[k+2]
    }
  }
  self.postMessage({n:1,w,h,pixels},[pixels.buffer])
}
