/* Third gear, skills: one train from the browser to the database.
   Seven wheels, six contacts. A motor turns the first wheel; the last one lifts a hammer that falls on a touch sensor,
   and the controller counts. Pull any wheel out along its axle and everything behind it runs down, and the count stands still.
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
  DIR = [62, 22, -68, 16, -12, 100].map(d => d * DEG),
  R = Z.map(z => (M * z) / 2),
  C = [[-4.35, 1.62]];
DIR.forEach((a, i) => {
  const d = R[i] + R[i + 1];
  C.push([C[i][0] + d * Math.cos(a), C[i][1] + d * Math.sin(a)]);
});
/* every wheel's angle is a straight line in the angle v of the motor: at[j] + per[j] * v. The motor turns clockwise. */
const angles = v => DIR.reduce((l, a, i) => [...l, P.mesh(a, l[i], Z[i], Z[i + 1])], [-v]);
const at0 = angles(0),
  per = angles(1).map((v, i) => v - at0[i]);
const TOOTH = TAU / Z[0]; // the motor angle in which one tooth passes every contact: shifts of whole teeth stay in mesh

/* ---------- depth: wheels in front, then the cam, then layers of beams ---------- */
const CAM = -0.5,
  LINK = [-1, -1.5],
  LEG = -2,
  OUT = 1.35,
  GATE = 0.6,
  CLEAR = 0.48;

/* ---------- seven wheels ---------- */
const BUILD = [
  k => k.gear(24, S.white),
  k => k.gear(24, S.a).panel(1.7, 1.7, S.white, [0, 0, 0.3], { d: 0.12, r: 0.06, pins: false }),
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
const ROLL = 0.1,
  PV = [C[6][0] + 1.02, C[6][1] + 1.2],
  REACH = 2.36,
  DROP = 0.27; // roller radius, lever pivot, pivot to hammer head, roller below the lever
const HEAD = 0.3,
  TX = PV[0] - REACH; // where the hammer falls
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
      x = x0 * c - DROP * s - x0,
      y = -x0 * s - DROP * c - y0,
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
};

export default function skills() {
  const main = { az: -0.4, el: 0.27, span: [13.9, 7.8], at: [0.84, 2.34, -0.6] },
    rig = new Rig({ paint, views: { main, out: { ...main, az: -0.76, el: 0.3, span: [14.4, 8.6], at: [0.5, 2.3, 0] } } });
  rig.under = Z.map(z => (z > 30 ? 0.66 : 0.5));

  /* base: a ladder of beams, with a plate that says what the train is for */
  const base = new Kit(),
    L = -5.5;
  for (const z of [0.5, -2.5])
    base
      .beam(15, S.steel, [L, 0, z], { face: 'y', pins: z > 0 ? [0, 14] : [] })
      .beam(11, S.steel, [L + 7.5, 0, z], { face: 'y', pins: z > 0 ? [0, 10] : [] });
  for (const x of [L, L + 12.5]) base.beam(8, S.dark, [x, -p, 1], { face: 'y', a: H, full: [1, 6] });
  for (const x of [L + 4, L + 8]) base.beam(7, S.dark, [x, -p, 0.5], { face: 'y', a: H, full: [0, 5] });
  for (const x of [L, L + 12.5]) for (const z of [1, -2.5]) base.add(P.cyl(0.2, 0.16, 18), S.black, { at: [x, -0.8, z] });
  base.panel(13, 1.7, S.white, [-0.9, -0.06, 0.87], { d: 0.18, r: 0.16, pins: false });
  for (const s of [-1, 1]) base.pin([-0.9 + s * 2.95, -0.06, 0.87], { d: 0.18 });
  rig.add(base.build(), { from: [0, -7, 0], at: 0 });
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
  map.position.set(-0.9, -0.06, 0.965);
  rig.add(map, { from: [0, -7, 0], at: 0 });

  /* frame: links from axle to axle, and legs */
  const frame = new Kit(),
    link = (a, b, z, slot) => {
      const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / p) + 1;
      frame.beam(n, slot, [a[0], a[1], z], { a: Math.atan2(b[1] - a[1], b[0] - a[0]), plus: [0, -1] });
    };
  for (let i = 0; i < 6; i++) link(C[i], C[i + 1], LINK[i % 2], i % 2 ? S.steel : S.white);
  const leg = (x, y, z = LEG) => {
    const n = Math.floor((y - 0.1) / p) + 1;
    frame.beam(n, S.dark, [x, y, z], { a: -H, pins: [0] }).beam(3, S.dark, [x - p, 0.42, z + p], { pins: [0, 1, 2] });
  };
  for (const i of [0, 2, 4, 5]) leg(C[i][0], C[i][1]);
  leg(PV[0], PV[1]);
  frame.axle(1.9, [PV[0], PV[1], -1.2]);
  for (const [x, y] of C) frame.bush([x, y, LEG - 0.45], { half: true });
  rig.add(frame.build(), { from: [0, 9, 0], at: 0.16 });

  /* the motor sits behind the first wheel */
  const motor = new Kit().motor([0, 0, 0], { a: -H, tail: false });
  rig.add(motor.build(), { from: [-8, 4, 0], at: 0.24 }).position.set(C[0][0], C[0][1], -0.98);
  const hub = rig.add(new Kit().hub(S.a).build(), { from: [0, 0, 9], at: 0.34 });
  hub.position.set(C[0][0], C[0][1], -0.98);

  /* wheels: each one takes its axle along when it is pulled */
  const wheels = BUILD.map((make, i) => {
    const k = new Kit();
    make(k);
    k.axle(i ? 2.3 : 1.1, [0, 0, i ? -1.0 : -0.35]);
    k.add(knob, S.c, { at: [0, 0, HUB[i]], rot: [H, 0, 0] });
    const o = rig.add(k.build(), { from: [0, 0, 11], at: 0.4 + i * 0.06, out: [0, 0, 0.8] });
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
  const cam = rig.add(new Kit().add(P.extrude(snail, 0.2), S.steel).build(), { from: [0, 0, 11], at: 0.36 });
  cam.position.set(...C[6], CAM);

  /* hammer: a beam with a ball at its end */
  const roll = C[6][0] - PV[0],
    lever = rig.add(
      new Kit()
        .beam(6, S.white, [0.5, 0, 0], { a: Math.PI, pins: [1] })
        .beam(1, S.dark, [roll, -DROP + 0.06, 0.02], { d: 0.2 })
        .add(P.cyl(ROLL, 0.24, 20), S.steel, { at: [roll, -DROP, 0], rot: [H, 0, 0] })
        .ball(S.d, [-REACH, 0, 0], HEAD)
        .build(),
      { from: [0, 8, 0], at: 0.8 },
    );
  lever.position.set(...PV, CAM);

  /* touch sensor under the ball, on a post */
  const ty = PV[1] - HEAD - 0.42,
    pole = new Kit();
  pole.touch([TX, ty, CAM], { face: 'y' });
  pole.beam(Math.floor((ty - 1.1) / p) + 1, S.dark, [TX, ty - 1.15, -1.5], { a: -H });
  pole.beam(3, S.dark, [TX - p, ty - 0.7, -1.02], { d: 0.4, pins: [0, 2] });
  rig.add(pole.build(), { from: [0, 8, 0], at: 0.3 });

  /* the controller at the other end counts what arrives */
  const box = new T.Group(),
    br = new Kit().brain({ w: 2.3, h: 2.3 }),
    e = br.screenAt,
    lcd = screen(e[3], e[4]);
  br.beam(5, S.dark, [-1, -1.4, 0], { pins: [0, 4] });
  lcd.position.set(e[0], e[1], e[2]);
  box.add(br.build(), lcd);
  rig.add(box, { from: [9, 0, 0], at: 0.66 });
  box.position.set(6.05, 1.88, -0.2);
  const cable = new Kit();
  cable
    .cable(
      [
        [TX + 0.4, ty - 0.55, CAM - 0.35],
        [TX + 0.9, ty - 0.7, -1.1],
        [TX + 1.8, ty + 0.3, -2.1],
        [PV[0], PV[1] + 0.5, -1.9],
        [PV[0] + 0.9, PV[1] - 0.2, -1.2],
        [6.05, 3.5, -0.5],
        [6.05, 3.1, -0.4],
      ],
      { n: 50 },
    )
    .plug([6.05, 3.06, -0.4], { face: 'y' });
  rig.add(cable.build(), { from: [0, 6, -3], at: 0.86 });
  const feed = new Kit().cable(
    [
      [C[0][0] + 0.8, C[0][1] + 2.32, -0.98],
      [C[0][0] + 1.3, C[0][1] + 2.25, -1.3],
      [C[0][0] + 1.55, C[0][1] + 1.5, -2.25],
      [C[0][0] + 1.5, 1.0, -2.5],
      [C[0][0] + 2.6, 0.4, -2.45],
      [1.5, 0.36, -2.4],
      [4.6, 0.36, -1.9],
      [5.6, 0.6, -0.75],
    ],
    { n: 60 },
  );
  rig.add(feed.build(), { from: [0, 6, -3], at: 0.84 });
  const marks = new Trace(14, -1, 3);
  rig.root.add(marks.o);

  /* ---------- running ---------- */
  const table = leverTable(720),
    qHit = -0.015,
    qRest = 0.02;
  let want = -1,
    out = -1,
    slide = 0,
    seated = false; // the wheel asked for, the wheel that is out, how far, and whether it is on its way in
  let last = null,
    lag = 0,
    grip = 1,
    regain = 0; // the motor waits a moment while a wheel goes back in, then catches up with the shaft
  const lead = Z.map(() => 0),
    v = Z.map(() => 0); // every wheel's own motor angle; in mesh it is the motor's plus whole teeth
  let sOne = 0,
    sRest = 0; // coasting speeds: the wheel in your hand, and the train behind it
  let q = qRest,
    qv = 0,
    struck = true,
    ring = 9, // hammer angle and speed, and seconds since the last strike
    count = 0;
  const tell = () => {
    const s = String(count % 1000).padStart(3, '0');
    lcd.show([0, 1, 2, 3, 4].map(r => [...s].map(c => NUM[c][r]).join('.')));
  };
  tell();

  rig.onStrike = null;
  rig.pull = i => {
    want = i >= 0 && i < Z.length ? i : -1;
  };
  Object.defineProperty(rig, 'pulled', { get: () => want });

  const run = (s, k, dt) => {
    s *= Math.exp(-k * dt);
    return Math.abs(s) < 0.02 ? 0 : s;
  };
  /* step a free part towards the nearest place where its teeth line up with the motor's; true when it is there */
  const align = (from, to, crank, dt) => {
    if (from >= to) return true;
    const miss = Math.round((v[from] - crank) / TOOTH) * TOOTH + crank - v[from],
      step = Math.sign(miss) * Math.min(Math.abs(miss), TOOTH * 4 * dt);
    for (let j = from; j < to; j++) v[j] += step;
    return Math.abs(miss - step) < 1e-6;
  };

  rig.update = ({ th, dt }) => {
    const turned = last === null ? 0 : th - last;
    last = th;
    if (out < 0 && want >= 0) out = want;
    const back = out >= 0 && (want !== out || seated);
    grip = clamp(grip + (back ? -dt / 0.22 : dt / 0.8));
    lag += turned * (1 - grip);
    regain = grip < 1 ? 0 : Math.min(1.6, regain + dt * 1.6);
    lag -= lag * Math.min(1, regain * dt);
    const crank = th - lag,
      free = slide > CLEAR;

    if (free) {
      // teeth are clear: nothing drives the wheels from `out` on
      const k = back ? 9 : 1;
      sOne = run(sOne, 1.3 * k, dt);
      sRest = run(sRest, 1.7 * k, dt);
      for (let j = out; j < 7; j++) v[j] += (j === out ? sOne : sRest) * dt;
      if (back && !grip && !sOne && !sRest) {
        const one = align(out, out + 1, crank, dt),
          rest = align(out + 1, 7, crank, dt);
        seated = one && rest;
      }
      for (let j = out; j < 7; j++) lead[j] = v[j] - crank;
    } else sOne = sRest = dt ? (turned * grip) / dt : 0;
    for (let j = 0; j < 7; j++) if (!free || j < out) v[j] = crank + lead[j];
    hub.rotation.z = at0[0] + per[0] * crank;

    if (out >= 0) {
      slide = damp(slide, !back ? OUT : seated ? 0 : GATE, seated ? 22 : 9, dt);
      if (seated && slide < 0.004) {
        slide = 0;
        out = -1;
        seated = false;
      }
    }
    wheels.forEach((o, j) => {
      o.rotation.z = at0[j] + per[j] * v[j];
      o.position.z = j === out ? slide : 0;
    });
    cam.rotation.z = wheels[6].rotation.z; // the axle slides through the cam but always turns it

    const i = ((((cam.rotation.z / TAU) % 1) + 1) % 1) * 720,
      f = i % 1,
      qc = table[i | 0] * (1 - f) + table[((i | 0) + 1) % 720] * f,
      q0 = q;
    qv -= 34 * dt;
    q += qv * dt;
    if (struck && q < qRest) {
      q = damp(q0, qRest, 24, dt);
      qv = 0;
    }
    if (!struck && q <= qHit) {
      if (qv < -1) {
        ring = 0;
        count++;
        tell();
        rig.onStrike?.();
      }
      q = qHit;
      qv *= -0.3;
      struck = true;
    }
    if (q <= qc) {
      q = qc;
      qv = dt ? clamp((q - q0) / dt, 0, 3) : 0;
    }
    if (qc > qRest + 0.03) struck = false;
    lever.rotation.z = -q;

    ring += dt;
    const rays = [];
    if (ring < 0.32)
      for (let k = 0; k < 7; k++) {
        const a = Math.PI * (0.42 + k * 0.115),
          r0 = 0.62 + ring * 1.4,
          r1 = r0 + 0.26 * (1 - ring / 0.32);
        for (const r of [r0, r1]) rays.push([TX + r * Math.cos(a), ty + 0.2 + r * Math.sin(a), CAM]);
      }
    marks.set(rays, true);
  };
  return rig;
}
