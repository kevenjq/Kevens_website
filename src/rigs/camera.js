/* Face-recognition login: a robot that guards a barrier. It looks at you, thinks, and lifts the barrier when it knows the face.
   A small motor behind the controller turns the big wheel its head stands on. Drums are motors too: one on that wheel pushes a rod behind
   the neck up and down, which makes it nod, and each brow has one of its own. The post of the barrier is a stack of discs, the sign for
   a database: that is where the known faces are. */
import * as T from 'three';
import { SLOT as S } from '../ink.js';
import * as P from '../parts.js';
import { Kit, MINI, p, screen } from '../kit.js';
import { Rig, clamp, damp, smooth } from '../rig.js';
export { paint } from './emotion.js';
import { paint } from './emotion.js';

const H = Math.PI / 2,
  IDLE = 0.95, // the shaft of the site when nobody holds the machine, in radians per second
  GX = 2.0, // the barrier's post; the barrier itself passes in front of the big wheel
  GZ = 1.35,
  GY = 2.06,
  RX = -0.75, // the robot
  WHEEL = 3.68, // the wheel under its head
  NECK = 4.03, // and the ball it nods on
  BROW = [1.26, 1.63, 0.63]; // where a brow turns, seen from the neck
const ART = {
  look: ['##.......##', '#.........#', '...#...#...', '...........', '...#...#...', '....###....', '#.........#', '##.......##'],
  think: ['...........', '...........', '...........', '.##.##.##..', '.##.##.##..', '...........', '...........', '...........'],
  yes: ['..........#', '.........##', '........##.', '.##....##..', '..##..##...', '...####....', '....##.....', '...........'],
};

export default function camera() {
  const rig = new Rig({
    paint,
    views: {
      main: { az: -0.42, el: 0.3, span: [5.7, 5.4], at: [0.05, 1.95, 0] },
      open: { az: -0.42, el: 0.3, span: [7.1, 6.8], at: [0.05, 2.45, 0] },
    },
  });
  rig.root.scale.setScalar(MINI);
  rig.add(new Kit().base().build(), { from: [0, -7, 0], at: 0, stay: true });

  /* ---------- the guard: two feet, the controller for a body, eyes on a turntable ---------- */
  const feet = new Kit();
  for (const s of [-1, 1])
    feet
      .beam(5, S.dark, [RX + s * 0.75, 0.74, p], { face: 'y', a: H, pins: [0, 4] })
      .beam(3, S.steel, [RX + s * 0.75, 1.21, -0.795], { a: H, pins: [1], full: [2] }); // the controller hangs on these
  feet
    .beam(4, S.a, [RX - 0.75, 0.74, 1.02], { pins: [0, 3], d: 0.4 })
    .beam(4, S.dark, [RX - 0.75, 2.21, -1.275], { pins: 'all' });
  rig.add(feet.build(), { from: [0, 8, 0], at: 0.12, out: [0, 0.1, 0], stay: true });
  const body = new T.Group(),
    br = new Kit().brain({ w: 2.7, h: 2.35, d: 1.1 }).add(P.cyl(0.5, 0.05, 16), S.dark, { at: [0, 1.2, 0] }),
    e = br.screenAt,
    lcd = screen(e[3], e[4]);
  lcd.position.set(e[0], e[1], e[2]);
  body.add(br.build(), lcd);
  rig.add(body, { from: [0, 8, 0], at: 0.25, out: [0, 0.6, 0], stay: true });
  body.position.set(RX, 2.3, 0);
  rig.anchor('body', body, [-1.0, -0.6, 0.55]);
  /* the motor behind it stands on its plate, and its small wheel turns the big one */
  const motor = new Kit()
    .add(P.slab(0.9, 0.44, 0.08, 0.1, { curve: 4 }), S.steel, { at: [RX, 2.24, -1.56] })
    .add(P.slab(0.84, 0.84, 0.8, 0.18, { bevel: 0.03, curve: 5 }), S.white, { at: [RX, 2.87, -p * 3], rot: [H, 0, 0] })
    .add(P.slab(0.84, 0.84, 0.18, 0.12, { curve: 4 }), S.steel, { at: [RX, 3.36, -p * 3], rot: [H, 0, 0] });
  rig.add(motor.build(), { from: [0, 0, -9], at: 0.36, out: [0, 0.1, -0.7] });
  const pinion = rig.add(
    new Kit().gear(8, S.a, [0, 0, 0], { face: 'y', d: 0.3 }).axle(0.5, [0, -0.05, 0], { face: 'y' }).build(),
    { from: [0, 8, 0], at: 0.42, out: [0, 0.6, -0.7] },
  );
  pinion.position.set(RX, WHEEL, -p * 3);
  const turn = rig.add(
    new Kit()
      .gear(40, S.steel, [0, 0, 0], { face: 'y', d: 0.3 })
      .add(P.cyl(0.2, 0.27, 20), S.dark, { at: [0, 0.215, 0] })
      .add(P.ball(0.17, 12, 6), S.dark, { at: [0, NECK - WHEEL, 0], noEdges: true })
      .add(P.cyl(0.22, 0.24, 20), S.dark, { at: [0, 0.2, -p] })
      .build(),
    { from: [0, 8, 0], at: 0.45, out: [0, 1.15, 0], stay: true },
  );
  turn.position.set(RX, WHEEL, 0);
  const head = new T.Group();
  head.add(
    new Kit()
      .put([0, 0.75, 0.05], 'z', 0, k =>
        k.eyes({ gap: 1.52, r: 0.62 }).beam(5, S.dark, [-1, 0.98, -0.1], { face: 'y', pins: [0, 4] }),
      )
      .add(P.cyl(0.22, 0.31, 20), S.dark, { at: [-BROW[0], BROW[1], 0.35], rot: [H, 0, 0] })
      .add(P.cyl(0.22, 0.31, 20), S.dark, { at: [BROW[0], BROW[1], 0.35], rot: [H, 0, 0] })
      .axle(0.43, [0, -0.035, -p], { face: 'y' })
      .build(),
  );
  const brows = [-1, 1].map(s => {
    const o = new Kit()
      .beam(3, S.a, [0, 0, 0], { a: s > 0 ? Math.PI : 0, plus: [0], d: 0.24 })
      .axle(0.44, [0, 0, -0.09])
      .build();
    o.position.set(s * BROW[0], BROW[1], BROW[2]);
    head.add(o);
    return o;
  });
  rig.add(head, { from: [0, 9, 0], at: 0.6, out: [0, 1.9, 0.2] });
  head.position.set(RX, NECK, 0);
  rig.anchor('iris', head, [-0.68, 0.75, 0.55]);

  /* ---------- the post: discs, a motor's hub, and the barrier on it ---------- */
  const post = new Kit();
  for (let i = 0; i < 3; i++) post.add(P.cyl(0.62, 0.26, 30), i % 2 ? S.white : S.b, { at: [GX, 0.62 + i * 0.32, 0] });
  for (let i = 0; i < 2; i++) post.add(P.cyl(0.52, 0.06, 26), S.dark, { at: [GX, 0.78 + i * 0.32, 0] });
  post
    .add(P.slab(1.3, 1.32, 1.0, 0.2, { bevel: 0.04, curve: 5 }), S.white, { at: [GX, GY, 0] })
    .add(P.cyl(0.66, 0.08, 30), S.dark, { at: [GX, GY, 0.54], rot: [H, 0, 0] })
    .add(P.cyl(0.3, 0.42, 20), S.dark, { at: [GX, GY, 0.79], rot: [H, 0, 0] });
  const stack = rig.add(post.build(), { from: [8, 0, 0], at: 0.4, out: [0.8, 0, -0.1] });
  rig.anchor('lock', stack, [GX + 0.55, 0.95, 0.3]);
  const bar = new T.Group(),
    b = new Kit().hub(S.a, [0, 0, -0.6]).axle(1.15, [0, 0, 0.03]);
  b.beam(11, S.white, [1, 0, 0.36], { a: Math.PI, plus: [2], full: [0, 4, 7, 10] });
  for (const i of [2, 5, 8])
    b.beam(1, S.d, [-i * p, 0, 0.36], { d: 0.5 }).add(P.box(0.5, 0.48, 0.48), S.d, { at: [-i * p, 0, 0.36] });
  b.add(P.cyl(0.36, 0.56, 24), S.dark, { at: [1, 0, 0.36], rot: [H, 0, 0] });
  bar.add(b.build());
  rig.add(bar, { from: [9, 3, 3], at: 0.72, out: [0.9, 0.3, 1.1] });
  bar.position.set(GX, GY, GZ - 0.1);
  /* what it comes down on: a pin that looks out of a beam behind the upright */
  const rest = new Kit()
    .beam(4, S.dark, [-2.5, 0.74, GZ + 0.25], { a: H, pins: [0, 2] })
    .beam(3, S.dark, [-3, 1.74, GZ - 0.14], { d: 0.3, pins: [1], full: [2] })
    .add(P.cyl(0.08, 0.5, 16), S.steel, { at: [-2, 1.74, GZ + 0.25], rot: [H, 0, 0] });
  rig.add(rest.build(), { from: [-6, 0, 3], at: 0.5, out: [-0.7, 0, 0.6] });
  /* two plugs in the back of the controller, one for each motor */
  const wires = new Kit();
  for (const at of [
    [RX - 0.35, 1.5, -0.75],
    [RX + 0.35, 1.5, -0.75],
    [GX, 2.2, -0.7],
  ])
    wires
      .add(P.slab(0.3, 0.26, 0.4, 0.05, { curve: 4 }), S.black, { at })
      .add(P.box(0.12, 0.05, 0.3), S.dark, { at: [at[0], at[1] + 0.15, at[2]] });
  wires
    .cable(
      [
        [RX + 0.35, 1.5, -0.93],
        [RX + 0.6, 1.36, -1.3],
        [0.55, 1.12, -1.4],
        [1.45, 1.3, -1.3],
        [GX - 0.05, 1.85, -1.15],
        [GX, 2.2, -0.88],
      ],
      { n: 34 },
    )
    .cable(
      [
        [RX - 0.35, 1.5, -0.93],
        [RX - 0.33, 1.42, -1.35],
        [RX - 0.25, 1.75, -1.86],
        [RX - 0.2, 2.5, -1.78],
      ],
      { n: 20 },
    );
  rig.add(wires.build(), { from: [0, 0, -9], at: 0.86, out: [0.1, 0.35, -1.6] });

  /* ---------- running: look 2.2 s, think .9 s, open 2.4 s, close ---------- */
  const T1 = 2.2,
    T2 = 3.1,
    T3 = 5.6,
    ALL = 6.6;
  let t = 0.4,
    busy = 0,
    yaw = 0,
    pitch = 0,
    frown = 0,
    up = 0,
    vel = 0,
    word = '';
  const say = w => w !== word && lcd.show(ART[(word = w)]);
  rig.look = () => {
    t = T1 - 0.5;
    busy = ALL - t;
  };
  rig.update = ({ w = 0, dt, ptr, still }) => {
    /* its time runs with the shaft; whoever taps on it gets an answer even if the motor is off. Taken apart it rests: nothing is connected */
    const whole = clamp(1 - rig.o * 6),
      pace = Math.max(Math.min(2.5, Math.abs(w) / IDLE) * whole, busy > 0 ? 1 : 0),
      go = pace * dt;
    busy = Math.max(0, busy - go);
    t = still ? T2 + 1 : (t + go) % ALL;
    const seeks = t < T1,
      open = t > T2 && t < T3;
    say(seeks ? 'look' : t < T2 ? 'think' : open ? 'yes' : 'look');
    /* it scans while it looks, and holds still while it thinks */
    const quick = Math.max(whole, pace) * dt,
      free = seeks && up < 0.02, // the barrier passes close to its face: until it lies again, the head does not lean that way
      wantYaw = ptr.x * 0.5 + (seeks ? 0.3 * Math.sin(t * 5.2) * smooth(clamp((T1 - t) / 0.8)) : 0),
      wantPitch = ptr.y * 0.14 + (open ? 0.1 * Math.sin((t - T2) * 9) * Math.exp(-(t - T2) * 2) : 0);
    yaw = still ? -0.1 : damp(yaw, free ? wantYaw : Math.max(-0.3, wantYaw), 9, quick);
    pitch = still ? 0 : damp(pitch, free ? wantPitch : Math.min(0.08, wantPitch), 9, quick);
    head.rotation.set(pitch, yaw, 0);
    turn.rotation.y = yaw;
    pinion.rotation.y = P.mesh(H, yaw, 40, 8);
    const want = t >= T1 && t < T2 ? 0.36 : open ? -0.2 : 0;
    frown = still ? want : damp(frown, want, 15, go);
    brows[0].rotation.z = -frown;
    brows[1].rotation.z = frown;
    /* the barrier: a motor lifts it, its weight brings it down with a small bounce */
    const goal = open ? 1.36 : 0;
    if (still) up = goal;
    else
      for (let n = Math.ceil(go / 0.02), i = 0; i < n; i++) {
        const h = go / n;
        vel += ((goal - up) * 46 - vel * 9) * h;
        up += vel * h;
        if (up < 0) {
          up = 0;
          vel *= -0.35;
        }
      }
    bar.rotation.z = -up;
  };
  return rig;
}
