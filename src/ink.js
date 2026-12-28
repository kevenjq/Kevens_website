/* Ink and enamel.
   Every part is one flat enamel colour in three tones, with a heavy contour and
   thin crease lines, like a page from a set of building instructions.
   Palettes live in uniforms, so a whole world can be repainted by moving one wipe. */
import * as T from 'three';

export const SLOT = { ground: 0, white: 1, a: 2, b: 3, c: 4, dark: 5, steel: 6, d: 7, black: 8, lcd: 9 };
const SLOTS = 10;

/* ---------- colour: tones are made in OKLab so tints stay clean ---------- */
const s2l = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const l2s = v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
function toLab([r, g, b]) {
  [r, g, b] = [r, g, b].map(s2l);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
function toRgb([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3,
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3,
    s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(v => Math.min(1, Math.max(0, l2s(Math.max(0, v)))));
}
function tones(h) {
  const [L, a, b] = toLab(hex(h));
  const lift = Math.min(1, L + (1 - L) * 0.42),
    drop = L - 0.105 - 0.05 * L;
  return [toRgb([lift, a * 0.82, b * 0.82]), hex(h), toRgb([drop, a * 1.04, b * 1.04])];
}
const flat = list => list.flatMap(h => tones(h).map(c => new T.Vector3(...c)));

/* ---------- shared uniforms ---------- */
export const U = {
  uPalA: { value: Array.from({ length: SLOTS * 3 }, () => new T.Vector3()) },
  uPalB: { value: Array.from({ length: SLOTS * 3 }, () => new T.Vector3()) },
  uInkA: { value: new T.Vector3() },
  uInkB: { value: new T.Vector3() },
  uWipe: { value: 1 },
  uRes: { value: new T.Vector2(1, 1) },
  uPx: { value: 1 },
  uTime: { value: 0 },
  uL: { value: new T.Vector3(0.3, 0.74, 0.6).normalize() },
  uK: { value: 1 },
};
/* palette: { ground, white, a, b, c, dark, steel, d, ink } */
const order = ['ground', 'white', 'a', 'b', 'c', 'dark', 'steel', 'd', 'black', 'lcd'];
/* the colours of the kit itself; a world only has to bring its ground and what it wants different */
export const KIT = {
  white: '#fffaf0',
  a: '#ff7a1a',
  b: '#ffc62e',
  c: '#2c4bff',
  dark: '#5a616b',
  steel: '#c2cad2',
  d: '#e8362c',
  black: '#2a2a30',
  lcd: '#c8dcae',
  ink: '#14110f',
};
const full = p => ({ ...KIT, ...p });
export function paint(q, now = false) {
  const p = full(q),
    next = flat(order.map(k => p[k]));
  /* the old paint is what covers most of the window: a wave that has hardly begun is forgotten */
  if (now) U.uPalA.value = next;
  else if (U.uWipe.value >= 0.5) {
    U.uPalA.value = U.uPalB.value;
    U.uInkA.value = U.uInkB.value;
  }
  if (now) U.uInkA.value = new T.Vector3(...hex(p.ink));
  U.uPalB.value = next;
  U.uInkB.value = new T.Vector3(...hex(p.ink));
  U.uWipe.value = now ? 1 : 0;
}

/* render something in a palette of its own, whatever the world is doing (the gear stick stays the same everywhere) */
export const mix = q => {
  const p = full(q);
  return { pal: flat(order.map(k => p[k])), ink: new T.Vector3(...hex(p.ink)) };
};
export function inPaint(m, draw) {
  const a = [U.uPalB.value, U.uInkB.value, U.uWipe.value];
  U.uPalB.value = m.pal;
  U.uInkB.value = m.ink;
  U.uWipe.value = 1;
  draw();
  [U.uPalB.value, U.uInkB.value, U.uWipe.value] = a;
}

/* ---------- the wave: how new paint runs over the old ----------
   Its edge is made of curves of several sizes. Each keeps its own pace and swells and shrinks on the way; then the whole plane is stirred,
   so that they curl over; and drops fly ahead and are swallowed again. What only depends on the time is worked out here, once a frame */
const DROPS = 7,
  WIDE = 0.33; // how far curves may reach over the middle of the edge
Object.assign(U, {
  uWay: { value: new T.Vector2(0.95, 0.31) }, // where the wave runs to
  uSize: { value: new T.Vector4() }, // of the three curves, and how far the edge has come
  uTurn: { value: new T.Vector4() }, // where they are in their swing
  uDrop: { value: Array.from({ length: DROPS }, () => new T.Vector3()) }, // along, across, radius
});
let seed = 0;
/* a new wave. way: where it runs to, x to the right and y up */
export function wave([x, y] = [0.95, 0.31]) {
  const l = Math.hypot(x, y) || 1;
  U.uWay.value.set(x / l, y / l);
  seed = (seed * 7.31 + 2.17) % 6.28; // no two are alike
}
/* t: seconds; k: 0..1 how far the paint has come */
export function flow(t, k) {
  U.uTime.value = t;
  U.uWipe.value = k;
  if (k <= 0 || k >= 1) return;
  const { x: dx, y: dy } = U.uWay.value,
    { sin, abs } = Math,
    w = U.uRes.value.x / U.uRes.value.y,
    half = (abs(dx) * w + abs(dy)) / 2 + WIDE, // from the middle of the window to where the edge starts
    long = (abs(dy) * w + abs(dx)) / 2, // half its length
    at = 2 * half * k - half,
    s = seed,
    size = U.uSize.value.set(
      0.115 * (0.68 + 0.32 * sin(2.6 * t + s)),
      0.074 * (0.58 + 0.42 * sin(4.1 * t + 2 * s)),
      0.03 * (0.6 + 0.4 * sin(6.7 * t + 3 * s)),
      at,
    ),
    turn = U.uTurn.value.set(s + 1.2 * sin(1.9 * t + s), 1.7 * s - 3.4 * t, 3 * s + 6.9 * t, 5 * s);
  U.uDrop.value.forEach((d, i) => {
    const h = n => (abs(sin((i + 1) * n + s * 3.7)) * 43.7) % 1,
      life = (0.85 * t + h(12.9)) % 1,
      up = sin(Math.PI * life),
      b = (2 * h(78.2) - 1) * long;
    d.set(
      at -
        size.x * sin(3.7 * b + turn.x) -
        size.y * sin(9.1 * b + turn.y) -
        size.z * sin(21 * b + turn.z) +
        up * (0.05 + 0.11 * h(39.4)),
      b + 0.05 * (life - 0.5),
      0.004 + up * (0.008 + 0.026 * h(94.7)),
    );
  });
}

const WIPE = `
uniform float uWipe,uPx,uTime; uniform vec2 uRes,uWay; uniform vec4 uSize,uTurn; uniform vec3 uDrop[${DROPS}];
/* how deep a point lies in the new paint, in heights of the window. along: its place on the edge */
float depth(vec2 f, out float along){
  vec2 p=f/uRes.y-.5*vec2(uRes.x/uRes.y,1.); vec2 q=vec2(dot(p,uWay),dot(p,vec2(-uWay.y,uWay.x))), r=q; float t=uTime;
  r.x+=.056*sin(r.y*12.+t*3.4+uTurn.w); r.y+=.062*cos(r.x*11.-t*2.6);
  r.x+=.027*sin(r.y*26.-t*5.1);         r.y+=.031*cos(r.x*24.+t*4.3+uTurn.w);
  along=r.y;
  float d=uSize.w-r.x-uSize.x*sin(r.y*3.7+uTurn.x)-uSize.y*sin(r.y*9.1+uTurn.y)-uSize.z*sin(r.y*21.+uTurn.z);
  for(int i=0;i<${DROPS};i++){ float e=uDrop[i].z-distance(q,uDrop[i].xy), h=max(.035-abs(d-e),0.)/.035; d=max(d,e)+h*h*.00875; }
  return d;
}
/* most of the window is far from the edge: there no curve needs to be worked out */
float ahead(vec2 f){ return uSize.w-dot(f/uRes.y-.5*vec2(uRes.x/uRes.y,1.),uWay); }
bool painted(vec2 f){ if(uWipe>=1.) return true; if(uWipe<=0.) return false; float c=ahead(f); if(abs(c)>.42) return c>0.; float a; return depth(f,a)>0.; }`;
const PAL = `uniform vec3 uPalA[${SLOTS * 3}], uPalB[${SLOTS * 3}]; uniform vec3 uInkA, uInkB;`;
const base = { glslVersion: T.GLSL3 };
const raw = o => new T.RawShaderMaterial({ ...base, ...o, uniforms: { ...U, ...(o.uniforms || {}) } });
const HEAD = 'precision highp float; precision highp int;';

const LIFT =
  '#ifdef LIFT\nuniform vec4 uLift; in float aId;\n#define MOVED(p) ((p)+(abs(aId-uLift.x)<.5?uLift.yzw:vec3(0.)))\n#else\n#define MOVED(p) (p)\n#endif\n';
export const fillMat = raw({
  vertexShader: `${HEAD}\n${LIFT} in vec3 position,normal; in float aSlot; uniform mat4 modelViewMatrix,projectionMatrix; uniform mat3 normalMatrix;
  flat out int vS; out vec3 vN; void main(){ vS=int(aSlot+.5); vN=normalMatrix*normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(MOVED(position),1.); }`,
  fragmentShader: `${HEAD} flat in int vS; in vec3 vN; out vec4 o; uniform vec3 uL; ${PAL} ${WIPE}
  void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; float d=dot(n,uL);
    int t=d>.72?0:d>.20?1:2; bool B=painted(gl_FragCoord.xy); int k=vS*3+t; vec3 c=B?uPalB[k]:uPalA[k];
    if(t==2){ float h=fract((gl_FragCoord.x+gl_FragCoord.y)/(uPx*5.)); if(h<.26) c=mix(c,B?uInkB:uInkA,.16); }
    o=vec4(c,1.); }`,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
  side: T.DoubleSide,
});
const lineMat = (w, bias) =>
  raw({
    uniforms: { uW: { value: w }, uBias: { value: bias } },
    vertexShader: `${HEAD}\n${LIFT} in vec2 position; in vec3 iA,iB; uniform mat4 modelViewMatrix,projectionMatrix; uniform vec2 uRes; uniform float uW,uPx,uBias,uK;
  void main(){ mat4 m=projectionMatrix*modelViewMatrix; vec4 a=m*vec4(MOVED(iA),1.), b=m*vec4(MOVED(iB),1.); vec2 h=uRes*.5; vec2 d=(b.xy/b.w-a.xy/a.w)*h; float l=length(d); d=l>1e-4?d/l:vec2(1.,0.);
    vec4 p=position.x<.5?a:b; float w=uW*uK*uPx*.5; vec2 off=vec2(-d.y,d.x)*position.y*w+d*(position.x*2.-1.)*w*.7; p.xy+=off/h*p.w; p.z-=uBias*p.w; gl_Position=p; }`,
    fragmentShader: `${HEAD} out vec4 o; uniform vec3 uInkA,uInkB; ${WIPE} void main(){ o=vec4(painted(gl_FragCoord.xy)?uInkB:uInkA,1.); }`,
    side: T.DoubleSide,
  });
export const edgeMat = lineMat(1.15, 0.00035);
export const hullMat = raw({
  uniforms: { uW: { value: 2.1 } },
  vertexShader: `${HEAD}\n${LIFT} in vec3 position,aSmooth; uniform mat4 modelViewMatrix,projectionMatrix; uniform mat3 normalMatrix; uniform vec2 uRes; uniform float uW,uPx,uK;
  void main(){ vec4 p=projectionMatrix*modelViewMatrix*vec4(MOVED(position),1.); vec3 v=normalMatrix*aSmooth; vec2 n=(projectionMatrix*vec4(v,0.)).xy*uRes; float l=length(n); if(l>1e-5) p.xy+=n/l*uW*uK*uPx*2./uRes*p.w*clamp(length(aSmooth),.0,1.8); p.z+=.0014*p.w; gl_Position=p; }`,
  fragmentShader: `${HEAD} out vec4 o; uniform vec3 uInkA,uInkB; ${WIPE} void main(){ o=vec4(painted(gl_FragCoord.xy)?uInkB:uInkA,1.); }`,
  side: T.BackSide,
});
/* Seen exactly from the front, a wall that runs straight back has no width, and its depth is anybody's guess: the contour of what
   stands behind a white panel would shine through it as single dots. The contour of a shy part gives way wherever it is steep */
const giving = m => Object.assign(m, { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 0 }),
  shyMat = giving(Object.assign(hullMat.clone(), { uniforms: hullMat.uniforms }));
export const shy = o => {
  if (o.hull) o.hull.material = o.hull.material === hullMat ? shyMat : giving(o.hull.material); // flocks have a material of their own
  return o;
};
/* flat shadow, squashed onto a ground plane, in a darker ground tone */
export const shadowMat = raw({
  uniforms: { uY: { value: 0 }, uS: { value: new T.Vector3(0.55, 1, -0.35) } },
  vertexShader: `${HEAD} in vec3 position; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform float uY; uniform vec3 uS;
  void main(){ vec4 w=modelMatrix*vec4(position,1.); float h=max(w.y-uY,0.); w.xz+=uS.xz*h; w.y=uY; gl_Position=projectionMatrix*viewMatrix*w; gl_Position.z=gl_Position.w*.9995; }`,
  fragmentShader: `${HEAD} out vec4 o; ${PAL} ${WIPE} void main(){ vec3 c=painted(gl_FragCoord.xy)?uPalB[2]:uPalA[2]; o=vec4(c,1.); }`,
  depthWrite: false,
  side: T.DoubleSide,
});
/* the ground: one flat field */
export const groundMat = raw({
  vertexShader: `${HEAD} in vec3 position; void main(){ gl_Position=vec4(position.xy,.99999,1.); }`,
  /* pixels far from the edge leave early, and right beside them a slope cannot be measured: there it counts as flat.
     Where the paint runs, its edge is drawn: a line of ink, foam behind it, a shadow, and a few strokes that follow */
  fragmentShader: `${HEAD} out vec4 o; ${PAL} ${WIPE}
  void main(){
    float c0=uWipe>=1.?1.:uWipe<=0.?-1.:ahead(gl_FragCoord.xy);
    if(abs(c0)>.42){ o=vec4(c0>0.?uPalB[1]:uPalA[1],1.); return; }
    float a, d=depth(gl_FragCoord.xy,a), g=length(vec2(dFdx(d),dFdy(d))), s=abs(c0)>.41?1e4*sign(c0):d/max(g,1e-6)/uPx, t=uTime; bool near=d<.17&&g*uRes.y>.6;
    vec3 c=d>0.?uPalB[1]:uPalA[1];
    float foam=5.+11.*abs(sin(a*17.+t*2.2+1.6*sin(a*6.-t*3.)))+3.*sin(a*41.-t*7.);
    if(s>0.) c=s<foam?uPalB[4]:s<foam+9.?uPalB[2]:c;
    if(near&&abs(s-foam-26.-7.*sin(a*9.+t*2.))<1.3&&sin(a*31.-t*4.+3.*sin(a*7.+t))>.25) c=uInkB;
    if(near&&abs(s-foam-44.-9.*sin(a*7.-t*3.))<1.1&&sin(a*23.+t*3.+2.*sin(a*11.-t))>.62) c=uInkB;
    if(abs(s)<1.9) c=uInkB;
    o=vec4(c,1.);
  }`,
  depthWrite: false,
  depthTest: false,
});

/* ---------- a Body: any number of parts that move together ---------- */
const quad = new T.Float32BufferAttribute([0, -1, 0, 1, 1, -1, 1, 1], 2);
const Q = new T.Quaternion(),
  E = new T.Euler(),
  P = new T.Vector3(),
  S = new T.Vector3();
export const place = ({ at = [0, 0, 0], rot = [0, 0, 0], scale = 1 } = {}) =>
  new T.Matrix4().compose(
    P.set(...at),
    Q.setFromEuler(E.set(...rot)),
    Array.isArray(scale) ? S.set(...scale) : S.set(scale, scale, scale),
  );

/* One pass over a triangle soup: weld corners, find the crease lines, and average the distinct face normals
   that meet at each corner so the outer contour does not split there. Slivers are ignored, or they would draw lines of their own.
   Typed arrays and two small hash tables, because this runs for every part of every machine. */
function analyse(pos, crease, clean) {
  const n = pos.length / 3,
    Q = 1500,
    size = 2 << Math.ceil(Math.log2(n + 1)),
    mask = size - 1,
    cos = Math.cos((crease * Math.PI) / 180);
  const slot = new Int32Array(size).fill(-1),
    id = new Int32Array(n),
    at = new Int32Array(n),
    qx = new Int32Array(n),
    qy = new Int32Array(n),
    qz = new Int32Array(n);
  let v = 0;
  for (let i = 0; i < n; i++) {
    const x = Math.round(pos[i * 3] * Q),
      y = Math.round(pos[i * 3 + 1] * Q),
      z = Math.round(pos[i * 3 + 2] * Q);
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & mask;
    for (;;) {
      const j = slot[h];
      if (j < 0) {
        slot[h] = v;
        qx[v] = x;
        qy[v] = y;
        qz[v] = z;
        at[v] = i;
        id[i] = v++;
        break;
      }
      if (qx[j] === x && qy[j] === y && qz[j] === z) {
        id[i] = j;
        break;
      }
      h = (h + 1) & mask;
    }
  }
  /* distinct normals per corner, as linked lists */
  const head = new Int32Array(v).fill(-1),
    next = new Int32Array(n),
    N = new Float32Array(n * 3);
  let m = 0;
  /* edges: ends, normal of the first face, number of faces (n null means a sliver was there) */
  const es = new Int32Array(size).fill(-1),
    ep = new Int32Array(n),
    eq = new Int32Array(n),
    en = new Float32Array(n * 3),
    ok = new Uint8Array(n),
    cnt = new Uint8Array(n),
    lines = [];
  let E = 0;
  const edge = (p, q, x, y, z, real) => {
    const lo = p < q ? p : q,
      hi = p < q ? q : p;
    let h = (Math.imul(lo, 73856093) ^ Math.imul(hi, 19349663)) & mask;
    for (;;) {
      const j = es[h];
      if (j < 0) {
        es[h] = E;
        ep[E] = lo;
        eq[E] = hi;
        en[E * 3] = x;
        en[E * 3 + 1] = y;
        en[E * 3 + 2] = z;
        ok[E] = real;
        cnt[E++] = 1;
        return;
      }
      if (ep[j] === lo && eq[j] === hi) {
        if (!real) {
          ok[j] = 0;
          return;
        }
        if (cnt[j] === 1 && ok[j] && en[j * 3] * x + en[j * 3 + 1] * y + en[j * 3 + 2] * z < cos) lines.push(lo, hi);
        if (cnt[j] < 9) cnt[j]++;
        return;
      }
      h = (h + 1) & mask;
    }
  };
  const corner = (p, x, y, z) => {
    for (let k = head[p]; k >= 0; k = next[k]) if (N[k * 3] * x + N[k * 3 + 1] * y + N[k * 3 + 2] * z > 0.98) return;
    N[m * 3] = x;
    N[m * 3 + 1] = y;
    N[m * 3 + 2] = z;
    next[m] = head[p];
    head[p] = m++;
  };
  for (let t = 0; t < n; t += 3) {
    const a = id[t],
      b = id[t + 1],
      c = id[t + 2];
    if (a === b || b === c || a === c) continue;
    const A = t * 3;
    const ux = pos[A + 3] - pos[A],
      uy = pos[A + 4] - pos[A + 1],
      uz = pos[A + 5] - pos[A + 2],
      wx = pos[A + 6] - pos[A],
      wy = pos[A + 7] - pos[A + 1],
      wz = pos[A + 8] - pos[A + 2];
    let x = uy * wz - uz * wy,
      y = uz * wx - ux * wz,
      z = ux * wy - uy * wx;
    const l = Math.sqrt(x * x + y * y + z * z),
      g = Math.max(ux * ux + uy * uy + uz * uz, wx * wx + wy * wy + wz * wz),
      real = l > 1e-10 && l > g * 1e-4 ? 1 : 0;
    if (real) {
      x /= l;
      y /= l;
      z /= l;
      corner(a, x, y, z);
      corner(b, x, y, z);
      corner(c, x, y, z);
    }
    edge(a, b, x, y, z, real);
    edge(b, c, x, y, z, real);
    edge(c, a, x, y, z, real);
  }
  /* edges with one face only: a real rim, or a long edge facing two short ones across a flat face, which is no edge at all */
  const rim = [];
  for (let e = 0; e < E; e++)
    if (cnt[e] === 1 && ok[e]) {
      const a = at[ep[e]] * 3,
        b = at[eq[e]] * 3;
      rim.push([
        pos[a],
        pos[a + 1],
        pos[a + 2],
        pos[b],
        pos[b + 1],
        pos[b + 2],
        en[e * 3],
        en[e * 3 + 1],
        en[e * 3 + 2],
        ep[e],
        eq[e],
      ]);
    }
  const on = (e, f) => {
    const mx = (e[0] + e[3]) / 2 - f[0],
      my = (e[1] + e[4]) / 2 - f[1],
      mz = (e[2] + e[5]) / 2 - f[2],
      dx = f[3] - f[0],
      dy = f[4] - f[1],
      dz = f[5] - f[2],
      t = (mx * dx + my * dy + mz * dz) / (dx * dx + dy * dy + dz * dz),
      rx = mx - dx * t,
      ry = my - dy * t,
      rz = mz - dz * t;
    return t > -0.001 && t < 1.001 && rx * rx + ry * ry + rz * rz < 4e-6;
  };
  for (const e of rim) {
    let flat = false;
    if (!clean)
      for (const f of rim)
        if (f !== e && e[6] * f[6] + e[7] * f[7] + e[8] * f[8] > cos && (on(e, f) || on(f, e))) {
          flat = true;
          break;
        }
    if (!flat) lines.push(e[9], e[10]);
  }
  const L = new Float32Array(lines.length * 3);
  for (let i = 0; i < lines.length; i++) {
    const j = at[lines[i]] * 3;
    L[i * 3] = pos[j];
    L[i * 3 + 1] = pos[j + 1];
    L[i * 3 + 2] = pos[j + 2];
  }
  const O = new Float32Array(v * 3);
  for (let p = 0; p < v; p++) {
    let x = 0,
      y = 0,
      z = 0;
    for (let k = head[p]; k >= 0; k = next[k]) {
      x += N[k * 3];
      y += N[k * 3 + 1];
      z += N[k * 3 + 2];
    }
    const l = Math.sqrt(x * x + y * y + z * z) || 1;
    x /= l;
    y /= l;
    z /= l;
    let c = 1;
    for (let k = head[p]; k >= 0; k = next[k]) c = Math.min(c, N[k * 3] * x + N[k * 3 + 1] * y + N[k * 3 + 2] * z);
    const w = Math.min(1.7, 1 / Math.max(c, 0.3));
    O[p * 3] = x * w;
    O[p * 3 + 1] = y * w;
    O[p * 3 + 2] = z * w;
  }
  const S = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const j = id[i] * 3;
    S[i * 3] = O[j];
    S[i * 3 + 1] = O[j + 1];
    S[i * 3 + 2] = O[j + 2];
  }
  return { lines: L, smooth: S };
}

const moved = (a, { elements: e }, w) => {
  const o = new Float32Array(a.length);
  for (let i = 0; i < a.length; i += 3) {
    const x = a[i],
      y = a[i + 1],
      z = a[i + 2];
    o[i] = e[0] * x + e[4] * y + e[8] * z + e[12] * w;
    o[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13] * w;
    o[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14] * w;
  }
  return o;
};

export class Body {
  constructor() {
    this.p = [];
    this.s = [];
    this.n = [];
    this.sm = [];
    this.e = [];
    this.id = [];
    this.ie = [];
    this.deep = []; // the inside of holes: filled, but without a contour of its own
  }
  add(geo, slot, o = {}) {
    const m = o.m || place(o);
    let edges, smooth, g;
    if (geo.keep) {
      /* a part from the kit: worked out once, then only moved (turned and shifted, never stretched) */
      const k = (geo.known ||= analyse(geo.attributes.position.array, o.crease ?? 27, true));
      g = geo.clone();
      edges = moved(k.lines, m, 1);
      smooth = moved(k.smooth, m, 0);
    } else g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(m);
    const pos = g.attributes.position,
      nor = g.attributes.normal;
    if (!geo.keep) ({ lines: edges, smooth } = analyse(pos.array, o.crease ?? 27));
    const part = [
      pos.array,
      nor.array,
      smooth,
      new Float32Array(pos.count).fill(slot),
      new Float32Array(pos.count).fill(o.id ?? -1),
    ];
    if (o.deep) this.deep.push(part);
    else this.#push(part);
    if (!o.noEdges) {
      this.e.push(edges);
      this.ie.push(new Float32Array(edges.length / 6).fill(o.id ?? -1));
    }
    return this;
  }
  #push([p, n, sm, s, id]) {
    this.p.push(p);
    this.n.push(n);
    this.sm.push(sm);
    this.s.push(s);
    this.id.push(id);
  }
  line(a, b) {
    this.e.push(new Float32Array([...a, ...b]));
    this.ie.push(new Float32Array([-1]));
    return this;
  }
  build({ shadow = false, hull = true, lift = false } = {}) {
    const cat = l => {
      const n = l.reduce((s, a) => s + a.length, 0),
        o = new Float32Array(n);
      let i = 0;
      for (const a of l) {
        o.set(a, i);
        i += a.length;
      }
      return o;
    };
    const solid = this.p.reduce((k, a) => k + a.length / 3, 0);
    this.deep.forEach(q => this.#push(q));
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(cat(this.p), 3));
    g.setAttribute('normal', new T.BufferAttribute(cat(this.n), 3));
    g.setAttribute('aSmooth', new T.BufferAttribute(cat(this.sm), 3));
    g.setAttribute('aSlot', new T.BufferAttribute(cat(this.s), 1));
    const e = cat(this.e),
      l = new T.InstancedBufferGeometry();
    l.setAttribute('position', quad);
    l.setIndex([0, 2, 1, 2, 3, 1]);
    const A = new Float32Array(e.length / 2),
      B = new Float32Array(e.length / 2);
    for (let i = 0; i < e.length / 6; i++) {
      A.set(e.subarray(i * 6, i * 6 + 3), i * 3);
      B.set(e.subarray(i * 6 + 3, i * 6 + 6), i * 3);
    }
    l.setAttribute('iA', new T.InstancedBufferAttribute(A, 3));
    l.setAttribute('iB', new T.InstancedBufferAttribute(B, 3));
    l.instanceCount = e.length / 6;
    let mats = [fillMat, hullMat, edgeMat],
      uLift = null;
    if (lift) {
      uLift = { value: new T.Vector4(-9, 0, 0, 0) };
      g.setAttribute('aId', new T.BufferAttribute(cat(this.id), 1));
      l.setAttribute('aId', new T.InstancedBufferAttribute(cat(this.ie), 1));
      mats = mats.map(m => {
        const c = m.clone();
        c.uniforms = { ...m.uniforms, uLift };
        c.defines = { LIFT: 1 };
        return c;
      });
    }
    g.computeBoundingSphere();
    l.boundingSphere = g.boundingSphere; // the line quads have no size of their own
    const G = new T.Group(),
      add = (geo, mat, order) => {
        const o = new T.Mesh(geo, mat);
        o.frustumCulled = false;
        o.renderOrder = order;
        G.add(o);
        return o;
      };
    if (shadow) add(g, shadowMat, 1);
    G.fill = add(g, mats[0], 2);
    if (hull) {
      const h = new T.BufferGeometry();
      for (const k in g.attributes) h.setAttribute(k, g.attributes[k]);
      h.setDrawRange(0, solid);
      h.boundingSphere = g.boundingSphere;
      G.hull = add(h, mats[1], 3);
    }
    G.edges = add(l, mats[2], 4);
    if (lift) G.lift = uLift.value;
    G.tris = g.attributes.position.count / 3;
    G.segs = l.instanceCount;
    this.p = this.s = this.n = this.sm = this.e = this.id = this.ie = this.deep = null;
    return G;
  }
}
/* ---------- a line that changes every frame: pen traces, dotted assembly lines ---------- */
const traceMat = slot =>
  raw({
    uniforms: { uW: { value: 2.6 }, uBias: { value: 0.0012 }, uSl: { value: slot } },
    vertexShader: edgeMat.vertexShader,
    fragmentShader: `${HEAD} out vec4 o; uniform int uSl; uniform vec3 uInkA,uInkB; ${PAL.replace('uniform vec3 uInkA, uInkB;', '')} ${WIPE} void main(){ bool B=painted(gl_FragCoord.xy); o=vec4(uSl<0?(B?uInkB:uInkA):(B?uPalB[uSl*3+1]:uPalA[uSl*3+1]),1.); }`,
    side: T.DoubleSide,
  });
export class Trace {
  constructor(max, slot = -1, width = 2.6) {
    this.max = max;
    this.A = new Float32Array(max * 3);
    this.B = new Float32Array(max * 3);
    const g = (this.g = new T.InstancedBufferGeometry());
    g.setAttribute('position', quad);
    g.setIndex([0, 2, 1, 2, 3, 1]);
    g.setAttribute('iA', new T.InstancedBufferAttribute(this.A, 3));
    g.setAttribute('iB', new T.InstancedBufferAttribute(this.B, 3));
    g.instanceCount = 0;
    g.boundingSphere = new T.Sphere();
    const m = traceMat(slot);
    m.uniforms.uW.value = width;
    this.o = new T.Mesh(g, m);
    this.o.frustumCulled = false;
    this.o.renderOrder = 5;
  }
  /* pts: [[x,y,z],...] joined; dashed: draw every other segment */
  set(pts, dashed = false) {
    let k = 0;
    for (let i = 0; i + 1 < pts.length && k < this.max; i += dashed ? 2 : 1) {
      this.A.set(pts[i], k * 3);
      this.B.set(pts[i + 1], k * 3);
      k++;
    }
    this.g.instanceCount = k;
    this.g.attributes.iA.needsUpdate = this.g.attributes.iB.needsUpdate = true;
    return this;
  }
}
/* ---------- ink printed on a flat face: draw(ctx, w, h) paints in black on transparent ---------- */
export function print(w, h, draw, { slot = SLOT.white, px = 160 } = {}) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * px);
  c.height = Math.round(h * px);
  const x = c.getContext('2d'),
    tex = new T.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  const m = raw({
    uniforms: { uMap: { value: tex }, uSl: { value: slot } },
    vertexShader: `${HEAD} in vec3 position,normal; in vec2 uv; uniform mat4 modelViewMatrix,projectionMatrix; uniform mat3 normalMatrix; out vec2 vU; out vec3 vN; void main(){ vU=uv; vN=normalMatrix*normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z-=.0006*gl_Position.w; }`,
    fragmentShader: `${HEAD} in vec2 vU; in vec3 vN; out vec4 o; uniform sampler2D uMap; uniform int uSl; uniform vec3 uL; ${PAL} ${WIPE} void main(){ float a=texture(uMap,vU).a; if(a<.02) discard; float d=dot(normalize(vN),uL); int t=d>.72?0:d>.20?1:2; bool B=painted(gl_FragCoord.xy); int k=uSl*3+t; vec3 c=B?uPalB[k]:uPalA[k]; o=vec4(mix(c,B?uInkB:uInkA,a),1.); }`,
    side: T.FrontSide,
  });
  const o = new T.Mesh(new T.PlaneGeometry(w, h), m);
  o.renderOrder = 5;
  o.frustumCulled = false;
  o.redraw = (d = draw) => {
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, c.width, c.height);
    x.scale(px, px);
    x.fillStyle = x.strokeStyle = '#000';
    d(x, w, h);
    tex.needsUpdate = true;
  };
  if (draw) o.redraw();
  return o;
}
export function ground(scene) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const m = new T.Mesh(g, groundMat);
  m.frustumCulled = false;
  m.renderOrder = 0;
  scene.add(m);
  return m;
}
