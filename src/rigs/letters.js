/* Neutral: his name built from beams. A motor turns a train of wheels; every big wheel lifts one letter with a rod.
   Everything follows from one angle: th is the angle of the five wheels with 24 teeth.
   The letters rise in a wave, and juggle with it: each one throws a ball to the next at the moment it rises fastest. */
import * as T from 'three';
import { SLOT as S } from '../ink.js';
import * as P from '../parts.js';
import { Kit, p, screen, FACE } from '../kit.js';
import { Rig, clamp, damp } from '../rig.js';

const H = Math.PI / 2,
  N = 5,
  SP = 2, // four holes from letter to letter: 24 teeth, 8 teeth, 24 teeth
  X = i => (i - 2) * SP,
  CR = p, // the rods sit in the round holes of the wheels, one hole from the middle
  ROD = 3 * p,
  STEP = (75 * Math.PI) / 180, // the wave runs from the first letter to the last
  PH = i => -i * STEP,
  DECK = 2.5,
  FLOOR = -1.5,
  BIG = [X(0) - SP, 0],
  MOTOR = [BIG[0], 1.5];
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
      .beam(15, S.steel, [-7, FLOOR, z], { face: 'y', pins: [0, 7, 14] })
      .beam(14, S.steel, [0.5, FLOOR, z], { face: 'y', pins: [6, 13] });
  for (const x of [-7, 7]) floor.beam(8, S.dark, [x, FLOOR - p, 1], { face: 'y', a: H, full: [1, 6] });
  for (const x of [-3.5, 3.5]) floor.beam(7, S.dark, [x, FLOOR - p, 0.5], { face: 'y', a: H, full: [0, 5] }); // these end behind the name plate
  for (const x of [-7, 7]) for (const z of [1, -2.5]) floor.add(P.cyl(0.2, 0.16, 18), S.black, { at: [x, FLOOR - 0.8, z] });
  add(floor, { from: [0, -7, 0], at: 0 });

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

  /* ---------- frame: pillars, the beam that carries the wheels, the deck the letters slide through ---------- */
  const frame = new Kit();
  for (const x of [-5, 5]) {
    frame.beam(9, S.dark, [x, FLOOR, -1], { a: H, pins: [0, 3, 8] });
    frame.beam(9, S.dark, [x, FLOOR, -2], { a: H, pins: [0, 8] });
    frame.beam(3, S.steel, [x, 1.5, -1], { face: 'x', full: [0] });
  }
  frame.beam(15, S.white, [-6.5, 0, -0.5], { full: [1, 5, 9, 13] }).beam(11, S.white, [1, 0, -0.5], { full: [2, 6, 8] });
  frame.beam(9, S.steel, [-1.5, 0, -1], { pins: [0, 8] });
  add(frame, { from: [0, -8, 0], at: 0.08 });
  const deck = new Kit();
  for (const z of [-0.5, 0.5])
    deck
      .beam(13, S.white, [-5.5, DECK, z], { pins: z > 0 ? [0, 1, 5, 7, 11, 12] : [] })
      .beam(10, S.white, [1, DECK, z], { pins: z > 0 ? [1, 5, 8, 9] : [] });
  for (const x of [-5.5, -5, 5, 5.5]) deck.beam(1, S.dark, [x, DECK, 0]);
  add(deck, { from: [0, 9, 0], at: 0.44 });

  /* ---------- the train ---------- */
  const wheel0 = new Kit().gear(24, S.steel).axle(1.7, [0, 0, -0.45]).bush([0, 0, 0.34], { half: true, slot: S.dark }).build(),
    idler0 = new Kit().gear(8, S.black).axle(1.3, [0, 0, -0.3]).build(),
    wheels = [],
    idlers = [];
  for (let i = 0; i < N; i++) {
    const g = rig.add(i ? wheel0.clone() : wheel0, { from: [0, 0, 10], at: 0.24 + i * 0.03 });
    g.position.set(X(i), 0, 0);
    wheels.push(g);
    if (i < N - 1) {
      const q = rig.add(i ? idler0.clone() : idler0, { from: [0, 0, 10], at: 0.32 + i * 0.03 });
      q.position.set(X(i) + SP / 2, 0, 0);
      idlers.push(q);
    }
  }
  const big = add(
    new Kit().gear(40, S.white).axle(1.7, [0, 0, -0.45]).bush([0, 0, 0.34], { half: true, slot: S.dark }),
    { from: [-10, 0, 0], at: 0.3 },
    [...BIG, 0],
  );

  /* ---------- the motor stands on the frame, its hub looks forward ---------- */
  const mo = new Kit();
  mo.motor([0, 0, 0], { a: -H, tail: false });
  for (const s of [-1, 1])
    mo.beam(4, S.dark, [s * 0.98, -1.5, -0.1], { a: H, pins: [0, 3] }).beam(1, S.dark, [s * 0.98, 0, 0.3], { d: 0.3 });
  mo.beam(5, S.dark, [-1, -1.5, -0.6], { pins: [0, 4] });
  add(mo, { from: [-6, 7, 0], at: 0.4 }, [...MOTOR, -1.02]);
  const hub = add(new Kit().hub().axle(1.1, [0, 0, 0.75]).gear(8, S.black, [0, 0, 1.02]), { from: [0, 0, 9], at: 0.56 }, [
    ...MOTOR,
    -1.02,
  ]);

  /* ---------- rods, slides, letters ---------- */
  const rod0 = new Kit().beam(4, S.a, [0, 0, 0], { a: H, pins: [0, 3] }).build(),
    slide0 = new Kit().beam(5, S.dark, [0, 0, 0], { a: H }).build(),
    rods = [],
    slides = [],
    lets = [],
    flex = [];
  const LET = {
    K: () => new Kit().beam(5, S.white, [-p, 0, 0], { a: H, pins: [0] }).beam(3, S.dark, [-p, 0, -p], { pins: [1] }),
    E: () => {
      const k = new Kit().beam(5, S.white, [-p, 0, 0], { a: H });
      for (const y of [0, 2, 4]) k.beam(3, S.white, [-p, y * p, p], { pins: y ? [0] : [0, 1] });
      return k;
    },
    V: () => new Kit().beam(3, S.dark, [-p, -p, -p], { pins: [1] }),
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
      o.position.set(-p, 2 * p, p);
      g.add(o);
      flex[i] = [o];
    }
    if (c === 'V')
      flex[i] = [-1, 1].map(s => {
        const o = new Kit().beam(5, S.white, [0, 0, 0], { a: H, pins: s > 0 ? [0] : [] }).build();
        o.position.set(0, 0, s > 0 ? p : 0);
        g.add(o);
        return o;
      });
  }

  /* ---------- the controller and its cable ---------- */
  const br = new Kit();
  br.brain({ w: 2.5, h: 2.7 });
  const at = br.screenAt,
    lcd = screen(at[3], at[4], FACE.happy),
    box = new T.Group();
  lcd.position.set(at[0], at[1], at[2]);
  br.beam(5, S.dark, [-1, -1.35 - 0.24, 0.1], { pins: [0, 4] });
  box.add(br.build(), lcd);
  rig.add(box, { from: [9, 0, 0], at: 0.6 });
  box.position.set(6.5, 0.32, -0.2);
  const cable = new Kit();
  cable
    .cable(
      [
        [6.5, 1.75, -0.4],
        [6.5, 2.4, -0.5],
        [6.0, 2.95, -1.2],
        [4, 3.05, -1.7],
        [-1, 3.0, -1.75],
        [-3.8, 3.1, -1.7],
        [-4.7, 3.7, -1.3],
        [-5.22, 3.82, -1.02],
      ],
      { n: 60 },
    )
    .plug([6.5, 1.72, -0.4], { face: 'y' });
  add(cable, { from: [0, 6, -3], at: 0.8 });

  /* the switch: the only thing here a hand is meant to turn */
  const sw = new Kit().beam(3, S.black, [-p, 0, 0], { plus: [1] }).beam(3, S.dark, [-p, 0, -p]);
  add(sw, { from: [0, 0, 9], at: 0.7 }, [5.1, FLOOR + 0.02, 0.86]);
  const lever = add(
    new Kit().axle(0.5, [0, 0, 0.1]).beam(2, S.dark, [0, 0, 0.42], { a: H, d: 0.24 }).ball(S.c, [0, 0.66, 0.42], 0.26),
    { from: [0, 0, 9], at: 0.76 },
    [5.1, FLOOR + 0.02, 0.96],
  );

  /* ---------- two balls. Stops: 0 behind the motor, 1 on the motor, 2 to 6 the letters, 7 on the controller, 8 behind it ---------- */
  const BR = 0.36,
    REST = [
      [-5.75, 2.5, -2.6],
      [-6, 4.19 + BR, -1.02],
      [0, 0, 0.1],
      [0.05, 0, 0.35],
      [0, -0.42, 0.25],
      [0.05, 0, 0.35],
      [-0.42, 0, 0.2],
      [6.1, 1.67 + BR, -0.2],
      [6.7, -0.7, -2.3],
    ],
    FLY = 0.77, // the part of a step a ball is in the air
    balls = [S.d, S.b].map((slot, i) => {
      const o = new Kit().ball(slot, [0, 0, 0], BR).build();
      rig.add(o, { from: [0, 8, 0], at: 0.9 });
      return { o, at: i ? 4 : 1, g: -1, a: null, last: null };
    }),
    stop = i => {
      const q = REST[i];
      if (i < 2 || i > 6) return q;
      const l = lets[i - 2].position;
      return [l.x + q[0], l.y + 4 * p + 0.235 + BR + q[1], q[2]];
    };
  const juggle = (th, turned, dt) => {
    for (const b of balls) {
      const ph = th - (b.at - 2) * STEP, // the letter it lies on is rising fastest where this passes a whole turn
        now = Math.floor(ph / P.TAU);
      if (b.g < 0) {
        const hold = stop(b.at);
        b.o.position.set(...hold);
        b.o.visible = b.at > 0;
        if (b.last !== null && now > b.last && !balls.some(q => q !== b && q.at === b.at + 1)) {
          b.g = 0;
          b.a = hold;
        }
        b.last = now;
        if (b.g < 0) continue;
      }
      b.g += Math.max(turned / (STEP * FLY), dt * 0.9); // with the shaft; if that stops, the ball still comes down
      b.o.visible = true;
      const c = stop(b.at + 1),
        g = Math.min(1, b.g),
        high = b.at === 7 ? 0.5 : 1.15;
      b.o.position.set(...c.map((v, k) => b.a[k] + (v - b.a[k]) * g + (k === 1 ? high * 4 * g * (1 - g) : 0)));
      if (b.g >= 1) {
        b.at = b.at === 7 ? 0 : b.at + 1;
        b.g = -1;
        b.last = Math.floor((th - (b.at - 2) * STEP) / P.TAU);
        if (b.at) rig.onLand?.(b.at);
      }
    }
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
    for (const g of wheels) g.rotation.z = th;
    for (const g of idlers) g.rotation.z = P.mesh(0, th, 24, 8);
    big.rotation.z = P.mesh(Math.PI, th, 24, 40);
    hub.rotation.z = P.mesh(H, big.rotation.z, 40, 8);
    for (let i = 0; i < N; i++) {
      const a = th + PH(i),
        cx = CR * Math.cos(a),
        cy = CR * Math.sin(a),
        y = cy + Math.sqrt(ROD * ROD - cx * cx);
      wheels[i].rotation.z = th + PH(i); // whole teeth, so it still meshes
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
      const f = flex[i];
      if (f?.length === 2) {
        const open = 0.33 + 0.12 * (y - 1.5) + clamp(hop[i], 0, 1) * 0.3;
        f[0].rotation.z = open;
        f[1].rotation.z = -open;
      } else if (f) f[0].rotation.z = -hop[i] * 0.3;
    }
    juggle(th, turned, dt);
    lever.rotation.z = damp(lever.rotation.z, on ? -0.7 : 0.7, 14, dt);
    shock += dt;
    const m = !on ? 'calm' : shock < 0.9 ? 'gasp' : Math.abs(w) > 2.6 ? 'wide' : 'happy';
    if (m !== mood) lcd.show(FACE[(mood = m)]);
  };
  return rig;
}
