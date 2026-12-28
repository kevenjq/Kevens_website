/* Third gear, skills: one train from the browser to the database.
   Seven wheels, six contacts. A motor turns the first wheel; the last one turns a cam that lifts a hammer, the hammer falls
   on a touch sensor, and the controller counts. Pull any wheel out along its axle and everything behind it runs down,
   and the count stands still.
   Only wheels with 24 and 40 teeth: their distances are whole holes, so every axle sits in a hole of the beams behind. */
import * as T from 'three';
import { SLOT as S, Trace, print } from '../ink.js';
import * as P from '../parts.js';
import { Kit, M, p, screen } from '../kit.js';
import { Rig, damp, clamp } from '../rig.js';

const { TAU } = P,
  H = Math.PI / 2,
  DEG = Math.PI / 180;
export const paint = { ground: '#86e3bd' };

/* ---------- the train: teeth, and the direction from each centre to the next ---------- */
const Z = [24, 24, 40, 24, 40, 40, 24],
  DIR = [53, 22, -68, 16, -12, 100].map(d => d * DEG),
  R = Z.map(z => (M * z) / 2),
  C = [[-4.55, 1.75]]; // so far to the left that the axle of the second wheel passes beside the motor
DIR.forEach((a, i) => {
  const d = R[i] + R[i + 1];
  C.push([C[i][0] + d * Math.cos(a), C[i][1] + d * Math.sin(a)]);
});
/* every wheel's angle is a straight line in the angle v of the motor: at[j] + per[j] * v. The motor turns clockwise. */
const angles = v => DIR.reduce((l, a, i) => [...l, P.mesh(a, l[i], Z[i], Z[i + 1])], [-v]);
const at0 = angles(0),
  per = angles(1).map((v, i) => v - at0[i]);
const TOOTH = TAU / Z[0]; // the motor angle in which one tooth passes every contact: shifts of whole teeth stay in mesh

/* ---------- depth: wheels in front, then the cam, then layers of beams ----------
   Hammer and sensor have a layer of their own: there neither the cam nor a wheel can touch the sensor.
   Of the links the first is thin and lies between the motor and its leg, the second runs behind both */
const CAM = -0.4,
  ARM = -1,
  MOTOR = -0.98,
  LINK = [-1.61, -2.5, -1.5, -1, -1.5, -1, -1.5],
  LEG = -2,
  RAIL = -2.5,
  OUT = 1.35,
  GATE = 0.6,
  CLEAR = 0.48;

/* ---------- seven wheels ---------- */
const BUILD = [
  k => k.gear(24, S.white),
  k =>
    k
      .gear(24, S.a)
      .add(P.cyl(0.2, 0.12, 20), S.a, { at: [0, 0, 0.185], rot: [H, 0, 0] })
      .panel(1.7, 1.7, S.white, [0, 0, 0.3], { d: 0.12, r: 0.06, pins: false }),
  k => {
    // three crossed ellipses carry the rim
    const r = R[2],
      q = r - 0.2;
    k.gear(40, S.white, [0, 0, 0]);
    for (let i = 0; i < 3; i++) {
      const s = new T.Shape(),
        o = new T.Path();
      s.absellipse(0, 0, q - 0.08, (q - 0.08) * 0.4, 0, TAU, false);
      o.absellipse(0, 0, q - 0.2, (q - 0.08) * 0.4 - 0.11, 0, TAU, true);
      s.holes.push(o);
      k.add(P.extrude(s, 0.1 + i * 0.05, { curve: 20 }), S.a, { at: [0, 0, 0.2], rot: [0, 0, (i * TAU) / 6 + 0.5] });
    }
    k.add(P.cyl(0.24, 0.3, 24), S.a, { at: [0, 0, 0.16], rot: [H, 0, 0] });
  },
  k => k.gear(24, S.steel),
  k => {
    k.gear(40, S.dark).add(P.cyl(0.3, 0.12, 26), S.a, { at: [0, 0, 0.2], rot: [H, 0, 0] });
    for (let i = 0; i < 4; i++)
      k.pin([p * Math.SQRT2 * Math.cos((i + 0.5) * H), p * Math.SQRT2 * Math.sin((i + 0.5) * H), 0], { d: 0.3, slot: S.steel });
  },
  k => {
    // a stack of discs for a hub
    k.gear(40, S.white);
    for (let i = 0; i < 3; i++)
      k.add(P.cyl(0.38 - i * 0.03, 0.09, 26), i % 2 ? S.white : S.b, { at: [0, 0, 0.18 + i * 0.09], rot: [H, 0, 0] });
  },
  k => {
    k.gear(24, S.a);
    for (let i = 0; i < 4; i++) k.pin([p * Math.cos(i * H), p * Math.sin(i * H), 0], { d: 0.3 });
  },
];
const HUB = [0.24, 0.36, 0.32, 0.24, 0.26, 0.42, 0.24]; // how far each hub stands out in front, where the pull knob begins
/* the axles: in front the knob sits on them, straight away where a wheel has no hub (0, 3 and 6). At the back they are so long
   that a wheel that is pulled out still sits in all the beams its axle holds together, and the first one in the motor.
   Bushes keep the wheels off the frame */
const NOSE = HUB.map((h, i) => (i % 3 ? h - 0.05 : h + 0.01)),
  TAIL = [2.35, 3.1, 3.3, 2.95, 3.45, 3.45, 2.85],
  BUSH = [0, -0.38, -p, -p, -p, -p, 0];
/* where the wheels come from: from above, only the fourth from the right, or its axle would run into the wheel over it */
const WAY = Z.map((_, i) => (i === 3 ? [18, 0, 11] : [0, 18, 11])),
  NEAR = 4.8; // so far in front the longest axle passes everything else
const knob = P.lathe(
  [
    [0, 0],
    [0.075, 0],
    [0.065, 0.1],
    [0.15, 0.15],
    [0.17, 0.23],
    [0.14, 0.31],
    [0, 0.33],
  ],
  20,
);

/* ---------- the strike: a snail cam behind the last wheel, a roller, a hammer, a touch sensor ---------- */
const ROLL = 0.3,
  PV = [C[6][0] + 2 * p, C[6][1] + p * Math.sqrt(5)], // three holes from the last axle, so that the roller is right above it
  REACH = 2.43,
  HEAD = 0.3; // roller radius, lever pivot, pivot to hammer head, its radius
const PRESS = 0.09, // how far the button goes in
  TX = PV[0] - REACH, // where the hammer falls
  TY = PV[1] - HEAD - 0.325 + PRESS; // the sensor stands so high that the hammer, lying level, has just pressed it
const ease = t => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
const camR = a => {
  const u = (((a / TAU) % 1) + 1) % 1;
  return 0.77 + 0.34 * (ease((u - 0.1) / 0.72) - ease((u - 0.86) / 0.08));
};
/* lever angle for every cam angle, found by letting the roller down onto the cam until it touches */
function leverTable(n) {
  const N = 360,
    pts = Array.from({ length: N }, (_, i) => {
      const a = (i * TAU) / N,
        r = camR(a);
      return [r * Math.cos(a), r * Math.sin(a)];
    });
  const path = pts.map((_, i) => {
    // how far out the roller's centre is, for each direction seen from the cam
    const a = (i * TAU) / N,
      u = [Math.cos(a), Math.sin(a)];
    let far = 0;
    for (let k = -24; k <= 24; k++) {
      const q = pts[(i + k + N) % N],
        h = q[0] * u[1] - q[1] * u[0],
        l = ROLL * ROLL - h * h;
      if (l >= 0) far = Math.max(far, q[0] * u[0] + q[1] * u[1] + Math.sqrt(l));
    }
    return far;
  });
  const x0 = C[6][0] - PV[0],
    y0 = C[6][1] - PV[1];
  const gap = (q, turn) => {
    const c = Math.cos(q),
      s = Math.sin(q),
      x = x0 * c - x0,
      y = -x0 * s - y0,
      i = (((((Math.atan2(y, x) - turn) / TAU) % 1) + 1) % 1) * N,
      f = i % 1;
    return Math.hypot(x, y) - path[i | 0] * (1 - f) - path[((i | 0) + 1) % N] * f;
  };
  return Array.from({ length: n }, (_, i) => {
    const turn = (i * TAU) / n;
    let hi = 0.6;
    while (hi > -0.2 && gap(hi, turn) > 0) hi -= 0.02;
    let lo = hi;
    hi += 0.02;
    for (let k = 0; k < 10; k++) {
      const m = (lo + hi) / 2;
      gap(m, turn) > 0 ? (hi = m) : (lo = m);
    }
    return hi;
  });
}
/* digits, three pixels wide */
const NUM = {
  0: ['###', '#.#', '#.#', '#.#', '###'],
  1: ['.#.', '##.', '.#.', '.#.', '###'],
  2: ['###', '..#', '###', '#..', '###'],
  3: ['###', '..#', '###', '..#', '###'],
  4: ['#.#', '#.#', '###', '..#', '..#'],
  5: ['###', '#..', '###', '..#', '###'],
  6: ['###', '#..', '###', '#.#', '###'],
  7: ['###', '..#', '..#', '.#.', '.#.'],
  8: ['###', '#.#', '###', '#.#', '###'],
  9: ['###', '#.#', '###', '..#', '###'],
  A: ['###', '#.#', '###', '#.#', '#.#'],
  H: ['#.#', '#.#', '###', '#.#', '#.#'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  L: ['#..', '#..', '#..', '#..', '###'],
  O: ['###', '#.#', '#.#', '#.#', '###'],
  P: ['###', '#.#', '###', '#..', '#..'],
  Y: ['#.#', '#.#', '###', '.#.', '.#.'],
};
/* what the controller says while another card lies open. The first one is about the train: then it counts */
const STAR = ['....#....', '...###...', '#########', '.#######.', '..#####..', '.###.###.', '.#.....#.'],
  SAY = [null, ['AI'], ['PY'], ['HOLA', 'HI', 'HALLO'], [STAR]];

export default function skills() {
  const main = { az: -0.4, el: 0.27, span: [13.9, 7.8], at: [0.84, 2.34, -0.6] },
    rig = new Rig({
      paint,
      views: {
        main,
        out: { ...main, az: -0.76, el: 0.3, span: [14.4, 8.6], at: [0.5, 2.3, 0] },
        turn: { ...main, az: -0.14, el: 0.17 }, // a look from the other side while the controller changes its subject
        desk: { az: -0.34, el: 0.2, span: [9.4, 7], at: [3.1, 2.7, 0] }, // and on a phone the controller from close by
      },
    });
  rig.under = Z.map(z => (z > 30 ? 0.66 : 0.5));

  /* base: a ladder of beams, with a plate that says what the train is for */
  const base = new Kit(),
    L = -5.5;
  base
    .beam(15, S.steel, [L, 0, 0.5], { face: 'y', pins: [0, 14] })
    .beam(11, S.steel, [L + 7.5, 0, 0.5], { face: 'y', pins: [0, 10] })
    .beam(15, S.steel, [L, 0, RAIL], { face: 'y', pins: [0] })
    .beam(11, S.steel, [L + 7.5, 0, RAIL], { face: 'y', pins: [1, 10] })
    .beam(10, S.steel, [L + 8, 0, 0], { face: 'y', pins: [0, 9] }); // the controller stands on this one
  for (const x of [L, L + 12.5]) base.beam(8, S.dark, [x, -p, 1], { face: 'y', a: H, full: x > 0 ? [1, 2, 7] : [1, 7] });
  for (const x of [L + 4, L + 8]) base.beam(7, S.dark, [x, -p, 0.5], { face: 'y', a: H, full: x > 0 ? [0, 1, 6] : [0, 6] });
  for (const x of [L, L + 12.5]) for (const z of [1, RAIL]) base.add(P.cyl(0.2, 0.16, 18), S.black, { at: [x, -0.8, z] });
  base.panel(13, 1.7, S.white, [-0.9, -0.06, 0.83], { d: 0.18, r: 0.16, pins: false });
  for (const s of [-1, 1]) base.pin([-0.9 + s * 2.95, -0.06, 0.83], { d: 0.18 });
  rig.add(base.build(), { from: [0, -7, 0], at: 0, stay: true });
  const map = print(5.4, 0.7, (c, w, h) => {
    const y = h / 2,
      box = (x, y0, a, b, r) => {
        c.beginPath();
        c.roundRect(x, y0, a, b, r);
        c.stroke();
      };
    c.lineWidth = 0.055;
    c.lineCap = 'round';
    box(0.1, y - 0.23, 0.68, 0.46, 0.07);
    c.fillRect(0.1, y - 0.23, 0.68, 0.13);
    for (let x = 1.06; x < w - 1.02; x += 0.34) {
      c.beginPath();
      c.moveTo(x, y - 0.09);
      c.lineTo(x + 0.09, y);
      c.lineTo(x, y + 0.09);
      c.stroke();
    }
    const X = w - 0.42;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.ellipse(X, y - 0.17 + i * 0.15, 0.27, 0.085, 0, i ? 0 : Math.PI * 2, i ? Math.PI : 0, false);
      c.stroke();
    }
    c.beginPath();
    c.ellipse(X, y - 0.17, 0.27, 0.085, 0, 0, TAU);
    c.moveTo(X - 0.27, y - 0.17);
    c.lineTo(X - 0.27, y + 0.13);
    c.moveTo(X + 0.27, y - 0.17);
    c.lineTo(X + 0.27, y + 0.13);
    c.stroke();
  });
  map.position.set(-0.9, -0.06, 0.925);
  rig.add(map, { from: [0, -7, 0], at: 0, stay: true });

  /* frame: links from axle to axle, and legs. The legs are pinned to feet, and the feet to the rail at the back */
  const frame = new Kit(),
    link = (i, o) => {
      const [x, y] = C[i],
        to = C[i + 1] || PV,
        n = Math.round(Math.hypot(to[0] - x, to[1] - y) / p) + 1;
      frame.beam(n, i % 2 ? S.steel : S.white, [x, y, LINK[i]], { a: Math.atan2(to[1] - y, to[0] - x), ...o });
    },
    leg = (k, x, y, pins = []) => k.beam(Math.round((y - 0.3) / p) + 1, S.dark, [x, y, LEG], { a: -H, pins: [...pins, -1] });
  link(0, { d: 0.3, pins: [2] }); // pinned to the back of the motor
  /* the second one lies too far back for the axles of the wheels that are out: so it has an arm that is pinned to the leg */
  frame.bent(
    [
      [0, 0],
      [4, 0],
      [4 - 2 * Math.sin(DIR[1]), -2 * Math.cos(DIR[1])],
    ],
    S.steel,
    [...C[1], LINK[1]],
    { a: DIR[1], pins: [5, 6] },
  );
  for (const i of [2, 3, 4, 5]) link(i);
  link(6, { pins: [3] }); // on to the pin the hammer turns on: this makes a triangle, or the last axle could tip over
  leg(frame, C[0][0], C[0][1] + 3 * p, [0, 1]); // this one goes on upwards: it holds the motor
  for (const i of [2, 4, 5]) leg(frame, ...C[i], i > 2 ? [] : [1, 2]);
  leg(frame, ...PV, [0]);
  for (const [i, n] of [
    [1, 3],
    [6, 3],
    [12, 4], // this foot also joins the two halves of the rail
    [17, 4],
  ])
    frame.beam(n, S.dark, [L + i * p, p, RAIL], { face: 'y', pins: [0, -1], full: [1, n - 2] });
  rig.add(frame.build(), { from: [0, 9, 0], at: 0.16, stay: true });

  /* the motor sits behind the first wheel, two studs hold it on its leg */
  const motor = new Kit().motor([0, 0, 0], { a: -H, tail: false });
  for (const y of [2, 3]) motor.pin([0, y * p, -1.555 - MOTOR], { d: 0.36 });
  rig.add(motor.build(), { from: [-12, 6, 0], at: 0.24, stay: true }).position.set(...C[0], MOTOR);
  const hub = rig.add(new Kit().hub(S.a).build(), { from: WAY[0], at: 0.29, stay: true });
  hub.position.set(...C[0], MOTOR);

  /* wheels: each one takes its axle along when it is pulled */
  const wheels = BUILD.map((make, i) => {
    const k = new Kit();
    make(k);
    k.axle(NOSE[i] + TAIL[i], [0, 0, (NOSE[i] - TAIL[i]) / 2]);
    if (BUSH[i]) k.bush([0, 0, BUSH[i]], { half: BUSH[i] !== -p });
    k.add(knob, S.c, { at: [0, 0, HUB[i]], rot: [H, 0, 0] });
    const o = rig.add(k.build(), { from: WAY[i], at: 0.4 + i * 0.06, out: [0, 0, 0.8] });
    o.position.set(...C[i], 0);
    rig.anchor('g' + i, o, [0, 0, HUB[i] + 0.3]);
    return o;
  });

  /* cam */
  const snail = new T.Shape();
  for (let i = 0; i < 120; i++) {
    const a = (i * TAU) / 120,
      r = camR(a);
    snail[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a));
  }
  snail.closePath();
  const cam = rig.add(new Kit().add(P.extrude(snail, 0.2), S.steel).bush([0, 0, -0.22], { half: true }).build(), {
    from: WAY[6],
    at: 0.36,
  });
  cam.position.set(...C[6], CAM);

  /* hammer: a beam with a ball at its end. In front of it a roller, on a long pin, runs on the cam */
  const lever = rig.add(
    new Kit()
      .beam(6, S.white, [p, 0, 0], { a: Math.PI, pins: [1], full: [3] })
      .pin([-2 * p, 0, 0.248], { d: 0.966 })
      .add(P.cyl(ROLL, 0.24, 26), S.dark, { at: [-2 * p, 0, CAM - ARM], rot: [H, 0, 0], crease: 40 })
      .add(P.cyl(0.2, 0.26, 20), S.steel, { at: [-2 * p, 0, CAM - ARM], rot: [H, 0, 0], crease: 40 })
      .ball(S.d, [-REACH, 0, 0], HEAD)
      .build(),
    { from: [0, 8, 0], at: 0.8 },
  );
  lever.position.set(...PV, ARM);

  /* touch sensor under the ball, pinned to a post. Its button moves, so that is a part of its own */
  const post = new Kit().put([TX, TY, ARM], 'y', 0, k =>
    k
      .add(P.slab(0.94, 0.94, 0.9, 0.12, { bevel: 0.03, curve: 4 }), S.steel, { at: [0, 0, -0.5] })
      .add(P.slab(0.7, 0.7, 0.06, 0.1, { curve: 4 }), S.dark, { at: [0, 0, -0.03] }),
  );
  post.beam(3, S.dark, [TX - p, TY - 0.65, -1.62], { d: 0.28, pins: [0, 2], full: [1] });
  leg(post, TX, TY - 0.65, [0]);
  rig.add(post.build(), { from: [0, 8, 0], at: 0.3 });
  const button = rig.add(
    new Kit()
      .add(P.cyl(0.2, 0.34, 18), S.a, { at: [0, 0.12, 0], crease: 40 })
      .axle(0.05, [0, 0.3, 0], { face: 'y', r: 0.12 })
      .build(),
    { from: [0, 8, 0], at: 0.3 },
  );
  button.position.set(TX, TY, ARM);

  /* the controller at the other end counts what arrives */
  const box = new T.Group(),
    br = new Kit().brain({ w: 2.3, h: 2.3 }),
    e = br.screenAt,
    lcd = screen(e[3], e[4]);
  br.beam(5, S.dark, [-1, -1.4, 0], { pins: [0, 4] });
  lcd.position.set(e[0], e[1], e[2]);
  box.add(br.build(), lcd);
  rig.add(box, { from: [9, 0, 0], at: 0.66 });
  box.position.set(L + 11.5, 1.88, 0);
  const cable = new Kit();
  cable
    .plug([TX + 0.6, TY - 0.6, -1.2], { face: 'x' })
    .cable(
      [
        [TX + 0.75, TY - 0.6, -1.2],
        [C[6][0] - 0.25, C[6][1] - 0.32, -2.35], // round the end of the last axle
        [C[6][0] + 0.2, C[6][1] - 0.3, -2.72],
        [PV[0] - 0.45, PV[1] - 0.5, -2.45],
        [PV[0] - 0.4, PV[1] + 0.2, -2.15],
        [PV[0], PV[1] + 0.6, -1.9],
        [PV[0] + 0.95, PV[1] - 0.1, -1.4],
        [L + 11.5, 3.6, -0.32],
        [L + 11.5, 3.15, -0.2],
      ],
      { n: 48 },
    )
    .plug([L + 11.5, 3.06, -0.2], { face: 'y' });
  rig.add(cable.build(), { from: [0, 6, -3], at: 0.86 });
  /* from the motor over the frame, down at the back and along the feet */
  const feed = new Kit().cable(
    [
      [C[0][0] + 0.8, C[0][1] + 2.32, MOTOR],
      [C[0][0] + 1.25, C[0][1] + 2.3, -1.3],
      [C[0][0] + 1.55, C[0][1] + 2.1, -2.2],
      [C[0][0] + 1.7, C[0][1] + 1.5, -2.9],
      [C[0][0] + 1.7, 1.5, -2.95],
      [C[0][0] + 2.3, 0.86, -2.6],
      [-1.4, 0.82, RAIL],
      [-0.5, 0.72, RAIL],
      [0.4, 0.82, RAIL],
      [2.2, 0.82, RAIL],
      [4.4, 0.82, RAIL],
      [5.1, 1, -2.1],
      [5.6, 1.4, -1.2],
      [5.6, 1.4, -0.8],
    ],
    { n: 72 },
  );
  feed.plug([5.6, 1.4, -0.7]);
  rig.add(feed.build(), { from: [0, 6, -3], at: 0.84 });
  const marks = new Trace(14, -1, 3);
  rig.root.add(marks.o);

  /* what is pushed in from the front comes from outside the picture, and goes straight on as soon as its axle
     reaches as far back as the front of the machine */
  const lay = rig.assemble.bind(rig);
  rig.assemble = k => {
    lay(k);
    for (const { position: o, userData } of rig.slots) {
      const [x, y, z] = userData.from,
        off = Math.max(0, (o.z - NEAR) / (z - NEAR));
      if (z > 8) o.set(x * off, y * off, o.z);
    }
  };

  /* ---------- running ---------- */
  const table = leverTable(720);
  let want = -1,
    out = -1,
    slide = 0,
    seated = false; // the wheel asked for, the wheel that is out, how far, and whether it is on its way in
  let last = null,
    grip = 1, // how much of the shaft's speed the motor has
    goal = null,
    pace = 0,
    way = 0; // where the motor stops to let a wheel back in, from what speed, over what angle
  const v = Z.map(() => 0); // every wheel's own motor angle: v[0] is the motor's, and in mesh the others are whole teeth off
  let one = 0,
    rest = 0; // coasting speeds: the wheel in your hand, and the train behind it
  let q = null,
    qv = 0,
    armed = false,
    ring = 9, // hammer angle and speed, whether it has been lifted since the last strike, and seconds since then
    count = 0;
  let topic = 0, // the card that lies open
    said = 0; // how often the hammer has fallen since then
  const tell = () => {
    const words = SAY[topic],
      s = words ? words[said % words.length] : String(count % 1000).padStart(3, '0');
    lcd.show(Array.isArray(s) ? s : [0, 1, 2, 3, 4].map(r => [...s].map(c => NUM[c][r]).join('.')));
  };
  tell();
  rig.tell = n => {
    topic = n;
    said = 0;
    tell();
  };

  rig.onStrike = null;
  rig.pull = i => {
    want = i >= 0 && i < Z.length ? i : -1;
  };
  Object.defineProperty(rig, 'pulled', { get: () => want });

  const run = (s, k, dt) => {
    s *= Math.exp(-k * dt);
    return Math.abs(s) < 0.02 ? 0 : s;
  };
  /* turn loose wheels the short way until their teeth fit a motor that stands at angle to; true when they do */
  const fit = (from, end, to, dt) => {
    if (from >= end) return true;
    const miss = to - v[from] - Math.round((to - v[from]) / TOOTH) * TOOTH,
      step = clamp(miss, -4 * TOOTH * dt, 4 * TOOTH * dt);
    for (let j = from; j < end; j++) v[j] += step;
    return Math.abs(miss - step) < 1e-6;
  };

  rig.update = ({ th, dt }) => {
    if (last === null) v.fill(th + TOOTH).fill(th, 0, 1); // one tooth on: so the hammer is up when the machine is first seen
    const turned = last === null ? 0 : clamp(th - last, -0.5, 0.5); // back from another page it goes on from where it stood
    last = th;
    if (out < 0 && want >= 0) out = want;
    const back = out >= 0 && (want !== out || seated),
      free = slide > CLEAR; // the teeth are clear: nothing drives the wheels behind the gap
    if (!back) goal = null;
    const left = goal === null ? 0 : Math.max(0, goal - v[0]);
    grip = goal === null ? Math.min(1, grip + dt / 0.8) : way && Math.sqrt(left / way);
    const step = goal === null ? turned * grip : Math.min(left, Math.max(pace * grip, 0.1) * dt); // what the motor turns

    if (free) {
      one = run(one, back ? 12 : 1.3, dt);
      rest = run(rest, back ? 36 : 4, dt);
      if (back && !seated && !one && !rest) {
        /* What stands behind the gap stays as it is: the motor runs on to the next place where its teeth fit, and stops there.
           If it is off, it cannot: then your hand turns whatever is loose */
        if (goal === null) {
          pace = dt && step / dt;
          way = pace > 0.4 ? (((v[Math.min(out + 1, 6)] - v[0] - step) % TOOTH) + TOOTH) % TOOTH : 0;
          while (way < 0.1 * pace && pace > 0.4) way += TOOTH;
          goal = v[0] + step + way;
        }
        const mine = !out || fit(out, out + 1, goal, dt),
          others = fit(out + 1, 7, goal, dt);
        seated = mine && others && v[0] + step > goal - 1e-9 && slide < GATE + 0.05;
      }
    } else one = rest = dt && step / dt;
    if (!out) one = 0; // the axle of the first wheel stays in the motor, so that one always turns with it
    for (let j = 0; j < 7; j++) v[j] += !free || j < Math.max(out, 1) ? step : (j === out ? one : rest) * dt;
    hub.rotation.z = at0[0] + per[0] * v[0];

    if (out >= 0) {
      slide = damp(slide, !back ? OUT : seated ? 0 : GATE, seated ? 22 : 9, dt);
      if (seated && slide < 0.004) {
        slide = 0;
        out = -1;
        seated = false;
        goal = null;
      }
    }
    wheels.forEach((o, j) => {
      o.rotation.z = at0[j] + per[j] * v[j];
      o.position.z = j === out ? slide : 0;
    });
    cam.rotation.z = wheels[6].rotation.z; // the axle slides through the cam but always turns it

    /* the hammer: the cam lifts it, its own weight lets it fall. It comes to rest on the button, and keeps that pressed */
    const i = ((((cam.rotation.z / TAU) % 1) + 1) % 1) * 720,
      f = i % 1,
      lift = table[i | 0] * (1 - f) + table[((i | 0) + 1) % 720] * f,
      q0 = (q ??= Math.max(0, lift)); // at first it is where the cam holds it
    qv -= 34 * dt;
    q += qv * dt;
    armed = rig.k >= 1 && (armed || q > 0.06); // while parts still arrive or come loose there is no hammer to strike with, and no cable
    if (q < 0) {
      if (armed) {
        armed = false;
        ring = 0;
        count++;
        said++;
        tell();
        rig.onStrike?.();
      }
      q = 0;
      qv *= -0.3;
    }
    if (q < lift) {
      q = lift;
      qv = dt && clamp((q - q0) / dt, -9, 3);
    }
    lever.rotation.z = -q;
    button.position.y = TY - Math.max(0, PRESS - REACH * Math.sin(q) - lever.parent.position.y); // the hammer lands on it last of all

    ring += dt;
    marks.o.visible = ring < 0.32;
    if (!marks.o.visible) return;
    const rays = [];
    for (let k = 0; k < 7; k++) {
      const a = Math.PI * (0.42 + k * 0.115),
        r0 = 0.62 + ring * 1.4,
        r1 = r0 + 0.26 * (1 - ring / 0.32);
      for (const r of [r0, r1]) rays.push([TX + r * Math.cos(a), TY + 0.2 + r * Math.sin(a), ARM]);
    }
    marks.set(rays, true);
  };
  return rig;
}
