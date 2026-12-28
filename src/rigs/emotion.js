/* Emotion recognition from face and voice: a robot head that pulls faces.
   Two wheels behind the mouth mesh with each other, so its corners always go up and down together; one motor turns them.
   The brows have motors of their own. The eyes look, the microphone listens, and the small screen says what it makes of it. */
import * as T from 'three';
import { SLOT as S, print } from '../ink.js';
import * as P from '../parts.js';
import { Kit, MINI, p } from '../kit.js';
import { Rig, clamp, damp } from '../rig.js';

const H = Math.PI / 2;
/* the world of the projects: marigold ground, and light blue in place of the kit's yellow */
export const paint = { ground: '#ffc62e', b: '#8fd0ff', a: '#ff6a1a' };

/* angry, sad, calm, happy, surprised: corners of the mouth, how far it opens, tilt and height of the brows */
const MOODS = [
  { word: 'ANGRY', corner: -0.42, open: 0.1, tilt: 0.42, lift: -0.2 },
  { word: 'SAD', corner: -0.78, open: 0, tilt: -0.4, lift: 0.02 },
  { word: 'CALM', corner: 0, open: 0, tilt: 0, lift: 0 },
  { word: 'HAPPY', corner: 0.8, open: 0.34, tilt: -0.1, lift: 0.14 },
  { word: 'WOW', corner: -0.1, open: 0.72, tilt: -0.14, lift: 0.36 },
];
const ORDER = [3, 2, 4, 1, 0],
  EYE = [1.06, 4.72],
  MOUTH = [0.75, 2.98];

export default function emotion() {
  const rig = new Rig({
    paint,
    views: {
      main: { az: -0.42, el: 0.28, span: [6.0, 5.75], at: [0.3, 2.2, 0] },
      open: { az: -0.42, el: 0.28, span: [7.4, 7.1], at: [0.3, 2.75, 0] },
    },
  });
  rig.root.scale.setScalar(MINI);
  rig.add(new Kit().base().build(), { from: [0, -7, 0], at: 0 });

  const neck = new Kit();
  for (const s of [-1, 1])
    neck
      .beam(8, S.dark, [s * p, 0.75, -0.5], { a: H, pins: [0, 7] })
      .beam(3, S.dark, [s * 1.25, 0.72, -0.5], { face: 'x', a: 0 });
  neck.beam(6, S.steel, [-1.25, 0.72, -0.98], { pins: [0, 5] }).gear(24, S.steel, [0, 1.62, -0.5], { face: 'y', d: 0.3 });
  rig.add(neck.build(), { from: [0, -6, 0], at: 0.1, out: [0, 0.1, 0] });

  /* ---------- the face ---------- */
  const mask = new Kit();
  mask.add(P.slab(4.5, 4.5, 0.34, 0.9, { bevel: 0.05, curve: 8 }), S.white, { at: [0, 4.1, 0] });
  for (const s of [-1, 1]) {
    mask.beam(7, S.dark, [s * 2.42, 2.6, 0], { a: H, pins: [0, 3, 6] });
    mask.beam(2, S.steel, [s * 1.75, 5.98, 0.36], { d: 0.24, pins: 'all', a: s > 0 ? 0.6 : Math.PI - 0.6 });
  }
  mask.bush([0, 3.98, 0.36], { slot: S.steel }).beam(5, S.steel, [-1, 6.45, 0], { face: 'y', pins: [0, 4] });
  const face = rig.add(mask.build(), { from: [0, 8, 0], at: 0.25, out: [0, 0.5, -0.4] });
  const look = new Kit();
  for (const s of [-1, 1]) look.eye([s * EYE[0], EYE[1], 0.3], { r: 0.72 });
  const eyes = rig.add(look.build(), { from: [0, 0, 9], at: 0.5, out: [0, 0.7, 1.1] });
  rig.anchor('eye', eyes, [-EYE[0], EYE[1], 0.5]);
  const brows = [-1, 1].map(s => {
    const g = new T.Group(),
      o = new Kit().beam(3, S.a, [-p, 0, 0], { pins: [1], d: 0.3 }).build();
    g.add(o);
    rig.add(g, { from: [s * 5, 6, 3], at: 0.72, out: [0, 1.5, 0.6] });
    o.position.set(s * EYE[0], EYE[1] + 1.06, 0.52);
    return { g, o, s };
  });

  /* ---------- the mouth: two wheels, two corners, two lips ---------- */
  const cheeks = [-1, 1].map(s => {
    const g = new T.Group(),
      o = new Kit()
        .gear(24, S.steel, [0, 0, 0], { d: 0.26, a: s > 0 ? 0 : -P.TAU / 48 })
        .beam(2, S.d, [0, 0, 0.44], { d: 0.26, a: s > 0 ? 0 : Math.PI, pins: [0] })
        .axle(0.9, [0, 0, 0.2])
        .build();
    g.add(o);
    rig.add(g, { from: [s * 3, 0, 9], at: 0.56 + s * 0.04, out: [0, -0.1, 0.9] });
    o.position.set(s * MOUTH[0], MOUTH[1], 0.36);
    return { g, o, s };
  });
  const lip = new Kit().beam(4, S.d, [-MOUTH[0], 0, 0], { d: 0.26, pins: [0, 3] }).build(),
    lips = [0, 1].map(i => {
      const g = new T.Group(),
        o = i ? new Kit().beam(4, S.d, [-MOUTH[0], 0, 0], { d: 0.26 }).build() : lip;
      g.add(o);
      rig.add(g, { from: [0, 0, 9], at: 0.66, out: [0, -0.1, i ? 1.5 : 1.9] });
      o.position.set(0, MOUTH[1], i ? 0.8 : 1.1);
      return { g, o };
    });

  /* ---------- the ear, and what it is wired to ---------- */
  const ear = new Kit();
  ear.beam(4, S.dark, [2.42, 4.6, -0.5], { pins: [0, 3] }).mic([3.55, 4.6, 0.2], { r: 0.66 });
  const mic = rig.add(ear.build(), { from: [9, 0, 0], at: 0.6, out: [1.1, 0.4, 0] });
  rig.anchor('ear', mic, [3.55, 4.6, 0.4]);
  const box = new T.Group(),
    LX = 0,
    LY = 1.12;
  box.add(new Kit().panelScreen([0, 0, 0], 3.3, 1.5).build());
  const lcd = print(2.86, 1.06, null, { slot: S.lcd });
  lcd.position.z = 0.118;
  box.add(lcd);
  rig.add(box, { from: [0, -2, 9], at: 0.62, out: [-1.1, -0.1, 1.1] });
  box.position.set(LX, LY, 1.42);
  box.rotation.x = -0.2;
  rig.anchor('dial', box, [1.0, 0, 0.2]);
  rig.anchor('fusion', box, [-1.3, 0.6, 0]);
  const wires = new Kit();
  wires
    .cable(
      [
        [3.55, 3.86, -0.1],
        [3.5, 2.8, 0.4],
        [2.9, 1.7, 1.2],
        [2.2, 1.2, 1.35],
        [1.7, 1.15, 1.25],
      ],
      { n: 30 },
    )
    .cable(
      [
        [-1.0, 4.2, -0.4],
        [-1.7, 2.6, -0.7],
        [-2.1, 1.7, 0.3],
        [-2.2, 1.2, 1.1],
        [-1.7, 1.15, 1.25],
      ],
      { n: 30 },
    );
  rig.add(wires.build(), { from: [0, 6, 0], at: 0.85, out: [0, 0, 0.8] });

  /* ---------- running ---------- */
  const say = i =>
    lcd.redraw((c, w, h) => {
      c.scale(0.01, 0.01);
      c.textBaseline = 'middle';
      c.font = '900 46px Anybody, sans-serif';
      c.textAlign = 'left';
      c.fillText(MOODS[i].word, 12, h * 32, w * 92);
      c.font = '900 27px Anybody, sans-serif';
      c.textAlign = 'right';
      c.fillText('53%', w * 100 - 10, h * 77);
      const n = 15,
        l = w * 100 - 100;
      for (let k = 0; k < n; k++) {
        const x = 12 + (k * l) / n;
        k < 8 ? c.fillRect(x, h * 65, l / n - 3, 22) : c.fillRect(x, h * 65 + 9, l / n - 3, 4);
      }
    });
  let now = ORDER[0],
    clock = 0,
    turn = 0,
    yaw = 0;
  const x = { corner: 0, open: 0, tilt: 0, lift: 0 },
    v = { corner: 0, open: 0, tilt: 0, lift: 0 };
  rig.mood = now;
  rig.feel = i => {
    now = rig.mood = clamp(Math.round(i), 0, 4);
    turn = ORDER.indexOf(now);
    clock = 0;
    say(now);
  };
  rig.feel(ORDER[0]);
  Object.assign(x, MOODS[now]);
  rig.update = ({ dt, ptr, still }) => {
    if (!still && (clock += dt) > 2.7) rig.feel(ORDER[(turn + 1) % ORDER.length]);
    const m = MOODS[now],
      h = Math.min(dt, 0.03);
    for (const k in v) {
      if (still) {
        x[k] = m[k];
        continue;
      }
      v[k] += ((m[k] - x[k]) * 210 - v[k] * 17) * h; // a servo: quick, with a little overshoot
      x[k] += v[k] * h;
    }
    yaw = still ? 0 : damp(yaw, ptr.x * 0.22, 5, dt);
    for (const o of [face, eyes, mic, ...brows.map(q => q.g), ...cheeks.map(q => q.g), ...lips.map(q => q.g)]) o.rotation.y = yaw;
    for (const { o, s } of brows) {
      o.position.y = EYE[1] + 1.06 + x.lift;
      o.rotation.z = s * x.tilt;
    }
    for (const { o, s } of cheeks) o.rotation.z = s * x.corner; // the left wheel is fitted half a tooth on, so that they mesh
    lips[1].o.position.y = MOUTH[1] - Math.max(0, x.open);
  };
  return rig;
}
