/* Private AI: an archivist that looks everything up itself and is plugged in nowhere.
   In front the files: sixteen folders on a wheel, each on a hinge of its own. The left motor rocks a lever, a red claw on the lever
   pushes the wheel on by one tooth, a second claw keeps it from running back; and the folder that passes the top falls over by its
   weight and lies open. Then the motor behind works two shafts. The disc on the quick one moves a fork to and fro and with it the whole
   upper body, so that the lens goes along the lines and the eyes go with it. The cam on the slow one lifts a weight in steps: head and lens
   bow down to the page and go on line by line. The lens really magnifies what lies under it, seen from where the visitor stands, and
   where it turns round there is a word in the page. When they look up again the small screen has the answer to that page.
   It lives on its own battery: the plug and a loop of its cable swing in its hand, and the socket is bolted. */
import * as T from 'three';
import { SLOT as S, print } from '../ink.js';
import * as P from '../parts.js';
import { Kit, MINI, Swarm, p, screen } from '../kit.js';
import { Rig, clamp, damp, smooth } from '../rig.js';
export { paint } from './emotion.js';
import { paint } from './emotion.js';

const { TAU } = P,
  H = Math.PI / 2,
  { sin, cos, tan, atan2, hypot, PI } = Math,
  DEG = PI / 180;

/* ---------- where things are. Seen from the left z runs to the right and y up: angles are counted in this plane ---------- */
const N = 16, // folders, and teeth of the ratchet
  STEP = TAU / N,
  AZ = 0.5, // the axle of the files
  AY = 2.24,
  RH = 0.55, // the circle of the hinges
  LEAN = 55 * DEG, // a folder leans so far to either side of its notch
  LONG = 1.0, // of a folder
  WIDE = 1.9,
  A0 = 20 * DEG; // the hinge of the folder that lies open
/* the ratchet */
const RT = 0.8, // tips and roots of its teeth
  RR = 0.66,
  ARM = 2 * p, // both arms of the lever
  KZ = -0.25, // the crank
  KY = 1.02,
  KR = 0.27,
  ROD = 2 * p,
  XL = -1.65, // layers from the inside out: the lever, the rod, the ratchet with its claws
  XS = -1.89,
  XR = -2.2,
  TRACK = [-2.11, -2.29]; // the pushing claw runs on its inner half, the holding claw on the outer one
/* the upper body: it turns about ZB; head and lens arm bow about an axle at BY, BZ */
const ZB = -1.5,
  BY = 4.205,
  BZ = p, // from here on z is counted from ZB
  BOW = 24 * DEG,
  PAGE = 35 * DEG, // so steep lies the open folder
  LENS = [-0.26, 2.235 - BY, 1.84 - ZB - BZ], // over the page, from the axle: a little to the left, because the visitor looks from there
  ROUND = 0.47, // its ring
  NECK = 25 * DEG, // so steep are the neck and the face while it reads
  NOD = 26 * DEG,
  BALL = [-0.615, -0.58], // under the head, from its middle: y and z. On this it can look about
  XA = -1.65,
  GRIP = 0.36, // the hand is so much lower on the page than the lens
  HAND = [2.06, 3.5, 2.78]; // round the cable
/* the shafts behind: the slow one with the cam, the quick one with the disc in its fork */
const Y1 = 1.24,
  Y2 = Y1 + 1.5 * p,
  XG = 0.95,
  XF = 1.25, // the layers of the gears and of the fork
  YAW = 10.3 * DEG, // so far the body turns to either side: from one end of a line to the other
  ECC = XF * sin(YAW),
  RF = 0.385, // the disc: large enough to have a rim round the shaft everywhere
  RO = 0.1, // the wheel that runs on the cam
  R0 = 0.44,
  LIFT = 2 * BZ * tan(BOW / 2);
/* taken apart it comes in two halves, the files to the left and the reader to the right; each goes apart along its own axles */
const FILES = [-1.4, 0.45, 0],
  READER = [0.95, 0.15, 0],
  off = ([x, y, z], a = 0, b = 0, c = 0) => [x + a, y + b, z + c];
const seg = (n, min = 8) => Math.max(min, Math.round(n * P.detail.k));

/* ---------- from the crank to the wheel; everything follows from the angle of the crank ---------- */
const lever = t => {
  const z = KZ + KR * cos(t) - AZ,
    y = KY + KR * sin(t) - AY,
    d = hypot(z, y);
  return atan2(y, z) - Math.acos((ARM * ARM + d * d - ROD * ROD) / (2 * ARM * d));
};
/* the two ends of its swing: DOWN is where a push is over */
const [DOWN, UP] = [1, -1].map(s => {
  let best = 0;
  for (let i = 0; i < 1440; i++) if (s * lever((i / 1440) * TAU) < s * lever(best)) best = (i / 1440) * TAU;
  return best;
});
const LOW = lever(DOWN),
  BACK = ((((DOWN - UP) / TAU) % 1) + 1) % 1; // the part of a turn in which the lever goes back
/* the teeth rise in straight lines and end in a steep side */
const TIP = 0.02,
  edge = a => {
    const b = ((a % STEP) + STEP) % STEP;
    return (RR * RT * sin(STEP)) / (RR * sin(b) + RT * sin(STEP - b));
  };
/* a claw: its pivot is r away from the axle, it is l long and dips by q under the circle of its pivot.
   So far it dips when its tip lies on teeth that are turned by a */
const free = (o, a, q) => {
  const x = o.r - o.l * sin(q),
    y = o.l * cos(q);
  return hypot(x, y) > edge(a - atan2(y, x)) + TIP;
};
const dip = (o, a) => {
  let u = o.q - 0.5;
  while (u < o.q && free(o, a, u + 0.02)) u += 0.02;
  for (let i = 0, h = 0.01; i < 5; i++, h /= 2) if (free(o, a, u + h)) u += h;
  return Math.min(u, o.q);
};
/* a claw whose pivot is r away from the axle, at the angle a. Its tip can pass the point at d, f. At the bottom of a gap it is b further on */
const claw = (r, a, d, f) => {
  const l = hypot(d * cos(f) - r * cos(a), d * sin(f) - r * sin(a)),
    q = Math.asin((r * r + l * l - (RR + TIP) ** 2) / (2 * r * l));
  return { r, a, l, q, b: atan2(l * cos(q), r - l * sin(q)) };
};
/* the pushing claw lies at the foot of a steep side when the lever has come down. The holding claw drops off the same tooth, or one like it,
   a little earlier. Both lie nearly along the rim, so they fall straight into the gap */
const PUSH = claw(ARM, LOW - H, RR + TIP, LOW - H - 50 * DEG),
  FACE = PUSH.a - PUSH.b - 0.002, // a steep side is here whenever the wheel rests
  BEHIND = atan2(0.5, -1),
  HOLD = claw(hypot(1, 0.5), BEHIND, RT + TIP, FACE + STEP * Math.round((BEHIND - 48 * DEG - FACE) / STEP) + 0.012);

/* ---------- one turn of the slow shaft, from 0 to 1: at 0 the head is up ---------- */
const LEFT = 0.11, // here the lens has come to the left end of a line for the first time
  LINE = 0.114, // so much of its way is left for each further line
  ease = (u, a, b) => smooth(clamp((u - a) / (b - a))),
  bowed = u =>
    (1 - 2 * LINE) * (ease(u, -0.02, 0.09) + ease(u, 0.98, 1.09)) +
    LINE * (ease(u, 0.37, 0.43) + ease(u, 0.62, 0.68)) -
    ease(u, 0.87, 0.975),
  bowAt = s => Math.atan(tan(BOW / 2) * (2 * s - 1)) - BOW / 2,
  gaze = u => -Math.asin((ECC / XF) * cos(2 * TAU * (u - LEFT)));

/* ---------- where on the page one looks through the middle of the lens ----------
   ps: the turn of the body, bow: that of the arm, az: from where the visitor looks. Gives the place, to the right of the middle of the page and
   down from the hinge, and how far a step to the right and a step up on the glass go there */
const EL = tan(0.3), // he looks down a little
  LARGE = 2.2, // so much does it magnify
  TOP = 0.14, // here the sheet begins
  spot = [0, 0, 0, 0, 0, 0],
  [up, on] = [cos(PAGE), sin(PAGE)],
  under = (ps, bow, az) => {
    const c = cos(ps),
      s = sin(ps),
      b = bow + PAGE - H,
      far = BZ + LENS[1] * sin(bow) + LENS[2] * cos(bow),
      k = up * EL + on * cos(az),
      put = (i, x, y, z) => {
        const l = (up * y + on * z) / k; // so far it is along the line of sight
        spot[i] = x - sin(az) * l;
        spot[i + 1] = up * z - on * y + (on * EL - up * cos(az)) * l;
      };
    put(
      0,
      LENS[0] * c + far * s,
      BY + LENS[1] * cos(bow) - LENS[2] * sin(bow) - AY - RH * sin(A0) - 0.045 * up,
      ZB + far * c - LENS[0] * s - AZ - RH * cos(A0) - 0.045 * on,
    );
    put(2, c, 0, -s);
    put(4, sin(b) * s, cos(b), sin(b) * c);
    return spot;
  };

/* ---------- shapes the kit does not have ---------- */
const shape = l => new T.Shape(l.map(q => new T.Vector2(...q)));
const arc = (x, y, r, a, b, n) =>
  Array.from({ length: n + 1 }, (_, i) => [x + r * cos(a + ((b - a) * i) / n), y + r * sin(a + ((b - a) * i) / n)]);
const hole = (s, l) => s.holes.push(new T.Path(l.map(q => new T.Vector2(...q))));
const round = (s, r, x = 0, y = 0, n = 12) => hole(s, arc(x, y, r, 0, -TAU, n).slice(1));
/* a hole that grips a cross-shaped axle: in a round one the wheel would slip */
const grip = s => {
  const a = 0.135,
    b = 0.053,
    q = [a, b, a, -b, b, -b, b, -a, -b, -a, -b, -b, -a, -b, -a, b, -b, b, -b, a, b, a, b, b];
  hole(
    s,
    Array.from({ length: 12 }, (_, i) => [q[2 * i], q[2 * i + 1]]),
  );
};

/* a small plate with rounded corners. There are many, so they are only as round as one can see */
const chip = (w, h, d, r) =>
  P.extrude(
    shape(
      [0, 1, 2, 3].flatMap(i => arc([1, -1, -1, 1][i] * (w / 2 - r), [1, 1, -1, -1][i] * (h / 2 - r), r, i * H, i * H + H, 2)),
    ),
    d,
  );

/* the wheel that holds the folders: a round notch for every hinge, its sides stop the folder that leans on them */
function star() {
  const t = 0.032,
    r = 0.06,
    d = Math.asin(t / r),
    /* the point between two notches lies on the line of a folder that leans over as far as it goes */
    top = (RH * sin(LEAN) - t) / (sin(LEAN) * cos(STEP / 2) - cos(LEAN) * sin(STEP / 2)),
    l = [];
  for (let i = 0; i < N; i++) {
    const a = A0 + i * STEP;
    l.push([top * cos(a - STEP / 2), top * sin(a - STEP / 2)]);
    l.push(...arc(RH * cos(a), RH * sin(a), r, a - LEAN - d, a + LEAN + d - TAU, 6));
  }
  const o = shape(l);
  grip(o);
  return P.extrude(o, 0.1);
}
function ratchet() {
  const l = [];
  for (let i = 0; i < N; i++) {
    const a = FACE + i * STEP;
    l.push([RR * cos(a), RR * sin(a)], [RT * cos(a + STEP), RT * sin(a + STEP)]);
  }
  const o = shape(l);
  grip(o);
  for (let i = 0; i < 6; i++) round(o, 0.12, 0.42 * cos((i * TAU) / 6), 0.42 * sin((i * TAU) / 6));
  return P.extrude(o, 0.34);
}
/* the claw reaches over one tooth and down into the gap behind the next. It is drawn as it lies there, from the axle of the wheel */
function hook({ r, b, q }) {
  const at = ([d, c]) => {
    const x = d * cos(c) - r,
      y = -d * sin(c),
      a = H + q;
    return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];
  };
  return P.extrude(
    shape([
      ...[
        [RR + TIP, b],
        [RT + 0.04, b],
        [0.91 * r, b * 0.88],
        [1.02 * r, b * 0.6],
        [r + 0.12, b * 0.2],
      ].map(at),
      ...arc(0, 0, 0.12, q + H * 0.8, q + H * 2.9, 7),
      ...[
        [0.88, b * 0.35],
        [0.86, b * 0.62],
        [0.83, b - 0.26],
        [0.74, b - 0.1],
      ].map(at),
    ]),
    0.15,
  );
}
/* the cam: its edge is worked out from where the wheel of the weight has to be */
function cam() {
  const n = seg(72, 48),
    way = i => {
      const u = i / n,
        r = R0 + LIFT * bowed(((u % 1) + 1) % 1),
        a = H - u * TAU;
      return [r * cos(a), r * sin(a)];
    },
    l = [];
  for (let i = 0; i < n; i++) {
    const q = way(i),
      a = way(i - 0.5),
      b = way(i + 0.5),
      k = RO / hypot(b[0] - a[0], b[1] - a[1]);
    l.unshift([q[0] + (b[1] - a[1]) * k, q[1] - (b[0] - a[0]) * k]);
  }
  const o = shape(l);
  grip(o);
  for (const a of [2.6, 3.9, 5.2]) round(o, 0.08, 0.27 * cos(a), 0.27 * sin(a), 10);
  return P.extrude(o, 0.14);
}

/* ---------- ways to put things into the kit ---------- */
/* everything make() adds belongs to moving part id */
const own = (k, id, make) => {
  k.add = (g, slot, o) => Kit.prototype.add.call(k, g, slot, { ...o, id });
  make(k);
  delete k.add;
};
/* in a place of its own, bent forward by a */
const tilt = (k, at, a, make) => {
  k.at.unshift(k.at[0].clone().multiply(new T.Matrix4().makeRotationX(a).setPosition(...at)));
  make(k);
  k.at.shift();
};
const box = (k, slot, w, h, d, x, y, z, rot) => k.add(P.box(w, h, d), slot, { at: [x, y, z], rot });
const ALONG = { x: [0, 0, H], y: [0, 0, 0], z: [H, 0, 0] };
/* a round bar along the axis f */
const bar = (k, slot, r, l, at, f = 'x', n = 12, r2 = r) => k.add(P.cyl(r, l, n, r2), slot, { at, rot: ALONG[f], crease: 40 });
/* a thin cable */
const wire = (k, pts, n) => k.add(P.tube(pts, 0.05, n, 5), S.black, { noEdges: true });
/* and the plug at its end */
const jack = (k, x, y, z) => k.add(chip(0.22, 0.3, 0.3, 0.05), S.black, { at: [x, y, z] });
/* a small motor: its axle looks along x to the side s */
const servo = (k, x, y, z, s) => {
  k.add(P.slab(0.94, 0.98, 0.34, 0.12, { bevel: 0.03, curve: 4 }), S.white, { at: [x - s * 0.17, y, z], rot: [0, H, 0] })
    .add(P.slab(0.86, 0.9, 0.22, 0.1, { curve: 3 }), S.dark, { at: [x - s * 0.45, y, z], rot: [0, H, 0] })
    .add(P.cyl(0.3, 0.04, 20), S.steel, { at: [x - s * 0.005, y, z], rot: [0, 0, H] });
  for (let i = -1; i < 2; i++) box(k, S.black, 0.03, 0.05, 0.5, x - s * 0.565, y - 0.1 + i * 0.16, z);
};

/* ---------- the folders ---------- */
const COVER = [S.b, S.a, S.b, S.white, S.b, S.d, S.b, S.lcd],
  TAB = [S.d, S.c, S.a, S.d, S.c, S.white, S.a, S.c];
/* what is in them, drawn on a field of eight by eight */
const SIGN = [
  [
    [1, 4, 7, 4, 7, 8, 1, 8, 1, 4],
    [2, 4, 2, 2, 3, 0, 5, 0, 6, 2, 6, 4],
    [4, 5, 4, 7],
  ], // a lock
  [
    [0, 4, 4, 0, 8, 4],
    [1, 4, 1, 8, 7, 8, 7, 4],
    [3, 8, 3, 5, 5, 5, 5, 8],
  ], // a house
  [
    [0, 3, 2, 1, 4, 3, 2, 5, 0, 3],
    [4, 3, 8, 3, 8, 5],
    [6, 3, 6, 5],
  ], // a key
  [
    [0, 2, 8, 2, 8, 7, 0, 7, 0, 2],
    [0, 2, 4, 5, 8, 2],
  ], // a letter
  [
    [1, 2, 6, 2, 6, 7, 1, 7, 1, 2],
    [6, 3, 8, 3, 8, 5, 6, 5],
    [2, 0, 2, 1],
    [4, 0, 4, 1],
  ], // a cup
  [[4, 8, 0, 4, 0, 2, 2, 1, 4, 3, 6, 1, 8, 2, 8, 4, 4, 8]], // a heart
  [
    [0, 5, 1, 3, 2, 1, 6, 1, 7, 3, 8, 5, 8, 7, 0, 7, 0, 5],
    [1, 3, 7, 3],
    [1, 7, 1, 8, 2, 8, 2, 7],
    [6, 7, 6, 8, 7, 8, 7, 7],
  ], // a car
  [
    [2, 0, 6, 0, 8, 2, 8, 6, 6, 8, 2, 8, 0, 6, 0, 2, 2, 0],
    [4, 2, 4, 4, 6, 5],
  ], // a clock
];
/* a folder: x away from its hinge, y the side with the page, z along the axle to the left */
const tabAt = i => 0.66 - 0.33 * (i < 15 ? i % 5 : 2); // no tab behind that of a neighbour
function folder(k, i) {
  const w = WIDE / 2,
    r = 0.12,
    o = shape([
      [0.03, -w],
      [LONG - r, -w],
      ...arc(LONG - r, -w + r, r, -H, 0, 4),
      ...arc(LONG - r, w - r, r, 0, H, 4),
      [0.03, w],
    ]);
  k.add(P.cyl(0.05, WIDE + 0.09, 8), S.dark, { rot: [H, 0, 0] })
    .add(P.up(P.extrude(o, 0.05)), COVER[i % 8])
    .add(chip(0.36, 0.2, 0.125, 0.06), TAB[i % 8], { at: [LONG, 0, tabAt(i)], rot: [H, 0, H] })
    .add(P.box(SH, 0.018, SW), S.white, { at: [TOP + SH / 2, 0.034, 0] });
  if (i % 5 === 2) k.add(P.box(0.2, 0.012, 0.52), S.white, { at: [1.0, 0.031, 0.55], rot: [0, 0.06, 0] });
}

/* ---------- what is printed on them ----------
   print() knows ink and one colour. Here a canvas is painted in black, white, red, blue and green, and every point is mixed from ink, paper
   and the three enamels that these stand for */
const INK = '#000',
  PAPER = '#fff',
  RED = '#f00',
  BLUE = '#00f',
  GOLD = '#0f0', // the orange of the kit
  SW = 1.66, // a sheet
  SH = 0.75;
const coloured = o => {
  const m = o.material;
  m.transparent = true;
  m.fragmentShader = m.fragmentShader
    .replace('float a=texture(uMap,vU).a; if(a<.02) discard;', 'vec4 q=texture(uMap,vU); if(q.a<.02) discard;')
    .replace(
      'o=vec4(mix(c,B?uInkB:uInkA,a),1.);',
      `
#define ENAMEL(s) (B?uPalB[s*3+t]:uPalA[s*3+t])
      float lo=min(q.r,min(q.g,q.b)), hi=max(q.r,max(q.g,q.b)); vec3 w=q.rgb-lo;
      o=vec4((ENAMEL(${S.white})*lo+ENAMEL(${S.d})*w.r+ENAMEL(${S.a})*w.g+ENAMEL(${S.c})*w.b+(B?uInkB:uInkA)*(1.-hi))/(lo+w.r+w.g+w.b+1.-hi),q.a);`,
    );
  return o;
};
const rect = (c, x, y, w, h, color = INK) => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};
const line = (c, width, color, pts, closed) => {
  c.lineWidth = width;
  c.strokeStyle = c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  if (closed) c.closePath();
  if (width) c.stroke();
  else c.fill();
};
/* capitals h high; x is where they begin or, centred, their middle; they are squeezed into the room there is */
const type = (c, text, x, y, h, room, color = INK, align = 'center') => {
  c.save();
  c.translate(x, y + h / 2);
  c.scale(h / 70, h / 70);
  c.font = '900 100px Anybody, sans-serif';
  c.textAlign = align;
  c.fillStyle = color;
  c.fillText(text, 0, 0, (room * 70) / h);
  c.restore();
};
const icon = (c, i, x, y, s, color, width = 1) => {
  c.save();
  c.translate(x, y);
  c.scale(s / 8, s / 8);
  c.lineJoin = c.lineCap = 'round';
  for (const l of SIGN[i]) line(c, width, color, l);
  c.restore();
};
/* a line of writing: words of different length, from x to e */
const text = (c, x, e, y, seed, h = 0.03) => {
  for (let i = 0; x < e - 0.05; i++) {
    const l = Math.min(0.09 + ((seed * 7 + i * 11) % 6) * 0.035, e - x);
    rect(c, x, y - h / 2, l, h);
    x += l + 0.045;
  }
};
const HUE = [RED, BLUE, GOLD, RED, BLUE, INK, GOLD, BLUE], // as their tabs
  TITLE = ['SECRET', 'OFFICE', 'KEYS', 'MAIL', 'COFFEE', 'HEALTH', 'CARS', 'HOURS'],
  /* these words stand where the lens turns round and is slow: at both ends of the first line and at the left end of the second */
  SAYS = [
    ['DATA', 'STAYS', 'HOME'],
    ['NO', 'CLOUD', 'TODAY'],
    ['I LOOK', 'IT UP', 'MYSELF'],
    ['NOT', 'SURE?', 'SAY SO'],
  ],
  ROW = [0.17, 0.295, 0.432]; // the three lines that it reads
/* and at the right end of the third a sign: a heart, a sun, a tick, a question mark */
const MARK = [
  (c, x, y) =>
    line(
      c,
      0,
      RED,
      [0, 0.07, -0.075, -0.01, -0.06, -0.055, -0.025, -0.06, 0, -0.03, 0.025, -0.06, 0.06, -0.055, 0.075, -0.01].map(
        (v, i) => v + (i % 2 ? y : x),
      ),
    ),
  (c, x, y) => {
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      line(c, 0.018, GOLD, [x + 0.062 * cos(a), y + 0.062 * sin(a), x + 0.088 * cos(a), y + 0.088 * sin(a)]);
    }
    c.beginPath();
    c.arc(x, y, 0.045, 0, TAU);
    c.fill();
  },
  (c, x, y) => line(c, 0.034, BLUE, [x - 0.07, y, x - 0.02, y + 0.05, x + 0.075, y - 0.06]),
  (c, x, y) => type(c, '?', x, y, 0.13, 0.2, RED),
];
/* under the writing every sheet has a picture of its own */
const PICTURE = [
  c => {
    rect(c, 0.1, 0.52, 0.62, 0.055);
    rect(c, 0.77, 0.52, 0.2, 0.055);
    rect(c, 0.1, 0.61, 0.28, 0.055);
    rect(c, 0.43, 0.61, 0.5, 0.055);
    stamp(c, 'TOP SECRET', 1.3, 0.6, 0.075);
  }, // most of it is blackened
  c => {
    line(c, 0.022, INK, [0.1, 0.52, 1.0, 0.52, 1.0, 0.7, 0.1, 0.7], true);
    line(c, 0.022, INK, [0.42, 0.52, 0.42, 0.63]);
    line(c, 0.022, INK, [0.7, 0.7, 0.7, 0.6, 0.86, 0.6]);
    rect(c, 0.16, 0.56, 0.15, 0.08, BLUE);
    rect(c, 0.5, 0.56, 0.1, 0.08, GOLD);
    rect(c, 0.78, 0.635, 0.14, 0.035, RED);
    text(c, 1.12, 1.55, 0.56, 3);
    text(c, 1.12, 1.4, 0.65, 5);
  }, // a plan of the rooms
  c => [GOLD, RED, BLUE, INK, GOLD].forEach((h, i) => icon(c, 2, 0.12 + i * 0.31, 0.52, 0.2, h, 1.2)),
  c => {
    for (let i = 0; i < 9; i++)
      line(c, 0, i % 2 ? RED : BLUE, [i * 0.2, 0.66, 0.1 + i * 0.2, 0.66, 0.06 + i * 0.2, 0.74, i * 0.2 - 0.04, 0.74]);
    text(c, 0.1, 0.9, 0.55, 2);
    rect(c, 1.36, 0.505, 0.2, 0.125, GOLD);
    icon(c, 5, 1.415, 0.525, 0.09, PAPER, 1.6);
  }, // an airmail letter
  c => {
    [RED, BLUE, GOLD, BLUE].forEach((h, i) => icon(c, 4, 0.1 + i * 0.22, 0.53, 0.15, h, 1.1));
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 4; i++) rect(c, 1.06 + j * 0.24 + i * 0.04, 0.54, 0.016, 0.14);
      line(c, 0.016, INK, [1.03 + j * 0.24, 0.66, 1.21 + j * 0.24, 0.56]);
    }
  }, // who had how many cups
  c =>
    line(
      c,
      0.026,
      RED,
      [
        0.08, 0.62, 0.2, 0.62, 0.26, 0.57, 0.32, 0.62, 0.38, 0.62, 0.42, 0.7, 0.48, 0.5, 0.55, 0.72, 0.6, 0.62, 0.72, 0.62, 0.78,
        0.57, 0.84, 0.62, 0.9, 0.62, 0.94, 0.7, 1.0, 0.5, 1.07, 0.72, 1.12, 0.62, 1.58, 0.62,
      ],
    ),
  c => {
    rect(c, 0, 0.655, SW, 0.085);
    for (let i = 0; i < 9; i++) rect(c, 0.05 + i * 0.19, 0.688, 0.1, 0.02, PAPER);
    icon(c, 6, 0.3, 0.5, 0.16, RED, 1.1);
    icon(c, 6, 1.06, 0.5, 0.16, BLUE, 1.1);
  },
  c => {
    [5, 8, 6, 9, 7, 3, 1].forEach((h, i) => rect(c, 0.12 + i * 0.13, 0.7 - h * 0.021, 0.09, h * 0.021, i > 4 ? GOLD : BLUE));
    line(c, 0.018, INK, [0.08, 0.705, 1.04, 0.705]);
    icon(c, 7, 1.4, 0.52, 0.17, INK, 0.9);
  }, // a week
];
const stamp = (c, word, x, y, h) => {
  c.save();
  c.translate(x, y);
  c.rotate(-0.1);
  const w = h * 6.2;
  line(c, 0.02, RED, [-w / 2, -h, w / 2, -h, w / 2, h, -w / 2, h], true);
  type(c, word, 0, 0, h, w - 0.08, RED);
  c.restore();
};
function sheet(c, i, white = true) {
  if (white) rect(c, 0, 0, SW, SH, PAPER);
  rect(c, 0, 0, SW, 0.088, HUE[i % 8]);
  type(c, TITLE[i % 8], 0.1, 0.044, 0.052, 1, PAPER, 'left');
  const [a, b, d] = SAYS[i % 4];
  type(c, a, 0.21, ROW[0], 0.085, 0.24);
  text(c, 0.38, 1.33, ROW[0], i);
  type(c, b, 1.5, ROW[0], 0.085, 0.24);
  type(c, d, 0.16, ROW[1], 0.085, 0.24);
  text(c, 0.33, 1.58, ROW[1], i + 3);
  text(c, 0.05, 1.15, ROW[2], i + 1);
  MARK[i % 4](c, 1.31, ROW[2]);
  PICTURE[i % 8](c);
}
/* the outside, from its edge down to the hinge */
function cover(c, i) {
  line(c, 0, PAPER, [0.2, 0.1, 1.46, 0.1, 1.46, 0.5, 0.2, 0.5], true);
  rect(c, 0.2, 0.1, 0.4, 0.4, HUE[i % 8]);
  icon(c, i % 8, 0.28, 0.18, 0.24, PAPER, 1.1);
  type(c, TITLE[i % 8], 0.68, 0.23, 0.115, 0.7, INK, 'left');
  text(c, 0.68, 1.36, 0.39, i);
  line(c, 0.022, INK, [0.2, 0.1, 1.46, 0.1, 1.46, 0.5, 0.2, 0.5], true);
  if ('02347'.includes(i % 8)) stamp(c, 'PRIVATE', 1.12, 0.62, 0.075);
}
/* all of it on one large sheet: eight pages, eight covers, a letter for every tab; and for the head the cards in its hair and the numbers of
   its two drawers */
const GAP = 0.04,
  CW = SW + GAP,
  CH = SH + GAP,
  AW = 4 * CW,
  AH = 4 * CH + 0.5;
const poster = c => {
  const put = (x, y, w, h, draw) => {
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    draw();
    c.restore();
  };
  for (let i = 0; i < 8; i++) {
    const x = (i % 4) * CW,
      y = (i >> 2) * CH;
    put(x, y, SW, SH, () => sheet(c, i));
    put(x, y + 2 * CH, SW, SH, () => cover(c, i));
  }
  const card = (word, x, y, w, h, tall, back, color) =>
    put(x, y, w, h, () => {
      if (back) rect(c, 0, 0, w, h, back);
      type(c, word, w / 2, h / 2, tall, w, color);
    });
  for (let i = 0; i < N; i++) {
    const h = HUE[i % 8];
    card(String.fromCharCode(65 + i), i * 0.4, 4 * CH, 0.3, 0.16, 0.11, h === INK ? PAPER : h, h === INK ? INK : PAPER);
  }
  /* the cards in its hair. The last two are the backs of the first and the last: so its name is right from behind too */
  [RED, BLUE, GOLD, '', '', RED, ''].forEach((h, i) =>
    card('KEVENNK'[i], i * 0.4, 4 * CH + 0.2, 0.3, 0.24, 0.16, h, h ? PAPER : INK),
  );
  ['I', 'II'].forEach((n, i) => card(n, 3 + i * 0.5, 4 * CH + 0.2, 0.4, 0.16, 0.11, PAPER, INK));
};
/* fields cut out of it and stuck on: which part they go along with, the upper left corner, the way along the upper edge and down the left one,
   and the place on the sheet */
function stuck(o, list) {
  const pos = [],
    nor = [],
    uv = [],
    id = [],
    n = new T.Vector3();
  for (const [i, at, a, b, u, v, w, h] of list) {
    n.set(...b)
      .cross(new T.Vector3(...a))
      .normalize();
    for (const [x, y] of [
      [0, 0],
      [0, 1],
      [1, 1],
      [0, 0],
      [1, 1],
      [1, 0],
    ]) {
      pos.push(...at.map((q, k) => q + a[k] * x + b[k] * y));
      nor.push(n.x, n.y, n.z);
      uv.push((u + w * x) / AW, 1 - (v + h * y) / AH);
      id.push(i);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('aId', new T.Float32BufferAttribute(id, 1));
  o.geometry = g;
  return o;
}
/* a print that goes along with the parts of a Swarm */
function carried(o, move) {
  const m = o.material;
  m.uniforms.uMove = { value: move };
  m.vertexShader = m.vertexShader
    .replace(
      'void main',
      `in float aId; uniform vec4 uMove[${move.length}];
      vec3 turned(vec3 q){ float a=uMove[int(aId+.5)].w; return vec3(cos(a)*q.x-sin(a)*q.y, sin(a)*q.x+cos(a)*q.y, q.z); }
      void main`,
    )
    .replace('normalMatrix*normal', 'normalMatrix*turned(normal)')
    .replace('vec4(position,1.)', 'vec4(turned(position)+uMove[int(aId+.5)].xyz,1.)');
  return o;
}

const ART = {
  yes: ['.......#', '......##', '#....##.', '##..##..', '.####...', '..##....'],
  glad: ['.##...##.', '.##...##.', '.##...##.', '.........', '#.......#', '##.....##', '.#######.'],
  ask: ['.#####.', '##...##', '....##.', '...##..', '.......', '...##..'],
  mail: ['###########', '##.......##', '#.#.....#.#', '#..#...#..#', '#...###...#', '#.........#', '###########'],
};
/* one round dot for every line it has read */
['one', 'two', 'three'].forEach((name, i) => {
  ART[name] = ['.##.', '####', '####', '.##.'].map(row => [0, 1, 2].map(j => (j > i ? '....' : row)).join('..'));
});

export default function archive() {
  const rig = new Rig({
    paint,
    views: {
      main: { az: -0.42, el: 0.3, span: [5.7, 5.4], at: [0.05, 1.9, 0] },
      open: { az: -0.42, el: 0.3, span: [7.9, 7.4], at: [-0.1, 2.8, 0] },
    },
  });
  rig.root.scale.setScalar(MINI);
  rig.add(new Kit().base().build(), { from: [0, -7, 0], at: 0 });

  /* ---------- the frame of the files, in two halves, and the motor that turns them ---------- */
  const near = new Kit();
  near.bent(
    [
      [0, 0],
      [0, 4],
      [-2, 4],
    ],
    S.dark,
    [-1.25, 0.74, 0.5],
    { face: '-x', full: [3] },
  );
  servo(near, -1.56, KY, KZ, -1);
  /* it stands on a plate, and a pin holds the plate on the base */
  box(near, S.steel, 0.4, 0.05, 1.44, -1.25, 0.503, -0.47);
  bar(near, S.black, 0.15, 0.05, [-1.25, 0.55, -1.0], 'y');
  jack(near, -2.6, 0.72, 0.67);
  wire(
    near,
    [
      [-2.6, 0.72, 0.56],
      [-2.61, 0.68, 0.3],
      [-2.6, 0.55, -0.25],
      [-2.38, 0.56, -0.92],
      [-1.66, 0.8, -1.08],
      [-1.12, 1.2, -0.7],
    ],
    26,
  );
  rig.add(near.build(), { from: [-8, 0, 0], at: 0.35, out: off(FILES, -1.0) });
  rig.add(new Kit().beam(4, S.dark, [1.25, 0.74, 0.5], { face: 'x', a: H }).build(), {
    from: [8, 0, 0],
    at: 0.35,
    out: off(FILES, 0.45),
  });

  /* ---------- the wheel: two stars on a drum, and at the ends two discs in which the pins of the folders sit ---------- */
  const wheel = new Swarm(3),
    wk = new Kit();
  own(wk, 0, k => {
    k.axle(3.95, [0, 0, 0.475]).add(P.cyl(0.4, 1.9, 24), S.dark, { rot: [H, 0, 0] });
    for (const z of [-0.5, 0.5]) k.add(star(), S.white, { at: [0, 0, z] });
  });
  for (const i of [1, 2]) own(wk, i, k => bar(k, S.steel, 0.62, 0.025, [0, 0, 0], 'z', 28));
  const drum = rig.add(wheel.dress(wk.build({ lift: true })), { from: [0, 0, 9], at: 0.1, out: FILES });
  drum.position.set(0, AY, AZ);
  drum.rotation.y = -H;

  /* ---------- the folders ---------- */
  const files = new Swarm(N),
    fk = new Kit();
  for (let i = 0; i < N; i++) own(fk, i, k => folder(k, i));
  const fan = rig.add(files.dress(fk.build({ lift: true })), { from: [0, 0, 9], at: 0.1, out: FILES });
  const sharp = Math.min(1, P.detail.k + 0.1), // a small screen needs fewer pixels
    paper = coloured(print(AW, AH, poster, { px: 180 * sharp })),
    fields = [];
  for (let i = 0; i < N; i++) {
    const x = (i % 4) * CW,
      y = ((i % 8) >> 2) * CH,
      z = tabAt(i) + 0.15,
      tab = [i * 0.4, 4 * CH, 0.3, 0.16];
    fields.push(
      [i, [TOP + 0.01, 0.046, SW / 2 - 0.01], [0, 0, 0.02 - SW], [SH - 0.02, 0, 0], x + 0.01, y + 0.01, SW - 0.02, SH - 0.02],
      [i, [LONG - 0.03, -0.029, SW / 2], [0, 0, -SW], [-SH, 0, 0], x, y + 2 * CH, SW, SH],
      [i, [LONG - 0.08, 0.0655, z], [0, 0, -0.3], [0.16, 0, 0], ...tab],
      [i, [LONG + 0.08, -0.0655, z], [0, 0, -0.3], [-0.16, 0, 0], ...tab],
    );
  }
  fan.add(carried(stuck(paper, fields), files.move));
  rig.anchor('files', fan, [0.5, 1.2, 0.35]);
  fan.position.set(0, AY, AZ);
  fan.rotation.y = -H;

  /* ---------- the works on the left: crank, rod, lever, claws ---------- */
  const works = new Swarm(6),
    lk = new Kit();
  own(lk, 0, k => {
    k.add(P.cyl(0.42, 0.14, 26), S.a, { rot: [H, 0, 0] });
    k.axle(0.24, [0, 0, 0]);
    bar(k, S.black, 0.1, 0.44, [KR, 0, 0.17], 'z');
  });
  own(lk, 1, k => k.beam(3, S.steel, [0, 0, 0], { d: 0.2 }));
  own(lk, 2, k => {
    k.bent(
      [
        [2, 0],
        [0, 0],
        [0, -2],
      ],
      S.white,
      [0, 0, 0],
      { d: 0.24 },
    );
    bar(k, S.black, 0.1, 0.52, [ARM, 0, 0.12], 'z');
  });
  own(lk, 3, k => {
    k.add(hook(PUSH), S.d);
    bar(k, S.black, 0.1, 0.68, [0, 0, -0.25], 'z');
  });
  own(lk, 4, k => {
    k.add(hook(HOLD), S.d);
    bar(k, S.black, 0.1, 1.38, [0, 0, -0.6], 'z');
  });
  own(lk, 5, k => k.add(ratchet(), S.a));
  const left = rig.add(works.dress(lk.build({ lift: true })), { from: [-8, 0, 0], at: 0.5, out: off(FILES, -1.15) });
  left.rotation.y = -H;

  /* ---------- behind: two columns, two shafts and a motor ---------- */
  const back = new Kit();
  for (const s of [-1, 1]) back.beam(5, S.dark, [s * p, 0.74, ZB], { face: 'x', a: H, full: [1] });
  back
    .beam(3, S.steel, [-p, 3.14, ZB], { face: 'y', d: 0.33, full: [0, 2] })
    .beam(2, S.dark, [2.12, 0.74, ZB], { face: 'x', a: H });
  servo(back, 1.78, Y2, ZB, -1);
  wire(
    back,
    [
      [-1.1, 0.73, -0.94],
      [-1.04, 0.66, -1.08],
      [-0.75, 0.55, -1.13],
      [0, 0.54, -1.13],
      [1.3, 0.54, -1.1],
      [1.95, 0.72, -1.0],
      [2.2, 1.3, -0.96],
      [2.22, 1.78, -1.07],
    ],
    30,
  );
  jack(back, -1.1, 0.75, -0.83);
  box(back, S.steel, 0.5, 0.03, 0.5, 2.1, 1.4875, ZB); // on this the motor stands
  rig.add(back.build(), { from: [0, -6, -3], at: 0.12, out: READER });
  const shafts = new Swarm(2),
    sk = new Kit(),
    mesh = P.mesh(H, 0, 16, 8);
  own(sk, 0, k => k.axle(2.0, [0, 0, -0.15]).add(cam(), S.a, { crease: 40 }).gear(16, S.steel, [0, 0, -XG], { d: 0.24 }));
  own(sk, 1, k => {
    const a = 2 * TAU * LEFT - mesh;
    k.axle(1.0, [0, 0, -1.3])
      .gear(8, S.a, [0, 0, -XG], { d: 0.24 })
      .add(P.cyl(RF, 0.2, 28), S.d, { at: [ECC * cos(a), ECC * sin(a), -XF], rot: [H, 0, 0] });
  });
  const pair = rig.add(shafts.dress(sk.build({ lift: true })), { from: [0, 0, -9], at: 0.3, out: READER });
  pair.rotation.y = -H;
  pair.position.z = ZB;
  /* the weight: a rod with a wheel that runs on the cam. Its upper end holds on to a pin in the neck */
  const wt = new Kit(),
    top = BY - LIFT / 2 - Y1 - R0;
  wt.axle(top - 0.24, [0, top / 2 + 0.02, 0], { face: 'y', r: 0.1 }).add(P.cyl(RO, 0.12, 16), S.white, { rot: [0, 0, H] });
  bar(wt, S.steel, 0.23, 0.5, [0, 0.66, 0], 'y', 20);
  bar(wt, S.dark, 0.19, 0.1, [0, 0.96, 0], 'y', 20);
  /* the clip lets go of the pin only when somebody pulls: that is how it comes apart */
  wt.add(P.extrude(shape([...arc(0, 0, 0.12, 2.41, 7.01, 12), ...arc(0, 0, 0.087, 7.01, 2.41, 12)]), 0.05), S.dark, {
    at: [0, top, 0],
    rot: [0, H, 0],
  });
  bar(wt, S.black, 0.045, 0.3, [0, 0, 0], 'x', 8);
  for (const s of [-1, 1]) box(wt, S.dark, 0.05, 0.3, 0.2, s * 0.11, 0.07, 0);
  box(wt, S.dark, 0.27, 0.1, 0.23, 0, 0.27, 0);
  const weight = rig.add(wt.build(), { from: [0, 8, 0], at: 0.4, out: READER });

  /* ---------- the upper body. All of it turns about the rod of the weight ---------- */
  const turning = [],
    /* taken apart it all rises, and each part goes on from there: at first slide along the axle of the shoulders, whichever way the body is
       turned, and when the axles have left their holes, lift upwards */
    upper = (o, how, slide = 0, lift = 0) => {
      const g = new T.Group();
      g.add(o);
      g.position.z = ZB;
      turning.push({ g, o, slide, lift, x: o.position.x, y: o.position.y });
      rig.add(g, { ...how, out: off(READER, 0, 1.5) });
      return o;
    };
  const bk = new Kit(),
    plate = P.roundRect(1.6, 1.25, 0.2);
  round(plate, 0.13, 0, -0.2); // the rod of the weight goes through it
  bk.add(P.extrude(plate, 0.14, { curve: 5 }), S.steel, { at: [0, 3.4, 0.2], rot: [H, 0, 0] }).beam(7, S.white, [-1.5, 3.62, 0], {
    face: 'y',
    d: 0.3,
    plus: [0],
  });
  for (const s of [-1, 1])
    bk.beam(2, S.dark, [s * 0.62, 3.705, BZ], { face: 'x', a: H, d: 0.24, ...(s < 0 ? { full: [0] } : { plus: [0] }) });
  /* the fork */
  bk.beam(3, S.dark, [XF, 3.24, 0.5], { face: 'y', a: H, full: [0, 1, 2] });
  for (const s of [-1, 1]) bk.axle(1.9, [XF, 2.5, s * p], { face: 'y', r: 0.1 });
  upper(bk.build(), { from: [0, 8, 0], at: 0.5 });
  /* the arm that holds the plug, on the lower axle of the shoulders */
  const ak = new Kit(),
    sy = 3.705;
  {
    const d = hypot(HAND[2] - BZ, HAND[1] - sy),
      a = atan2(HAND[1] - sy, HAND[2] - BZ),
      b = Math.acos(d / 2 / (2.5 * p));
    ak.bent(
      [
        [0, 0],
        [2.5 * cos(a - b), 2.5 * sin(a - b)],
        [(HAND[2] - BZ) / p, (HAND[1] - sy) / p],
      ],
      S.white,
      [1.65, sy, BZ],
      { face: '-x', d: 0.3, full: [0] },
    );
  }
  ak.axle(1.45, [1.145, sy, BZ], { face: 'x' }).add(chip(0.3, 0.42, 0.12, 0.06), S.dark, {
    at: [1.86, HAND[1], HAND[2]],
    rot: [0, H, 0],
  });
  /* what it holds of the cable, and over it a sleeve in which the loop begins */
  bar(ak, S.c, 0.09, 0.62, [HAND[0], HAND[1] + 0.09, HAND[2]], 'y', 10);
  bar(ak, S.dark, 0.13, 0.16, [HAND[0], HAND[1] + 0.35, HAND[2]], 'y');
  /* two fingers round the cable, and a thumb from the other side */
  const finger = (a, b) =>
    P.up(
      P.extrude(
        shape([
          ...arc(0, 0, 0.2, a, b, 10),
          ...arc(0.15 * cos(b), 0.15 * sin(b), 0.05, b, b + PI, 3),
          ...arc(0, 0, 0.1, b, a, 10),
        ]),
        0.11,
      ),
    );
  for (const y of [0.13, -0.13]) ak.add(finger(-PI, 0.35 * PI), S.a, { at: [HAND[0], HAND[1] + y, HAND[2]], crease: 40 });
  ak.add(finger(-PI, 0.2 * PI), S.a, { at: HAND, rot: [PI, 0, 0], crease: 40 });
  upper(ak.build(), { from: [8, 0, 0], at: 0.7 }, 0.85);
  /* the display on a stick */
  const sign = new T.Group();
  const dk = new Kit();
  dk.panelScreen([0, 0, 0], 1.5, 1.2)
    .axle(1.2, [0.4, -1.1, -0.2], { face: 'y' })
    .add(P.slab(1.16, 0.86, 0.08, 0.1, { curve: 4 }), S.dark, { at: [0, 0, -0.48] })
    /* what it says comes out of a mouth: the tip of a speech bubble */
    .add(
      P.extrude(
        shape([
          [0.74, -0.5],
          [1.02, -0.56],
          [0.74, -0.18],
        ]),
        0.28,
      ),
      S.white,
      { at: [0, 0, -0.2] },
    );
  for (let i = -1; i < 2; i++) box(dk, S.black, 0.7, 0.06, 0.03, 0, i * 0.17, -0.53);
  sign.add(dk.build());
  const lcd = screen(1.1, 0.8);
  lcd.position.z = 0.118;
  sign.add(lcd);
  sign.position.set(-1.9, 5.12, 0.2);
  upper(sign, { from: [0, 8, 0], at: 0.75 }, 0, 0.55);

  /* the head and the arm with the lens are fixed to one axle. They are drawn bowed over the page, with this axle in the origin */
  const nk = new Kit();
  for (const s of [-1, 1])
    nk.bent(
      [
        [-cos(BOW / 2), sin(BOW / 2)],
        [0, 0],
        [2 * cos(NECK), 2 * sin(NECK)],
      ],
      S.a,
      [s * 0.23, 0, 0],
      { face: '-x', d: 0.2, full: [0, 3], plus: [1] },
    );
  bar(nk, S.black, 0.07, 0.72, [0, p * sin(BOW / 2), -p * cos(BOW / 2)]);
  /* at the end of the neck there is a ball, and the head sits on it. A visitor's hand can turn it */
  const NAPE = [2 * p * sin(NECK), 2 * p * cos(NECK)];
  tilt(nk, [0, ...NAPE], NOD, k => {
    k.add(chip(0.34, 0.32, 0.22, 0.13), S.dark, { at: [0, 0.01, 0], rot: [0, H, 0] });
    k.add(P.ball(0.15, 14, 8), S.steel, { at: [0, 0.3, 0], noEdges: true });
    bar(k, S.black, 0.09, 0.72, [0, 0, 0]);
  });
  const head = new T.Group(),
    joint = new T.Group(),
    skull = theHead(paper);
  joint.position.set(0, NAPE[0] + 0.3 * cos(NOD), NAPE[1] + 0.3 * sin(NOD));
  joint.rotation.x = NOD;
  skull.rotation.order = 'YXZ';
  joint.add(skull);
  head.add(nk.build(), joint);
  head.position.set(0, BY, BZ);
  upper(head, { from: [0, 8, 0], at: 0.7 }, 0, 0.6);
  const mk = new Kit(),
    hy = LENS[1] - GRIP * sin(PAGE),
    hz = LENS[2] + GRIP * cos(PAGE);
  {
    /* a long way to the elbow and three holes to the hand, so that it keeps clear of the lever when it swings to the left */
    const d = hypot(hz, hy) / p,
      l = 6,
      a = atan2(hy, hz),
      b = Math.acos((l * l + d * d - 9) / (2 * l * d));
    mk.bent(
      [
        [0, 0],
        [l * cos(a + b), l * sin(a + b)],
        [hz / p, hy / p],
      ],
      S.white,
      [XA, 0, 0],
      { face: '-x', d: 0.24, full: [0, 9] },
    );
  }
  mk.axle(2.75, [-0.55, 0, 0], { face: 'x' }).add(P.ball(0.19, 16, 10), S.dark, { at: [XA + 0.26, hy, hz], noEdges: true });
  bar(mk, S.black, 0.1, 0.4, [XA + 0.05, hy, hz]);
  tilt(mk, LENS, PAGE - H, k => {
    const hand = XA + 0.26 - LENS[0], // from the lens
      x = hand + ROUND - 0.03,
      a = atan2(GRIP, -x);
    k.add(P.torus(ROUND, 0.065, 38, 6), S.a, { noEdges: true })
      .add(P.cyl(ROUND - 0.03, 0.04, 38), S.b, { at: [0, 0, -0.015], rot: [H, 0, 0] })
      .add(P.slab(0.05, 0.2, 0.02, 0.025, { curve: 2 }), S.white, { at: [-0.24, 0.17, 0.022], rot: [0, 0, -0.7], noEdges: true })
      .add(P.slab(0.05, 0.09, 0.02, 0.025, { curve: 2 }), S.white, {
        at: [-0.13, 0.265, 0.022],
        rot: [0, 0, -0.95],
        noEdges: true,
      })
      .add(P.cyl(0.08, hypot(x, GRIP) + 0.06, 12), S.black, {
        at: [(hand - ROUND + 0.03) / 2, -GRIP / 2 - 0.02, 0],
        rot: [0, 0, H + a],
        crease: 40,
      });
  });
  const arm = new T.Group();
  arm.add(mk.build());
  arm.position.set(0, BY, BZ);
  upper(arm, { from: [-8, 0, 0], at: 0.8 }, -1.65, 0.65);
  rig.anchor('eye', arm, [LENS[0] + ROUND, LENS[1], LENS[2]]);
  /* what one sees through the lens: the page under it, large */
  const EDGE = 0.03, // round the sheet there is nothing
    LW = SW + 2 * EDGE,
    LH = SH + 2 * EDGE,
    words = coloured(print(LW, LH, null, { px: 270 * sharp })),
    glass = new T.CircleGeometry(ROUND - 0.055, 38),
    uv = glass.attributes.uv,
    dot = glass.attributes.position;
  words.geometry = glass;
  const through = new T.Group();
  through.position.set(LENS[0], LENS[1], LENS[2]);
  through.rotation.x = PAGE - H;
  words.position.z = 0.012;
  through.add(words);
  arm.add(through);

  /* ---------- the plug on its thick cable ---------- */
  const plug = thePlug();
  rig.anchor('plug', plug, [0, -1.42, 0]); // under its pins: the name hides nothing of it
  plug.position.set(HAND[0], HAND[1] - 0.2, HAND[2]);
  upper(plug, { from: [8, 0, 0], at: 0.8 }, 0.85);
  /* the loop hangs from two places, the back and the hand, and swings about the line through them like a skipping rope */
  const loop = new T.Group(),
    BACKEND = [1.0, 3.63, -0.42],
    rope = new T.Vector3(HAND[0] - BACKEND[0], HAND[1] + 0.34 - BACKEND[1], HAND[2] - BACKEND[2]).normalize(),
    ck = new Kit();
  ck.cable(
    [
      [1.0, 3.63, -0.36],
      [1.04, 3.62, -0.74],
      [1.32, 3.5, -0.93],
      [1.78, 3.34, -0.72],
      [2.25, 3.16, -0.2],
      [2.58, 2.82, 0.42],
      [2.74, 2.26, 1.02],
      [2.78, 1.8, 1.62],
      [2.79, 2.14, 2.1],
      [2.76, 3.0, 2.26],
      [2.68, 3.74, 2.36],
      [2.44, 4.2, 2.56],
      [2.14, 4.18, 2.74],
      [HAND[0], 3.98, HAND[2]],
      [HAND[0], 3.8, HAND[2]],
    ].map(q => q.map((v, i) => v - BACKEND[i])),
    { slot: S.c, r: 0.09, n: 66 },
  );
  bar(ck, S.dark, 0.14, 0.19, [0, 0, 0.08], 'z');
  loop.add(ck.build());
  loop.position.set(...BACKEND);
  const hung = new T.Group();
  hung.add(loop);
  upper(hung, { from: [8, 0, 0], at: 0.75 }, 0.85);
  rig.add(theSocket().build(), { from: [8, 0, 0], at: 0.8, out: [0.7, 0, 0.7] });
  rig.add(theBattery().build(), { from: [-8, 0, 0], at: 0.8, out: [-0.9, 0, 1.1] });

  /* ---------- running ---------- */
  let turn = 0, // of the crank, in whole turns: at 0 a push is over
    read = 0, // of the slow shaft: at 0 the head is up
    reading = true, // the two motors take turns
    todo = 1, // so many folders on, and the page that lies open then is read
    hunt = false, // a question has come in
    keen = false, // and this is the page with the answer
    rush = 0,
    lies = true, // the folder in front has come to rest. Only then the lens may come down
    before = null,
    was = 0,
    page = -1, // it is in the lens
    word = '',
    answer = 'glad',
    yaw = -0.4,
    pitch = 0,
    bob = 0,
    bv = 0,
    lag = 0,
    lv = 0;
  const say = w => w !== word && lcd.show(ART[(word = w)]);
  /* a folder: how far it leans from its notch, how fast it swings. Where they rest when folder n lies open: */
  const lean = Array.from({ length: N }, () => ({ d: 0, v: 0 })),
    settle = n => {
      for (let i = 0; i < N; i++) {
        const q = lean[(i + n) % N];
        q.d = i && i < 8 ? LEAN : clamp((i ? TAU : 0) - H - A0 - i * STEP, -LEAN, LEAN);
        q.v = 0;
      }
    };
  settle(0);
  const paws = [PUSH, HOLD].map(o => ({ q: o.q, v: 0 }));
  const CRANK = 1.7, // so much faster than the shaft of the page turns the crank, and the slow shaft
    ANSWERS = ['yes', 'glad', 'yes', 'ask']; // what it says to a page. To some questions there is no answer in the files, and it says so
  /* a question: on through a few folders, then it reads and answers */
  rig.tap = () => {
    todo = hunt ? Math.min(todo + 3, 8) : 5;
    hunt = true;
  };
  rig.update = ({ th, dt, ptr, az = 0, still }) => {
    /* somebody who holds the machine turns the shaft six times as fast. So heavy an upper body is not shaken like that:
       of what goes beyond the usual pace only a third arrives */
    const fast = before === null || !dt ? 0 : Math.abs(th - before) / dt;
    let go = still || (reading && read === 0 && !lies) ? 0 : (Math.min(fast, 1) + 0.35 * Math.max(0, fast - 1) + rush) * dt;
    before = th;
    rush = damp(rush, still ? 0 : hunt ? 7 : keen ? 1.3 : 0, 6, dt);
    while (go > 0) {
      const k = (reading ? 1 : CRANK) / TAU,
        now = reading ? read : turn % 1,
        rest = (1 - now) / k;
      if (go < rest) {
        if (reading) read += go * k;
        else turn += go * k;
        break;
      }
      /* one motor has done its turn, now it is up to the other */
      go -= rest;
      if (reading) {
        read = 0;
        reading = keen = false;
      } else {
        turn = Math.round(turn + 1 - now);
        if (--todo <= 0) {
          todo = 1;
          keen = hunt;
          hunt = false;
          reading = true;
          break;
        }
      }
    }
    /* without motion it stands bowed over a page and has the answer; a tap shows the next page */
    if (still) {
      turn = Math.round(turn) + (hunt ? 1 : 0);
      was = STEP * turn;
      settle(turn);
      read = 0.6;
      todo = 1;
      reading = true;
      hunt = keen = false;
    }

    /* the ratchet */
    const n = Math.floor(turn),
      f = turn - n,
      crank = DOWN - f * TAU,
      la = lever(crank),
      w = STEP * (n + (f > BACK ? clamp((LOW + STEP - la) / STEP) : 0)),
      dw = w - was;
    was = w;
    for (let i = 0; i < 3; i++) wheel.move[i].set(0, 0, i && (i > 1 ? 1 : -1) * (0.9775 + 0.3 * rig.o), -w % TAU);
    /* gravity pulls every folder down, its hinge has some friction. At the top one after the other tips over and lies open */
    const h = dt / 2,
      om = dt ? dw / dt : 0;
    for (let s = 0; s < 2; s++) {
      for (let i = 0; i < N; i++) {
        const q = lean[i],
          c = cos(A0 + i * STEP - w + q.d);
        /* it sits tight in its notch until it has passed the top */
        if (q.d === LEAN && c < 0.06) {
          q.v = -om;
          continue;
        }
        q.v += (-60 * c - 3 * (q.v + om)) * h;
        q.d += q.v * h + dw / 2;
        for (let e = -1; e < 2; e += 2)
          if (e * q.d > LEAN) {
            q.d = e * LEAN;
            const r = q.v + om;
            if (e * r > 0) q.v = -om - (Math.abs(r) > 1 ? 0.22 * r : 0);
          }
      }
      /* where they hang side by side none of them swings through its neighbour */
      for (let i = 0; i < N; i++) {
        const a = lean[i],
          b = lean[(i + 1) % N],
          e = (a.d - b.d - STEP - 0.006) / 2;
        if (e > 0) {
          a.d -= e;
          b.d += e;
          a.v = b.v = (a.v + b.v) / 2;
        }
      }
    }
    const far = 0.35 * ease(rig.o, 0.72, 1); // taken apart they come off at last, when the discs have let go of their pins and the lens has gone by
    for (let i = 0; i < N; i++) {
      const a = A0 + i * STEP - w;
      files.move[i].set((RH + far) * cos(a), (RH + far) * sin(a), 0, (a + lean[i].d) % TAU);
    }
    const open = lean[n % N];
    lies = open.d < 0.02 - LEAN && Math.abs(open.v + om) < 0.3;
    /* the claws fall into the next gap by their weight, and the teeth lift them */
    for (let i = 0; i < 2; i++) {
      const s = paws[i],
        o = i ? HOLD : PUSH,
        a = i ? HOLD.a : la - H,
        most = dip(o, a + w - FACE);
      s.v += 90 * dt;
      s.q += s.v * dt;
      if (s.q > most) {
        s.q = most;
        s.v = 0;
      }
      works.move[3 + i].set(AZ + o.r * cos(a), AY + o.r * sin(a), 0.7 * rig.o - TRACK[i], a - H - s.q);
    }
    works.move[5].set(AZ, AY, 1.05 * rig.o - XR, -w % TAU);
    works.move[0].set(KZ, KY, -XL, crank);
    const z = KZ + KR * cos(crank),
      y = KY + KR * sin(crank);
    works.move[1].set(z, y, 0.35 * rig.o - XS, atan2(AY + ARM * sin(la) - y, AZ + ARM * cos(la) - z));
    works.move[2].set(AZ, AY, -XL, la);

    /* the shafts, the weight on the cam, the upper body */
    const s = bowed(read),
      ps = gaze(read),
      bow = bowAt(s);
    shafts.move[0].set(0, Y1, 0, read * TAU);
    shafts.move[1].set(0, Y2, 0, mesh - 2 * read * TAU);
    weight.position.set(0, Y1 + R0 + LIFT * s, ZB);
    const early = ease(rig.o, 0, 0.5),
      late = ease(rig.o, 0.5, 1);
    for (const { g, o, slide, lift, x, y } of turning) {
      g.rotation.y = ps;
      o.position.x = x + slide * early;
      o.position.y = y + lift * late;
    }
    head.rotation.x = arm.rotation.x = bow;
    /* its face is turned to where the visitor stands. As long as it does not read, it also looks at his hand */
    const idle = still ? 0 : 1 - smooth(clamp(s * 2)),
      side = clamp(sin(az), -0.5, 0.5) + idle * 0.4 * ptr.x * cos(az),
      nod = idle * ptr.y * 0.22;
    yaw = still ? side : damp(yaw, side, 6, dt);
    pitch = still ? nod : damp(pitch, nod, 6, dt);
    skull.rotation.set(pitch, yaw, 0);
    skull.position.y = 0.45 * late;
    /* the page under the lens. The next one comes into it while there is nothing to be seen in it yet */
    if (reading && page !== n % 8) {
      page = n % 8;
      words.redraw(c => {
        c.translate(EDGE, EDGE);
        sheet(c, page, false); // the glass is blue
      });
    }
    const [x0, y0, ax, ay, bx, by] = under(ps, bow, clamp(az, -1.1, 1.1));
    for (let i = 0; i < uv.count; i++) {
      const x = dot.getX(i) / LARGE,
        y = dot.getY(i) / LARGE;
      uv.setXY(i, (x0 + ax * x + bx * y + LW / 2) / LW, 1 - (y0 + ay * x + by * y - TOP + EDGE) / LH);
    }
    uv.needsUpdate = true;
    /* the plug hangs from the hand and swings after it: a pendulum half as long as the way of the hand. The loop of the cable is a longer one */
    const hand = hypot(HAND[0], HAND[2]) * ps;
    bv += (34 * (hand - bob) - 1.2 * bv) * dt;
    bob += bv * dt;
    plug.rotation.z = 0.5 * Math.tanh((bob - hand) / 0.28);
    lv += (15 * (hand - lag) - 1.4 * lv) * dt;
    lag += lv * dt;
    loop.quaternion.setFromAxisAngle(rope, 0.2 * Math.tanh((lag - hand) / 0.5));
    /* the screen counts the lines, then it has the answer */
    if (still || read > 0.9) answer = ANSWERS[n % 4];
    if (still) say(answer);
    else if (hunt || (keen && read < 0.04))
      say('mail'); // the question stands there until it looks for the answer
    else if (reading && read > 0.04 && read <= 0.9) say(read < 0.4 ? 'one' : read < 0.65 ? 'two' : 'three');
    else say(answer);
  };
  return rig;
}

/* ---------- the parts of the archivist ---------- */
/* the head: glasses, a pencil behind the ear, cards sticking out on top, and two drawers behind: whatever it knows is in there.
   The middle of the ball it sits on is the origin */
function theHead(paper) {
  const k = new Kit(),
    fields = [];
  k.at.unshift(new T.Matrix4().makeTranslation(0, -BALL[0], -BALL[1]));
  /* the glints in its eyes stay bright when it looks down: they are lit as if they faced the light */
  k.add = (g, slot, o) => {
    if (slot === S.white && o.noEdges) for (let i = 0, n = g.attributes.normal; i < n.count; i++) n.setXYZ(i, 0, 0.55, -0.84);
    return Kit.prototype.add.call(k, g, slot, o);
  };
  k.eyes({ gap: 1.2, r: 0.505, ring: S.c });
  delete k.add;
  box(k, S.c, 0.28, 0.075, 0.07, 0, 0.1, 0.37);
  for (const s of [-1, 1]) {
    box(k, S.c, 0.22, 0.075, 0.07, s * 1.18, 0.1, 0.3);
    box(k, S.c, 0.05, 0.06, 0.85, s * 1.258, 0.1, -0.1);
    /* a drawer with a label and a knob: number one and number two, it has two language models of its own */
    k.add(chip(0.93, 0.74, 0.1, 0.09), s > 0 ? S.a : S.b, { at: [s * 0.5, 0, -0.74] });
    box(k, S.white, 0.46, 0.2, 0.03, s * 0.5, 0.15, -0.8);
    bar(k, S.steel, 0.075, 0.1, [s * 0.5, -0.15, -0.83], 'z');
    fields.push([0, [s * 0.5 + 0.2, 0.23, -0.818], [-0.4, 0, 0], [0, -0.16, 0], s > 0 ? 3 : 3.5, 4 * CH + 0.2, 0.4, 0.16]);
  }
  /* the cards */
  box(k, S.dark, 2.0, 0.06, 0.5, 0, 0.644, -0.15);
  [S.d, S.c, S.a, S.lcd, S.b].forEach((slot, i) => {
    const x = (i - 2) * 0.4,
      z = 0.04 - i * 0.09;
    k.add(chip(0.36, 0.32, 0.05, 0.07), slot, { at: [x, 0.814, z] });
    const back = [5, 1, 2, 3, 6][i];
    for (const s of [-1, 1])
      fields.push([
        0,
        [x - s * 0.15, 0.944, z + s * 0.028],
        [s * 0.3, 0, 0],
        [0, -0.24, 0],
        (s > 0 ? i : back) * 0.4,
        4 * CH + 0.2,
        0.3,
        0.24,
      ]);
  });
  /* the pencil lies on the glasses */
  k.add(P.cyl(0.055, 0.9, 6), S.a, { at: [-1.285, 0.245, -0.12], rot: [H + 0.16, 0, 0] }).add(
    P.cyl(0.055, 0.16, 6, 0.012),
    S.white,
    { at: [-1.285, 0.245 - 0.53 * sin(0.16), -0.12 + 0.53 * cos(0.16)], rot: [H + 0.16, 0, 0] },
  );
  /* the ring round the ball */
  k.add(P.ring(0.2, 0.152, 0.14, 18), S.dark, { at: [0, BALL[0] + 0.09, BALL[1]] });
  const o = k.build(),
    print2 = coloured(print(1, 1, null, { px: 1 }));
  print2.material.uniforms.uMap = paper.material.uniforms.uMap; // the same sheet
  stuck(print2, fields).position.set(0, -BALL[0], -BALL[1]);
  o.add(print2);
  return o;
}
/* the plug hangs from its cable: a grip with rings, a flat body, two pins */
function thePlug() {
  const k = new Kit();
  bar(k, S.c, 0.09, 0.22, [0, -0.08, 0], 'y', 10);
  bar(k, S.d, 0.13, 0.26, [0, -0.29, 0], 'y', 14, 0.115);
  for (let i = 0; i < 2; i++) bar(k, S.d, 0.165, 0.055, [0, -0.23 - i * 0.12, 0], 'y', 14);
  k.add(P.slab(0.62, 0.46, 0.36, 0.13, { bevel: 0.04, curve: 5 }), S.d, { at: [0, -0.65, 0] });
  box(k, S.white, 0.44, 0.05, 0.24, 0, -0.9, 0);
  for (const s of [-1, 1]) {
    bar(k, S.steel, 0.055, 0.32, [s * 0.14, -1.08, 0], 'y', 10);
    k.add(P.ball(0.055, 10, 6), S.steel, { at: [s * 0.14, -1.24, 0], noEdges: true });
    /* grooves for the fingers */
    for (let i = 0; i < 3; i++) box(k, S.black, 0.025, 0.05, 0.2, s * 0.312, -0.54 - i * 0.1, 0);
  }
  return k.build();
}
/* the socket: its lid is shut, and a bolt lies across it */
function theSocket() {
  const k = new Kit(),
    [x, y, z] = [2.12, 0.95, 1.45];
  k.add(P.slab(0.92, 0.92, 0.34, 0.12, { bevel: 0.03, curve: 4 }), S.white, { at: [x, y, z - 0.17] })
    .add(P.cyl(0.36, 0.06, 28), S.steel, { at: [x, y, z + 0.03], rot: [H, 0, 0] })
    .add(P.ring(0.27, 0.21, 0.04, 26), S.dark, { at: [x, y, z + 0.08], rot: [H, 0, 0] });
  k.add(P.slab(0.66, 0.66, 0.06, 0.1, { curve: 3 }), S.dark, { at: [x, y, z - 0.37] });
  bar(k, S.dark, 0.05, 0.3, [x, y + 0.37, z + 0.05]);
  for (const s of [-1, 1]) {
    bar(k, S.black, 0.045, 0.04, [x + s * 0.09, y + 0.09, z + 0.07], 'z', 10);
    box(k, S.dark, 0.09, 0.2, 0.17, x + s * 0.4, y - 0.06, z + 0.085);
  }
  bar(k, S.d, 0.055, 1.0, [x, y - 0.06, z + 0.15]);
  bar(k, S.d, 0.045, 0.24, [x + 0.22, y - 0.2, z + 0.15], 'y', 10);
  return k;
}
/* its own power: two cells in a tray */
function theBattery() {
  const k = new Kit(),
    [x, y, z] = [-1.9, 0.49, 1.3], // on the heads of the pins in the base
    plus = shape(
      [0, 1, 2, 3].flatMap(i =>
        [
          [0.1, -0.03],
          [0.1, 0.03],
          [0.03, 0.03],
        ].map(
          ([a, b]) =>
            [
              [a, b],
              [-b, a],
              [-a, -b],
              [b, -a],
            ][i],
        ),
      ),
    );
  box(k, S.dark, 1.5, 0.12, 0.9, x, y + 0.06, z);
  for (const s of [-1, 1]) {
    box(k, S.dark, 0.08, 0.4, 0.9, x + s * 0.71, y + 0.32, z);
    bar(k, S.a, 0.2, 1.05, [x - 0.08, y + 0.33, z + s * 0.215], 'x', 18);
    bar(k, S.black, 0.2, 0.2, [x + 0.545, y + 0.33, z + s * 0.215], 'x', 18);
    bar(k, S.steel, 0.07, 0.2, [x - 0.68, y + 0.33, z + s * 0.215], 'x', 10); // right through the wall
    /* a plus on each */
    tilt(k, [x - 0.36, y + 0.33, z + s * 0.215], -0.75, q => q.add(P.extrude(plus, 0.03), S.white, { at: [0, 0, 0.198] }));
  }
  /* two strips of steel, one from either end of the cells, run to the corner where the plug sits */
  box(k, S.steel, 0.02, 0.18, 0.92, x - 0.76, y + 0.33, z - 0.07);
  box(k, S.steel, 1.42, 0.1, 0.02, x + 0.06, y + 0.11, z - 0.46);
  box(k, S.steel, 0.08, 0.42, 0.024, x + 0.72, y + 0.27, z - 0.46);
  return k;
}
