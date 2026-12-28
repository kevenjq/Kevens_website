/* CV tailor: a sewing machine that takes a CV in. The motor in the column turns one long axle: at its left end a crank moves the
   needle, at its right end sits the hand wheel. Behind the column a Maltese cross pushes the sheet on by one stitch, and only while
   the needle is up, so the sheet stands still when the needle goes in. On the way there the machine sews the seam, on the way back
   it undoes it, because the next job needs another fit. Its smile is the slack of the thread, its hat lies loose on the needle bar,
   and its eyes follow the visitor, but now and then they have to look down at the needle. */
import * as T from 'three';
import { SLOT as S, Trace, place, print } from '../ink.js';
import * as P from '../parts.js';
import { Kit, M, MINI, Swarm, p, pose } from '../kit.js';
import { Rig, clamp, damp, smooth } from '../rig.js';
export { paint } from './emotion.js';
import { paint } from './emotion.js';

const { TAU } = P,
  { PI, SQRT1_2, sin, cos, sqrt, hypot, atan2, abs, floor } = Math,
  H = PI / 2;

/* ---------- where things are ---------- */
const AY = 4.74, // the long axle: along x, in the middle of the machine, this high
  CX = 1.75, // the column
  NX = -1.0, // the needle
  EYE = AY + 0.22, // the eyes
  TOP = 2.515; // the paper on the table
const R1 = 0.34, // crank and rod of the needle
  L1 = 1.0,
  TIP = 1.145, // from the pin of that rod down to the tip of the needle, and to its eye
  LOOK = TIP - 0.16,
  SEAT = 1.8; // and up to the hat
const GY = AY - 1.0, // the Maltese cross stands one below the axle, the slow wheel one and a half below the cross
  SY = GY - 1.5,
  RX = SQRT1_2, // with four slots, the pin and the cross both reach this far
  R2 = SQRT1_2, // crank and rod of the sheet
  L2 = 2.5,
  OFF = 0.25; // that rod holds the carriage a little beside its middle
const WZ = -1.305, // the layers behind the column: slow wheel, cross, rod
  XZ = -1.55,
  RZ = -1.81;
const BEV = 14, // bevel wheels lead the turn round the corner
  RB = (M * BEV) / 2,
  DB = 0.2;
const PW = 1.9, // the sheet: its width, where it hangs, and how far down
  HANG = 0.92,
  LOW = 0.6;
const SC = AY - 2.0, // the scissors: their pin, the crank above it, a rod to each handle, and how far the blades are bent
  F1 = 0.15,
  LH = 0.7,
  L3 = 1.586,
  BENT = 0.5;
const PEDAL = [1.78, 0.62, 2.02]; // its hinge, in front, where the heel is
const POD = 0.66, // the face: two round pods this wide, this far from its middle; a plate D thick at FZ
  WIDE = 0.82,
  FZ = 1.05,
  D = 0.2,
  BACK = FZ - D / 2,
  EZ = FZ + D / 2 + 0.06, // the eyes: balls that turn in the pods, round points a little in front of the plate,
  FAR = 0.46, // at most this far aside
  CUP = 0.724; // and as far back reach the housings behind them
const RT = 0.36, // the thread: its spool, and the spring in it
  SPY = AY + 1.0,
  SPR = 0.42,
  BRAKE = [NX + 0.74, EYE + POD + 0.2, CUP - 0.04], // two discs above the right eye that hold the thread between them
  GRIN = 0.6, // the corners of the smile: how far from the middle, how high
  LIP = EYE - 0.8,
  HOOK = 0.1, // the eyelet on the needle bar that takes the thread up and down, and how far beside the bar it runs on
  SIDE = 0.18,
  TIGHT = 0.03, // the smile is the slack of the thread: the least there is, and the most
  LOOSE = 0.42;

/* ---------- how it moves: everything follows from f, the turn of the axle since the needle was at the top ---------- */
/* the Maltese cross: it turns while the pin is in a slot, an eighth of a turn before and after the middle, and rests otherwise */
const cross = f => {
  const m = Math.round(f / TAU),
    d = f - m * TAU;
  return m * H + (abs(d) < PI / 4 ? atan2(RX * sin(d), 1 - RX * cos(d)) : (Math.sign(d) * PI) / 4);
};
/* the rod of the sheet, pushed by the slow wheel, which makes a fifth of the turn of the cross */
const push = a => CX + R2 * cos(a) - sqrt(L2 * L2 - (R2 * sin(a)) ** 2),
  sheetAt = f => push(cross(f) / 5) - OFF,
  barAt = f => AY + R1 * cos(f) - sqrt(L1 * L1 - (R1 * sin(f)) ** 2);
/* twenty stops to a round. They lie the same on the way there and back, so the needle always meets its own ten holes */
const STEPS = 20,
  STITCHES = STEPS / 2 - 1,
  STITCH = TOP + 0.03, // the thread on the paper
  round = m => ((m % STEPS) + STEPS) % STEPS,
  HOLES = Array.from({ length: STEPS / 2 }, (_, i) => NX + OFF - push(((i + 0.5) * TAU) / STEPS));
/* the last hole that holds the thread: one more with every stitch, one less on the way back. The first one keeps it for good */
const last = f => {
  const q = round(floor((f - PI) / TAU));
  return q < 10 ? q : Math.max(0, 18 - q);
};

/* a kit whose parts carry a number, so that a Swarm can move them one by one */
class Flock extends Kit {
  add(geo, slot, o) {
    return super.add(geo, slot, { ...o, id: this.who });
  }
}

/* ---------- flat parts the kit does not have ---------- */
const V = pts => pts.map(q => new T.Vector2(...q)),
  arc = (x, y, r, a, b, n) =>
    Array.from({ length: n + 1 }, (_, i) => [x + r * cos(a + ((b - a) * i) / n), y + r * sin(a + ((b - a) * i) / n)]),
  flat = (pts, holes = [], cuts = []) => {
    const s = new T.Shape(V(pts));
    for (const [x, y, r] of holes) s.holes.push(P.circlePath(r, x, y));
    for (const c of cuts) s.holes.push(new T.Path(V(c)));
    return s;
  };
/* a hole: a flat spot that looks along +z, but is as dark as a side in the shade */
const spot = r => {
  const g = new T.ShapeGeometry(flat(arc(0, 0, r, 0, TAU * 0.9, 9)));
  g.attributes.normal.array.fill(-1);
  return g;
};
/* a disc and a ring that look to the side */
const disc = (r, d, n = 26) => P.right(P.up(P.cyl(r, d, n))),
  hoop = (...a) => P.right(P.up(P.ring(...a)));
/* a pin of which only one end is seen: the other one is in a part. thick: how much of it is head, the rest is a shaft */
const head = (l, thick = l) =>
  P.lathe(
    [
      ...(thick < l ? [-l / 2, l / 2 - thick].map(z => [0.115, z]) : []),
      [0.158, l / 2 - thick],
      [0.158, l / 2],
      [0.066, l / 2],
      [0.066, l / 2 - 0.07],
      [0, l / 2 - 0.07],
    ],
    14,
  ).rotateX(H);
/* the outline of a big gear, with teeth like all the others. Tooth 0 points along +x */
const teeth = z => {
  const r = (M * z) / 2,
    st = TAU / z,
    tooth = [
      [r - M * 1.15, -0.31],
      [r + M * 0.95, -0.125],
      [r + M * 0.95, 0.125],
      [r - M * 1.15, 0.31],
    ];
  return Array.from({ length: z }, (_, i) => tooth.map(([q, a]) => [q * cos((i + a) * st), q * sin((i + a) * st)])).flat();
};
/* a bevel wheel: the outline shrinks towards the corner where the axles meet */
const bevel = () => {
  const g = P.extrude(flat(teeth(BEV), [[0, 0, 0.12]]), DB, { curve: 5 }),
    q = g.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const [x, y] = [q.getX(i), q.getY(i)],
      k = hypot(x, y) > 0.13 ? 1 - q.getZ(i) / RB - DB / RB / 2 : 1;
    q.setXY(i, x * k, y * k);
  }
  g.computeVertexNormals();
  return g;
};
/* the slow wheel: a rim and five spokes. Spoke 0 points along +x */
const spoked = (z, d) => {
  const r = (M * z) / 2,
    w = TAU / 5,
    windows = Array.from({ length: 5 }, (_, i) => {
      const [a, b] = [r - 0.2, 0.32],
        [u, v] = [0.12 / a, 0.12 / b]; // spokes are as wide outside as inside
      return [...arc(0, 0, a, i * w + u, (i + 1) * w - u, 5), ...arc(0, 0, b, (i + 1) * w - v, i * w + v, 2)];
    });
  return P.extrude(flat(teeth(z), [[0, 0, 0.1]], windows), d, { curve: 8 });
};
/* the cross: four slots for the pin, and between them the hollows that the round lock lies in. Slot 0 points along +x */
const maltese = d => {
  const far = 0.69,
    s = 0.1,
    lock = 0.475,
    a = Math.asin(s / far),
    b = PI / 4 - Math.acos((1 + far * far - lock * lock) / (2 * far)),
    e = atan2(far * sin(b) - SQRT1_2, far * cos(b) - SQRT1_2),
    quarter = [
      [far * cos(a), -s],
      ...arc(1 - RX, 0, s, -H, -H - PI, 6),
      [far * cos(a), s],
      ...arc(SQRT1_2, SQRT1_2, lock, e, -PI * 1.5 - e, 8),
    ],
    turned = (k, [x, y]) => [cos(k * H) * x - sin(k * H) * y, sin(k * H) * x + cos(k * H) * y];
  return P.extrude(
    flat(
      [0, 1, 2, 3].flatMap(k => quarter.map(q => turned(k, q))),
      [0, 1, 2, 3].map(k => [...turned(k + 0.5, [0.35, 0]), 0.08]),
    ),
    d,
    { curve: 10 },
  );
};
/* the round lock on the driving side, hollow where the pin is, so that the arms of the cross get past */
const lock = d => {
  const r = 0.46,
    c = 0.75,
    w = Math.acos((1 + r * r - c * c) / (2 * r)),
    e = atan2(r * sin(w), r * cos(w) - 1);
  return P.extrude(flat([...arc(0, 0, r, w, TAU - w, 22), ...arc(1, 0, c, TAU - e, e, 8).slice(1, -1)]), d);
};
/* an arm with round ends of radius a and b, l apart */
const arm = (l, a, b, d, holes) => {
  const k = Math.acos((a - b) / l);
  return P.extrude(flat([...arc(0, 0, a, k, TAU - k, 12), ...arc(l, 0, b, -k, k, 8)], holes), d, { curve: 7 });
};
/* the face: two pods, a slot between them for the needle bar, a chin with two holes for the thread */
const mask = () => {
  const s = new T.Shape(),
    w = 0.94,
    y = -1.36,
    r = 0.36,
    n = WIDE - POD,
    a = atan2(-sqrt(POD * POD - (w - WIDE) ** 2), w - WIDE);
  s.moveTo(-w + r, y);
  s.lineTo(w - r, y);
  s.absarc(w - r, y + r, r, -H, 0);
  s.absarc(WIDE, 0, POD, a, PI);
  s.lineTo(n, -0.34);
  s.absarc(0, -0.34, n, 0, PI, true);
  s.lineTo(-n, 0);
  s.absarc(-WIDE, 0, POD, 0, PI - a);
  s.lineTo(-w, y + r);
  s.absarc(-w + r, y + r, r, PI, 1.5 * PI);
  for (const i of [-1, 1])
    s.holes.push(new T.Path(V(arc(i * GRIN, LIP - EYE, 0.105, 0, -TAU, 8))), new T.Path(V(arc(i * WIDE, 0, 0.53, 0, -TAU, 22))));
  return P.extrude(s, D, { bevel: 0.03, curve: 10 });
};
/* an eye: a ball that sits in its pod, on it the orange ring, and in the ring a lens. It looks along +z. Between ring and lens runs a pair
   of lids, thin shells round the same point */
const LID = 0.44,
  TALL = 0.96, // from the middle line to its edge
  OPEN = 0.99; // how far each lid slides back into the ball
const eye = k =>
  k
    .add(
      P.lathe(
        [
          [0.36, 0.48],
          [0.36, 0.33],
          [0.44, 0.215],
          [0.5, 0.2],
          [0.5, 0.42],
          [0.46, 0.48],
          [0.36, 0.48],
        ],
        26,
      ).rotateX(H),
      S.a,
      { crease: 40 },
    )
    .add(P.lathe(arc(0, 0, 0.5, 0.42, -FAR - 0.12, 4), 22).rotateX(H), S.dark, { crease: 40 })
    .add(
      P.lathe(
        [
          [0.37, 0.2],
          [0.22, 0.3],
          [0, 0.335],
        ],
        24,
      ).rotateX(H),
      S.black,
      { crease: 60 },
    )
    .add(P.cyl(0.085, 0.03, 14), S.white, { at: [-0.12, 0.13, 0.32], rot: [H, 0, 0], noEdges: true })
    .add(P.cyl(0.04, 0.03, 10), S.white, { at: [0.07, -0.1, 0.33], rot: [H, 0, 0], noEdges: true });
/* a lid, closed: from the middle line up (or down, side -1). Its axis is z */
const lid = side => {
  const g = new T.SphereGeometry(LID, 4, 9, 0, TALL, 0.26, PI - 0.52);
  g.deleteAttribute('uv');
  return g.rotateX(-H).rotateZ(side > 0 ? 0 : TALL);
};
/* one half of the scissors, its handle straight up: the bar with a hole for the rod, then the blade, turned by BENT */
const half = (d, side) => {
  const w = 0.115,
    r = 0.235,
    blade = ([t, n]) => [t * sin(BENT) + n * cos(BENT), -t * cos(BENT) + n * sin(BENT)], // t along it, n across
    at = q => atan2(...blade(q).reverse()),
    pts = [
      [-w, LH + 0.12],
      ...arc(0, 0, r, Math.acos(-w / r), at([0.15, -0.17]) + TAU, 7),
      ...[
        [0.46, -0.18],
        [0.84, -0.145],
        [1.13, -0.07],
        [1.36, 0.05],
        [1.32, 0.085],
      ].map(blade),
      ...arc(0, 0, r, at([0.21, 0.1]), Math.acos(w / r), 5),
      [w, LH + 0.12],
    ].map(([x, y]) => [x * side, y]);
  return P.extrude(flat(side < 0 ? pts.reverse() : pts, [[0, LH, 0.09]]), d, { curve: 10 });
};
/* the needle, from its tip up: thin where it goes through the paper, thick where it is held */
const NEEDLE = [
  [0, 0],
  [0.012, 0.01],
  [0.042, 0.12],
  [0.042, 0.31],
  [0.085, 0.38],
  [0.085, 0.72],
];
/* a thimble for a hat: from the hole for the bar out to the rim and up */
const THIMBLE = [
  [0, 0.02],
  [0.36, 0.02],
  [0.4, 0],
  [0.45, 0.03],
  [0.45, 0.09],
  [0.39, 0.12],
  [0.31, 0.58],
  [0.25, 0.69],
  [0.13, 0.75],
  [0, 0.76],
];

/* ---------- print ---------- */
/* the CV as a layout: a name, a portrait, two columns, nothing to read. The dashed line round it belongs to a sewing pattern */
const cv = (c, w, h) => {
  const bar = (x, y, l, t, a = 1) => {
      c.globalAlpha = a;
      c.fillRect(x, y, l, t);
      c.globalAlpha = 1;
    },
    shape = (...pts) => {
      c.beginPath();
      pts.forEach(q => c.lineTo(...q));
      c.fill();
    },
    m = 0.2,
    e = 0.08,
    x = w - m - 0.2;
  c.lineWidth = 0.018;
  c.setLineDash([0.075, 0.05]);
  c.beginPath();
  c.moveTo(e, 0);
  c.lineTo(e, h - e);
  c.lineTo(w - e, h - e);
  c.lineTo(w - e, 0);
  c.stroke();
  c.setLineDash([]);
  bar(m, 0.06, 0.86, 0.13);
  bar(m, 0.25, 0.56, 0.055, 0.55);
  /* the portrait: a head and shoulders, with a bow tie left white */
  bar(x - 0.2, 0.05, 0.4, 0.44, 0.14);
  c.beginPath();
  c.arc(x, 0.19, 0.09, 0, TAU);
  c.fill();
  c.beginPath();
  c.arc(x, 0.49, 0.17, PI, TAU);
  c.fill();
  c.globalCompositeOperation = 'destination-out';
  for (const s of [-1, 1]) shape([x, 0.375], [x + s * 0.065, 0.34], [x + s * 0.065, 0.41]);
  c.globalCompositeOperation = 'source-over';
  bar(m, 0.56, w - 2 * m, 0.024);
  for (let i = 0; i < 3; i++) {
    const y = 0.68 + i * 0.3;
    bar(m, y, 0.32, 0.055);
    bar(m, y + 0.09, 0.22, 0.034, 0.45);
    bar(m + 0.46, y, 0.6, 0.055);
    for (let k = 0; k < 2; k++) bar(m + 0.46, y + 0.1 + k * 0.075, [1.02, 0.78][k], 0.034, 0.45);
  }
};
/* a measuring tape: a line for every step, a longer one for every fifth */
const ticks = (c, w, h) => {
  for (let i = 1; i * 0.08 < h - 0.04; i++) c.fillRect(0, i * 0.08, w * (i % 5 ? 0.32 : 0.62), 0.016);
};

/* a line that is drawn anew in every frame */
const line = (n, slot, width, bias) => {
  const o = new Trace(n, slot, width);
  o.o.material.uniforms.uBias.value = bias; // the usual one would let it shine through the paper
  return o;
};

export default function tailor() {
  const rig = new Rig({
    paint,
    views: {
      main: { az: -0.42, el: 0.3, span: [5.7, 5.6], at: [0.18, 1.8, 0] },
      open: { az: -0.42, el: 0.3, span: [6.9, 6.6], at: [0.45, 2.05, 0] },
    },
  });
  rig.root.scale.setScalar(MINI);
  rig.add(
    new Kit()
      .base()
      .beam(5, S.dark, [CX, 0.24, 1.0], { face: 'y', a: H, full: [1, 2, 3] })
      .build(),
    { from: [0, -7, 0], at: 0, stay: true },
  );
  /* Taken apart, every part slides off along the axle or pin it sits on; what carries the others stays where it is. */

  /* ---------- the frame: two beams for a column, a post on the right, an arm at the back.
     The column stands on a beam of its own, the arm has a hole where the needle is. Holes are left out where nobody sees them ---------- */
  const frame = new Kit();
  frame
    .beam(9, S.b, [CX, 0.74, 1.0], { a: H, d: 0.36, full: [0] })
    .beam(11, S.b, [CX, 0.74, -1.0], { a: H, d: 0.36, full: [0, 4, 5, 7, 9] })
    .beam(9, S.b, [2.5, 0.74, 0], { face: 'x', a: H, d: 0.36, full: [8] })
    .bent(
      [
        [0, 0],
        [7.5, 0],
      ],
      S.b,
      [-2.5, AY, -0.96],
      { d: 0.44, full: [0, 1, 3, 5, 6, 7] },
    )
    .axle(2.0, [CX, SPY, -0.2]);
  /* each foot is pinned to a block on that beam */
  for (const s of [-1, 1])
    frame
      .add(P.box(0.44, s < 0 ? 0.28 : 0.46, 0.25), S.dark, { at: [CX, s < 0 ? 0.62 : 0.71, s * 0.69] })
      .add(head(0.36), S.black, { m: pose([CX, 0.74, s * 1.014], s < 0 ? '-z' : 'z') });
  /* a bent plate behind the corner holds the arm: two pins in the arm, one in the column, and the axle of the pin wheel runs through its corner */
  frame
    .bent(
      [
        [-2.5, 0],
        [0, 0],
        [0, 1],
      ],
      S.steel,
      [CX, AY, -1.27],
      { d: 0.17, full: [0, 1, 2, 3] },
    )
    .add(spot(0.14), S.black, { at: [CX, AY, -1.361], rot: [0, PI, 0], deep: true })
    .pin([1.0, AY, -1.0475], { d: 0.615 })
    .pin([0.5, AY, -1.0475], { d: 0.615 })
    .add(head(0.4), S.black, { m: pose([CX, AY + p, -1.169], '-z') });
  /* what the arm carries, each held by a pin from behind: a bearing for the axle, a second bracket for the face,
     and a block with two guides for the needle bar */
  frame
    .add(P.box(0.45, 0.47, 0.45), S.dark, { at: [NX, AY, -0.51] })
    .beam(2, S.steel, [NX, AY + 0.345, 0], { face: 'y', a: H, d: 0.2, full: [0, 1] })
    .beam(2, S.steel, [NX, AY - 0.345, 0], { face: 'y', a: H, d: 0.2, full: [0, 1] })
    .add(head(0.6), S.black, { m: pose([NX, AY + 0.159, -p], 'y') }) // one pin holds the upper guide, one from below the lower
    .add(head(0.3), S.black, { m: pose([NX, AY - 0.309, -p], '-y') });
  for (const i of [-1, 0, 1]) frame.add(head(0.53), S.black, { m: pose([NX + i, AY, -0.929], '-z') });
  /* the two brackets: the face sits on a peg in front of each */
  for (const i of [-1, 1])
    frame
      .bent(
        [
          [0, 0],
          [1.8, 0],
        ],
        S.dark,
        [NX + i, AY, -p],
        { face: 'x', a: PI, d: 0.3, full: i < 0 ? [] : [1] },
      )
      .add(P.cyl(0.16, CUP - 0.64, 14), S.black, { at: [NX + i, AY, (CUP + 0.64) / 2], rot: [H, 0, 0] })
      .add(P.cyl(0.11, 0.16, 12), S.black, { at: [NX + i, AY, CUP - 0.06], rot: [H, 0, 0] });
  /* and a measuring tape, hung over its free end; seen from the side it is a line [depth, height] */
  const TX = -2.31,
    fold = [[0.67, 3.45], ...arc(0.73, AY + 0.22, 0.06, PI, H, 3), ...arc(1.2, AY + 0.22, 0.06, H, 0, 3), [1.26, 2.95]],
    inside = fold.map(([z, y], i) => [z + (i < 5 ? 0.046 : -0.046), i % 9 ? y - 0.046 : y]);
  frame
    .add(P.right(P.extrude(flat([...fold].reverse().concat(inside)), 0.28)), S.white, { at: [TX, 0, 0], crease: 60 })
    .add(P.box(0.33, 0.1, 0.08), S.a, { at: [TX, 3.42, -0.688] })
    .add(P.box(0.33, 0.1, 0.08), S.a, { at: [TX, 2.92, -1.242] });
  const post = new T.Group();
  post.add(frame.build());
  for (const [z, low, behind] of [
    [-0.666, 3.47, 0],
    [-1.21, 2.97, 0],
    [-1.264, 2.97, 1],
  ]) {
    const o = print(0.28, AY + 0.2 - low, ticks);
    o.position.set(TX, (AY + 0.2 + low) / 2, z);
    o.rotation.y = behind * PI;
    post.add(o);
  }
  rig.add(post, { from: [0, -7, 0], at: 0.08, stay: true });
  rig.anchor('needle', post, [NX, 3.5, 0]); // where the needle bar goes up and down, on a part that stands still

  /* ---------- the table: two rails on four posts ---------- */
  const stand = new Kit();
  for (const z of [-0.5, 0.5]) {
    for (const x of [-2.5, 1.1]) stand.beam(3, S.dark, [x, 0.74, z], { face: 'x', a: H, d: 0.26, full: [2] });
    stand.axle(3.92, [-0.7, 1.74, z], { face: 'x', slot: S.steel });
  }
  /* the pedal: whoever presses it, or taps the robot, makes the motor run faster. Its cable comes from the motor, over the shoulder of it */
  const [px, py, pz] = PEDAL;
  stand
    .add(P.slab(1.14, 0.76, 0.07, 0.12, { curve: 4 }), S.dark, { at: [px, 0.52, pz - 0.33], rot: [H, 0, 0] })
    .axle(1.2, PEDAL, { face: 'x', r: 0.065 })
    .plug([1.36, 0.61, 1.12])
    .add(
      P.tube(
        [
          [1.7, 0.92, -0.7],
          [1.5, 0.95, -0.72],
          [1.33, 1.13, -0.74],
          [1.281, 1.335, -0.5],
          [1.281, 1.335, 0],
          [1.281, 1.335, 0.5],
          [1.32, 1.1, 0.78],
          [1.36, 0.72, 0.8],
          [1.36, 0.61, 0.95],
        ],
        0.045,
        26,
        6,
      ),
      S.black,
      { noEdges: true },
    );
  for (const s of [-1, 1]) stand.add(P.slab(0.12, 0.2, 0.24, 0.05, { curve: 3 }), S.dark, { at: [px + s * 0.52, 0.6, pz] });
  const legs = rig.add(stand.build(), { from: [0, -6, 0], at: 0.16 });
  const plate = new Kit().add(P.slab(0.9, 0.66, 0.1, 0.12, { curve: 4 }), S.c, { at: [0, 0.03, -0.35], rot: [H, 0, 0] });
  for (let i = 0; i < 4; i++) plate.add(P.box(0.66, 0.05, 0.06), S.black, { at: [0, 0.095, -0.13 - i * 0.145] });
  const pedal = rig.add(plate.build(), { from: [0, 0, 7], at: 0.84, out: [0, 0.3, 0] });
  pedal.position.set(px, py, pz);
  /* a spring under its far end lifts it again */
  const COILS = 4,
    lift = line(COILS * 8, -1, 2.6, 0.0004),
    wire = Array.from({ length: COILS * 8 + 1 }, () => [0, 0, 0]);
  legs.parent.add(lift.o);

  /* ---------- the motor stands in the column; its big wheel turns the long axle twice as fast ---------- */
  const MY = AY - 1.5,
    GX = CX - 0.68;
  rig.add(
    new Kit()
      .motor([CX, MY, 0], { face: '-x', a: H, tail: false })
      .add(P.box(0.8, 0.075, 0.96), S.black, { at: [CX, 0.514, 0] })
      .build(),
    { from: [0, 8, 0], at: 0.2 },
  );
  /* the big wheel, the long axle, the hand wheel and the rod to the needle turn round lines that run to the right. They are one flock,
     and it lies on its side: its z axis runs to the right too */
  const cone = bevel(),
    shaft = new Swarm(4),
    hk = new Flock(),
    AXLE = 0,
    WHEEL = 1,
    ENGINE = 2,
    ROD = 3;
  hk.put([0, 0, 0], '-x', 0, k => {
    k.who = ENGINE;
    k.add(disc(0.57, 0.18), S.a, { at: [-0.485, 0, 0], crease: 40 })
      .put([-0.68, 0, 0], 'x', 0, q =>
        q // a toothed rim, and in it a thinner disc with holes
          .add(P.extrude(flat(teeth(32), [], [arc(0, 0, 0.8, 0, -TAU, 30).slice(1)]), 0.2), S.white, { crease: 40 })
          .add(
            P.extrude(
              flat(
                arc(0, 0, 0.82, 0, TAU, 30).slice(1),
                [0, 1, 2, 3].map(i => [p * cos(i * H), p * sin(i * H), 0.125]),
              ),
              0.112,
              { curve: 6 },
            ),
            S.white,
            { crease: 40 },
          ),
      )
      .axle(0.5, [-0.65, 0, 0], { face: 'x' })
      .bush([-0.9, 0, 0], { face: 'x', half: true, slot: S.dark });
    k.who = AXLE;
    k.axle(3.55, [1.36, 0, 0], { face: 'x' })
      .add(disc(0.5, 0.2), S.a, { at: [NX + 0.66, 0, 0], crease: 40 })
      .add(disc(0.11, 0.34, 14), S.black, { at: [NX + 0.45, R1, 0] })
      .bush([0.4, 0, 0], { face: 'x', half: true })
      .gear(16, S.steel, [GX, 0, 0], { face: 'x', d: 0.2 })
      .put([CX + RB - DB / 2, 0, 0], '-x', 0, q => q.add(cone, S.steel, { crease: 40 }))
      .bush([2.8, 0, 0], { face: 'x', half: true, slot: S.dark });
    k.who = WHEEL; // the hand wheel, with a knob to take hold of
    k.add(hoop(0.95, 0.74, 0.22, 32), S.c, { at: [3.02, 0, 0], crease: 40 })
      .beam(3, S.steel, [3.02, -p, 0], { face: 'x', a: H, d: 0.14, full: [1] })
      .beam(3, S.steel, [3.02, 0, p], { face: 'x', d: 0.12, full: [1] })
      .axle(0.152, [3.02, 0, 0], { face: 'x', r: 0.136 }) // the hole for its axle, black inside like all of them
      .axle(0.2, [3.17, 0.84, 0], { face: 'x', r: 0.09 })
      .add(disc(0.13, 0.32, 16), S.c, { at: [3.42, 0.84, 0] });
    k.who = ROD; // from the crank to the needle bar
    k.beam(3, S.steel, [0, 0, 0], { face: 'x', a: H, d: 0.18, full: [0, 2] });
  });
  rig.add(shaft.dress(hk.build({ lift: true })), { from: [0, 8, 0], at: 0.42 }).rotation.y = H;

  /* ---------- the needle: a bar in its two guides, a clamp ---------- */
  const needle = rig.add(
    new Kit()
      .axle(2.3, [0, 0.72, 0], { face: 'y', slot: S.steel })
      .add(P.slab(0.36, 0.3, 0.36, 0.06, { curve: 4 }), S.dark)
      .add(disc(0.11, 0.42, 14), S.black, { at: [0.36, 0, 0] })
      .bush([0, -0.39, 0], { face: 'y', half: true, slot: S.a })
      .add(hoop(0.085, 0.045, 0.12, 12), S.black, { at: [0, HOOK, 0.25] })
      .add(P.ring(0.065, 0.035, 0.06, 10), S.black, { at: [SIDE, -0.39, 0.21] })
      .add(P.lathe(NEEDLE, 10), S.steel, { at: [0, -TIP, 0], crease: 50 })
      .add(P.cyl(0.026, 0.11, 8), S.black, { at: [0, -LOOK, 0], rot: [H, 0, 0], noEdges: true })
      .build(),
    { from: [0, 8, 0], at: 0.62 },
  );
  needle.position.x = NX;
  /* the thimble only lies on the end of the bar. Its dimples are dots, laid on the slope */
  const cap = new Kit()
      .add(P.lathe(THIMBLE, 20), S.steel, { crease: 50 })
      .add(P.ring(0.405, 0.3, 0.13, 20), S.a, { at: [0, 0.2, 0] }),
    dot = new T.ShapeGeometry(flat(arc(0, 0, 0.038, 0, TAU * (5 / 6), 5)));
  for (let i = 0; i < 30; i++) {
    const row = floor(i / 10),
      a = (((i % 10) + (row % 2) / 2) / 10) * TAU,
      y = 0.32 + row * 0.12,
      r = 0.398 - ((y - 0.12) * 0.08) / 0.46;
    cap.add(dot, S.dark, {
      m: place({ at: [r * sin(a), y, r * cos(a)], rot: [0, a, 0] }).multiply(place({ rot: [-0.17, 0, 0] })),
      noEdges: true,
      deep: true,
    });
  }
  const hat = rig.add(cap.build(), { from: [0, 6, 0], at: 0.8, out: [0, 1.2, 0] });
  hat.position.x = NX;

  /* ---------- the face on its two pegs, a housing behind each eye, and on one of them the brake for the thread ---------- */
  const look = new Kit().add(mask(), S.white, { at: [NX, EYE, FZ], crease: 32 });
  for (const s of [-1, 1])
    look
      .add(P.cyl(0.6, 0.046, 22), S.steel, { at: [NX + s * WIDE, EYE, CUP + 0.023], rot: [H, 0, 0], crease: 40 })
      .add(P.ring(0.6, 0.555, BACK - CUP - 0.046, 22), S.steel, {
        at: [NX + s * WIDE, EYE, (BACK + CUP + 0.046) / 2],
        rot: [H, 0, 0],
        crease: 40,
      })
      .add(spot(0.115), S.black, { at: [NX + s, AY, CUP - 0.004], rot: [0, PI, 0], noEdges: true, deep: true }) // the hole for the peg
      .add(P.ring(0.115, 0.06, D + 0.12, 12), S.black, { at: [NX + s * GRIN, LIP, FZ], rot: [H, 0, 0] });
  /* the brake: two discs on a pin, open towards the edge, pressed together by a knob. Only a hard pull gets the thread through */
  const [bx0, by0, bz0] = BRAKE;
  look
    .add(P.slab(0.15, 0.62, 0.06, 0.07, { curve: 4 }), S.dark, { at: [bx0, by0 - 0.24, bz0 - 0.15] })
    .add(P.box(0.13, 0.18, CUP - bz0 + 0.12), S.dark, { at: [bx0 + 0.04, by0 - 0.44, (CUP + bz0 - 0.12) / 2] })
    .add(P.cyl(0.045, 0.2, 8), S.black, { at: [bx0, by0, bz0], rot: [H, 0, 0], noEdges: true })
    .add(P.cyl(0.17, 0.1, 18, 0.1), S.steel, { at: [bx0, by0, bz0 - 0.07], rot: [H, 0, 0], crease: 40 })
    .add(P.cyl(0.1, 0.1, 18, 0.17), S.steel, { at: [bx0, by0, bz0 + 0.07], rot: [H, 0, 0], crease: 40 })
    .add(P.cyl(0.09, 0.09, 12), S.c, { at: [bx0, by0, bz0 + 0.165], rot: [H, 0, 0], crease: 40 });
  const FACE = { from: [0, 0, 9], at: 0.7, out: [-0.55, 1.25, 1.2] },
    face = rig.add(look.build(), FACE),
    eyes = [-1, 1].map(s => {
      const o = rig.add(eye(new Kit()).build(), FACE);
      o.position.set(NX + s * WIDE, EYE, EZ);
      return o;
    });
  /* the lids turn round a line through both eyes, so this flock lies on its side: its z axis runs to the right */
  const lids = new Swarm(4),
    lk = new Flock();
  for (let i = 0; i < 4; i++) {
    lk.who = i;
    lk.add(lid(i % 2 ? 1 : -1), S.b, { crease: 50 });
  }
  const blinds = rig.add(lids.dress(lk.build({ lift: true })), FACE);
  blinds.position.set(NX, EYE, EZ);
  blinds.rotation.y = H;

  /* ---------- the carriage on the rails, and the sheet, held by a clamp and hanging over the edge like cloth ---------- */
  const ck = new Kit();
  for (const x of [-0.5, 0.5]) ck.beam(3, S.dark, [x, 1.74, 0.5], { face: 'x', d: 0.3, full: [0, 2] });
  ck.beam(4, S.steel, [-0.75, SY - 0.03, 0.5], { d: 0.46, full: [0, 1, 2, 3] }) // a little lower: right under the paper its edges would show
    .beam(4, S.steel, [-0.75, SY, -0.5], { d: 0.46, full: [2] })
    .axle(1.64, [OFF, SY, -1.14])
    .bush([OFF, SY, RZ + 0.24], { half: true })
    .bush([OFF, SY, -0.86], { half: true });
  /* the two clamps are a part of their own: they have to open before the sheet can leave. Their pins go through the paper into the table */
  const gk = new Kit(),
    hole = (k, r, at) => k.add(spot(r), S.black, { at, rot: [-H, 0, 0], noEdges: true, deep: true }); // seen from above
  for (const x of [-0.75, 0.75]) {
    gk.beam(1, S.b, [x, TOP + 0.1, -0.46], { face: 'y', d: 0.18, full: [0] }).add(head(0.3, 0.15), S.black, {
      m: pose([x, TOP + 0.054, -0.46], 'y'),
    });
    hole(ck, 0.12, [x, SY + 0.239, -0.46]);
  }
  const carriage = rig.add(ck.build(), { from: [-9, 0, 0], at: 0.52 }),
    grips = rig.add(gk.build(), { from: [0, 6, -6], at: 0.66 }),
    b = 0.2, // how round it bends, and how thick it is
    thick = 0.035,
    web = [
      [0.62, TOP],
      [0.62, TOP - thick],
      ...arc(b - HANG, TOP - b, b - thick, H, PI, 7),
      [thick - HANG, LOW],
      [-HANG, LOW],
      ...arc(b - HANG, TOP - b, b, PI, H, 7),
    ],
    paper = new Kit().add(P.right(P.extrude(flat(web), PW)), S.white, { crease: 30 }),
    sheet = new T.Group(),
    text = print(PW, TOP - b - LOW, cv);
  HOLES.forEach((u, i) => hole(paper, 0.048, [u, TOP + (i % 2 ? 0.008 : 0.004), 0]));
  for (const x of [-0.75, 0.75]) hole(paper, 0.12, [x, TOP + 0.004, -0.46]);
  text.position.set(0, (TOP - b + LOW) / 2, HANG + 0.004);
  /* the seam: a stitch from hole to hole, all of them there from the start; how many are drawn depends on how far the needle is.
     The first two, from the edge of the paper to the first hole, always stay */
  const gap = HOLES.map((u, i) => Math.min(0.03, ((HOLES[i + 1] ?? 9) - u) * 0.25)), // from a hole to where the thread comes out of it
    along = [-0.9, -0.8, ...HOLES],
    red = new Kit();
  for (let i = 0; i + 1 < along.length; i++) {
    const [u, v] = [along[i], along[i + 1]],
      l = (v - u) / 2 - (gap[i - 2] ?? 0.02),
      e = Math.min(0.03, l / 2);
    red.add(
      P.lathe(
        [
          [0, -l],
          [0.06, e - l],
          [0.06, l - e],
          [0, l],
        ],
        8,
      ),
      S.d,
      { at: [(u + v) / 2, STITCH, 0], rot: [0, 0, H], noEdges: true },
    );
  }
  const seam = red.build();
  sheet.add(paper.build(), text, seam);
  rig.add(sheet, { from: [0, 0, 9], at: 0.6 }); // taken apart, it has to wait for the needle: see below
  const PAST = 0.48, // when it has gone so much of its way, the needle is behind it
    tag = rig.anchor('sheet', sheet.parent, [NX, 1.2, HANG]); // where the needle is there is always paper: the label need not move with it

  /* ---------- behind the column: the pin and the lock, the Maltese cross, the slow wheel, the rod to the carriage ---------- */
  const works = new Swarm(4),
    wk = new Flock(),
    PIN = 0,
    STAR = 1,
    SLOW = 2,
    PULL = 3;
  wk.who = PIN;
  wk.axle(1.62, [0, 0, -1.11])
    .add(lock(0.2), S.dark, { at: [0, 0, XZ], rot: [0, 0, -H] })
    .add(arm(RX, 0.24, 0.16, 0.2), S.a, { at: [0, 0, RZ], rot: [0, 0, -H] })
    .add(P.cyl(0.085, 0.3, 14), S.black, { at: [0, -RX, XZ - 0.02], rot: [H, 0, 0] });
  wk.who = STAR;
  wk.axle(0.88, [0, 0, -1.24])
    .gear(8, S.white, [0, 0, WZ], { d: 0.22, a: P.mesh(H, 0, 40, 8) }) // fitted so that its teeth meet those of the slow wheel
    .add(maltese(0.2), S.a, { at: [0, 0, XZ], rot: [0, 0, H], crease: 40 });
  wk.who = SLOW;
  wk.axle(0.62, [0, 0, -1.11])
    .add(spoked(40, 0.21), S.dark, { at: [0, 0, WZ], crease: 40 })
    .add(P.cyl(0.11, 0.7, 14), S.steel, { at: [R2, 0, (WZ + RZ) / 2 - 0.05], rot: [H, 0, 0] });
  wk.who = PULL;
  wk.beam(6, S.white, [0, 0, RZ], { d: 0.22 });
  rig.add(works.dress(wk.build({ lift: true })), { from: [0, 0, -9], at: 0.46 });

  /* ---------- the scissors: a crank, a rod to each handle, two halves on one pin.
     The two bevel wheels that lead the turn to the front and to the back belong to the same flock ---------- */
  const jaws = new Swarm(7),
    LINK = 0, // two of them
    HALF = 2, // two of them
    CRANK = 4,
    FRONT = 5,
    REAR = 6,
    AWAY = [0.2, 0.3, 1.7], // where the scissors go when the machine is taken apart
    sk = new Flock(),
    link = arm(L3, 0.125, 0.16, 0.12, [[L3, 0, 0.09]]); // the hole is for the pin of the crank
  [1, -1].forEach((s, i) => {
    const z = 1.3 + i * 0.18; // one behind the other
    sk.who = LINK + i;
    sk.add(link, S.b, { at: [0, 0, z + 0.19], rot: [0, 0, H], crease: 40 }).add(P.cyl(0.085, 0.3, 12), S.white, {
      at: [0, 0, z + 0.13],
      rot: [H, 0, 0],
    });
    sk.who = HALF + i;
    sk.add(half(0.15, s), S.steel, { at: [0, 0, z], crease: 40 }).add(P.ring(0.25, 0.14, 0.18, 20), S.c, {
      at: [0, LH + 0.345, z],
      rot: [H, 0, 0],
      crease: 40,
    });
  });
  sk.pin([0, 0, 1.39], { d: 0.36 }).add(P.cyl(0.1, 0.36, 12), S.black, { at: [0, 0, 1.18], rot: [H, 0, 0] });
  sk.who = CRANK;
  sk.axle(1.0, [0, 0, 0.82])
    .add(P.cyl(0.36, 0.18, 24), S.steel, { at: [0, 0, 1.31], rot: [H, 0, 0], crease: 40 })
    .add(P.cyl(0.085, 0.42, 12), S.black, { at: [F1, 0, 1.6], rot: [H, 0, 0] });
  /* a tooth meets a gap: the front one starts three quarters of a turn on, and with 14 teeth that is half a tooth */
  sk.who = FRONT;
  sk.put([0, 0, RB - DB / 2], '-z', 0, k => k.add(cone, S.steel, { crease: 40 }));
  sk.who = REAR;
  sk.put([0, 0, DB / 2 - RB], 'z', TAU / BEV / 2, k => k.add(cone, S.steel, { crease: 40 }));
  const shears = rig.add(jaws.dress(sk.build({ lift: true })), { from: [0, 0, 9], at: 0.66, out: [0, 0, AWAY[2]] });
  shears.position.set(CX, SC, 0);
  rig.anchor('scissors', shears, [0.1, -1.15, 1.6]); // low between the blades, where they cut: on a phone the label would cover them otherwise

  /* ---------- the spool, with thread wound round it line by line ---------- */
  const PITCH = 1.2 / 9, // from one winding to the next
    winding = b => 0.56 - (b / TAU) * PITCH, // how far back it lies after so much turn
    sp = new Kit()
      .add(P.cyl(RT, 1.26, 28), S.d, { at: [0, 0, -0.02], rot: [H, 0, 0], crease: 40 })
      .add(P.ring(0.5, 0.16, 0.1, 22), S.white, { at: [0, 0, -0.7], rot: [H, 0, 0], crease: 40 })
      .add(P.ring(0.5, 0.16, 0.1, 26), S.white, { at: [0, 0, 0.62], rot: [H, 0, 0], crease: 40 })
      .add(spot(0.165), S.black, { at: [0, 0, 0.64], noEdges: true, deep: true }) // the hole for its axle, from both ends
      .add(spot(0.165), S.black, { at: [0, 0, -0.72], rot: [0, PI, 0], noEdges: true, deep: true })
      .add(P.cyl(0.05, 0.1, 10), S.dark, { at: [SPR, 0, 0.7], rot: [H, 0, 0] });
  for (let i = 0; i < 9 * 24; i++)
    sp.line(...[i, i + 1].map(j => (j / 24) * TAU).map(b => [(RT + 0.004) * cos(b), (RT + 0.004) * sin(b), winding(b)]));
  const spool = rig.add(sp.build(), { from: [0, 0, 9], at: 0.72, out: [0, 0, 1.75] });
  spool.position.set(CX, SPY, 0);

  /* ---------- the thread: from the spool through the brake, behind the face, out at one corner of the mouth and in at the other,
     along the needle bar, through the eye of the needle and into the seam ---------- */
  const CURVE = 14,
    WRAP = 10,
    path = Array.from({ length: WRAP + CURVE + 15 }, () => [0, 0, 0]),
    cord = [line(path.length, -1, 7.8, 0.0004), line(path.length, S.d, 5.2, 0.00065)]; // red, with a contour like every part
  for (const o of cord) rig.root.add(o.o);
  /* the spring in the spool, like the one in a measuring tape: it winds the thread up again on the way back */
  const COIL = 40,
    spring = line(COIL, -1, 2.2, 0.0004),
    turns = Array.from({ length: COIL + 1 }, () => [0, 0, 0.7]);
  spool.parent.add(spring.o);
  spring.o.position.copy(spool.position);
  /* how much thread there is between the smile and the first hole when it is tight */
  const used = f => {
    const y = barAt(f),
      u = HOLES[last(f)],
      x = u + sheetAt(f) - NX,
      e = y - LOOK - TOP;
    return hypot(GRIN - 0.1, y + HOOK - LIP, BACK - 0.32) + (e > 0 ? hypot(x, e) : abs(x) - e) + u - HOLES[0];
  };
  /* The brake holds the thread, so in front of it there is slack, and that is the smile. Only when the needle bar has pulled the smile
     nearly straight does the thread slip through and turn the spool: that is at the top of every stitch. On the way back it hangs lower
     and lower until it hardly pulls at all; then the light spring in the spool wins and winds it up. Worked out once for a whole round,
     so much thread has gone through the brake: */
  const FINE = 64,
    N = STEPS * FINE,
    gone = new Float32Array(N + 1);
  for (let i = 0, q = 9; i < 2 * N; i++) {
    const v = used((i / FINE) * TAU);
    gone[i % N] = q = clamp(q, v + TIGHT, v + LOOSE);
  }
  gone[N] = gone[0];
  const given = f => {
    const q = ((((f / TAU) * FINE) % N) + N) % N,
      i = floor(q);
    return gone[i] + (gone[i + 1] - gone[i]) * (q - i);
  };

  /* ---------- running ---------- */
  let f = TAU * 3 + 0.7, // the seam has begun, so the first thing one sees is how it grows
    before = null,
    rush = 0, // seconds left of a burst
    quick = 0,
    joy = 0,
    foot = 0,
    shown = 9, // the place of the pedal for which its spring is drawn
    yaw = 0, // where the eyes look, how much they squint, how far the lids are closed
    pitch = 0,
    squint = 0,
    shut = 0,
    nap = 0,
    mark = 0,
    seen = 0, // how far apart the robot was in the last frame, and whether it is coming apart
    leaving = false,
    loose = 0, // how far the clamps are open, and how far the sheet has gone
    away = 0,
    stuck = false, // the sheet has to wait for the needle; and how much a hand helps at the wheel
    hand = 0,
    sewn = -1,
    seat = barAt(f) + SEAT, // the end of the needle bar, and the hat: its height and its speed
    high = seat,
    fly = 0,
    n = 0;
  /* one more point of the thread, on the part it runs over, wherever that part is */
  const via = (part, x, y, z) => {
    const o = part.parent.position,
      q = path[n++];
    q[0] = x + o.x;
    q[1] = y + o.y;
    q[2] = z + o.z;
  };
  /* a tap: the pedal goes down, the hat hops, the smile gets wide, and a few stitches come very fast */
  rig.tap = () => {
    rush = 1.5;
    if (high < seat + 0.02) fly = 5.2; // nothing pushes it while it is in the air
  };
  rig.update = ({ th, w, dt, ptr, az = 0, still }) => {
    rush = Math.max(0, rush - dt);
    const glad = rush > 0 ? 1 : 0,
      fast = abs(w);
    quick = still ? 0 : damp(quick, glad, glad ? 9 : 4, dt);
    joy = still ? glad : damp(joy, glad, glad ? 10 : 3, dt);
    foot = still ? 0 : damp(foot, Math.max(glad, clamp(fast - 1.4)), 13, dt); // down when somebody taps the robot or holds the machine
    pedal.rotation.x = 0.36 - 0.27 * foot;
    if (abs(foot - shown) > 0.002) {
      shown = foot;
      const far = 0.52, // from the hinge to the spring
        tall = py - 0.02 + far * Math.tan(pedal.rotation.x) - 0.56;
      wire.forEach((q, i) => {
        const v = i / (COILS * 8),
          r = 0.13 - 0.04 * v;
        q[0] = px + r * cos(v * COILS * TAU);
        q[1] = 0.56 + tall * v;
        q[2] = pz - far + r * sin(v * COILS * TAU);
      });
      lift.set(wire);
    }
    if (before === null && still) f = TAU * 8 + 2.4; // a good pose: most of the seam is there, the needle is about to go in
    let turn = (before === null ? 0 : th - before) * 5.2 * (1 + (1.9 * quick) / (1 + Math.max(0, fast - 1) * 0.8));
    /* the sheet waits for the needle, but the motor is off: a hand turns the wheel until the needle is up */
    hand = damp(hand, stuck ? 1 : 0, 12, dt);
    turn += hand * Math.max(0, 4.9 * dt - abs(turn)) * (Math.sign(turn) || 1);
    /* while the sheet goes past the needle, the machine is not too fast for it. If time runs out all the same, the needle stays up */
    if (away > 0 && away <= PAST) turn = clamp(turn, -12 * dt, 12 * dt);
    if (away > 0 && away < PAST && barAt(f + turn) < Math.min(barAt(f), TIP + TOP + 0.02)) turn = 0;
    f += turn;
    before = th;

    /* the long axle and the needle */
    const y = barAt(f),
      o = rig.o;
    shaft.move[AXLE].set(0, AY, 0, f % TAU);
    shaft.move[WHEEL].set(0, AY, 0.95 * o, f % TAU);
    shaft.move[ENGINE].set(0, MY, CX - 0.2 * o, P.mesh(-H, f, 16, 32) % TAU);
    shaft.move[ROD].set(0, y, NX + 0.45, Math.asin((R1 * sin(f)) / L1));
    needle.position.y = y;
    /* the cross, a step at a time, and the sheet */
    const c = cross(f),
      a = c / 5;
    /* taken apart, these four go back until they are off the column. Then the cross and the wheel that turns it, still at work,
       come out from behind the machine, up beside the hat: nobody would see them otherwise */
    const back = 1.7 * smooth(clamp(o / 0.45)),
      side = smooth(clamp((o - 0.3) / 0.7));
    works.move[PIN].set(CX - 4 * side, AY + 1.3 * side, -back, f % TAU);
    works.move[STAR].set(CX - 4 * side, GY + 1.3 * side, -back, -c % TAU);
    works.move[SLOW].set(CX, SY, -0.8 * o, a % TAU);
    works.move[PULL].set(push(a), SY, -1.25 * back, Math.asin((R2 * sin(a)) / L2)); // it goes ahead of them
    carriage.position.x = grips.position.x = push(a) - OFF;
    /* The robot comes apart: the clamps open first. Then the sheet leaves, but never with the needle in it. It waits until the needle
       comes up or rests up there; for the short way out it is enough that the needle is high. When the robot goes together, the sheet
       stops in front of the needle in the same way, and the clamps close at the end */
    if (o !== seen) leaving = o > seen;
    seen = o;
    const above = y - TIP - TOP, // the tip of the needle over the paper
      under = away > 0 && away < PAST,
      rests = above > 0.05 && abs(turn) < 0.2 * dt,
      may = above > 0.01 && (under || rests || sin(f) * turn <= 0 || (leaving && above > 0.25)),
      pace = away > PAST ? dt : clamp(abs(turn) / 4, dt, 3 * dt), // it hurries if the machine does
      step = abs(leaving - away) * (1 - Math.exp(-5 * pace)) + 0.6 * pace,
      next = leaving ? Math.min(1, away + step) : Math.max(0, away - step);
    loose = still ? +leaving : damp(loose, leaving || away ? 1 : 0, 14, dt);
    if (still) away = o;
    else if (may) away = loose > 0.7 ? next : away;
    else if (away >= PAST) away = Math.max(PAST, next);
    stuck = !still && !may && away <= PAST && away !== +leaving;
    grips.position.y = 0.16 * loose; // the pins are out of the paper then, and the collar of the needle does not reach down to them
    sheet.position.set(push(a) - OFF - 0.2 * away, 0, 1.5 * away);
    tag.position.set(NX - 0.2 * away, 1.2, HANG + 1.5 * away);
    /* the scissors: from the pin of the crank a rod goes to each handle, so its length says how far that handle is open */
    const k = 1.5 * PI - f, // closed when the needle is down
      cx = F1 * cos(k),
      cy = AY - SC + F1 * sin(k),
      l = hypot(cx, cy),
      wide = Math.acos((LH * LH + l * l - L3 * L3) / (2 * LH * l)),
      sway = atan2(cx, cy);
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1,
        q = wide + s * sway,
        x = s * LH * sin(q),
        z = LH * cos(q);
      jaws.move[LINK + i].set(x, z, 0, atan2(x - cx, cy - z));
      jaws.move[HALF + i].set(0, 0, 0, -s * q);
    }
    /* taken apart, the rods first slide off the pin of the crank, and only then the scissors go aside.
       The crank comes along only half the way and the bevel wheels stay */
    const aside = smooth(clamp(2 * o - 1)),
      bx = -AWAY[0] * aside,
      by = AY - SC - AWAY[1] * aside,
      bz = -AWAY[2] * o;
    shears.position.set(CX - bx, AY - by, 0);
    jaws.move[CRANK].set(bx, by, bz + 0.95 * o, k % TAU);
    jaws.move[FRONT].set(bx, by, bz, k % TAU);
    jaws.move[REAR].set(bx, by, bz, f % TAU);

    /* the eyes: they look at the visitor and follow the pointer. Every fifth stitch they look down at the needle, and blink on the way */
    const beat = f / TAU / 5,
      work = !still && fast > 0.05 && beat - floor(beat) < 0.28,
      wantYaw = work ? 0 : 0.6 * sin(az) + (still ? 0 : 0.4 * ptr.x * cos(az)),
      wantPitch = work ? 0.36 : -0.16 + (still ? 0 : ptr.y * (ptr.y > 0 ? 0.5 : 0.3)),
      less = Math.min(1, FAR / hypot(wantYaw, wantPitch));
    yaw = still ? wantYaw * less : damp(yaw, wantYaw * less, 11, dt);
    pitch = still ? wantPitch * less : damp(pitch, wantPitch * less, 11, dt);
    squint = still ? 0 : damp(squint, work ? 0.26 : 0, 11, dt);
    eyes[0].rotation.set(pitch, yaw + squint, 0);
    eyes[1].rotation.set(pitch, yaw - squint, 0);
    if (floor(beat * 25) !== mark) {
      mark = floor(beat * 25);
      if (nap < -0.6 && [0, 7, 16].includes(((mark % 25) + 25) % 25)) nap = 0.1; // not all the time, however fast the machine runs
    }
    nap -= dt;
    shut = still ? 0 : damp(shut, nap > 0 ? 1 : 0, 34, dt);
    for (let i = 0; i < 4; i++) {
      const up = i % 2;
      lids.move[i].set(0, 0, (i < 2 ? -1 : 1) * WIDE, pitch + (up ? -OPEN : OPEN) * (1 - Math.max(shut, up ? 0 : 0.42 * joy)));
    }

    /* the hat: when the bar goes down faster than it can fall, it stays up in the air for a moment */
    const end = y + SEAT;
    if (still || !dt) {
      high = end;
      fly = 0;
    } else {
      fly -= 34 * dt;
      high += fly * dt;
      if (high <= end) {
        high = end;
        fly = Math.min((end - seat) / dt, 4.6);
      }
    }
    seat = end;
    hat.position.y = high;
    hat.rotation.z = 0.5 * (high - end);

    /* the thread */
    const paid = given(f) + 0.1 * joy,
      roll = paid / RT,
      deep = sqrt(0.75 * GRIN * Math.max(0, paid - used(f))), // how far a line hangs that is this much too long
      eye = y - LOOK,
      hole = Math.max(eye, STITCH), // where the needle is in the paper, the thread goes in beside it and comes out again
      m = last(f);
    spool.rotation.z = roll;
    for (let j = 0; j <= COIL; j++) {
      const v = j / COIL,
        r = 0.18 + (SPR - 0.18) * v,
        q = 0.8 + (roll - 0.8 + TAU) * v;
      turns[j][0] = r * cos(q);
      turns[j][1] = r * sin(q);
    }
    spring.set(turns);
    n = 0;
    for (let j = 0; j <= WRAP; j++) {
      const q = -1.9 + (3.65 * j) / WRAP; // from under the spool to where it leaves, and there it is the winding itself
      via(spool, CX + (RT + 0.025) * cos(q), SPY + (RT + 0.025) * sin(q), winding(q - roll + 5 * TAU));
    }
    via(face, bx0 + 0.04, by0 + 0.06, bz0);
    via(face, bx0 - 0.05, by0 + 0.03, bz0);
    via(face, NX + GRIN + 0.02, EYE - 0.66, CUP - 0.07);
    via(face, NX + GRIN, LIP, BACK - 0.07);
    for (let j = 0; j <= CURVE; j++) {
      const v = 1 - (2 * j) / CURVE;
      via(face, NX + GRIN * v, LIP - deep * (1 - v * v), FZ + D / 2 + 0.09);
    }
    via(face, NX - GRIN, LIP, BACK - 0.07);
    via(needle, NX - 0.1, y + HOOK, 0.25);
    via(needle, NX + 0.1, y + HOOK, 0.25);
    via(needle, NX + SIDE, y - 0.39, 0.21);
    via(needle, NX, hole, 0.055);
    via(needle, NX, eye, 0.055);
    via(needle, NX, eye, -0.055);
    via(needle, NX, hole, -0.055);
    via(sheet, sheet.position.x + HOLES[m] + gap[m], STITCH, sheet.position.z);
    /* while the robot is put together there is no thread until all it runs over is there */
    const whole = spool.parent.visible && face.parent.visible && needle.parent.visible && sheet.parent.visible;
    for (const q of cord) q.set(path).o.visible = whole;
    if (m !== sewn) {
      sewn = m;
      for (const part of [seam.fill, seam.hull]) part.geometry.setDrawRange(0, ((m + 2) * 3 * seam.tris) / (STITCHES + 2));
    }
  };
  return rig;
}
