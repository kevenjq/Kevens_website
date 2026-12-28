/* Neutral: my name built from beams. A motor turns a train of wheels; every big wheel lifts one letter with a rod.
   Everything follows from one angle: th is the angle of the five wheels with 24 teeth.
   The letters rise in a wave, and juggle with it: each one throws a ball to the next at the moment it rises fastest.
   The last one throws it over its shoulder onto a track behind the machine. There it rolls back into a cup, and a servo throws it to the first. */
import * as T from 'three';
import { SLOT as S } from '../ink.js';
import * as P from '../parts.js';
import { Kit, p, screen, FACE } from '../kit.js';
import { Rig, damp, lerp } from '../rig.js';

const H = Math.PI / 2,
  N = 5,
  SP = 2, // four holes from letter to letter: 24 teeth, 8 teeth, 24 teeth
  X = i => (i - 2) * SP,
  CR = p, // the rods sit in the round holes of the wheels, one hole from the middle
  ROD = 3 * p,
  STEP = (75 * Math.PI) / 180, // the wave runs from the first letter to the last
  PH = i => -i * STEP,
  LEAN = Math.atan2(1, 2), // how far the arms of the V lean out
  DECK = 2.5,
  FLOOR = -1.5,
  BIG = [X(0) - SP, 0],
  MOTOR = [BIG[0], 1.5],
  MZ = -0.8; // as far back as the beam behind the motor lets it, so that its hub clears the big wheel
/* the track: where its low end is, and half a unit down on seven */
const LOW = [-3.5, -1, -3],
  SLOPE = Math.atan2(1, 14),
  track = (u, up = 0) => [
    LOW[0] + u * Math.cos(SLOPE) - up * Math.sin(SLOPE),
    LOW[1] + u * Math.sin(SLOPE) + up * Math.cos(SLOPE),
    LOW[2],
  ];
/* the servo's axle, the length of its arm, the arm at rest and where it lets go of the ball */
const AXLE = [-4, -0.6, -1.3675],
  ARM = 3 * p,
  DOWN = -0.5,
  UP = 0.9;
export const paint = { ground: '#79bfff' };

export default function letters({ glyphs }) {
  const rig = new Rig({ paint, views: { main: { az: -0.46, el: 0.3, span: [15.4, 10.4], at: [0.12, 1.72, -0.6] } } });
  const add = (k, o, at) => {
    const g = rig.add(k.build(), o);
    if (at) g.position.set(...at);
    return g;
  };

  /* ---------- floor: a ladder of beams ---------- */
  const floor = new Kit();
  for (const z of [0.5, -2])
    floor
      .beam(15, S.steel, [-7, FLOOR, z], { face: 'y', pins: [0, 4, 7, 14] })
      .beam(14, S.steel, [0.5, FLOOR, z], { face: 'y', pins: [0, 6, 9, 13] });
  floor.beam(4, S.dark, [-0.5, FLOOR - p, -2], { face: 'y' }); // joins the two halves at the back; in front the name plate does that
  for (const x of [-7, 7]) floor.beam(8, S.dark, [x, FLOOR - p, 1], { face: 'y', a: H, full: [1, 6] });
  for (const x of [-5, 5]) floor.beam(7, S.dark, [x, FLOOR - p, 0.5], { face: 'y', a: H, full: [0, 3, 5] });
  for (const x of [-3.5, 3.5]) floor.beam(10, S.dark, [x, FLOOR - p, 0.5], { face: 'y', a: H, full: [0, 5, 9] }); // these reach under the track
  for (const x of [-7, 7]) for (const z of [1, -2.5]) floor.add(P.cyl(0.2, 0.16, 18), S.black, { at: [x, FLOOR - 0.8, z] });
  for (const x of [-3.5, 3.5]) floor.add(P.cyl(0.2, 0.16, 18), S.black, { at: [x, FLOOR - 0.8, -4] });
  add(floor, { from: [0, -7, 0], at: 0, stay: true });

  /* the plate with the family name */
  const plate = new Kit();
  plate.panel(17, 2.2, S.white, [-0.25, FLOOR + 0.02, 0.86], { d: 0.2, r: 0.2, pins: false });
  for (const x of [-1, 1]) plate.pin([-0.25 + x * 3.95, FLOOR + 0.02, 0.86], { d: 0.2 });
  const size = 0.86,
    gap = 0.17,
    text = [...'QUEVEDO'].map(c => glyphs[c]),
    wide = text.reduce((s, g) => s + g.w * size + gap, -gap);
  text.reduce(
    (x, g) => {
      plate.add(P.letter(g, size, 0.1, 0), S.black, { at: [x + (g.w * size) / 2, FLOOR - 0.29, 1.0] });
      return x + g.w * size + gap;
    },
    -0.25 - wide / 2,
  );
  add(plate, { from: [0, 0, 9], at: 0.62 });

  /* ---------- frame: two pairs of posts, the beam that carries the wheels, the deck the letters slide through ---------- */
  const frame = new Kit();
  for (const x of [-5, 5]) {
    frame.beam(9, S.dark, [x, FLOOR, -1], { a: H, pins: [1, 3, 6, 8] });
    frame.beam(8, S.dark, [x, FLOOR + p, -2], { a: H, pins: x < 0 ? [0, 2, 5] : [0, 5] });
    for (const y of x < 0 ? [-1] : [-1, 1.5]) frame.beam(1, S.steel, [x, y, -1.5]); // on the left the beams of the motor lie between the posts as well
  }
  frame.beam(15, S.white, [-6.5, 0, -0.5], { full: [1, 5, 9, 13] }).beam(9, S.white, [1, 0, -0.5], { full: [2, 6, 8] });
  frame.beam(9, S.steel, [-1.5, 0, -1], { pins: [0, 8] });
  add(frame, { from: [0, 8, 0], at: 0.08, stay: true }); // let down onto the floor
  const deck = new Kit();
  deck
    .beam(13, S.white, [-5.5, DECK, 0.5], { pins: [1, 2, 4, 6, 8, 10, 12] })
    .beam(12, S.white, [-5, DECK, -0.5], { pins: [0, 1, 3, 5, 7, 9, 11] }); // shorter, because of the motor
  for (const z of [-0.5, 0.5]) deck.beam(10, S.white, [1, DECK, z], { pins: [0, 1, 3, 5, 7, 8, 9] });
  for (const x of [-5, 5, 5.5]) deck.beam(1, S.dark, [x, DECK, 0]);
  /* every slide runs between two rollers; next to the middle one a longer piece holds the halves of the deck together */
  for (let i = 0; i < N; i++) for (const x of i === 2 ? [-p] : [-p, p]) deck.beam(1, S.dark, [X(i) + x, DECK, 0]);
  deck.beam(2, S.dark, [p, DECK, 0]);
  add(deck, { from: [0, 9, 0], at: 0.44 });

  /* ---------- the train ---------- */
  const wheel0 = new Kit().gear(24, S.steel).axle(1.5, [0, 0, -0.5]).build(), // the axle ends flush in front, where the rod goes by
    idler0 = new Kit().gear(8, S.black).axle(1.3, [0, 0, -0.3]).build(),
    wheels = [],
    idlers = [];
  for (let i = 0; i < N; i++) {
    const g = rig.add(i ? wheel0.clone() : wheel0, { from: [0, 0, 10], at: 0.24 + i * 0.03, stay: true });
    g.position.set(X(i), 0, 0);
    wheels.push(g);
    if (i < N - 1) {
      const q = rig.add(i ? idler0.clone() : idler0, { from: [0, 0, 10], at: 0.32 + i * 0.03, stay: true });
      q.position.set(X(i) + SP / 2, 0, 0);
      idlers.push(q);
    }
  }
  const big = add(
    new Kit().gear(40, S.white).axle(1.6, [0, 0, -0.45]).bush([0, 0, 0.34], { half: true, slot: S.dark }),
    { from: [-10, 0, 0], at: 0.3 },
    [...BIG, 0],
  );

  /* ---------- the motor is pinned to a beam that ends between the posts; its hub looks forward ---------- */
  const mo = new Kit();
  mo.motor([0, 0, 0], { a: -H, tail: false });
  for (const y of [0, -1.5]) mo.beam(5, S.dark, [-1, y, -1.5 - MZ], { pins: y ? [0, 4] : [0, 1, 3, 4] });
  mo.beam(4, S.dark, [-1, -1.5, -1 - MZ], { a: H, pins: [0, 3] });
  add(mo, { from: [-6, 7, 0], at: 0.4 }, [...MOTOR, MZ]);
  const hub = add(new Kit().hub().axle(0.9, [0, 0, 0.65]).gear(8, S.black, [0, 0, -MZ]), { from: [0, 0, 9], at: 0.56 }, [
    ...MOTOR,
    MZ,
  ]);

  /* ---------- rods, slides, letters ---------- */
  const rod0 = new Kit().beam(4, S.a, [0, 0, 0], { a: H, pins: [0, 3] }).build(),
    slide0 = new Kit().beam(5, S.dark, [0, 0, 0], { a: H }).build(),
    rods = [],
    slides = [],
    lets = [],
    branch = new T.Group(); // the right half of the K: it hangs on one pin and swings when the letter jumps
  const LET = {
    K: () => new Kit().beam(5, S.white, [-p, 0, 0], { a: H, pins: [0] }).beam(3, S.dark, [-p, 0, -p], { pins: [1] }),
    E: () => {
      const k = new Kit().beam(5, S.white, [-p, 0, 0], { a: H });
      for (const y of [0, 2, 4]) k.beam(3, S.white, [-p, y * p, p], { pins: y ? [0] : [0, 1] });
      return k;
    },
    V: () => {
      const [x, y] = [4 * Math.sin(LEAN), 4 * Math.cos(LEAN)];
      return new Kit().bent(
        [
          [-x, y],
          [0, 0],
          [x, y],
        ],
        S.white,
        [0, 0, p],
        { pins: [4] },
      );
    },
    N: () =>
      new Kit()
        .beam(5, S.white, [-p, 0, 0], { a: H })
        .beam(5, S.white, [2 * p, 0, 0], { a: H })
        .beam(6, S.white, [-p, 4 * p, p], { a: -Math.atan2(4, 3), pins: [0, 5] })
        .beam(4, S.dark, [-p, 0, -p], { pins: [1] }),
  };
  for (let i = 0; i < N; i++) {
    const c = 'KEVEN'[i];
    rods.push(rig.add(i ? rod0.clone() : rod0, { from: [0, 0, 9], at: 0.4 + i * 0.03 }));
    slides.push(rig.add(i ? slide0.clone() : slide0, { from: [0, 9, 0], at: 0.46 + i * 0.03 }));
    const g = new T.Group();
    g.add(LET[c]().build());
    rig.add(g, { from: [0, 8, 0], at: 0.68 + i * 0.07 });
    lets.push(g);
    if (c === 'K') {
      const o = new Kit()
        .bent(
          [
            [3, 0],
            [0, 0],
            [0, 3],
          ],
          S.white,
          [0, 0, 0],
          { a: -H / 2, pins: [3] },
        )
        .build();
      branch.add(o);
      branch.position.set(-p, 2 * p, p);
      g.add(branch);
    }
  }

  /* ---------- the controller and its cable ---------- */
  const br = new Kit();
  br.brain({ w: 2.5, h: 2.7 });
  const at = br.screenAt,
    lcd = screen(at[3], at[4], FACE.happy),
    box = new T.Group();
  lcd.position.set(at[0], at[1], at[2]);
  br.beam(5, S.dark, [-1.5, -1.35 - 0.24, 0.1], { pins: [0, 4] });
  box.add(br.build(), lcd);
  rig.add(box, { from: [9, 0, 0], at: 0.6 });
  box.position.set(6.5, 0.06, -0.2); // its foot lies on two beams of the floor
  const cable = new Kit();
  cable
    .cable(
      [
        [6.5, 1.5, -0.4],
        [6.5, 2.05, -0.5],
        [6, 2.75, -0.85],
        [5, 2.87, -0.95],
        [4.2, 2.58, -0.83],
        [2.5, 2.48, -0.82],
        [-2.5, 2.48, -0.82],
        [-4, 2.55, -0.83],
        [-4.62, 3.1, -0.88],
        [-5.2, 3.82, MZ],
      ],
      { n: 60 },
    )
    .plug([6.5, 1.46, -0.4], { face: 'y' });
  add(cable, { from: [0, 6, -3], at: 0.8 });

  /* the switch: the only thing here a hand is meant to turn */
  const sw = new Kit().beam(3, S.black, [-p, 0, 0], { plus: [1] });
  add(sw, { from: [0, 0, 9], at: 0.7 }, [5.1, FLOOR, 1]);
  const lever = add(
    new Kit().axle(0.5, [0, 0, 0.1]).beam(2, S.dark, [0, 0, 0.42], { a: H, d: 0.24 }).ball(S.c, [0, 0.66, 0.42], 0.26),
    { from: [0, 0, 9], at: 0.76 },
    [5.1, FLOOR, 1.1],
  );

  /* ---------- the way back: a track of two rails behind the machine, downhill from the last letter to the first ---------- */
  const way = new Kit(),
    [hx, hy] = track(14 * p); // the second pair of legs
  way.put(LOW, 'z', SLOPE, k => {
    for (const z of [-p, p])
      k.beam(7, S.steel, [0, 0, z], { pins: [0, 5, 6] })
        .beam(14, S.steel, [7 * p, 0, z], { pins: [0, 1, 7] })
        .beam(4, S.dark, [5 * p, 0, 2 * z], { pins: [0, 1, 2, 3] }); // holds its two halves together
    k.beam(3, S.dark, [19 * p, -p, p], { face: 'y', a: H, full: [0, 1, 2] }); // and this one the far end
  });
  way
    .beam(2, S.dark, [LOW[0], LOW[1], -2], { a: H, pins: [0, 1] })
    .beam(2, S.dark, [LOW[0], LOW[1] - p, -4], { a: H, pins: [1] })
    .beam(2, S.dark, [hx, hy - p, -2], { a: H, pins: [1] })
    .beam(3, S.dark, [hx, hy - 2 * p, -4], { a: H, pins: [2] });
  add(way, { from: [0, 0, -9], at: 0.5, stay: true });

  /* the servo, its cable to the controller, and its arm: the cup is a small tyre lying on the end */
  const servo = new Kit(),
    [, sy, sz] = AXLE;
  servo
    .add(P.slab(0.95, 0.86, 0.73, 0.1, { bevel: 0.03, curve: 4 }), S.white, { at: [-3.03, sy, sz] })
    .add(P.slab(0.36, 0.94, 0.73, 0.1, { bevel: 0.03, curve: 4 }), S.dark, { at: [-2.41, sy, sz] })
    .add(P.cyl(0.3, 0.12, 20), S.steel, { at: [-3.56, sy, sz], rot: [0, 0, H] })
    .cable(
      [
        [-2.2, -0.6, -1.4],
        [-1.6, -0.66, -1.5],
        [0.5, -0.84, -1.5],
        [3.4, -0.78, -1.5],
        [4.9, -0.6, -1.5],
        [5.7, -0.4, -1.35],
        [6.1, -0.34, -0.95],
      ],
      { n: 44 },
    )
    .plug([6.1, -0.34, -0.82], { face: '-z' });
  add(servo, { from: [0, 0, -9], at: 0.58 });
  const arm = add(
    new Kit()
      .beam(4, S.a, [0, 0, 0], { face: 'x', plus: [0] })
      .add(P.ring(0.37, 0.23, 0.16), S.black, { at: [0, 0.315, -ARM] })
      .axle(1.15, [0.13, 0, 0], { face: 'x' })
      .bush([-0.36, 0, 0], { face: 'x', half: true }),
    { from: [0, 0, -9], at: 0.64 },
    AXLE,
  );
  arm.rotation.x = DOWN;

  /* ---------- two balls go round: each lies on a letter, on the track or in the cup, or is on its way to the next place ---------- */
  const BR = 0.36,
    LIE = 0.235 + Math.sqrt(BR ** 2 - 0.265 ** 2), // from the middle of a beam to a ball that lies in the gap between two
    CUP = 0.395 + Math.sqrt(BR ** 2 - 0.23 ** 2), // and to a ball in the cup
    LAND = 19 * p, // where the last letter's throw comes down on the track
    THROW = 1.25 * STEP, // the servo's throw, as an angle of the wheels
    SWING = 0.13, // the first part of it is the swing of the arm
    FIRE = -0.23 * STEP - THROW, // so that the ball lands on the first letter just before that one throws it on
    /* where a ball lies on each letter, from the letter's own zero: in a notch, on a flat top, or balanced on a round end */
    REST = [
      [0.015, 2.3, 0.25],
      [0.05, 4 * p + 0.235 + BR, 0.35],
      [0, (0.235 + BR) / Math.sin(LEAN), p],
      [0.05, 4 * p + 0.235 + BR, 0.35],
      [2 * p, 4 * p + 0.235 + BR, 0],
    ];
  const inCup = a => [AXLE[0], AXLE[1] + ARM * Math.sin(a) + CUP * Math.cos(a), AXLE[2] - ARM * Math.cos(a) + CUP * Math.sin(a)],
    place = to => {
      if (to === 'track') return track(LAND, LIE);
      if (to === 'cup') return inCup(DOWN);
      const l = lets[to].position;
      return REST[to].map((v, k) => v + (k < 2 ? l.getComponent(k) : 0));
    },
    balls = [S.d, S.b].map((slot, i) => {
      const o = new Kit().ball(slot, [0, 0, 0], BR).build();
      rig.add(o, { from: [0, 8, 0], at: 0.9 });
      return { o, at: i ? 'cup' : 3, to: null, turn: null, swing: -1 };
    }),
    send = (b, to, high, len) => Object.assign(b, { a: b.o.position.toArray(), at: null, to, high, len, g: 0 });
  const juggle = (th, turned, dt) => {
    let free = true; // the arm
    for (const b of balls) {
      const other = balls.find(q => q !== b),
        taken = to => other.at === to || other.to === to,
        turns = phase => {
          /* true once in every turn of the wheels */
          const n = Math.floor((th - phase) / P.TAU),
            now = b.turn !== null && n > b.turn;
          b.turn = n;
          return now;
        };
      if (typeof b.at === 'number') {
        b.o.position.set(...place(b.at));
        const next = b.at < N - 1 ? b.at + 1 : 'track';
        if (turns(b.at * STEP) && !taken(next)) send(b, next, 1.15, next === 'track' ? STEP : 0.77 * STEP);
      } else if (b.at === 'track') {
        /* gravity does this, whether the motor runs or not */
        const end = taken('cup') ? 0.32 : -1;
        b.v += 1.1 * dt;
        b.u -= b.v * dt;
        if (b.u < end) {
          b.u = end;
          b.v = 0;
        }
        b.t += dt;
        b.o.position.set(...track(Math.max(b.u, 0), LIE + 0.3 * Math.exp(-4 * b.t) * Math.abs(Math.sin(8 * b.t)))); // two small bounces
        if (b.u < 0) send(b, 'cup', 0.03, 0);
      } else if (b.at === 'cup') {
        if (b.swing < 0 && turns(FIRE) && !taken(0)) b.swing = 0;
        if (b.swing >= 0) {
          b.swing += Math.max(turned / (THROW * SWING), dt * 4);
          arm.rotation.x = lerp(DOWN, UP, Math.min(1, b.swing) ** 2);
          free = false;
        }
        b.o.position.set(...inCup(arm.rotation.x));
        if (b.swing >= 1) {
          b.swing = -1;
          send(b, 0, 3, THROW * (1 - SWING));
        }
      } else {
        b.g = Math.min(1, b.g + (b.len ? Math.max(turned / b.len, dt * 0.9) : dt / 0.16)); // with the shaft; if that stops, the ball still comes down
        const c = place(b.to),
          g = b.g;
        b.o.position.set(...c.map((v, k) => lerp(b.a[k], v, g) + (k === 1 ? b.high * 4 * g * (1 - g) : 0)));
        if (g < 1) continue;
        if (b.to === 'track') Object.assign(b, { u: LAND, v: 0.3, t: 0 });
        if (b.to === 'cup') arm.rotation.x = DOWN - 0.04;
        rig.onLand?.(typeof b.to === 'number' ? b.to + 2 : b.to === 'cup' ? 1 : 8);
        Object.assign(b, { at: b.to, to: null, turn: null });
      }
    }
    if (free) arm.rotation.x = damp(arm.rotation.x, DOWN, 6, dt);
  };

  rig.letters = lets;
  let on = 1,
    mood = '',
    shock = 9;
  const hop = new Array(N).fill(0),
    hv = new Array(N).fill(0);
  rig.power = v => {
    on = v;
  };
  rig.hop = i => {
    hv[i] = 7.5;
    shock = 0;
  };
  rig.anchor('hint', rig.root, [MOTOR[0] - 0.7, MOTOR[1] + 2.5, -0.6]);
  let before = null;
  rig.update = ({ th, w, dt }) => {
    const turned = before === null ? 0 : Math.max(0, th - before);
    before = th;
    for (const g of idlers) g.rotation.z = P.mesh(0, th, 24, 8);
    big.rotation.z = P.mesh(Math.PI, th, 24, 40);
    hub.rotation.z = P.mesh(H, big.rotation.z, 40, 8);
    for (let i = 0; i < N; i++) {
      const a = th + PH(i), // whole teeth from wheel to wheel, so they mesh
        cx = CR * Math.cos(a),
        cy = CR * Math.sin(a),
        y = cy + Math.sqrt(ROD * ROD - cx * cx);
      wheels[i].rotation.z = a;
      rods[i].position.set(X(i) + cx, cy, p);
      rods[i].rotation.z = Math.atan2(cx, y - cy);
      slides[i].position.set(X(i), y, 0);
      if (hop[i] || hv[i]) {
        hv[i] -= 34 * dt;
        hop[i] += hv[i] * dt;
        if (hop[i] < 0) {
          hop[i] = 0;
          hv[i] = hv[i] < -2.4 ? -hv[i] * 0.32 : 0;
        }
      }
      lets[i].position.set(X(i), y + 4 * p + hop[i], 0);
    }
    branch.rotation.z = -hop[0] * 0.3;
    juggle(th, turned, dt);
    lever.rotation.z = damp(lever.rotation.z, on ? -0.7 : 0.7, 14, dt);
    shock += dt;
    const m = !on ? 'calm' : shock < 0.9 ? 'gasp' : Math.abs(w) > 2.6 ? 'wide' : 'happy';
    if (m !== mood) lcd.show(FACE[(mood = m)]);
  };
  return rig;
}
