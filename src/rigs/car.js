/* Side to Side: a rolling road, and a car from the kit that slides across it to miss the blocks.
   The shaft turns the road; the car's line is worked out from where the blocks stand, so it always just gets past.
   A visitor may take the wheel. */
import * as T from 'three';
import { SLOT as S } from '../ink.js';
import * as P from '../parts.js';
import { Kit, MINI, Swarm, p } from '../kit.js';
import { Rig, clamp, damp, lerp, smooth } from '../rig.js';
export { paint } from './emotion.js';
import { paint } from './emotion.js';

const H = Math.PI / 2;
const BY = 1.35, // the road: a belt round two axles. The car drives to the left, so the top runs to the right
  RB = 0.5,
  BX = 2.35,
  WIDE = 2.9,
  TOP = BY + RB + 0.1;
const RW = 0.62,
  AX = 1.12,
  SWING = 0.72;
/* blocks on the road: [where along the belt, 0 to 1; which side] */
const BLOCKS = [
  [0.05, 1],
  [0.3, -1],
  [0.55, 1],
  [0.8, -1],
];

export default function car() {
  const rig = new Rig({
    paint,
    views: {
      main: { az: -0.5, el: 0.42, span: [5.9, 5.4], at: [0, 1.45, 0] },
      open: { az: -0.5, el: 0.42, span: [7.3, 6.7], at: [0, 2.0, 0] },
    },
  });
  rig.root.scale.setScalar(MINI);
  rig.add(new Kit().base().build(), { from: [0, -7, 0], at: 0 });

  /* ---------- the road ---------- */
  const legs = new Kit();
  for (const z of [-1, 1]) {
    const q = z * (WIDE / 2 + 0.28);
    legs.beam(11, S.white, [-2.5, BY, q], { pins: [2, 5, 8] });
    for (const x of [-1.5, 1.5]) legs.beam(3, S.dark, [x, 0.5, q - z * p], { a: H, d: 0.44, full: [2] });
  }
  rig.add(legs.build(), { from: [0, -6, 0], at: 0.12, out: [0, 0.1, 0] });
  const L = 30,
    straight = 2 * BX,
    round = Math.PI * RB,
    len = 2 * (straight + round),
    way = u => {
      let s = (((u % 1) + 1) % 1) * len;
      if (s < straight) return [-BX + s, RB, 0];
      s -= straight;
      if (s < round) return [BX + RB * Math.sin(s / RB), RB * Math.cos(s / RB), -s / RB];
      s -= round;
      if (s < straight) return [BX - s, -RB, Math.PI];
      s -= straight;
      return [-BX - RB * Math.sin(s / RB), -RB * Math.cos(s / RB), Math.PI - s / RB];
    },
    chain = new Swarm(L + BLOCKS.length),
    links = new Kit();
  for (let i = 0; i < L; i++) {
    links.add(P.box(len / L - 0.05, 0.14, WIDE), S.black, { id: i });
    if (i % 3 !== 2) links.add(P.box(len / L - 0.06, 0.03, 0.14), S.white, { at: [0, 0.09, 0], id: i });
    for (const s of [-1, 1])
      links.add(P.box(len / L - 0.05, 0.08, 0.16), i % 2 ? S.a : S.white, { at: [0, 0.08, s * (WIDE / 2 - 0.08)], id: i });
  }
  BLOCKS.forEach(([, side], i) => {
    const id = L + i;
    links
      .add(P.cyl(0.3, 0.12, 20), S.dark, { at: [0, 0.14, side * SWING], id })
      .add(P.cyl(0.24, 0.62, 20, 0.07), S.a, { at: [0, 0.5, side * SWING], id })
      .add(P.cyl(0.19, 0.14, 20, 0.15), S.white, { at: [0, 0.46, side * SWING], id });
  });
  const road = rig.add(chain.dress(links.build({ lift: true })), { from: [0, 6, 0], at: 0.26, out: [0, 0.45, 0] });
  road.position.set(0, BY, 0);
  rig.anchor('road', road, [1.7, RB + 0.1, WIDE / 2]);
  const ends = [-1, 1].map(s => {
    const o = rig.add(
      new Kit()
        .gear(16, S.steel, [0, 0, 0], { d: WIDE - 0.3 })
        .axle(WIDE + 1.5)
        .bush([0, 0, WIDE / 2 + 0.66], { half: true, slot: S.dark })
        .build(),
      { from: [s * 8, 0, 0], at: 0.2, out: [s * 0.5, 0.1, 0] },
    );
    o.position.set(s * BX, BY, 0);
    return o;
  });

  /* ---------- the car: nose to the left. Everything hangs on one frame ---------- */
  const frame = new T.Group(),
    chassis = new Kit();
  for (const z of [-0.36, 0.36]) chassis.beam(7, S.dark, [-1.5, 0, z], { pins: [0, 6] });
  chassis
    .beam(4, S.dark, [-1.62, 0, 0.75], { face: 'x', pins: [0, 3], d: 0.3 })
    .panel(3, 2.0, S.white, [-1.25, 0.34, 0], { face: 'y', d: 0.18, pins: false })
    .add(P.slab(0.2, 1.1, 0.24, 0.08), S.a, { at: [-1.95, 0.14, 0], rot: [H, 0, 0] })
    .beam(3, S.a, [-0.62, 0.42, 0.36], { face: 'y', pins: [0], d: 0.3 })
    .beam(3, S.a, [-0.62, 0.42, -0.36], { face: 'y', pins: [0], d: 0.3 })
    .add(P.slab(0.95, 0.8, 0.5, 0.12, { bevel: 0.03, curve: 4 }), S.steel, { at: [0.95, 0.46, 0], rot: [H, 0, 0] })
    .beam(3, S.dark, [1.45, 0.24, 0.5], { a: H, d: 0.24, pins: [0] })
    .beam(3, S.dark, [1.45, 0.24, -0.5], { a: H, d: 0.24, pins: [0] })
    .beam(5, S.a, [1.5, 1.36, 1], { face: 'y', a: H, d: 0.24, pins: [1, 3] })
    .beam(3, S.steel, [0.4, 0.46, 0], { a: 1.2, d: 0.7 });
  for (const s of [-1, 1]) chassis.add(P.cyl(0.13, 0.1, 16), S.b, { at: [-1.99, 0.16, s * 0.34], rot: [0, 0, H] });
  chassis.ball(S.d, [0.0, 0.98, 0], 0.38).add(P.slab(0.34, 0.2, 0.44, 0.08), S.black, { at: [-0.27, 1.02, 0] });
  rig.add(frame, { from: [0, 8, 0], at: 0.6, out: [0, 1.6, 0] });
  frame.add(chassis.build());
  const engine = new Kit().gear(16, S.white, [0, 0, 0], { d: 0.3 }).axle(1.1).build();
  engine.position.set(0.95, 0.86, 0);
  frame.add(engine);
  rig.anchor('car', frame, [-0.3, 1.1, 0.2]);
  const w0 = new Kit().wheel([0, 0, 0], { r: RW, w: 0.52 }).build(),
    wheels = [-1, 1].flatMap((x, i) =>
      [-1, 1].map((z, j) => {
        const g = new T.Group(),
          o = i || j ? w0.clone() : w0;
        g.add(o);
        g.position.set(x * AX, 0, z * 0.92);
        frame.add(g);
        return { g, o, front: x < 0 };
      }),
    );

  /* ---------- the arm that holds the car: a rail across the back, a slide, a towing beam ---------- */
  const rail = new Kit(),
    QX = 3.05;
  for (const z of [-1, 1]) rail.beam(6, S.dark, [2.5, 0.75, z * 1.5 - z * p * 0.0], { a: H, pins: [0, 5] });
  rail.axle(3.6, [2.5, 3.25, 0], { slot: S.steel }).beam(7, S.white, [2.5, 3.74, 1.5], { face: 'y', a: H, pins: [0, 6] });
  const gantry = rig.add(rail.build(), { from: [8, 0, 0], at: 0.36, out: [0.9, 0.1, 0] });
  const tow = rig.add(
    new Kit()
      .bush([2.5, 3.25, 0.26])
      .bush([2.5, 3.25, -0.26])
      .beam(3, S.a, [2.5, 3.25, 0], { a: Math.PI + 0.62, pins: [2] })
      .build(),
    { from: [8, 3, 0], at: 0.5, out: [0.8, 0.8, 0] },
  );
  rig.anchor('arm', tow, [2.4, 3.4, 0.2]);
  void gantry;
  void QX;

  /* ---------- running ---------- */
  let run = 0,
    before = null,
    z = 0,
    lean = 0,
    own = 1,
    steer = null,
    was = 0,
    hop = 0;
  const fall = BLOCKS.map(() => 0),
    flat = BLOCKS.map(() => false);
  rig.hits = 0;
  rig.steer = v => {
    steer = v == null ? null : clamp(v, -1, 1);
  };
  /* the line past the blocks: away from the one that comes next, changing over halfway between two */
  const line = at => {
    const n = BLOCKS.length,
      u = (((at * n - BLOCKS[0][0] * n) % n) + n) % n,
      i = Math.floor(u),
      f = u - i,
      a = -BLOCKS[i % n][1],
      b = -BLOCKS[(i + 1) % n][1];
    return lerp(a, b, smooth(clamp((f - 0.3) / 0.4))) * SWING;
  };
  rig.update = ({ th, dt, still }) => {
    run += before === null ? 0 : (th - before) * RB * 1.7;
    before = th;
    const u = run / len;
    for (let i = 0; i < L; i++) {
      const [x, y, a] = way(i / L + u);
      chain.move[i].set(x, y, 0, a);
    }
    for (const o of ends) o.rotation.z = -run / RB;
    /* the car stands at x = 0: that is a quarter of the straight in from the left end */
    const here = straight / 2 / len - u,
      k = -1; // blocks come from the left
    own = steer === null ? Math.min(1, own + dt * 1.2) : 0;
    const goal = steer === null ? line(here) : steer * -k * SWING * 1.15;
    z = still ? goal : damp(z, goal, steer === null ? 4 + own * 8 : 9, dt);
    lean = still ? 0 : damp(lean, clamp(((z - was) / Math.max(dt, 0.001)) * 0.24, -0.38, 0.38), 10, dt);
    was = z;
    let over = 0;
    BLOCKS.forEach(([a, side], i) => {
      const [x, y, r] = way(a + u),
        top = y > RB - 0.01,
        near = top && Math.abs(x) < 1.6 && Math.abs(side * SWING - z) < 0.62;
      if (near && !flat[i]) {
        flat[i] = true;
        rig.hits++;
      }
      if (y < 0) flat[i] = false;
      if (near) over = 1;
      fall[i] = damp(fall[i], flat[i] ? 1 : 0, flat[i] ? 26 : 8, dt);
      chain.move[L + i].set(x + fall[i] * 0.3, y - fall[i] * 0.25, 0, r - fall[i] * 1.35);
    });
    hop = damp(hop, over * 0.14, 16, dt);
    frame.position.set(0, TOP + RW - 0.02 + hop, z);
    frame.rotation.set(0, -lean * 0.9, 0);
    engine.rotation.z = th * 3;
    for (const { g, o, front } of wheels) {
      if (front) g.rotation.y = -lean * 1.1;
      o.rotation.z = run / RW;
    }
    tow.position.z = z;
  };
  return rig;
}
