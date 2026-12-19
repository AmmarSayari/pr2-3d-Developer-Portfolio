// Home and the visible chapter lend their live renderers to the flight.
export const optics = { flying: false };

// An immutable noise tile supplies the turbulent detail. Both images of
// the disk sample it in local stream coordinates, never in screen space.
const fragment = `#version 300 es
precision highp float;
uniform sampler2D field;
uniform vec2 size;
uniform vec2 eye;
uniform float elevation;
uniform float time, radius, tilt;
uniform vec4 knots[3];
out vec4 color;

float fall(float x) { return 1. / (1. + x*x); }
float gas(vec2 p) { return textureLod(field, (p + .5) / 256., 0.).r * 2. - 1.; }
float arch(float x, float r) {
  float d = r*r - x*x;
  return sqrt(.5*(d + sqrt(d*d + .104)));
}

// Each octave shears at its own speed. Fine strands follow the broad
// eddies while continually overtaking the slower material outside them.
float plume(float s, float v, float clock) {
  float shear = fall(v*5.);
  float a = s - clock + .24 * shear * sin(clock*.65 + v*7.);
  float b = s - clock*.56 - .18 * shear;
  float warp = .028 * gas(vec2(b*2.8, v*6.)) + .008 * gas(vec2(a*9., v*14.));
  float z = v + warp;
  float density = .72 * gas(vec2(b*1.6, z*24.))
    + .66 * gas(vec2(a*4., z*66.))
    + .46 * gas(vec2(a*9., z*121.))
    + .24 * gas(vec2(a*30., z*195.));
  return exp(density);
}

// A short hot head and a long diffuse wake on the receding side.
float flare(float dx, float v, float width) {
  float across = fall(v * 22.);
  return fall(dx / width) * across +
    .33 * fall((dx + width*1.4)/(width*2.6)) * fall(v*10.);
}

void main() {
  vec2 p = (vec2(gl_FragCoord.x, size.y-gl_FragCoord.y) - size*eye)/radius;
  vec2 q = mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p;
  float x = q.x, y = q.y, u = abs(x);
  if (abs(y) >= 2.5) { color = vec4(0.); return; }
  float edge = length(q)-1.;
  float outside = smoothstep(0., .05, edge);
  float beam = 1. - .44*x*inversesqrt(.32 + x*x);
  float fade = fall(u*.49)*beam;
  float dust = .46 + .33*gas(q*vec2(3.,6.)) + .18*gas(q*vec2(13.,32.));
  float light = .22*fall(edge*3.2)*dust*outside;
  float line = max(.006, 1.1/radius);
  light += (1.48*fall(edge/line) + .16*fall(edge*28.))*(y<0. ? 1.3 : .68)*beam;

  if (edge > 0.) {
    bool upper = y < 0.;
    float crest = arch(u, upper ? 1.115+.23*elevation : 1.045);
    float t = (abs(y)-crest)*(.48+.52*min(1.,crest));
    float strength = fade*(upper ? 1.5 : .39)*outside;
    light += strength*(.12*fall(t*3.) + .36*fall(t*13.))*dust;
    if (abs(t) < .72) {
      // Stretch the stream through the near-vertical sides of the arc.
      float s = x + .83*atan(x, abs(y)+.1);
      float z = t + .012*gas(vec2(2.*s+time*.68, 14.));
      float threads = plume(s,z,-time*.57);
      float heat = 0.;
      for (int i=0; i<3; i++) {
        vec4 k = knots[i];
        heat += (1.-k.y)*k.w*flare(k.x-x, z-k.z, .18);
      }
      light += strength * (threads*(1.32*fall(z*46.) + .46*fall(z*11.)
        + .54*fall((z-.074)*86.) + .11*fall((z-.23)*28.))
        + heat*(.6+.6*threads)) * (1.-smoothstep(.39,.72,abs(t)));
    }
  }

  float front = mix(.263*fall(x*.66),arch(u,1.29),elevation);
  float f = (y-front)/(1.+.13*u);
  float nearLight = fade * mix(fall(f*5.8)*fall(f*5.8), 1., outside);
  light += nearLight*(.17*fall(f*4.5)+.51*fall(f*18.));
  if (abs(f)<.86) {
    float z = f + .012*gas(vec2(1.6*x-time*.91,8.));
    float threads = plume(x+elevation*atan(x,abs(y)+.1),z*1.3,time*.68);
    float heat = 0.;
    for (int i=0; i<3; i++) {
      vec4 k = knots[i];
      heat += k.y*k.w*flare(x-k.x, z-k.z, .13);
    }
    light += nearLight * (threads*(3.7*fall(z*89.) + 1.3*fall(z*23.)
      + .62*fall((z-.071)*66.) + .36*fall((z+.056)*84.)
      + .17*fall((z-.136)*41.) + .105*fall(z*4.))
      + heat*(1.2+threads)) * (1.-smoothstep(.53,.86,abs(f)));
  }
  light *= (1.+.15*gas(gl_FragCoord.xy-.5))*(1.-smoothstep(1.81,2.5,abs(y)));
  light = max(0.,light-.007);
  float alpha = max(1.-smoothstep(-.01,.09,edge), min(1.,3.*light));
  vec3 glow = (1.-exp(-vec3(1.87,.89,.394)*light))*vec3(253.,250.,242.);
  color = vec4((glow+vec3(2.,2.,3.)*alpha)/255.,alpha);
}`;

const vertex = `#version 300 es
void main() {
  vec2 pos = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(pos,0.,1.);
}`;

export function createDisk(canvas, noise) {
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn(gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,
    Uint8Array.from(noise,v => (v+1)*127.5));
  const uniform = name => gl.getUniformLocation(program,name);
  const clock = uniform("time"), orbits = uniform("knots[0]");
  const knots = new Float32Array(12);
  const eye=uniform("eye"), elevation=uniform("elevation"), radius=uniform("radius"), tilt=uniform("tilt");
  let resting, pixels, moved=false;
  function point(view) {
    gl.uniform2f(eye,view.x,view.y);
    gl.uniform1f(elevation,view.lift);
    gl.uniform1f(radius,view.r*pixels);
    gl.uniform1f(tilt,view.tilt);
  }
  return {
    resize(width,height,scale,view) {
      const w = canvas.width = Math.round(width*scale*1.08);
      const h = canvas.height = Math.round(height*scale*1.08);
      gl.viewport(0,0,w,h);
      gl.uniform2f(uniform("size"),w,h);
      resting=view ?? {x:.5,y:.535,lift:0,r:Math.min(width*.309,height*(width>height*1.2 ? .205 : .187)),tilt:width>height ? .121 : .18};
      pixels=scale;
      point(resting);
    },
    draw(seconds,view) {
      if (view || moved) point(view ?? resting);
      moved=!!view;
      function orbit(i,angle,r,offset,power) {
        knots[i] = r*Math.sin(angle);
        knots[i+1] = Math.max(0, Math.min(1, .5+Math.cos(angle)*3));
        knots[i+2] = offset;
        knots[i+3] = power;
      }
      orbit(0,seconds*.61-.83,1.46,.068,2.7);
      orbit(4,seconds*.43+2.62,1.91,.116,1.9);
      orbit(8,seconds*.76+.31,1.23,-.051,1.15);
      gl.uniform4fv(orbits,knots);
      gl.uniform1f(clock,seconds);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
  };
}
