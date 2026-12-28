/* Face-recognition login: a robot that guards a barrier. It looks at you, thinks, and lifts the barrier when it knows the face.
   The post of the barrier is a stack of discs, the sign for a database: that is where the known faces are. */
import * as T from 'three';
import { SLOT as S } from '../ink.js';
import * as P from '../parts.js';
import { Kit, MINI, p, screen } from '../kit.js';
import { Rig, clamp, damp, smooth } from '../rig.js';
export { paint } from './emotion.js';
import { paint } from './emotion.js';

const H = Math.PI / 2,
  GX = 2.0, // the barrier's post
  GZ = 1.15,
  GY = 2.06,
  RX = -0.75; // the robot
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
  rig.add(new Kit().base().build(), { from: [0, -7, 0], at: 0 });

  /* ---------- the guard: two feet, the controller for a body, eyes on a turntable ---------- */
  const feet = new Kit();
  for (const s of [-1, 1])
    feet
      .beam(5, S.dark, [RX + s * 0.75, 0.74, 0.75], { face: 'y', a: H, pins: [0, 4] })
      .beam(3, S.steel, [RX + s * 0.75, 0.98, -0.3], { a: H });
  feet.beam(4, S.a, [RX - 0.75, 0.74, 1.02], { pins: [0, 3], d: 0.4 });
  rig.add(feet.build(), { from: [0, -6, 0], at: 0.12, out: [0, 0.1, 0] });
  const body = new T.Group(),
    br = new Kit().brain({ w: 2.7, h: 2.35, d: 1.1 }),
    e = br.screenAt,
    lcd = screen(e[3], e[4]);
  lcd.position.set(e[0], e[1], e[2]);
  body.add(br.build(), lcd);
  rig.add(body, { from: [0, 8, 0], at: 0.25, out: [0, 0.6, 0] });
  body.position.set(RX, 2.3, 0);
  rig.anchor('body', body, [-1.0, -0.6, 0.55]);
  const turn = rig.add(
    new Kit().gear(40, S.steel, [0, 0, 0], { face: 'y', d: 0.3 }).bush([0, 0.36, 0], { face: 'y', slot: S.dark }).build(),
    { from: [0, 8, 0], at: 0.45, out: [0, 1.15, 0] },
  );
  turn.position.set(RX, 3.68, 0);
  const head = new T.Group();
  head.add(
    new Kit()
      .eyes({ gap: 1.52, r: 0.62 })
      .beam(5, S.dark, [-1, 0.98, -0.1], { face: 'y', pins: [0, 4] })
      .build(),
  );
  const lids = [-1, 1].map(s => {
    const o = new Kit().beam(3, S.a, [-p, 0, 0], { pins: [1], d: 0.3 }).build();
    o.position.set(s * 0.76, 0.88, 0.42);
    head.add(o);
    return o;
  });
  rig.add(head, { from: [0, 9, 0], at: 0.6, out: [0, 1.9, 0.2] });
  head.position.set(RX, 4.78, 0.05);
  rig.anchor('iris', head, [-0.68, 0, 0.5]);

  /* ---------- the post: discs, a motor's hub, and the barrier on it ---------- */
  const post = new Kit();
  for (let i = 0; i < 3; i++)
    post
      .add(P.cyl(0.62, 0.26, 30), i % 2 ? S.white : S.b, { at: [GX, 0.62 + i * 0.32, 0] })
      .add(P.cyl(0.52, 0.06, 26), S.dark, { at: [GX, 0.78 + i * 0.32, 0] });
  post
    .add(P.slab(1.3, 1.3, 1.0, 0.2, { bevel: 0.04, curve: 5 }), S.white, { at: [GX, GY, 0] })
    .add(P.cyl(0.66, 0.1, 30), S.dark, { at: [GX, GY, 0.52], rot: [H, 0, 0] });
  const stack = rig.add(post.build(), { from: [8, 0, 0], at: 0.4, out: [0.8, 0, -0.1] });
  rig.anchor('lock', stack, [GX + 0.55, 0.95, 0.3]);
  const bar = new T.Group(),
    b = new Kit().hub(S.a, [0, 0, -0.6]).axle(1.0, [0, 0, 0]);
  b.beam(11, S.white, [1, 0, 0.36], { a: Math.PI, pins: [2], full: [4, 7, 10] });
  for (const i of [2, 5, 8])
    b.beam(1, S.d, [-i * p, 0, 0.36], { d: 0.5 }).add(P.box(0.5, 0.475, 0.475), S.d, { at: [-i * p, 0, 0.365] });
  b.add(P.cyl(0.36, 0.56, 24), S.dark, { at: [1, 0, 0.36], rot: [H, 0, 0] });
  bar.add(b.build());
  rig.add(bar, { from: [9, 3, 3], at: 0.72, out: [0.9, 0.3, 1.1] });
  bar.position.set(GX, GY, GZ - 0.1);
  const rest = new Kit()
    .beam(4, S.dark, [-2.5, 0.74, GZ + 0.25], { a: H, pins: [0] })
    .beam(3, S.dark, [-2.75, GY - 0.36, GZ + 0.25], { d: 0.3, pins: [1] });
  rig.add(rest.build(), { from: [-6, 0, 3], at: 0.5, out: [-0.7, 0, 0.6] });
  const wires = new Kit().cable(
    [
      [RX + 0.62, 1.16, -0.2],
      [RX + 1.0, 0.72, -0.5],
      [1.0, 0.62, -0.95],
      [1.75, 1.1, -1.0],
      [GX, 1.9, -0.75],
      [GX, 2.3, -0.5],
    ],
    { n: 34 },
  );
  rig.add(wires.build(), { from: [0, 6, -4], at: 0.86, out: [0.3, 0.1, -0.4] });

  /* ---------- running: look 2.2 s, think .9 s, open 2.4 s, close ---------- */
  const T1 = 2.2,
    T2 = 3.1,
    T3 = 5.6,
    ALL = 6.6;
  let t = 0.4,
    yaw = 0,
    pitch = 0,
    up = 0,
    vel = 0,
    word = '';
  const say = w => w !== word && lcd.show(ART[(word = w)]);
  rig.look = () => {
    t = T1 - 0.5;
  };
  rig.update = ({ dt, ptr, still }) => {
    t = still ? T2 + 1 : (t + dt) % ALL;
    const seeks = t < T1,
      open = t > T2 && t < T3;
    say(seeks ? 'look' : t < T2 ? 'think' : open ? 'yes' : 'look');
    /* it scans while it looks, and holds still while it thinks */
    const wantYaw = still ? -0.1 : seeks ? ptr.x * 0.5 + 0.3 * Math.sin(t * 5.2) * smooth(clamp((T1 - t) / 0.8)) : ptr.x * 0.5;
    yaw = still ? wantYaw : damp(yaw, wantYaw, 9, dt);
    pitch = still ? 0 : damp(pitch, ptr.y * 0.2 + (open ? 0.12 * Math.sin((t - T2) * 9) * Math.exp(-(t - T2) * 2) : 0), 9, dt);
    head.rotation.set(pitch, yaw, 0);
    turn.rotation.y = yaw;
    lids.forEach((o, i) => {
      const s = i ? 1 : -1,
        think = t >= T1 && t < T2;
      o.position.y = damp(o.position.y, think ? 0.52 : open ? 1.0 : 0.88, 18, dt);
      o.rotation.z = damp(o.rotation.z, s * (think ? 0.22 : open ? -0.18 : 0), 14, dt);
    });
    /* the barrier: a motor lifts it, its weight brings it down with a small bounce */
    const goal = open ? 1.36 : 0;
    if (still) up = goal;
    else {
      vel += ((goal - up) * 46 - vel * 9) * dt;
      up += vel * dt;
      if (up < 0) {
        up = 0;
        vel *= -0.35;
      }
    }
    bar.rotation.z = -up;
  };
  return rig;
}
