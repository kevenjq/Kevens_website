/* Job scraper: a robot that sorts balls. Every ball is a job ad. They come down the chute, and each blade of the belt takes one
   along. A lamp reads them, and an arm pushes every match over the edge into the tray, where it pushes the oldest one out at the
   back. The rest fall off the end of the belt into the box. Below, the same blades drag all of them back and press them into a
   pipe: for every ball that goes in at the bottom one comes out at the top, onto the chute.
   So the same sixteen balls go round for ever, and nothing moves them but a blade, another ball or their own weight. */
import * as T from 'three';
import { SLOT as S } from '../ink.js';
import * as P from '../parts.js';
import { Kit, MINI, Swarm, p, screen } from '../kit.js';
import { Rig, clamp, damp } from '../rig.js';
export { paint } from './emotion.js';
import { paint } from './emotion.js';

const H = Math.PI / 2,
  { sin, cos, min, max, hypot, atan2, sqrt } = Math;
/* ---------- the belt ---------- */
const BZ = -0.35, // the plane in which the balls go round
  BR = 0.4, // a ball
  BX = 3 * p,
  BY = 0.72 + 3 * p, // its two axles
  LINKS = 21,
  PITCH = 0.4,
  LONG = LINKS * PITCH,
  RB = (6 * PITCH) / P.TAU, // its wheels have six sides, one for each link
  RIB = 0.14, // how far the ribs stand out from the middle of a link,
  TIP = 0.36, // and the blades, which every third link has
  RIDE = RB + RIB + BR; // from an axle to a ball that lies on the belt
/* the middle of a link that has come u far from the left end of the upper side: x, y and how it is turned */
const L = { x: 0, y: 0, a: 0 };
function link(u) {
  let s = ((u % LONG) + LONG) % LONG;
  const flat = 2 * BX,
    half = Math.PI * RB,
    k = s < flat + half ? 1 : -1;
  if (k < 0) s -= flat + half; // the lower side is the upper one, turned round
  const a = max(0, s - flat) / RB;
  L.x = k * (min(s, flat) - BX + RB * sin(a));
  L.y = BY + k * RB * cos(a);
  L.a = (k < 0 ? Math.PI : 0) - a;
  return L;
}

/* ---------- the ways of the balls: their middles, as points close together ---------- */
const D = 0.02,
  FAR = 1e9;
const V = { x: 0, y: 0, z: 0 }; // always the same one, so that nothing new is made in a frame
const read = (t, s) => {
  const q = clamp(s / D, 0, t.length - 1.001),
    k = Math.floor(q);
  return Math.abs(t[k]) + Math.abs(t[k + 1]) > FAR ? t[k] : t[k] + (t[k + 1] - t[k]) * (q - k);
};
class Way {
  constructor(raw) {
    const q = [raw[0]];
    let a = raw[0];
    for (let i = 1; i < raw.length;) {
      const b = raw[i],
        l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      if (l < D) i++;
      else q.push((a = a.map((v, k) => v + ((b[k] - v) * D) / l)));
    }
    [this.x, this.y, this.z] = [0, 1, 2].map(k => Float64Array.from(q, c => c[k]));
    this.long = (q.length - 1) * D;
    [this.ahead, this.behind] = [1, -1].map(w => this.x.map((_, i) => this.#touch(i, w)));
  }
  #gap(i, j) {
    return hypot(this.x[i] - this.x[j], this.y[i] - this.y[j], this.z[i] - this.z[j]);
  }
  /* where the next ball is that just touches one at i */
  #touch(i, w) {
    let j = i;
    while (this.x[j + w] !== undefined && this.#gap(i, j) < 2 * BR) j += w;
    const d = this.#gap(i, j);
    if (d < 2 * BR) return w * FAR;
    const e = this.#gap(i, j - w);
    return (j - w + (w * (2 * BR - e)) / (d - e)) * D;
  }
  at(s) {
    V.x = read(this.x, s);
    V.y = read(this.y, s);
    V.z = read(this.z, s);
    return V;
  }
  on = s => read(this.ahead, s);
  off = s => read(this.behind, s);
  /* the place nearest to a point, not before s */
  near(x, y, z = BZ, s = 0) {
    let best = 0,
      d = FAR;
    for (let i = Math.round(s / D); i < this.x.length; i++) {
      const e = hypot(this.x[i] - x, this.y[i] - y, this.z[i] - z);
      if (e < d - 1e-9) [best, d] = [i * D, e];
    }
    return best;
  }
}
const arc = (x, y, r, a, b) =>
  Array.from({ length: 61 }, (_, i) => a + ((b - a) * i) / 60).map(q => [x + r * cos(q), y + r * sin(q), BZ]);

/* The loop, in the plane of the belt. It begins where a ball tips over the upper edge of the chute.
   The chute hangs in hole 5 of two posts; along and up are measured from there, in its own slope */
const FALL = -0.42,
  POST = [-2.5, 0.72 + 5 * p],
  chute = (s, d) => [POST[0] + s * cos(FALL) - d * sin(FALL), POST[1] + s * sin(FALL) + d * cos(FALL)],
  PLATE = -0.24, // the top of its floor
  LIP = 0.566, // how far down that goes: the blades pass close by
  PIPE = -3.8, // the pipe behind its upper edge
  RIM = (PIPE + BR - chute(0, PLATE)[0]) / cos(FALL);
const floor = x => 0.8 + (x > BX ? 0.045 : -0.02) * (x - BX), // below the belt: lowest where the blades come round
  BEND = 0.55,
  LAND = 3.1; // where a ball drops into the box
const [EX, EY] = chute(RIM, PLATE),
  [LX, LY] = chute(LIP, PLATE);
/* the ball that waits for a blade lies on the lip of the chute and leans against the belt */
const [WX, WY] = (() => {
  const x = -BX - LX,
    y = BY - LY,
    d = hypot(x, y),
    a = (BR * BR - RIDE * RIDE + d * d) / (2 * d),
    h = sqrt(BR * BR - a * a);
  return [LX + (a * x - h * y) / d, LY + (a * y + h * x) / d];
})();
const over = [
    ...arc(EX, EY, BR, H, H + FALL),
    ...arc(LX, LY, BR, H + FALL, atan2(WY - LY, WX - LX)),
    ...arc(-BX, BY, RIDE, atan2(WY - BY, WX + BX), H),
    ...arc(BX, BY, RIDE, H, 0.73),
  ],
  [fx, fy] = over.at(-1);
const fall = Array.from({ length: 40 }, (_, i) => {
    const f = (i + 1) / 40,
      w = LAND - fx,
      k = Math.tan(H - 0.73) * w; // off the wheel in the direction it has there, then ever steeper, and past the balls that lie in the box
    return [fx + w * (f + f * f * (1 - f)), fy - k * f - (fy - k - floor(LAND) - BR) * f * f, BZ];
  }),
  under = [
    [BX, floor(BX) + BR, BZ],
    ...arc(PIPE + BEND, floor(PIPE + BEND) + BR + BEND, BEND, -H, -Math.PI),
    ...arc(EX, EY, BR, Math.PI, H),
  ];
const once = new Way([...over, ...fall, ...under]).long,
  LOOP = new Way([...over, ...fall, ...under, ...over.slice(0, 80)]); // a little further round, so that they also touch across the seam
const WAIT = LOOP.near(WX, WY),
  OFF = LOOP.near(BX + D, BY + RIDE),
  DOWN = LOOP.near(LAND, floor(LAND) + BR),
  PICK = LOOP.near(BX, floor(BX) + BR, BZ, DOWN);

/* The arm: a crank turns once while the belt goes on by TURN, and moves a slide out and back. How far, after t turns: */
const TURN = 0.66,
  reach = t => p - p * cos(P.TAU * t) + 2 * p * sqrt(1 - (sin(P.TAU * t) / 2) ** 2) - 2 * p,
  FACE = BZ - BR - 0.03, // its front at rest, just behind the balls
  EYE = -0.25, // where they are read
  START = 0.68; // and where it begins to push

/* The way of a match: over the edge of the belt, over the rail, into the tray, round its corner and out at the back */
const EDGE = 0.25,
  PX = (() => {
    let t = 0;
    while (FACE + BR + reach(t) < EDGE) t += 1e-4;
    return START + t * TURN; // the belt takes it along while it is pushed: here it goes over the edge
  })(),
  TX = PX + 0.55, // the middle of the tray
  TRAY = 0.87, // the floor of the tray
  OUT = 2.07; // where it comes back to the others
const smooth = q =>
  new T.CatmullRomCurve3(
    q.map(c => new T.Vector3(c[0], 0, c[1])),
    false,
    'catmullrom',
  ).getPoints(160);
const edges = [
    [EDGE, BY + RB + RIB],
    [0.3, BY + RB + 0.06],
    [0.365, BY + 0.235],
    [0.835, BY + 0.235],
  ], // of the ribs, the links and the rail: a ball rolls over them
  REST = [
    [PX + 0.1, 2.035],
    [PX + 0.87, 1.825],
    [PX + 1.11, 1.065],
  ], // the three that lie in the tray
  back = z => floor(OUT) + BR + 0.0325 * (min(z, 0.95) - BZ);
const SIDE = new Way([
  ...Array.from({ length: 195 }, (_, i) => {
    const z = EDGE + i * 0.005;
    return [
      PX,
      max(
        z < 0.835 ? BY + 0.235 + BR : 0,
        ...edges.map(([a, y]) => (Math.abs(z - a) < BR ? y + sqrt(BR * BR - (z - a) ** 2) : 0)),
      ),
      z,
    ];
  }),
  ...smooth([[PX, 1.235], ...REST, [OUT, 0.6]]).map(c => [c.x, c.z > 0.95 ? TRAY + BR : back(c.z), c.z]),
  [OUT, back(BZ), BZ],
]);
/* In the tray they push each other on in small steps. The two tables differ by a hair, and a row would slip back by that much in
   every step: so here off() is worked out as the exact reverse of on() */
SIDE.off = t => {
  let s = 0;
  for (let w = t / 2; w > 1e-7; w /= 2) if (SIDE.on(s + w) <= t) s += w;
  return s;
};
const FLOOR = SIDE.near(PX, TRAY + BR, 1.235),
  LAST = SIDE.near(REST[2][0], TRAY + BR, REST[2][1]),
  FIRST = SIDE.off(SIDE.off(LAST)),
  JOIN = LOOP.near(OUT, floor(OUT) + BR, BZ, DOWN);

/* Where a ball touches a blade that has come u far: with its front (w 1), which pushes, or with its back (-1), behind which the
   next one has to wait. Looked for between two places of the loop; far away where it touches none */
const GAP = 3 * PITCH;
const contact = (from, to, w, lo, hi) => {
  const none = -w * FAR,
    t = Float64Array.from({ length: Math.round((to - from) / D) + 2 }, (_, k) => {
      const { x, y, a } = link(from + k * D),
        cx = x - TIP * sin(a), // the middle of its edge, and from there to a corner
        cy = y + TIP * cos(a),
        ex = 0.045 * cos(a),
        ey = 0.045 * sin(a),
        /* a blade that has only just come round meets the ball behind it with the corner in front, too */
        d = i => {
          const u = LOOP.x[i] - cx,
            v = LOOP.y[i] - cy,
            front = hypot(u - ex, v - ey);
          return (w > 0 ? front : min(front, hypot(u + ex, v + ey))) - BR;
        };
      for (let i = Math.round((w > 0 ? hi : lo) / D), n = Math.round((hi - lo) / D); n > 0; n--, i -= w)
        if (d(i) < 0) return (i - (w * d(i)) / (d(i + w) - d(i))) * D;
      return none;
    });
  return u => (u < from || u > to ? none : read(t, u - from));
};
const upFront = contact(-1.8, 3.6, 1, 0.2, OFF + 1.2),
  upBack = contact(-1.8, 3.6, -1, 0.2, OFF + 1.2),
  lowFront = contact(3, LONG, 1, DOWN, PICK + 5),
  lowBack = contact(3, LONG, -1, DOWN, PICK + 5);
let HELD = 0; // as far as a blade can push a ball into the pipe
for (let u = 6; u < LONG; u += D) HELD = max(HELD, lowFront(u));

const HERE = [0, 0, 0],
  INTO = [S.d, S.b, S.white];

export default function scraper() {
  const rig = new Rig({
    paint,
    views: {
      main: { az: -0.42, el: 0.36, span: [6.3, 5.9], at: [-0.1, 1.85, 0] },
      open: { az: -0.42, el: 0.36, span: [7.8, 7.3], at: [-0.05, 2.35, 0] },
    },
  });
  rig.root.scale.setScalar(MINI);
  const box = (k, w, h, d, slot, at, rot) => k.add(P.box(w, h, d), slot, { at, rot });

  /* ---------- the base, and on it the floor on which the balls come back ---------- */
  const ground = new Kit().base(),
    tilt = Math.atan(0.045),
    lay = (x0, x1) => {
      const x = (x0 + x1) / 2;
      box(ground, x1 - x0, 0.06, 0.94, S.steel, [x, floor(x) - 0.03, BZ], [0, 0, -0.02]);
    };
  lay(-2.55, -1.9);
  lay(-1.62, 1.42);
  const plan = new T.Shape(
    [
      [1.42, 0.97],
      [1.42, -0.27],
      [1.52, -0.95],
      [2.47, -0.95],
      [2.47, -0.27],
      [3.525, -0.27],
      [3.525, 0.97],
    ].map(([x, y]) => new T.Vector2(x - BX, y + BZ)),
  );
  ground.add(P.up(P.extrude(plan, 0.06)), S.steel, { at: [BX, 0.8 - 0.03, BZ], rot: [-0.0325, 0, tilt] });
  for (const x of [-2.5, -1.25, 0, 1.25]) box(ground, 0.36, floor(x) - 0.54, 0.8, S.dark, [x, (floor(x) + 0.41) / 2, BZ]);
  box(ground, 0.36, 0.3, 0.8, S.dark, [2.5, 0.63, BZ]);
  for (const z of [-0.47, 0.47]) box(ground, 3.9, 0.17, 0.05, S.steel, [-0.55, floor(-0.55) + 0.04, BZ + z], [0, 0, -0.02]);
  box(ground, 1.05, 0.17, 0.05, S.steel, [1.94, floor(1.94) + 0.05, BZ - 0.6], [0, 0, tilt]);
  box(ground, 0.6, 0.045, 1.9, S.steel, [2, 0.5, -2.2]); // on this stands the motor of the arm
  ground.pin([2, 0.27, -1.5], { face: 'y', d: 0.5 });
  rig.add(ground.build(), { from: [0, -7, 0], at: 0 });
  /* a flap lets them through one way only: it carries what stands in the pipe */
  const FLAP = 0.28,
    flap = rig.add(
      new Kit()
        .add(P.box(FLAP, 0.03, 0.6), S.a, { at: [-FLAP / 2, 0, 0] })
        .add(P.cyl(0.035, 0.93, 8), S.black, { rot: [H, 0, 0] })
        .build(),
      { from: [0, -7, 0], at: 0 },
    );
  flap.position.set(-1.62, floor(-1.62) - 0.015, BZ);

  /* ---------- the rails on their legs, and the small motor that drives the belt ---------- */
  const belt = { from: [0, 6, 0], at: 0.15 }; // rails, wheels and links hold each other, and the balls lie among them: they arrive in one piece
  const rail = (z, s) => {
    const k = new Kit().beam(9, S.white, [-2, BY, z], { pins: [0, 8], full: [4] });
    for (const x of [-1.25, 1.25]) k.beam(3, S.dark, [x, 0.72, z], { a: H });
    for (const x of s > 0 ? [-BX, BX] : [BX]) k.bush([x, BY, z + s * 0.36], { half: true, slot: S.dark });
    return k;
  };
  rig.add(rail(BZ + 0.95, 1).build(), { ...belt, out: [0, 0, 0.9] });
  rig.add(
    rail(BZ - 0.95, -1)
      .add(P.cyl(0.42, 0.44, 26), S.white, { at: [-BX, BY, -1.77], rot: [H, 0, 0] })
      .beam(2, S.dark, [2, BY - p, -1.675], { a: H, d: 0.26, pins: [1] }) // holds the motor of the arm
      .build(),
    belt,
  );

  /* ---------- the belt: a chain of links round two wheels with six sides ---------- */
  const chain = new Swarm(LINKS),
    links = new Kit();
  for (let i = 0; i < LINKS; i++) {
    links.add(P.box(PITCH - 0.05, 0.12, 1.3), S.black, { id: i });
    if (i % 3) links.add(P.box(0.09, 0.1, 1.2), S.dark, { at: [0, 0.09, 0], id: i });
    else links.add(P.box(0.09, TIP - 0.04, 0.8), S.dark, { at: [0, TIP / 2 + 0.02, 0], id: i });
  }
  rig.add(chain.dress(links.build({ lift: true })), belt);
  const ends = [-1, 1].map(s => {
    const six = new T.Shape(
        Array.from(
          { length: 6 },
          (_, i) =>
            new T.Vector2(0.362 * cos((i + (s > 0 ? 0.5 : 0)) * (H / 1.5)), 0.362 * sin((i + (s > 0 ? 0.5 : 0)) * (H / 1.5))),
        ),
      ),
      k = new Kit().add(P.extrude(six, 1.1), S.steel).axle(s < 0 ? 3.3 : 2.8, [0, 0, s < 0 ? -0.18 : 0.07]);
    if (s < 0) k.add(P.cyl(0.34, 0.1, 24), S.a, { at: [0, 0, -1.7], rot: [H, 0, 0] });
    const o = rig.add(k.build(), belt);
    o.position.set(s * BX, BY, BZ);
    return o;
  });

  /* ---------- the chute on its posts, and the pipe that leads up to it ---------- */
  const ramp = new Kit(),
    rampOut = [-0.9, 0, 0];
  ramp.put([...POST, BZ], 'z', FALL, k => {
    box(k, LIP - RIM, 0.08, 1.1, S.steel, [(LIP + RIM) / 2, PLATE - 0.04, 0]);
    for (const z of [-0.66, 0.66]) k.beam(7, S.white, [p, 0, z], { a: Math.PI, pins: [0, 1] });
    k.axle(2.1, [-5 * p, 0, 0]);
  });
  for (const z of [-1.16, 1.16]) ramp.beam(8, S.dark, [POST[0], 0.72, BZ + z], { a: H, pins: [0] });
  ramp.axle(2.9, [POST[0], 0.72 + 4 * p, BZ]);
  const rods = [];
  for (let s = LOOP.near(-2.35, floor(-2.35) + BR, BZ, PICK), i = 0; s < once - 0.7; s += i++ < 1 ? 0.45 : 0.16) {
    const a = { ...LOOP.at(s) },
      b = LOOP.at(s + D),
      l = hypot(b.x - a.x, b.y - a.y);
    rods.push([a.x - ((b.y - a.y) / l) * 0.315, a.y + ((b.x - a.x) / l) * 0.315]);
  }
  rods.push([PIPE - 0.315, EY + 0.5]);
  for (const z of [-0.315, 0.315]) {
    ramp.add(
      P.tube(
        rods.map(([x, y]) => [x, y, BZ + z]),
        0.045,
        22,
        6,
      ),
      S.steel,
      { noEdges: true },
    );
    ramp.add(P.cyl(0.045, EY - 1.96, 8), S.steel, { at: [PIPE + 0.315, (EY + 1.94) / 2, BZ + z] });
  }
  for (const y of [2.1, 2.72]) ramp.add(P.ring(0.58, 0.492, 0.12), S.dark, { at: [PIPE, y, BZ] });
  box(ramp, 0.68, 0.1, 0.24, S.dark, [PIPE + 0.9, 2.72, BZ]);
  rig.add(ramp.build(), { ...belt, out: rampOut });

  /* ---------- the lamp that reads. Its post also carries the two beams between which the slide runs ---------- */
  const up = [0, 1.4, 0],
    arch = new Kit()
      .beam(10, S.steel, [EYE + p, 0.72, -1.79], { a: H, pins: [0, 3, 9] })
      .beam(5, S.steel, [EYE, 0.72 + 9 * p, -1.79], { face: 'x', a: Math.PI, pins: [0, 3] })
      .beam(2, S.dark, [EYE + p, 0.72 + 4 * p, -1.29], { pins: [0] })
      .beam(2, S.dark, [EYE + p, 0.72 + 6 * p, -1.29], { pins: [0] })
      .lens([EYE, 4.0, BZ], { face: '-y' }),
    head = rig.add(arch.build(), { from: [0, 8, 0], at: 0.55, out: up });
  rig.anchor('head', head, [EYE, 4.4, BZ + 0.45]);
  const beam = new Kit().add(P.cyl(0.18, 0.85, 20, 0.42), S.lcd, { at: [0, -0.42, 0], noEdges: true }).build(),
    ray = rig.add(beam, { from: [0, 8, 0], at: 0.55, out: up });
  ray.position.set(EYE, 3.98, BZ);

  /* ---------- the arm: a motor turns a crank, a rod takes the slide along, once out and back for every match ---------- */
  const SY = 0.72 + 5 * p,
    CZ = -2.49, // the axis of the motor
    SX = EYE + 2 * p; // the slide
  const motor = rig.add(new Kit().motor([0, 0, 0], { face: 'x', a: H, tail: false }).build(), {
    from: [0, 3, -9],
    at: 0.46,
    out: [0.6, 1.4, 0],
  });
  motor.position.set(SX + 1.305, SY, CZ);
  const crank = rig.add(
    new Kit()
      .hub(S.a, [0, 0, 0], { face: '-x' })
      .beam(2, S.dark, [-0.69, 0, 0], { face: 'x', d: 0.24, pins: [0] })
      .pin([-0.815, 0, -p], { face: 'x', d: 0.49 })
      .build(),
    { from: [0, 3, -9], at: 0.5, out: [0.6, 1.4, 0] },
  );
  crank.position.copy(motor.position);
  const rod = rig.add(new Kit().beam(3, S.steel, [0, 0, 0], { face: 'x', a: Math.PI, d: 0.24, pins: [2] }).build(), {
    from: [0, 3, -9],
    at: 0.55,
    out: [0.3, 1.4, 0],
  });
  const slide = rig.add(
    new Kit()
      .beam(5, S.steel, [0, 0, -0.71], { face: 'x', pins: [1] })
      .beam(2, S.a, [0, 0, -0.235], { pins: [0] })
      .build(),
    { from: [0, 3, -9], at: 0.6, out: up },
  );

  /* ---------- the tray for matches, the box for the rest ---------- */
  const TZ = 1.78,
    tray = new Kit().panel(5, 3.4, S.white, [TX, TRAY - 0.07, TZ], { face: 'y', d: 0.14, pins: false }),
    trayOut = [0.1, 0, 1.7];
  for (const s of [-1, 1]) tray.beam(3, S.a, [TX + s * 1.2, 1.11, TZ + 0.42], { face: 'x' });
  tray.beam(6, S.a, [TX - 1.25, 1.11, TZ + 0.9], { pins: [0, 5] });
  box(tray, 0.84, 0.32, 0.06, S.a, [PX + 1.195, 1.04, 2.15], [0, H / 2, 0]); // leads them round the corner
  box(tray, 2.4, 0.24, 0.4, S.dark, [TX + 0.03, 0.6, 1.5]);
  const land = rig.add(tray.build(), { from: [0, -3, 9], at: 0.5, out: trayOut });
  rig.anchor('tray', land, [TX + 0.6, 1.1, TZ + 0.9]);
  const bin = new Kit();
  bin.panel(2.2, 2.4, S.dark, [3.0, 1.07, BZ - 0.68], { d: 0.1, r: 0.1 });
  bin.panel(2.14, 2.4, S.dark, [3.015, 1.07, BZ + 0.68], { d: 0.1, r: 0.1 });
  bin.panel(2.6, 2.4, S.dark, [3.58, 1.07, BZ], { face: 'x', d: 0.1, pins: false, r: 0.1 });
  rig.add(bin.build(), { from: [8, 0, 0], at: 0.36, out: [0.8, 0, 0] });

  /* ---------- the screen, leaning against a post ---------- */
  const show = new T.Group();
  show.add(new Kit().panelScreen([0, 0, 0], 2.1, 1.5).build());
  const lcd = screen(1.68, 1.08);
  lcd.position.z = 0.118;
  show.add(lcd);
  rig.add(show, { from: [0, -2, 9], at: 0.62, out: [-0.3, 0, 1.7] });
  show.position.set(-1.55, 1.31, 1.66);
  show.rotation.x = -0.2;
  /* its cables run along the back and under the floor of the balls to both motors */
  const wires = new Kit();
  for (const [y, n, ...way] of [
    [
      0.98,
      26,
      [-0.62, 0.62, 0.6],
      [-0.55, 0.56, -0.5],
      [-0.4, 0.55, -0.93],
      [0.7, 0.55, -0.95],
      [1.65, 0.6, -1.0],
      [2.0, 0.8, -1.35],
    ],
    [1.36, 24, [-0.78, 0.8, 0.45], [-0.76, 0.58, -0.4], [-0.78, 0.62, -1.3], [-1.1, 0.95, -1.75], [-1.5, 1.4, -1.85]],
  ]) {
    wires.cable([[-0.7, y, 1.1], ...way, n > 24 ? [2.055, 0.9, -1.72] : [-BX, BY - 0.38, -1.8]], { n });
    wires.put([-0.7, y, 1.08], 'z', 0, k => box(k, 0.28, 0.26, 0.4, S.black));
  }
  rig.add(wires.build(), { from: [0, -7, 0], at: 0.8 });
  const LOOK = ['.####....', '#....#...', '#....#...', '#....#...', '.####....', '....##...', '.....##..'],
    YES = ['........#', '.......##', '......##.', '#....##..', '##..##...', '.####....', '..##.....'],
    /* which ones it wants, said after a tap: the red, the blue or the white */
    WANT = [
      ['..#####..', '.#######.', '#########', '#########', '#########', '.#######.', '..#####..'],
      ['..#####..', '.#.....#.', '#########', '#.......#', '#########', '.#.....#.', '..#####..'],
      ['..#####..', '.#.....#.', '#.......#', '#.......#', '#.......#', '.#.....#.', '..#####..'],
    ];
  let word = null;
  const say = w => w !== word && lcd.show((word = w));

  /* ---------- the balls ---------- */
  const N = 16,
    herd = new Swarm(N),
    skin = new Kit(),
    kind = new Uint8Array(N),
    s = new Float64Array(N), // how far along its way
    v = new Float64Array(N),
    x = new Float64Array(N),
    y = new Float64Array(N),
    z = new Float64Array(N).fill(BZ),
    side = new Uint8Array(N), // 1: on the way of the matches
    blade = new Uint8Array(N),
    yes = new Uint8Array(N);
  /* who is where, in the order they came: on the chute, on the belt, falling, in the box, under the belt and in the pipe, in the tray */
  const down = [],
    ride = [],
    drop = [],
    pit = [],
    line = [],
    kept = [];
  let run = 0.4,
    turn = 0, // the crank: 0 to 1
    busy = -1,
    wish = 0;
  {
    let c = 0;
    const add = (list, at, b = 0) => {
      const i = list.push(c) && c++;
      s[i] = at;
      blade[i] = b;
      kind[i] = i < 3 ? wish : i < N - 1 ? i % 3 : 1; // so that no two of a kind follow each other
    };
    for (const at of [LAST, SIDE.off(LAST), FIRST]) {
      side[c] = 1;
      add(kept, at);
    }
    for (const at of [WAIT, LOOP.off(WAIT)]) add(down, at);
    const full = [HELD];
    while (full.length < 5) full.unshift(LOOP.on(full[0]));
    full.forEach(at => add(line, at));
    for (const b of [5, 4]) add(line, lowFront(b * GAP + run), b);
    add(pit, PICK);
    for (const b of [2, 1, 0]) add(ride, upFront(b * GAP + run), b);
  }
  const put = i => {
    (side[i] ? SIDE : LOOP).at(s[i]);
    x[i] = V.x;
    y[i] = V.y;
    z[i] = V.z;
  };
  for (let i = 0; i < N; i++) put(i);
  for (let i = 0; i < N; i++)
    skin.set('ball' + BR, () => P.ball(BR, 22, 14).toNonIndexed(), INTO[kind[i]], new T.Matrix4(), { noEdges: true, id: i });
  const balls = rig.add(herd.dress(skin.build({ lift: true })), belt);
  rig.anchor('belt', balls, [-1, BY + RIDE, BZ + 0.3]);

  /* ---------- how they move ---------- */
  /* does ball i, if it were at place q, touch one of the first n of a list? */
  const hits = (i, q, list, n) => {
    (side[i] ? SIDE : LOOP).at(q);
    for (let k = 0; k < n; k++) {
      const j = list[k];
      if (hypot(V.x - x[j], V.y - y[j], V.z - z[j]) < 2 * BR - 1e-4) return true;
    }
    return false;
  };
  /* is there room for ball i at q, next to those that were in the box before it, and those that have just left it? */
  const room = (i, q, n) => !hits(i, q, pit, n) && !hits(i, q, line, line.length);
  /* it goes as far as q, or until it touches one of them, and there it lies still; it gives way only to one that comes closer */
  const until = (i, q, n) => {
    if (room(i, q, n)) return q;
    let a = room(i, s[i], n) ? s[i] : q - 0.6;
    for (let k = 0, w = (q - a) / 2; k < 14; k++, w /= 2) if (room(i, a + w, n)) a += w;
    return a;
  };
  /* rolling and falling: how far in the time h */
  const roll = (i, h) => (v[i] = min(v[i] + 18 * h, 4.5)) * h;
  const heavy = (i, h) => {
    const way = side[i] ? SIDE : LOOP,
      high = way.at(s[i]).y;
    return (v[i] += (24 * max(0.02, high - way.at(s[i] + D).y) * h) / D) * h;
  };
  /* what each blade touches just now */
  const [upTo, upNot, lowTo, lowNot] = [0, 1, 2, 3].map(() => new Float64Array(7));
  /* does a blade take ball i along? Not one that is past already when the ball gets there: behind that it has to wait */
  const taken = (i, to, not) => {
    for (let b = 0; b < 7; b++)
      if (to[b] > s[i] && not[b] < s[i] - 1e-6) {
        blade[i] = b;
        if (to[b] - s[i] < 0.2) return true;
        s[i] = not[b];
      }
    return false;
  };
  const wait = (from, to, not) => {
    for (let b = 0; b < 7; b++) if (from <= not[b] + 1e-6) to = min(to, not[b]);
    return to;
  };
  /* the last one that has left the tray and is not yet back among the others */
  const leaving = () => {
    for (let k = pit.length - 1; k >= 0; k--) if (side[pit[k]]) return pit[k];
    return -1;
  };
  /* h: seconds, for what falls and rolls; d: how far the belt goes, for all that it moves */
  const step = (h, d) => {
    run = (run + d) % LONG;
    for (let b = 0; b < 7; b++) {
      const u = (b * GAP + run) % LONG,
        w = u > 6.6 ? u - LONG : u;
      upTo[b] = upFront(w);
      upNot[b] = upBack(w);
      lowTo[b] = lowFront(u);
      lowNot[b] = lowBack(u);
    }
    const was = reach(turn);
    if (turn && (turn += d / TURN) >= 1) turn = 0;
    const out = reach(turn);

    /* the chute: down to the belt, or to the one in front */
    for (let k = 0; k < down.length; k++) {
      const i = down[k],
        a = s[i];
      let e = min(a + roll(i, h), WAIT);
      if (k) e = min(e, LOOP.off(s[down[k - 1]]));
      else if (ride.length) e = min(e, LOOP.off(s[ride.at(-1)]));
      s[i] = max(a, wait(a, e, upNot));
      v[i] = (s[i] - a) / h;
    }
    if (down.length && taken(down[0], upTo, upNot)) ride.push(down.shift());

    /* the belt: each lies in front of its blade, and is read on the way */
    for (let k = 0; k < ride.length; k++) {
      const i = ride[k],
        a = x[i];
      s[i] = max(s[i], upTo[blade[i]]);
      const e = LOOP.at(s[i]).x;
      if (a < EYE && e >= EYE) yes[i] = kind[i] === wish ? 1 : 0;
      if (yes[i] && !turn && a < START && e >= START) {
        if (kept.length > 3)
          yes[i] = 0; // no room in the tray: it goes round once more
        else {
          turn = 1e-6;
          busy = i;
        }
      }
      if (busy === i) {
        z[i] = max(z[i], FACE + out + BR);
        if (z[i] >= EDGE) {
          ride.splice(k--, 1);
          kept.push(i);
          side[i] = 1;
          s[i] = 0;
          v[i] = clamp((out - was) / h, 0.8, 5);
          busy = -1;
        }
      } else if (s[i] >= OFF) {
        ride.splice(k--, 1);
        drop.push(i);
        v[i] = d / h;
      }
      if (side[i]) put(i);
      else {
        x[i] = e;
        y[i] = LOOP.at(s[i]).y;
      }
    }

    /* off its end, into the box: if that is full, onto the others */
    for (let k = 0; k < drop.length; k++) {
      const i = drop[k],
        free = s[i] + heavy(i, h),
        q = s[i] < OFF + 0.4 ? max(free, upTo[blade[i]]) : free; // a quick blade throws it off
      v[i] = max(v[i], min(8, (q - s[i]) / h));
      s[i] = until(i, q, pit.length);
      if (k) s[i] = min(s[i], LOOP.off(s[drop[k - 1]]));
      if (s[i] < q - 1e-9) v[i] = 0.5;
      if (s[i] >= DOWN) {
        s[i] = DOWN;
        v[i] = 1.5;
        drop.splice(k--, 1);
        pit.push(i);
      }
      put(i);
    }

    /* the tray: who comes in pushes the others on, as far as there is room for them */
    for (let k = 0; k < kept.length; k++) {
      const i = kept[k],
        a = s[i],
        meets = k ? SIDE.off(s[kept[k - 1]]) : FAR; // here it hits the one before it, and that takes most of its speed
      if (a >= FIRST) continue;
      s[i] += a < FLOOR ? heavy(i, h) : (v[i] = max(1.6, v[i] * (1 - 0.6 * h))) * h;
      if (a < FLOOR && s[i] > meets) s[i] = min(s[i], max(a, meets) + (v[i] = min(v[i], 3)) * h);
      if (a < FLOOR && s[i] >= FLOOR) v[i] = 2;
      s[i] = min(s[i], FIRST);
    }
    /* a quick arm still pushes it when it is over the edge already */
    if (out > was && kept.length) for (const i = kept.at(-1); s[i] < FLOOR && SIDE.at(s[i]).z < FACE + out + BR;) s[i] += D / 4;
    for (let k = kept.length - 2; k >= 0; k--) s[kept[k]] = max(s[kept[k]], SIDE.on(s[kept[k + 1]]));
    const gone = leaving();
    let end = gone < 0 ? FAR : SIDE.off(s[gone]);
    for (const i of kept) {
      if (s[i] > end) {
        s[i] = end;
        v[i] = min(v[i], 1.6);
      }
      end = SIDE.off(s[i]);
      put(i);
    }
    if (gone < 0 && kept.length && s[kept[0]] > LAST + 0.12) {
      v[kept[0]] = 1.2;
      pit.push(kept.shift());
    }

    /* the box: first come, first served */
    for (let k = 0; k < pit.length; k++) {
      const i = pit[k],
        a = s[i];
      let e = a + roll(i, h);
      if (side[i] && e >= SIDE.long) {
        side[i] = 0;
        s[i] = e = JOIN;
      } else if (!side[i]) e = wait(a, min(e, PICK), lowNot);
      s[i] = until(i, e, k);
      if (e !== JOIN) v[i] = clamp((s[i] - a) / h, 0, v[i]);
      put(i);
    }
    for (let k = 0; k < pit.length; k++) {
      const i = pit[k];
      if (side[i] || !taken(i, lowTo, lowNot)) continue;
      line.push(i);
      pit.splice(k--, 1);
    }

    /* back under the belt; the last one that a blade presses in moves all that stand in the pipe */
    for (let k = line.length - 1; k >= 0; k--) {
      const i = line[k];
      if (s[i] < HELD) s[i] = clamp(lowTo[blade[i]], s[i], HELD);
      if (k < line.length - 1) s[i] = max(s[i], LOOP.on(s[line[k + 1]]));
    }
    if (down.length) s[down.at(-1)] = max(s[down.at(-1)], LOOP.on(s[line[0]]) - once);
    if (s[line[0]] >= once) {
      const i = line.shift();
      s[i] -= once;
      v[i] = max(0.5, d / h);
      down.push(i);
    }
    for (const i of down) put(i);
    for (const i of line) put(i);
  };
  /* before anybody looks they have gone round for a while, and come to rest */
  for (let t = 0; t < 460; t++) step(1 / 60, t < 360 ? 0.0079 : 0);

  /* It is taken apart as soon as nothing falls or rolls any more; and each ball goes with the part on which it lies */
  let hint = 0,
    glow = 0,
    drive = null,
    apart = 0,
    rest = 0;
  const last = new Float64Array(3 * N),
    spread = rig.open.bind(rig);
  rig.open = o => {
    apart = o;
  };
  rig.want = i => {
    wish = ((i % 3) + 3) % 3;
    hint = 1.6;
  };
  rig.update = ({ th, dt, still }) => {
    const d = apart || rig.o ? 0 : clamp(drive === null ? 0 : th - drive, 0, 0.6) * p,
      n = Math.ceil(dt * 120);
    drive = th;
    for (let k = 0; k < n; k++) step(dt / n, d / n);
    let moved = 0;
    for (let i = 0; i < N; i++) {
      moved = max(moved, hypot(x[i] - last[i * 3], y[i] - last[i * 3 + 1], z[i] - last[i * 3 + 2]));
      last[i * 3] = x[i];
      last[i * 3 + 1] = y[i];
      last[i * 3 + 2] = z[i];
    }
    rest = moved < 0.02 * dt ? rest + dt : 0;
    if (rig.o !== apart && (still || rest > 0.1))
      spread(still || Math.abs(apart - rig.o) < 0.002 ? apart : damp(rig.o, apart, 8, dt));
    for (let i = 0; i < LINKS; i++) {
      link(i * PITCH + run);
      chain.move[i].set(L.x, L.y, BZ, L.a);
    }
    for (const o of ends) o.rotation.z = -run / RB;
    for (let i = 0; i < N; i++) {
      const part = !rig.o ? HERE : kept.includes(i) ? trayOut : !side[i] && (x[i] < -2.3 || down.includes(i)) ? rampOut : HERE;
      herd.move[i].set(x[i] + part[0] * rig.o, y[i], z[i] + part[2] * rig.o, 0);
    }
    /* crank, rod and slide */
    const a = P.TAU * turn,
      cy = SY + p * sin(a),
      cz = CZ - p * cos(a),
      out = reach(turn);
    crank.rotation.x = a;
    rod.position.set(SX + 0.365, cy, cz);
    rod.rotation.x = Math.asin(clamp((cy - SY) / (2 * p), -1, 1));
    slide.position.set(SX, SY, FACE + out);
    /* the flap gives way to a ball above it: that lies on it first, and then leaves over its tip */
    let lift = 0.4;
    for (const i of line) {
      const dx = -1.62 - x[i],
        dy = y[i] - flap.position.y,
        m = hypot(dx, dy),
        r = BR + 0.015,
        q = sqrt(max(0, m * m - r * r)); // so far from its axis the ball would lie on it
      if (m < FLAP + r)
        lift = min(
          lift,
          max(0, atan2(dy, dx) - (q < FLAP ? atan2(r, q) : Math.acos(min(1, (FLAP * FLAP + q * q) / (2 * FLAP * m))))),
        );
    }
    flap.rotation.z = -lift;
    let near = 0;
    for (const i of ride) near = max(near, 1 - Math.abs(x[i] - EYE) / 0.42);
    glow = damp(glow, clamp(near * 2), 18, dt);
    ray.scale.set(max(0.02, glow), 1, max(0.02, glow));
    ray.visible = glow > 0.02;
    hint = max(0, hint - dt);
    say(hint ? WANT[wish] : turn > 0.02 && turn < 0.6 ? YES : LOOK);
  };
  return rig;
}
