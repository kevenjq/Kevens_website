/* Houses to stay in: three small houses on a turntable, and the porter who keeps their key.
   One motor does it all, with one orange disc. The red pin on it pushes the grey star on by one slot and then lets it rest: a
   Geneva drive. Two bevel gears make a third of a turn of every step, and the next house comes to the front. While it stands
   there, the wide side of the same disc pushes a blue lever aside, the lever lifts a rod, the rod turns the key in the porter's
   hand, and the key pushes up the bow of the lock beside the door: the lock springs open, and with it the door. There is light
   in the house, and somebody is at home. */
import * as T from 'three';
import { SLOT as S } from '../ink.js';
import * as P from '../parts.js';
import { Kit, M, MINI, Swarm, p, pose, screen } from '../kit.js';
import { Rig, clamp, damp, smooth } from '../rig.js';
export { paint } from './emotion.js';
import { paint } from './emotion.js';

const { TAU } = P,
  H = Math.PI / 2,
  { sin, cos, atan, atan2, asin, acos, hypot, abs } = Math;
const seg = (n, min = 8) => Math.max(min, Math.round(n * P.detail.k));

/* ---------- where things are ---------- */
const VIEW = -0.42; // from where one looks at first
const AX = -0.75, // the turntable: its axis, its top, its size
  FLOOR = 2.28,
  RIM = 1.9,
  LOW = 1.28, // both axles in front lie this high, two holes apart
  DX = AX + 2 * p,
  MX = 2.28, // the robot, and the small motor that turns its neck
  NX = MX - 10 * M,
  NZ = 0.82,
  SX = MX + 0.83, // the shoulder of the arm that waves
  SY = 2.96;
/* the star has six slots. So the pin runs on a circle of half the distance between the axles, and enters a slot along its own way */
const C = 2 * p,
  A = C / 2,
  B = (C * Math.sqrt(3)) / 2,
  PIN = 0.1,
  AIR = 0.014,
  LOCK = 0.3,
  Z3 = 1.84, // the layer of the disc, and the layer of the star
  Z4 = 2.07;
/* the lever: its pivot, two arms of one hole each, the small wheel that rolls along the disc */
const Q = [0.94, 1.78],
  RO = 0.22,
  FAR = [0.5, 0.88], // how far the small wheel is from the axle of the disc: at rest, and pushed aside
  ETA = asin((FAR[1] - FAR[0]) / 2 / p),
  EARLY = (68 / 360) * TAU, // the lever moves between these two, counted from the middle of a step. A step takes 60 to each side
  LATE = (126 / 360) * TAU;
/* the key: its axis, the crank on it, its bit */
const YK = 2.72,
  ZK = 2.0,
  XC = 1.445,
  E = 0.26,
  BIT = 0.42,
  TIP = 0.06;

/* the parts in front that turn, and where everything goes when the machine is taken apart */
const [HUB, DISC, STAR, BEVEL, LEVER, ROLL] = [0, 1, 2, 3, 4, 5],
  MOVE = {
    motor: [1.0, 0, 0],
    front: [
      [1.0, 0, 0],
      [0.15, 0, 1.1],
      [-1.15, 0, 1.35], // the star lies before the disc. It leaves its axle first, and then goes to the side
      [0, 0, 0],
      [0.55, 0, 1.6],
      [0.55, 0, 1.6],
    ],
    rod: [0.35, 0.15, 0.5],
    key: [-0.2, 0.5, 0.8], // the axle of the key leaves the arm along itself: so these two part to the left and right only
    man: [0.85, 0.5, 0.8],
    hand: [1.05, 0.65, 0.8],
    neck: [0.85, 0.75, 0.8],
    head: [0.85, 1.05, 0.8],
    homes: [0, 1.3, 0], // straight up. When nothing turns any more they part: the house in front, the one on the left, the one on the right
    fan: [
      [0, -0.15, 0.75],
      [-1.2, 0.05, -0.1],
      [1.12, 0.45, -0.5],
    ],
  };

/* ---------- the way from the disc to the latch. Everything follows from f, the angle of the disc: 0 is the middle of a step ---------- */
const slotAt = f => atan2(A * sin(f), C - A * cos(f)),
  SIXTH = 2 * slotAt(TAU / 6);
const push = f => ETA * (2 * smooth(clamp((abs(f) - EARLY) / (LATE - EARLY))) - 1);
/* the rod has a ball at each end and keeps its length: that gives the angle of the crank for every angle of the lever */
const ROD = hypot(XC - Q[0] - p, YK - Q[1], ZK - E - Z3);
const crank = e => {
  const x = XC - Q[0] - p * cos(e),
    y = YK - Q[1] - p * sin(e),
    z = ZK - Z3;
  return asin((ROD * ROD - E * E - x * x - y * y - z * z) / (2 * E * hypot(y, z))) + atan2(z, y);
};
const SHUT = crank(-ETA),
  EDGE = 1.74; // so far to the front a latch reaches
/* how high the key holds a latch when it has turned by m: with its round tip, or with its flat side under the edge of the latch */
const under = m => YK + Math.max(TIP - BIT * cos(m), m > 0.2 ? (TIP - (ZK - EDGE) * cos(m)) / sin(m) : -9);
const RISE = 0.36, // how far a latch goes up
  REST = under(crank(ETA) - SHUT) - RISE - FLOOR; // where it lies, over the floor of the turntable

/* ---------- shapes the kit does not have ---------- */
const shape = l => new T.Shape(l.map(q => new T.Vector2(...q)));
const arc = (x, y, r, a, b, n) =>
  Array.from({ length: n + 1 }, (_, i) => [x + r * cos(a + ((b - a) * i) / n), y + r * sin(a + ((b - a) * i) / n)]);
const hole = (s, l) => s.holes.push(new T.Path(l.map(q => new T.Vector2(...q))));
const bore = (s, x, y, r, n = 12) => hole(s, arc(x, y, r, 0, -TAU, n).slice(1));
const rect = (x, y, w, h) => [
  [x - w / 2, y - h / 2],
  [x - w / 2, y + h / 2],
  [x + w / 2, y + h / 2],
  [x + w / 2, y - h / 2],
];
/* the hole for an axle that has to take something along */
const CROSS = [0, 1, 2, 3].flatMap(i =>
  [
    [0.052, -0.135],
    [0.052, -0.052],
    [0.135, -0.052],
  ].map(([x, y]) => [x * cos(i * H) - y * sin(i * H), x * sin(i * H) + y * cos(i * H)]),
);
function star() {
  const w = PIN + AIR,
    r = LOCK + AIR,
    la = acos((B * B + C * C - r * r) / (2 * B * C)), // half of a hollow, and half of a slot, seen from the middle
    ed = asin(w / B),
    x = atan2(B * sin(la), C - B * cos(la)),
    l = [],
    at = a => l.push([B * cos(a), B * sin(a)]);
  for (let i = 0; i < 6; i++) {
    const f = (i * TAU) / 6,
      s = f - TAU / 12;
    l.push(...arc((C - A) * cos(s), (C - A) * sin(s), w, s - H, s - 3 * H, seg(8, 6)));
    at(s + ed);
    at(f - la);
    l.push(...arc(C * cos(f), C * sin(f), r, f + 2 * H + x, f + 2 * H - x, seg(11, 8)).slice(1, -1));
    at(f + la);
    at(s + TAU / 6 - ed);
  }
  const o = shape(l);
  hole(o, CROSS);
  for (let i = 0; i < 6; i++) bore(o, 0.48 * cos((i * TAU) / 6), 0.48 * sin((i * TAU) / 6), 0.075, 8);
  return P.extrude(o, 0.24);
}
/* it holds the star still by lying in its hollow. On the side of the pin it is cut out, so that the star can turn past it */
function lock() {
  const r = B + 1.5 * AIR,
    a = acos((LOCK * LOCK + C * C - r * r) / (2 * LOCK * C)),
    b = asin((LOCK * sin(a)) / r);
  return P.extrude(
    shape([...arc(0, 0, LOCK, a, TAU - a, seg(22, 16)), ...arc(C, 0, r, 2 * H + b, 2 * H - b, 7).slice(1, -1)]),
    0.24,
  );
}
/* the disc. Its edge is worked out from where the small wheel of the lever has to be at every moment */
function disc() {
  const n = seg(84, 60),
    way = i => {
      const f = (i / n) * TAU - Math.PI,
        e = push(f),
        x = Q[0] + p * sin(e) - DX,
        y = Q[1] - p * cos(e) - LOW,
        d = -(f + Math.PI); // seen from the disc, which has turned on
      return [x * cos(d) - y * sin(d), x * sin(d) + y * cos(d)];
    },
    l = [];
  for (let i = 0; i < n; i++) {
    const [x, y] = way(i),
      a = way(i - 0.5),
      b = way(i + 0.5),
      k = RO / hypot(b[0] - a[0], b[1] - a[1]);
    l.unshift([x + (b[1] - a[1]) * k, y - (b[0] - a[0]) * k]);
  }
  const o = shape(l);
  bore(o, 0, 0, 0.13);
  for (const s of [-1, 1]) bore(o, 0.42 * cos(s * 0.75), 0.42 * sin(s * 0.75), 0.09);
  return P.extrude(o, 0.16);
}
/* a thin lever, bent at a right angle, with round ends */
function elbow() {
  const r = 0.14,
    o = shape([
      ...arc(p, 0, r, -H, H, 8),
      ...arc(0, 0, r, H, 2 * H, 5),
      ...arc(0, -p, r, 2 * H, 4 * H, 8),
      [r, -r - 0.08],
      [r + 0.08, -r],
    ]);
  return P.extrude(o, 0.18);
}
/* a glove with a thumb. The pin of the wrist goes through 0, 0 */
const mitten = () =>
  P.extrude(
    shape([
      ...arc(0, 0, 0.17, H, 3 * H, 5),
      [0.16, -0.2],
      ...arc(0.4, 0, 0.21, -H, 0.8 * H, 7),
      ...arc(0.31, 0.33, 0.075, 0, 2 * H, 4),
      [0.12, 0.17],
    ]),
    0.12,
  );
/* the arm of a hinge, with a slot for a peg. It points along a, seen with the front door to the right */
function slotted(a, l) {
  const o = shape([...arc(0, 0, 0.05, H, 3 * H, 5), ...arc(l, 0, 0.05, -H, H, 5)]);
  hole(o, [...arc(l - 0.01, 0, 0.032, H, -H, 3), ...arc(l - 0.13, 0, 0.032, -H, -3 * H, 3)]);
  return P.extrude(o, 0.04).rotateZ(a).rotateY(-H);
}
/* a leaf of the palm: up, over and down, with teeth on its lower side */
const leaf = () =>
  P.extrude(
    shape([
      [0, -0.05],
      [0.16, 0.03],
      [0.2, -0.05],
      [0.29, 0.03],
      [0.35, -0.08],
      [0.42, -0.02],
      [0.47, -0.17],
      [0.53, -0.11],
      [0.64, -0.33],
      [0.6, -0.1],
      [0.5, 0.05],
      [0.36, 0.13],
      [0.2, 0.14],
      [0, 0.06],
    ]),
    0.09,
  );
const saw = (n, a, b) =>
  shape(
    Array.from({ length: 2 * n }, (_, i) => [(i % 2 ? b : a) * cos((i * Math.PI) / n), (i % 2 ? b : a) * sin((i * Math.PI) / n)]),
  );

/* ---------- small helpers for building ---------- */
/* a flat block with round corners of n facets each */
const block = (w, h, d, r, n = 2) =>
  P.extrude(
    shape(
      [
        [1, -1],
        [1, 1],
        [-1, 1],
        [-1, -1],
      ].flatMap(([x, y], i) => arc(x * (w / 2 - r), y * (h / 2 - r), r, (i - 1) * H, i * H, n)),
    ),
    d,
  );
const box = (k, slot, w, h, d, x, y, z, o) => k.add(P.box(w, h, d), slot, { at: [x, y, z], ...o });
const LIE = { x: [0, 0, H], y: [0, 0, 0], z: [H, 0, 0] };
const bar = (k, slot, r, l, x, y, z, along = 'y', o) =>
  k.add(P.cyl(r, l, 10), slot, { at: [x, y, z], rot: LIE[along], crease: 40, ...o });
const bead = (k, slot, r, x, y, z, o) =>
  k.add(r < 0.09 ? P.ball(r, 8, 6) : P.ball(r, 10, 7), slot, { at: [x, y, z], noEdges: true, ...o });
/* the end of a pin, in a part that lies flat on another one: its other end cannot be seen */
const stud = (k, x, y, z, face = 'z', o) =>
  k.set(
    'stud',
    () =>
      P.lathe(
        [
          [0, 0.004],
          [0.066, 0.004],
          [0.066, 0.016],
          [0.158, 0.016],
          [0.158, -0.055], // lines shine through what is thinner than 0.04
        ],
        12,
      )
        .rotateX(H)
        .toNonIndexed(),
    S.black,
    pose([x, y, z], face),
    o,
  );
/* put something down so that its x runs along a and its holes look along n */
const lay = (k, at, a, n, make) => {
  const x = new T.Vector3(...a).normalize(),
    z = new T.Vector3(...n).normalize();
  k.at.unshift(k.at[0].clone().multiply(new T.Matrix4().makeBasis(x, z.clone().cross(x), z).setPosition(...at)));
  make(k);
  k.at.shift();
};
/* somebody lives here */
const guest = (k, slot, x, y, z, o, shades) => {
  k.add(P.cyl(0.07, 0.22, 10, 0.1), slot, { at: [x, y + 0.11, z], rot: [Math.PI, 0, 0], crease: 40, ...o });
  k.add(P.ball(0.12, 8, 6), S.white, { at: [x, y + 0.31, z], noEdges: true, ...o });
  if (shades) box(k, S.black, 0.2, 0.055, 0.04, x, y + 0.335, z + 0.113, o);
  else for (const s of [-1, 1]) box(k, S.black, 0.035, 0.055, 0.03, x + s * 0.045, y + 0.33, z + 0.11, { noEdges: true, ...o });
};

/* ---------- the houses. In their own coordinates: x to the right, z out of the front door, the floor of the turntable at 0 ---------- */
const AZ = [0, -TAU / 3, (-TAU * 2) / 3],
  GROUND = [S.b, S.lcd, S.steel];
/* every house has the same lock at the same place, on a post beside the door. Its bow goes through it down to a foot, and under
   that foot turns the bit of the key: so the lock springs open, and what opens the house hangs on its bow */
const LX = 0.73,
  LZ = 1.629;
function padlock(k) {
  k.axle(0.96, [0.83, 0.485, 1.42], { face: 'y', r: 0.09, slot: S.steel })
    .add(block(0.36, 0.33, 0.22, 0.08), S.a, { at: [LX, 0.925, 1.62], crease: 50 })
    .add(P.extrude(shape([...arc(0, 0.04, 0.055, -0.6, 2 * H + 0.6, 8), [-0.045, -0.1], [0.045, -0.1]]), 0.016), S.black, {
      at: [LX, 0.925, 1.734],
      noEdges: true,
    });
}
const bow = (k, id) => {
  const y = 1.13 - REST - 0.08,
    [R, r] = [0.135, 0.065];
  k.add(
    P.extrude(shape([[R, 0], ...arc(0, y, R, 0, 2 * H, 8), [-R, 0], [-r, 0], ...arc(0, y, r, 2 * H, 0, 6), [r, 0]]), 0.07),
    S.steel,
    { at: [LX, REST + 0.08, LZ], id },
  );
  box(k, S.steel, 0.31, 0.1, 0.19, 0.72, REST + 0.05, EDGE - 0.095, { id });
};
/* a rod on which a door turns needs something that holds it: an eye on the wall, at x */
const eyes = (k, d, wall, ...l) => {
  for (const x of l) box(k, S.steel, 0.045, 0.11, d.z + 0.055 - wall, x, d.y, (d.z + 0.055 + wall) / 2);
};
/* on stilts in the water, with a palm */
function beach(k) {
  /* the stilts in front go through the ends of the deck */
  for (const [x, z, l] of [
    [-0.7, 1.6, 0.6],
    [0.3, 1.6, 0.6],
    [-0.6, 0.62, 0.5],
    [0.36, 0.62, 0.5],
  ])
    k.axle(l, [x, l / 2 + 0.012, z], { face: 'y', r: 0.1 }).add(P.cyl(0.15, 0.05, 10), S.white, { at: [x, 0.028, z] });
  k.beam(3, S.steel, [-0.7, 0.57, 1.6], { face: 'y', d: 0.08, plus: [0, 2] });
  box(k, S.steel, 1.16, 0.09, 0.84, -0.11, 0.555, 0.89);
  /* the cabin: a front with a wide window, and planks on the sides */
  const front = shape(rect(-0.1, 1.045, 1.16, 0.87).reverse());
  hole(front, rect(-0.1, 1.06, 0.84, 0.54));
  k.add(P.extrude(front, 0.08), S.white, { at: [0, 0, 1.38] });
  for (const s of [-1, 1]) {
    box(k, S.white, 0.06, 0.88, 0.8, -0.1 + s * 0.52, 1.04, 0.93);
    for (let i = 0; i < 3; i++) box(k, S.b, 0.03, 0.87, 0.14, -0.1 + s * 0.56, 1.04, 0.65 + i * 0.27);
    box(k, S.b, 0.1, 0.86, 0.03, -0.1 + s * 0.52, 1.045, 1.418);
  }
  box(k, S.white, 0.96, 0.88, 0.05, -0.1, 1.04, 0.555);
  box(k, S.black, 0.24, 0.26, 0.03, -0.38, 1.14, 0.52);
  box(k, S.b, 0.32, 0.05, 0.06, -0.38, 0.98, 0.51);
  /* inside there is always light: the awning hangs in front of it. A counter, and somebody with sunglasses */
  box(k, S.a, 0.96, 0.8, 0.05, -0.1, 1.04, 1.04);
  box(k, S.white, 0.96, 0.05, 0.16, -0.1, 0.78, 1.45);
  guest(k, S.b, -0.3, 0.6, 1.22, {}, true);
  for (let i = 0; i < 4; i++)
    box(k, i % 2 ? S.white : S.b, 1.36, 0.07, 0.29, -0.1, 1.51 + 0.021 * i, 0.61 + i * 0.29, { rot: [-0.073, 0, 0] });
  eyes(k, DOOR[0], 1.43, -0.6, 0.4);
  /* a ladder into the water */
  for (const s of [-1, 1]) bar(k, S.white, 0.03, 0.532, -0.2 + s * 0.12, 0.268, 1.8, 'y', { rot: [-0.12, 0, 0] });
  for (let i = 0; i < 3; i++) bar(k, S.white, 0.025, 0.184, -0.2, 0.13 + i * 0.14, 1.817 - i * 0.017, 'x');
  /* an island, and a palm so tall that its leaves hang over the roof */
  k.add(P.cyl(0.27, 0.07, 18, 0.21), S.white, { at: [-1.14, 0.035, 1.02] });
  let x = -1.16,
    y = 0.07;
  for (let i = 0; i < 6; i++, y += 0.325)
    k.add(P.cyl(0.055, 0.365, 9, 0.085), S.dark, {
      at: [(x += 0.012 * i), y + 0.1625, 1.02],
      rot: [Math.PI, 0, -0.04 * i],
      crease: 45,
    });
  const l = leaf();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.35;
    lay(k, [x + 0.02, y + 0.03 * (i % 2), 1.02], [cos(a), i % 2 ? 0.12 : -0.06, sin(a)], [-sin(a), 0, cos(a)], q =>
      q.add(l, S.lcd),
    );
  }
  bar(k, S.lcd, 0.08, 0.1, x + 0.02, y + 0.09, 1.02);
  for (const a of [0.9, 2.6]) bead(k, S.a, 0.065, x + 0.02 + 0.1 * cos(a), y - 0.07, 1.02 + 0.1 * sin(a));
  padlock(k);
}
/* in the meadow, with a chimney and a fir */
const GABLE = { x: -0.1, w: 0.6, low: 0.84, top: 1.94 },
  FLUE = { x: 0.13, z: 0.23 }, // the middle of the chimney
  /* the smoke hangs on a lever that turns on a pin in the back wall. The latch lifts it at a, and the smoke at b goes up almost three times as far */
  DRAFT = { x: -0.44, y: 0.71, z: 0.62, a: 0.22, b: 0.62 };
function hut(k) {
  const { x, w, low, top } = GABLE,
    front = shape([
      [x - w, 0.004],
      [x + w, 0.004],
      [x + w, low],
      [x, top],
      [x - w, low],
    ]),
    back = front.clone();
  hole(front, rect(x, 0.54, 0.44, 0.6));
  bore(front, x, 1.22, 0.16, 16);
  hole(back, [
    [FLUE.x - 0.07, 0.1],
    [FLUE.x - 0.07, 1.2],
    [FLUE.x, 1.24],
    [FLUE.x + 0.07, 1.2],
    [FLUE.x + 0.07, 0.1],
  ]);
  k.add(P.extrude(front, 0.1), S.white, { at: [0, 0, 1.2] })
    .add(P.extrude(back, 0.06), S.white, { at: [0, 0, 0.46] })
    .add(P.extrude(back, 0.012), S.black, { at: [0, 0, 0.496], noEdges: true });
  /* a room with light, a dark attic, and somebody at the door */
  box(k, S.a, 0.56, 0.72, 0.04, -0.14, 0.44, 0.86);
  box(k, S.a, 0.02, 0.62, 0.265, 0.118, 0.55, 1.01);
  box(k, S.black, 0.49, 0.63, 0.02, -0.115, 1.115, 1.03);
  box(k, S.steel, 0.44, 0.236, 0.26, x, 0.122, 1.01);
  guest(k, S.lcd, x, 0.24, 1.0);
  eyes(k, DOOR[1], 1.25, -0.37, 0.17);
  /* a window behind, with wood under it */
  box(k, S.black, 0.24, 0.26, 0.03, -0.36, 0.74, 0.43);
  box(k, S.d, 0.34, 0.05, 0.07, -0.36, 0.58, 0.41);
  for (const [i, j] of [
    [0, 0],
    [1, 0],
    [2, 0],
    [0.5, 1],
    [1.5, 1],
  ])
    bar(k, S.a, 0.07, 0.24, -0.5 + i * 0.145, 0.074 + j * 0.125, 0.31, 'z');
  for (const s of [-1, 1]) {
    /* walls of logs. The right one ends early: there the latch goes in */
    const l = s > 0 ? 0.5 : 0.65;
    for (let i = 0; i < 4; i++) bar(k, S.a, 0.095, l, x + s * (w - 0.08), 0.1 + i * 0.187, 0.495 + l / 2, 'z');
    /* three beams for each half of the roof */
    const f = atan2(top - low, w),
      n = [s * sin(f), cos(f)];
    for (let i = 0; i < 3; i++) {
      const q = 0.25 + i * 0.475;
      lay(k, [x + s * cos(f) * q + n[0] * 0.075, top - sin(f) * q + n[1] * 0.075, 0.67], [0, 0, 1], [...n, 0], c =>
        c.beam(2, i === 1 ? S.a : S.d, [0, 0, 0], { d: 0.14 }),
      );
    }
  }
  k.axle(1, [x, top + 0.07, 0.93], { r: 0.075 });
  /* the chimney stands behind the house. It is hollow, and open where the arm for the smoke goes in */
  for (const s of [-1, 1]) {
    box(k, S.steel, 0.05, 2.2, 0.38, FLUE.x + s * 0.165, 1.104, FLUE.z);
    box(k, S.dark, 0.47, 0.09, 0.09, FLUE.x, 2.249, FLUE.z + s * 0.19);
    box(k, S.dark, 0.09, 0.09, 0.29, FLUE.x + s * 0.19, 2.249, FLUE.z);
  }
  box(k, S.steel, 0.28, 2.2, 0.05, FLUE.x, 1.104, FLUE.z - 0.165);
  box(k, S.steel, 0.28, 0.984, 0.05, FLUE.x, 1.712, FLUE.z + 0.165);
  bar(k, S.black, 0.04, 0.18, DRAFT.x, DRAFT.y, 0.57, 'z');
  /* the fir: stars on a stick */
  const fx = -1.18,
    fz = 0.92;
  bar(k, S.dark, 0.06, 1.2, fx, 0.604, fz);
  [0.4, 0.33, 0.25, 0.18, 0.11].forEach((r, i) => {
    const y = 0.34 + i * 0.25;
    k.add(P.up(P.extrude(saw(11 - i, r, r * 0.74), 0.18)), S.lcd, { at: [fx, y, fz], rot: [0, i * 0.7, 0] });
    if (i < 4) k.add(P.cyl(r * 0.5, 0.07, 10), S.dark, { at: [fx, y + 0.125, fz], crease: 40 });
  });
  /* mushrooms */
  for (const [a, b, s] of [
    [-0.72, 1.56, 1],
    [-0.52, 1.66, 0.7],
  ]) {
    bar(k, S.white, 0.05 * s, 0.14 * s, a, 0.07 * s + 0.002, b);
    k.add(P.cyl(0.05 * s, 0.09 * s, 12, 0.13 * s), S.d, { at: [a, 0.185 * s, b], rot: [Math.PI, 0, 0], crease: 40 });
  }
  padlock(k);
}
/* a tall one in the street, built of beams all round: their holes are the windows, and where a pin sits nobody is at home.
   It has a lift, which hangs on a lever that turns on LIFT, with one end in the latch. The lift is on the other side of the pin: it comes
   down when the door opens */
const LIFT = { x: 0.1, y: 1.3, z: 1.09, a: 0.22, b: -0.62 },
  COLUMN = [-0.205, 0.265],
  storey = i => 0.755 + i * p,
  WINDOWS = [
    [0, 0],
    [1, 1],
    [0, 2],
    [1, 3],
  ];
function city(k) {
  COLUMN.forEach((x, c) => {
    k.beam(4, S.white, [x, storey(0), 1.38], { a: H, d: 0.08, full: [1 - c, 3 - c] });
    for (const i of [1 - c, 3 - c]) stud(k, x, storey(i), 1.42);
  });
  for (const [c, i] of WINDOWS) if (i) box(k, S.steel, 0.34, 0.045, 0.1, COLUMN[c], storey(i) - 0.205, 1.46);
  /* the ground floor carries them, and the shaft of the lift stands beside them */
  const n = seg(9, 7),
    ground = shape([
      [-0.44, 0.004],
      [0.5, 0.004],
      ...arc(COLUMN[1], storey(0), 0.235, 0, -2 * H, n),
      ...arc(COLUMN[0], storey(0), 0.235, 0, -2 * H, n).slice(1),
    ]),
    shaft = shape(rect(-0.58, 1.257, 0.278, 2.506).reverse());
  hole(ground, rect(0.05, 0.3, 0.46, 0.42));
  hole(shaft, rect(-0.55, 1.3, 0.09, 1.25));
  for (const o of [ground, shaft]) k.add(P.extrude(o, 0.08), S.white, { at: [0, 0, 1.38] });
  for (const s of [-1, 1]) {
    box(k, S.dark, 0.03, 2.3, 0.05, -0.55 + s * 0.09, 1.28, 1.44);
    /* the walls beside, and two behind with a door. They stand in the street, and a beam inside holds them together */
    k.beam(5, S.steel, [-0.11 + s * 0.55, 0.235, 1.0], { face: s > 0 ? 'x' : '-x', a: H, d: 0.12 });
    k.beam(5, S.steel, [-0.11 + s * 0.235, 0.235, 0.7], { face: '-z', a: H, d: 0.12, full: [0, 2] });
    stud(k, -0.11 + s * 0.235, 1.235, 0.64, '-z');
  }
  box(k, S.d, 0.36, 0.44, 0.03, -0.11, 0.24, 0.63);
  box(k, S.white, 0.46, 0.05, 0.07, -0.11, 0.49, 0.61);
  /* the floor, what is behind the top window, and the light behind the door */
  box(k, S.steel, 0.94, 0.05, 0.54, -0.11, 0.027, 1.06);
  box(k, S.black, 0.86, 0.46, 0.012, 0.07, 2.23, 1.251);
  box(k, S.a, 0.6, 0.5, 0.04, 0.05, 0.31, 1.0);
  box(k, S.dark, 0.98, 0.12, 0.1, -0.11, LIFT.y, 0.81);
  bar(k, S.black, 0.05, 0.29, LIFT.x, LIFT.y, 0.985, 'z');
  eyes(k, DOOR[2], 1.42, -0.25, 0.4);
  /* the roof: it lies on the walls. A wall round it, a tank, a mast */
  box(k, S.dark, 1.34, 0.1, 0.96, -0.11, 2.56, 1.03);
  box(k, S.dark, 1.2, 0.05, 0.68, -0.11, 2.49, 0.99);
  for (const s of [-1, 1]) {
    box(k, S.white, 1.34, 0.1, 0.06, -0.11, 2.66, 1.03 + s * 0.45);
    box(k, S.white, 0.06, 0.1, 0.84, -0.11 + s * 0.64, 2.66, 1.03);
  }
  k.add(P.cyl(0.21, 0.3, 16), S.b, { at: [0.05, 2.76, 1.06], noEdges: true }).add(P.cyl(0.04, 0.1, 16, 0.22), S.white, {
    at: [0.05, 2.96, 1.06],
    rot: [Math.PI, 0, 0],
    crease: 40,
  });
  bar(k, S.black, 0.025, 0.5, 0.4, 2.86, 0.72);
  bead(k, S.d, 0.07, 0.4, 3.14, 0.72);
  padlock(k);
}
/* what goes up when the key turns: the bow of the lock, and all that hangs on it */
const peg = (k, id, d, x, l) => bar(k, S.black, 0.028, l, x, d.y - RISE / 2, d.z + d.d, 'x', { id });
const LATCH = [
  /* a peg for the awning; a bar along the deck and round the corner, and the sun on a post */
  k => {
    const o = { id: 0 };
    bow(k, 0);
    peg(k, 0, DOOR[0], 0.53, 0.16);
    box(k, S.steel, 0.07, 0.07, 1.14, 0.6, REST + 0.05, 0.98, o);
    box(k, S.steel, 0.7, 0.08, 0.034, 0.222, REST + 0.05, 0.42, o);
    box(k, S.steel, 0.075, 1.36, 0.045, -0.1, 0.84, 0.42, o);
    k.add(P.gear(12, 0.066, 0.1), S.a, { at: [-0.1, 1.42, 0.3425], id: 0 });
    stud(k, -0.1, 1.42, 0.4425, 'z', o);
  },
  /* a lamp that comes up behind the round window, and two rails that take the first peg of the lever for the smoke */
  k => {
    const o = { id: 1 };
    bow(k, 1);
    box(k, S.steel, 0.07, 0.07, 0.5, 0.63, REST + 0.05, 1.3, o);
    box(k, S.dark, 0.5, 0.08, 0.065, 0.4, REST + 0.05, 1.068, o);
    box(k, S.steel, 0.05, 0.18, 0.06, 0.63, 0.11, DOOR[1].z + DOOR[1].d, o);
    peg(k, 1, DOOR[1], 0.585, 0.13);
    box(k, S.dark, 0.07, 0.75, 0.05, 0.17, 0.55, 1.065, o);
    box(k, S.dark, 0.32, 0.06, 0.04, 0.03, 0.9, 1.072, o);
    k.add(P.cyl(0.2, 0.04, 18), S.a, { at: [GABLE.x, 0.82, 1.116], rot: LIE.z, id: 1 });
    box(k, S.dark, 0.055, 0.11, 0.39, 0.2, DRAFT.y - RISE / 2, 0.87, o);
    for (const s of [-1, 1]) box(k, S.steel, 0.57, 0.03, 0.05, -0.085, DRAFT.y - RISE / 2 + s * 0.047, 0.69, o);
  },
  /* a sheet with a light for every window. At rest each hides below its own */
  k => {
    const o = { id: 2 };
    bow(k, 2);
    peg(k, 2, DOOR[2], 0.53, 0.16);
    box(k, S.steel, 0.07, 0.08, 0.3, 0.63, REST + 0.05, 1.41, o);
    box(k, S.black, 0.88, 1.83, 0.04, 0.02, 1.145, 1.285, o);
    box(k, S.black, 0.32, 0.14, 0.028, 0.47, REST + 0.145, 1.285, o);
    for (const [c, i] of WINDOWS) box(k, S.a, 0.36, 0.29, 0.02, COLUMN[c], storey(i) - RISE - 0.02, 1.312, o);
    for (const s of [-1, 1]) box(k, S.steel, 0.2, 0.03, 0.1, LIFT.x + 0.17, LIFT.y - RISE / 2 + s * 0.047, 1.215, o);
  },
  /* the cabin of the lift, and who is in it. Two rails take the peg of the lever */
  k => {
    const o = { id: 3 };
    for (const y of [0.545, 1.04]) box(k, S.d, 0.34, 0.05, 0.3, -0.55, y, 1.62, o);
    box(k, S.d, 0.34, 0.445, 0.04, -0.55, 0.7925, 1.49, o);
    for (const s of [-1, 1]) box(k, S.d, 0.03, 0.445, 0.26, -0.55 + s * 0.155, 0.7925, 1.64, o);
    guest(k, S.b, -0.55, 0.57, 1.64, o);
    box(k, S.black, 0.055, 0.3, 0.055, -0.55, 1.215, 1.5, o);
    box(k, S.black, 0.04, 0.06, 0.34, -0.55, 1.37, 1.34, o);
    for (const s of [-1, 1]) box(k, S.steel, 0.385, 0.03, 0.05, -0.3885, LIFT.y + s * 0.047, 1.185, o);
    box(k, S.steel, 0.03, 0.15, 0.06, -0.57, LIFT.y + 0.03, 1.185, o);
  },
  /* the smoke: puffs on a rod in the chimney. Nobody at home, no smoke. Two rails take the last peg of its lever */
  k => {
    const o = { id: 4 },
      { x, z } = FLUE,
      { y } = DRAFT;
    for (const s of [-1, 1]) box(k, S.steel, 0.37, 0.03, 0.05, 0.055, y + s * 0.047, 0.555, o);
    box(k, S.steel, 0.03, 0.134, 0.06, 0.23, y, 0.555, o);
    box(k, S.dark, 0.055, 0.05, 0.35, x, y - 0.065, 0.395, o);
    bar(k, S.black, 0.03, 1.94, x, y + 0.92, z, 'y', o);
    let top = 2.2 + DRAFT.b * (RISE / 2 / DRAFT.a); // at rest all of it is in the chimney
    for (const [r, dx] of [
      [0.13, 0],
      [0.115, 0.02],
      [0.1, -0.03],
      [0.08, 0.03],
      [0.065, -0.02],
    ]) {
      bead(k, S.white, r, x + dx, top - r, z, o);
      top -= 2 * r;
    }
  },
];
const HOME = [0, 1, 2, 2, 1]; // the house of each of them
/* doors turn on a rod with a slotted arm at its end. A peg of the latch goes up and down in the slot, d in front of the hinge or behind it */
const DOOR = [
  {
    y: 1.31,
    z: 1.47,
    d: LZ - 1.47,
    arm: 0.52,
    make: k => {
      /* an awning: every stripe has a round end */
      const o = P.extrude(shape([...arc(0, -0.41, 0.087, -2 * H, 0, 7), [0.087, -0.01], [-0.087, -0.01]]), 0.04);
      for (let i = 0; i < 5; i++) k.add(o, i % 2 ? S.white : S.d, { at: [-0.46 + i * 0.18, 0, 0] });
      bar(k, S.black, 0.035, 1.2, -0.05, 0, 0, 'x');
    },
  },
  {
    y: 0.24,
    z: 1.3,
    d: -0.1275,
    arm: 0.56,
    make: k => {
      box(k, S.d, 0.46, 0.6, 0.04, GABLE.x, 0.31, 0);
      for (const y of [0.14, 0.48]) box(k, S.white, 0.4, 0.05, 0.05, GABLE.x, y, 0.01);
      bead(k, S.c, 0.045, 0.06, 0.31, 0.04);
      bar(k, S.black, 0.035, 0.99, 0.09, 0, 0, 'x');
    },
  },
  {
    y: 0.54,
    z: 1.47,
    d: 0.18,
    arm: 0.52,
    make: k => {
      box(k, S.d, 0.52, 0.42, 0.04, 0.05, -0.23, 0);
      box(k, S.white, 0.53, 0.05, 0.06, 0.05, -0.4, 0);
      bead(k, S.c, 0.045, 0.22, -0.24, 0.04);
      bar(k, S.black, 0.035, 0.86, 0.13, 0, 0, 'x');
    },
  },
];
const swing = (d, u) => -atan((u - RISE / 2) / d) - atan(RISE / 2 / d);

/* the key: a grip for a hand, a shaft, a bit with two teeth that points down when it rests. The hand and its crank turn with it */
function theKey() {
  const k = new Kit(),
    grip = shape(arc(0, 0, 0.36, 0, TAU, seg(28, 20)).slice(1));
  hole(grip, [
    [-0.17, -0.17],
    [-0.17, 0.05],
    [0, 0.21],
    [0.17, 0.05],
    [0.17, -0.17],
  ]);
  bar(k, S.c, 0.085, 0.875, 0.0275, 0, 0, 'x') // it ends in the tip of the grip, which is thinner
    .add(P.extrude(grip, 0.15), S.c, { at: [0.82, 0, 0] })
    .add(P.cyl(0.13, 0.07, 14), S.c, { at: [0.4, 0, 0], rot: LIE.x });
  for (const x of [-0.14, 0.05]) {
    box(k, S.c, 0.12, BIT - 0.04, 2 * TIP, x, -BIT / 2 - 0.02, 0);
    bar(k, S.c, TIP, 0.11, x, -BIT, 0, 'x');
  }
  for (const s of [-1, 1]) {
    k.add(block(0.32, 0.36, 0.1, 0.1), S.white, { at: [1.13, 0, s * 0.13], crease: 50 });
    for (const y of [-0.06, 0.06]) k.line([0.98, y, s * 0.181], [1.12, y, s * 0.181]);
  }
  return k
    .axle(0.8, [1.55, 0, 0], { face: 'x', r: 0.1 })
    .add(P.cyl(0.38, 0.1, 24), S.a, { at: [1.3, 0, 0], rot: LIE.x })
    .add(P.cyl(0.05, 0.102, 10), S.black, { at: [1.399, E * sin(SHUT), -E * cos(SHUT)], rot: LIE.x });
}
/* a suitcase with two belts and a handle, w wide, h high, d thick. It stands on at, turned by a, or lies with its handle to the front */
function luggage(k, slot, [x, y, z], a, w, h, d, lies) {
  const m = new T.Matrix4().makeRotationY(a).setPosition(x, lies ? y + d / 2 : y, z);
  if (lies) m.multiply(new T.Matrix4().makeRotationX(H).setPosition(0, 0, -h / 2));
  k.at.unshift(k.at[0].clone().multiply(m));
  k.add(block(w, h, d, 0.1), slot, { at: [0, h / 2, 0], crease: 50 });
  for (const s of [-1, 1]) {
    box(k, S.dark, 0.07, h + 0.02, d + 0.02, s * w * 0.29, h / 2, 0);
    box(k, S.c, 0.045, 0.098, 0.05, s * 0.1, h + 0.0335, 0);
  }
  box(k, S.c, 0.26, 0.045, 0.06, 0, h + 0.105, 0);
  k.at.shift();
}
/* on the robot's screen: what kind of house it is */
const ART = [
  ['..##...##..', '.#..#.#..#.', '#..#####..#', '..#..#..#..', '.....#.....', '.....#.....', '....###....', '.#########.'],
  ['.....#.....', '....###....', '...#####...', '....###....', '...#####...', '..#######..', '.....#.....', '.....#.....'],
  ['..#######..', '..#.#.#.#..', '..#######..', '..#.#.#.#..', '..#######..', '..#.#.#.#..', '..#######..', '..###.###..'],
];

export default function houses() {
  const rig = new Rig({
    paint,
    views: {
      main: { az: VIEW, el: 0.3, span: [5.5, 4.95], at: [0.3, 1.62, 0] },
      open: { az: VIEW, el: 0.3, span: [7.0, 6.2], at: [0.85, 2.25, 0] },
    },
  });
  rig.root.scale.setScalar(MINI);
  rig.add(new Kit().base().build(), { from: [0, -7, 0], at: 0 });

  /* ---------- the frame: a bent beam in front, and two beams that hold the axle of the turntable ---------- */
  const frame = new Kit(),
    far = (Q[0] - AX) / p;
  /* the bent beam holds the star on its left arm and the lever on its right one. Its long side lies on a flat beam that is pinned
     to the base, and it is bolted to the motor */
  frame.beam(7, S.steel, [AX - 1.5 * p, 0.51, 1.512], { face: 'y', d: 0.066, full: [0, 1, 2, 3, 4, 5, 6] }).bent(
    [
      [0, 2],
      [0, 0],
      [far, 0],
      [far, 2],
    ],
    S.dark,
    [AX, 0.78, 1.57],
    { d: 0.33, full: [1, 3, 4, 5, 7] },
  );
  for (const x of [-1.5, 1.5]) stud(frame, x, 0.546, 1.5, 'y');
  stud(frame, Q[0], 0.78, 1.735);
  frame
    .beam(5, S.white, [AX - 1, 0.58, 0], { face: 'y', d: 0.2, full: [0, 2, 4] })
    .beam(5, S.white, [AX - 1, 2.02, 0], { face: 'y', d: 0.16, full: [0, 1, 2, 3, 4] });
  for (const s of [-1, 1]) frame.axle(1.58, [AX + s, 1.3, 0], { face: 'y' }).bush([AX + s, 0.8, 0], { face: 'y', half: true });
  /* somebody has arrived, somebody else is about to leave */
  luggage(frame, S.d, [-2.22, 0.5, 1.48], 0.12, 0.88, 0.54, 0.28, true);
  luggage(frame, S.b, [-2.24, 0.803, 1.46], -0.2, 0.62, 0.42, 0.24);
  luggage(frame, S.a, [-2.2, 0.5, -1.5], 0.3, 0.6, 0.78, 0.3);
  rig.add(frame.build(), { from: [0, -6, 0], at: 0.1 });

  /* ---------- the motor. All that turns about an axle from front to back is drawn in one go, and each part has its number ---------- */
  const motor = new Kit()
    .motor([DX, LOW, 0.8], { face: '-z', tail: false })
    .beam(3, S.dark, [2.5, 0.603, 1], { face: 'y', a: H, d: 0.252, full: [0, 1, 2] }) // its tail lies on this one
    .cable(
      [
        [2.57, 1.97, 0.74],
        [2.57, 1.96, 0.45],
        [2.53, 2.08, 0.2],
        [2.46, 2.36, 0.22],
        [2.44, 2.6, 0.44],
      ],
      { r: 0.055, n: 14 }, // to the box on the back of the robot
    );
  stud(motor, 2.5, 0.729, 0, 'y');
  /* the bolt from the frame: its sleeve sits on the edge of the white drum, and it ends in the motor behind it */
  bar(motor, S.steel, 0.15, 0.135, Q[0], 0.78, 1.3385, 'z');
  bar(motor, S.steel, 0.05, 0.12, Q[0], 0.78, 1.23, 'z');
  for (const s of [-1, 1]) {
    box(motor, S.black, 0.3, 0.149, 0.16, 1.78, 2.0785, 0.82 + s * 0.3);
    motor.axle(0.323, [2.785, 1.99, 0.8 + s * 0.27], { face: 'y' });
  }
  rig.add(motor.build(), { from: [8, 0, 0], at: 0.2, out: MOVE.motor });
  const spin = new Swarm(6),
    k = new Kit(),
    on = (id, geo, slot, z, o) => k.add(geo, slot, { at: [0, 0, z], id, ...o });
  /* the hub of the motor */
  const hub = shape(arc(0, 0, 0.57, 0, TAU, seg(26, 18)).slice(1));
  for (let i = 0; i < 4; i++) bore(hub, 0.34 * cos(i * H), 0.34 * sin(i * H), 0.1, 9);
  on(HUB, P.extrude(hub, 0.2), S.steel, 1.295);
  /* the disc with its pin, and the crescent */
  on(DISC, P.axle(0.65, 0.128), S.black, 1.62); // it ends in the crescent and comes out in front of it
  on(DISC, P.axle(0.16, 0.108), S.black, 2.265);
  on(DISC, disc(), S.a, Z3);
  on(DISC, lock(), S.dark, Z4);
  k.add(P.cyl(PIN, 0.5, 16), S.d, { at: [A, 0, 2.03], rot: LIE.z, id: DISC });
  /* the star on its axle, and the larger bevel gear at the other end */
  on(STAR, star(), S.steel, Z4);
  on(BEVEL, P.axle(2.25, 0.128), S.black, 1.265);
  on(STAR, P.ring(0.2, 0.13, 0.2, 14), S.steel, 1.845, { rot: LIE.z }); // a collar on each side of the frame keeps the axle in its place
  on(BEVEL, P.cyl(0.19, 0.12, 12), S.steel, 1.335, { rot: LIE.z, crease: 40 });
  const ring = shape(arc(0, 0, 0.2, 0, TAU, 14).slice(1));
  hole(ring, CROSS);
  on(STAR, P.extrude(ring, 0.06), S.steel, 2.225);
  on(BEVEL, P.bevelGear(16, M, 0.075, { taper: 0.7, bore: 0.066 }), S.a, 0.2125, { rot: [0, 2 * H, TAU / 32] }); // half a tooth on: a gap meets the tooth of the other
  on(BEVEL, P.cyl(0.415, 0.05, 16), S.dark, 0.28, { rot: LIE.z });
  /* the lever, and the small wheel that rolls along the disc */
  on(LEVER, elbow(), S.b, Z4);
  on(LEVER, P.cyl(0.1, 0.54, 12), S.black, 1.95, { rot: LIE.z });
  for (const [x, y, r, z, l] of [
    [0, -p, 0.07, 1.98, 0.4],
    [p, 0, 0.055, 2.01, 0.34],
  ])
    k.add(P.cyl(r, l, 10), S.black, { at: [x, y, z], rot: LIE.z, crease: 40, id: LEVER });
  on(ROLL, P.cyl(RO, 0.14, 20), S.white, Z3, { rot: LIE.z });
  for (let i = 0; i < 4; i++)
    k.add(P.box(0.05, 0.05, 0.02), S.black, { at: [0.175 * cos(i * H), 0.175 * sin(i * H), Z3 + 0.075], id: ROLL });
  rig.add(spin.dress(k.build({ lift: true })), { from: [0, 0, 9], at: 0.4 });

  /* ---------- the turntable: water, a meadow, a street ---------- */
  const plate = new Kit();
  plate
    .axle(1.72, [0, -0.87, 0], { face: 'y' })
    .add(P.bevelGear(8, M, 0.15, { taper: 0.7, bore: 0.1 }), S.white, { at: [0, LOW + p - 0.059 - FLOOR, 0], rot: LIE.z })
    .add(P.cyl(0.2, 0.12, 14), S.steel, { at: [0, 1.85 - FLOOR, 0] })
    .add(P.cyl(RIM, 0.1, 50), S.white, { at: [0, -0.11, 0] });
  GROUND.forEach((slot, i) => {
    const o = shape([...arc(0, 0, RIM - 0.09, 0.02, TAU / 3 - 0.02, seg(17, 12)), ...arc(0, 0, 0.3, TAU / 3 - 0.06, 0.06, 4)]);
    plate.add(P.up(P.extrude(o, 0.07)), slot, { at: [0, -0.035, 0], rot: [0, AZ[i] - H - TAU / 6, 0] });
  });
  /* a crossing is painted on the street, and a lamp stands in it. Both stay there when the tower leaves */
  plate.at.unshift(new T.Matrix4().makeRotationY(AZ[2]));
  for (let i = 0; i < 4; i++) box(plate, S.white, 0.1, 0.02, 0.28, -0.18 + i * 0.17, 0.012, 1.68);
  bar(plate, S.steel, 0.035, 0.96, -1.28, 0.484, 1.06);
  box(plate, S.steel, 0.05, 0.05, 0.3, -1.28, 0.96, 1.18);
  bead(plate, S.white, 0.08, -1.28, 0.88, 1.29);
  plate.at.shift();
  const table = rig.add(plate.build(), { from: [0, 8, 0], at: 0.3 });
  table.position.set(AX, FLOOR, 0);

  const way = new T.Vector3();
  /* ---------- three houses with their doors; their latches and the cabin of the lift are drawn in one go ---------- */
  const homes = [beach, hut, city].map((make, i) => {
    const k = new Kit(),
      g = new T.Group();
    make(k);
    g.add(k.build());
    g.position.set(AX, FLOOR, 0);
    return rig.add(g, { from: [0, 8, 0], at: 0.5 + 0.08 * i, out: MOVE.homes });
  });
  /* names point at them when the machine is taken apart: at the foot of the house in front, clear of the house on the left, and at the
     top of the other two. Seen from the front, the names on the left stand in a column right where the house on the left is: so its name
     floats over it like a sign. The last number is how high it looks there: the palm stands far behind then */
  const SPOT = [
      ['beach', [-1.3, 0.07, 1.02], [-0.96, 2.1, 1.02], 2.64],
      ['nature', [-1.52, 0.34, 0.92], [FLUE.x, 2.29, FLUE.z], 2.3],
      ['city', [-0.72, 0.38, 1.2], [0.4, 3.14, 0.72], 3.18],
    ],
    places = new T.Group(),
    names = SPOT.map(([name]) => rig.anchor(name, places)),
    UP = new T.Vector3(0, 1, 0),
    over = new T.Vector3();
  rig.root.add(places);
  /* they are there from the start, where the houses will be: front stands in front then. sign: 1 while one looks from the front, 0 from elsewhere */
  const name = (front, sign) =>
    SPOT.forEach(([, low, high, top], i) => {
      const k = (i - front + 3) % 3,
        [x, y, z] = MOVE.fan[k],
        at = names[i].position;
      at.set(...(k ? high : low)).applyAxisAngle(UP, -k * (TAU / 3));
      if (k === 1) at.lerp(over.set(-1.05, top + 0.55, 0), sign);
      at.add(way.set(AX + x, FLOOR + MOVE.homes[1] + y, z));
    });
  const up = new Swarm(5),
    parts = new Kit();
  LATCH.forEach((make, i) => {
    up.move[i].set(0, 0, 0, 0);
    parts.at.unshift(new T.Matrix4().makeRotationY(AZ[HOME[i]]));
    make(parts);
    parts.at.shift();
  });
  const latches = rig.add(up.dress(parts.build({ lift: true })), { from: [0, 8, 0], at: 0.7, out: MOVE.homes });
  latches.position.set(AX, FLOOR, 0);
  const doors = DOOR.map(({ y, z, d, arm, make }, i) => {
    const k = new Kit(),
      a = atan(RISE / 2 / abs(d));
    make(k);
    k.add(slotted(d > 0 ? -a : 2 * H + a, hypot(d, RISE / 2) + 0.01), S.steel, { at: [arm, 0, 0] });
    const o = k.build();
    o.position.set(0, y, z);
    homes[i].add(o);
    return o;
  });
  /* a lever has a peg near its pin, for the latch, and one at its end */
  const lever = (home, { x, y, z, a, b }, back) => {
    const k = new Kit(),
      l = Math.min(0, b),
      r = Math.max(a, b);
    box(k, S.steel, r - l + 0.08, 0.08, 0.04, (l + r) / 2, 0, 0);
    bar(k, S.black, 0.03, 0.14, a, 0, 0.05, 'z');
    bar(k, S.black, 0.03, back ? 0.12 : 0.14, b, 0, back ? -0.04 : 0.05, 'z');
    const o = k.build();
    o.position.set(x, y, z);
    home.add(o);
    return o;
  };
  const lift = lever(homes[2], LIFT),
    draft = lever(homes[1], DRAFT, true);

  /* ---------- the rod from the lever up to the key ---------- */
  const link = new Kit();
  bar(link, S.black, 0.05, ROD, 0, ROD / 2, 0);
  for (const y of [0, ROD]) link.add(P.ball(0.09, 9, 6), S.a, { at: [0, y, 0], noEdges: true });
  const rod = rig.add(link.build(), { from: [0, 0, 9], at: 0.62, out: MOVE.rod });
  const key = rig.add(theKey().build(), { from: [0, 0, 9], at: 0.76, out: MOVE.key });
  key.position.set(0, YK, ZK);

  /* ---------- the robot stands on the four posts of the motor. One arm holds the key, the other one waves ---------- */
  const man = new T.Group(),
    b = new Kit();
  b.add(block(1.44, 0.96, 0.1, 0.12, 3), S.dark, { at: [MX, 2.2, 0.82], rot: LIE.z, crease: 50 });
  for (const s of [-1, 1]) {
    b.add(block(0.36, 0.56, 0.15, 0.14, 3), S.a, { at: [MX + s * 0.24, 2.325, 0.9], rot: LIE.z, crease: 50 });
    bar(b, S.black, 0.1, 0.1, MX + s * 0.24, 2.425, 0.85);
  }
  b.panelScreen([MX, 2.86, 1.05], 1.0, 0.82).beam(3, S.steel, [1.66, YK, 1.0], { face: 'x', a: 2 * H, d: 0.24, full: [0] });
  stud(b, 1.54, YK, 1.0, '-x');
  /* on its back: the box it lives on. The motor lives on it too */
  b.add(block(0.66, 0.56, 0.2, 0.1), S.dark, { at: [MX, 2.86, 0.49], crease: 50 });
  for (const x of [-0.18, 0, 0.18]) box(b, S.black, 0.05, 0.34, 0.03, MX + x, 2.84, 0.385);
  /* a tie */
  for (const s of [-1, 1])
    b.add(
      P.extrude(
        shape([
          [-0.19, -0.095],
          [-0.045, -0.035],
          [-0.045, 0.035],
          [-0.19, 0.095],
        ]),
        0.05,
      ),
      S.d,
      { at: [MX, 3.17, 1.18], rot: [0, 0, s > 0 ? 2 * H : 0] },
    );
  box(b, S.d, 0.088, 0.1, 0.07, MX, 3.17, 1.185);
  /* two small motors on the shoulders: one for the neck, one for the arm that waves */
  box(b, S.white, 0.27, 0.22, 0.27, NX, 3.066, NZ);
  bar(b, S.black, 0.06, 0.28, NX, 3.3, NZ);
  box(b, S.white, 0.47, 0.27, 0.27, SX - 0.095, SY, 0.8);
  man.add(b.build());
  const lcd = screen(0.6, 0.42);
  lcd.position.set(MX, 2.86, 1.05 + 0.118);
  man.add(lcd);
  rig.add(man, { from: [0, 9, 0], at: 0.6, out: MOVE.man });
  /* the shaft and the hub of that motor, the arm on its axle, and a white glove on a pin */
  const wave = new Kit()
    .add(P.cyl(0.06, 0.18, 8), S.black, { at: [0, 0, -0.21], rot: LIE.z })
    .add(P.cyl(0.19, 0.08, 18), S.a, { at: [0, 0, -0.13], rot: LIE.z })
    .axle(0.235, [0, 0, -0.0075])
    .beam(2, S.steel, [0, 0, 0], { d: 0.16, plus: [0], full: [1] })
    .add(mitten(), S.white, { at: [p, 0, 0.145] })
    .pin([p, 0, 0.0625], { d: 0.285 });
  for (const z of [0.084, 0.206]) for (const y of [-0.07, 0.07]) wave.line([p + 0.44, y, z], [p + 0.59, y, z]);
  const hand = rig.add(wave.build(), { from: [6, 6, 0], at: 0.7, out: MOVE.hand });
  hand.position.set(SX, SY, 1.11);
  /* two gears turn the head: one on the small motor, one under the neck. They lie flat, so this group stands on its back */
  const neck = new Swarm(2),
    cogs = new Kit()
      .add(P.gear(12, M, 0.12, { bore: 0.15 }), S.steel, { id: 0 })
      .add(P.gear(8, M, 0.12, { bore: 0.05 }), S.a, { id: 1 }),
    collar = rig.add(neck.dress(cogs.build({ lift: true })), { from: [0, 9, 0], at: 0.75, out: MOVE.neck });
  collar.position.set(MX, 3.345, NZ);
  collar.rotation.x = -H;
  const head = rig.add(
    new Kit()
      .eyes({ gap: 0.92, r: 0.4 })
      .add(P.cyl(0.09, 0.2, 12), S.black, { at: [0, -0.6, 0] })
      .add(P.cyl(0.6, 0.23, 24), S.c, { at: [0, 0.655, -0.1] })
      .add(P.cyl(0.64, 0.12, 24), S.a, { at: [0, 0.56, -0.1] })
      .add(P.slab(1.02, 0.47, 0.06, 0.2, { curve: 5 }), S.black, { at: [0, 0.535, 0.5], rot: [H + 0.12, 0, 0] })
      .add(P.cyl(0.08, 0.09, 12), S.a, { at: [0, 0.645, 0.545], rot: LIE.z }) // well below the top, or its lines show behind the cap
      .build(),
    { from: [0, 9, 0], at: 0.8, out: MOVE.head },
  );
  head.position.set(MX, 3.98, NZ);

  /* ---------- running ---------- */
  let turn = TAU, // of the disc. At every whole turn the pin is far from the star, and the house in front stands open
    before = null,
    goal = 0,
    rush = 0,
    roll = 0,
    fan = 0, // how far the houses are out to the sides
    was = 0, // how far apart the machine was in the last frame
    shown = -1, // the house that the names expect in front
    sign = 1,
    hello = 0,
    wink = 0,
    facing = 0, // taken apart he always turns to the visitor and lifts his arm: neck and arm have motors of their own
    word = -1;
  /* the next house at once: the motor runs faster until it stands open. A few taps are remembered.
     While the machine is apart it rests, and only the robot answers */
  rig.tap = () => {
    if (rig.o) hello = 1;
    else if (goal - turn < 2 * TAU) goal = (Math.floor(Math.max(goal, turn + 1.15) / TAU + 1e-6) + 1) * TAU;
  };
  /* Taken apart, the machine rests as soon as a house stands in front: at once, or when its door is shut again, or when the next one is there.
     Here it stops */
  const halt = () => {
    const o = turn - Math.floor(turn / TAU) * TAU;
    return o < 0.94 || (o > 1.96 && o < 2.06) ? turn : turn - o + (o < 1.97 ? 1.97 : TAU);
  };
  /* a part of the front at x, y and turned by a; and where it goes when the machine is taken apart */
  const at = (i, x, y, a) => {
    const q = MOVE.front[i],
      o = rig.o,
      star = i === STAR;
    spin.move[i].set(x + q[0] * (star ? smooth(clamp(o * 2 - 1)) : o), y + q[1] * o, q[2] * (star ? Math.min(1, o * 1.7) : o), a);
  };
  rig.update = ({ th, dt, ptr, still, az = VIEW }) => {
    const apart = rig.o > 0,
      stop = halt(),
      front = ((Math.floor(stop / TAU + 1e-6) % 3) + 3) % 3,
      end = apart ? (goal = stop) : goal;
    /* turned the one way another name soon joins the column, turned the other way it stays free for longer */
    const turned = atan2(sin(az - VIEW), cos(az - VIEW)),
      ahead = smooth(clamp(turned < 0 ? (turned + 0.31) / 0.22 : (0.84 - turned) / 0.3));
    if (front !== shown || ahead !== sign) name((shown = front), (sign = ahead));
    rush = still ? 0 : damp(rush, clamp((end - turn) * (apart ? 5 : 4), 0, apart ? 8 : 4.2), 9, dt);
    let d = (before === null || still ? 0 : th - before) + rush * dt;
    if (apart) d = Math.min(end - turn, Math.max(rush, 0.5) * dt); // it stops exactly there
    before = th;
    turn += d;
    if (still) turn = goal = apart ? end : Math.max(goal, Math.round(turn / TAU) * TAU); // no motion: a house stands open, and a tap shows the next
    /* the houses part when nothing turns any more, and they are together again before they come down */
    const part = apart && turn === end && rig.o >= was - 1e-6 && rig.o > 0.5 ? 1 : 0;
    fan = still ? part : damp(fan, part, part ? 5 : 11, dt);
    if (!part && fan < 0.001) fan = 0;
    was = rig.o;
    hello = still ? 0 : Math.max(0, hello - dt / 1.6);
    wink = damp(wink, 0.3 * sin(20 * (1 - hello)) * smooth(hello), 16, dt);
    facing = still ? +apart : damp(facing, apart && turn === end ? 1 : 0, 4, dt);
    const n = Math.floor(turn / TAU + 1e-9),
      o = Math.max(0, turn - n * TAU),
      f = o - Math.PI,
      steps = n + (abs(f) < TAU / 6 ? 0.5 + slotAt(f) / SIXTH : f > 0 ? 1 : 0),
      now = (((n + (f > 0 ? 1 : 0)) % 3) + 3) % 3;
    table.rotation.y = latches.rotation.y = 2 * steps * SIXTH;
    const e = push(f),
      m = crank(e),
      x = Q[0] + p * sin(e),
      y = Q[1] - p * cos(e),
      v = ((push(f + 0.001) - push(f - 0.001)) / 0.002) * p;
    /* the small wheel rolls without slipping: v is how fast its middle is pushed aside, the rest how fast the disc turns under it */
    roll = (roll + d * (1 - hypot(v * cos(e) + y - LOW, v * sin(e) - x + DX) / RO)) % TAU;
    at(HUB, DX, LOW, o);
    at(DISC, DX, LOW, o);
    at(STAR, AX, LOW, -steps * SIXTH);
    at(BEVEL, AX, LOW, -steps * SIXTH);
    at(LEVER, Q[0], Q[1], e);
    at(ROLL, x, y, roll);
    rod.position.set(Q[0] + p * cos(e), Q[1] + p * sin(e), Z3);
    way
      .set(XC, YK + E * sin(m), ZK - E * cos(m))
      .sub(rod.position)
      .divideScalar(ROD);
    rod.quaternion.setFromUnitVectors(UP, way);
    key.rotation.x = m - SHUT;
    /* the key lifts the latch that is over it */
    const u = Math.max(0, under(m - SHUT) - FLOOR - REST);
    const q = table.rotation.y,
      c = cos(q),
      s = sin(q);
    lift.rotation.z = asin(((now === 2 ? u : 0) - RISE / 2) / LIFT.a);
    draft.rotation.z = asin(((now === 1 ? u : 0) - RISE / 2) / DRAFT.a);
    for (let i = 0; i < 5; i++) {
      const j = HOME[i],
        h = i > 3 ? DRAFT.b * sin(draft.rotation.z) : i > 2 ? LIFT.b * sin(lift.rotation.z) : i === now ? u : 0,
        to = MOVE.fan[(j - now + 3) % 3],
        fx = fan * to[0],
        fy = fan * to[1],
        fz = fan * to[2];
      up.move[i].set(fx * c - fz * s, fy + h, fx * s + fz * c, 0);
      if (i > 2) continue;
      homes[i].rotation.y = q + AZ[j];
      homes[i].position.set(AX + fx, FLOOR + fy, fz);
      doors[i].rotation.x = swing(DOOR[i].d, h);
    }
    if (now !== word) lcd.show(ART[(word = now)]);
    /* the robot watches the next house come, then turns to the visitor and waves */
    const look = 1 - (0.5 - e / ETA / 2) * (1 - facing),
      far = o > Math.PI ? o - TAU : o;
    head.rotation.set((0.1 + ptr.y * 0.04) * (1 - look), -1.0 + 0.72 * look + ptr.x * 0.22 * look, 0);
    neck.move[0].set(0, 0, 0, head.rotation.y);
    neck.move[1].set(NX - MX, 0, 0, P.mesh(Math.PI, head.rotation.y, 12, 8));
    hand.rotation.z = -1.2 + 1.82 * look + 0.27 * sin(6 * far) * smooth(clamp((Math.PI - LATE - abs(far)) * 2.5)) + wink;
  };
  return rig;
}
