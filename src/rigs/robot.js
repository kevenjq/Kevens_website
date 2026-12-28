/* Second gear, experience: a robot from the kit, put together in five steps.
     1 two motors for legs   2 the controller   3 shoulders and neck   4 arms and hands   5 head and eyes
   What moves what:
     The shaft of the site turns the two leg motors. A pin in each hub carries the body round in a small circle: it sways from foot to foot.
     Behind each leg a second crank of the same size runs along, coupled by the white angle beam. That keeps the body upright.
     A motor in each shoulder turns the arm, a small one behind the elbow turns the forearm, and one on the wrist turns a worm
     that opens the two wheels with the claws.
     A motor on the spine turns the wheel under the head. The bar on that wheel is the motor that nods,
     and the one in the back of the head turns the ears and flaps the lids.
   The ground is y = 0, the robot looks towards +z. */
import * as T from 'three';
import { SLOT as S } from '../ink.js';
import * as P from '../parts.js';
import { Kit, Swarm, p, screen } from '../kit.js';
import { Rig, back, clamp, damp, smooth } from '../rig.js';

const H = Math.PI / 2,
  STEPS = 5,
  TIME = 0.62, // seconds a part is in the air
  EARLY = 0.2, // a part that has to wait anyway sets out this share of that time earlier, from further away: a high window sees more of its way
  SPAN = 0.62, // seconds from the first part of a step to the last
  NEAR = 0.0572, // this much of its way is left when it stops before its place, to be pressed in
  HIP = 3.35,
  LEG = 1.5,
  HOP = 0.34, // the hole of the hub that carries the body
  REAR = -3 * p; // the second crank stands this far behind the first
const SHOULDER = [2.75, 7.42, -0.75], // so low that the plug on the motor stays clear of the wheel under the head
  UPPER = 4 * p,
  NECK = [0, 8.85, -0.05], // the bar that nods, right above the axle that turns the head
  FACE = 1.03, // from there up to the middle of the eyes
  SHUT = 0.82; // how far the lids swing down
export const paint = { ground: '#ffabc6' };

const TEXT = {
  off: [
    '...............',
    '...............',
    '...............',
    '...............',
    '...............',
    '...............',
    '...............',
  ],
  cursor: [
    '...............',
    '.#.............',
    '..#............',
    '...#...........',
    '..#............',
    '.#...####......',
    '...............',
  ],
  bar: [
    '...............',
    '###############',
    '#.............#',
    '#.#########...#',
    '#.............#',
    '###############',
    '...............',
  ],
  hands: [
    '....#.#.#......',
    '....#.#.#.#....',
    '....#.#.#.#....',
    '..#.#######....',
    '..#########....',
    '...#######.....',
    '....#####......',
  ],
  hola: [
    '#...#..###..#......###.',
    '#...#.#...#.#.....#...#',
    '#####.#...#.#.....#####',
    '#...#.#...#.#.....#...#',
    '#...#..###..#####.#...#',
  ],
  heart: ['..##.##..', '.#######.', '.#######.', '..#####..', '...###...', '....#....'],
};

const both = make => [-1, 1].map(make),
  V = (...q) => new T.Vector3(...q);

/* a small motor: a box that lies along x, with a dark end and slots for air on the side that looks along z */
const small = (k, w, h, d, at, face, a, slots = [-1, 0, 1]) =>
  k.put(at, face, a, q => {
    q.add(P.slab(w * 0.7, h, d, 0.1, { curve: 3 }), S.steel, { at: [w * 0.15, 0, 0] }).add(
      P.slab(w * 0.3 - 0.01, h * 0.9, d * 0.9, 0.08, { curve: 3 }),
      S.dark,
      { at: [-w * 0.35 - 0.005, 0, 0] },
    );
    for (const i of slots) q.add(P.box(0.05, h * 0.5, 0.03), S.black, { at: [w * 0.15 + i * Math.min(0.14, w * 0.2), 0, d / 2] });
  });

/* ---------- a cable that really bends: short links between two sockets, always equally long ----------
   The links only turn about the z axis of their group, so that axis stands across the plane in which the cable moves.
   Along it every link keeps the height it has at rest, or the chain would get steps */
const LINKS = 22,
  FINE = 44; // points at which a curve is measured
class Cable {
  /* ends: where it leaves the first socket and in which direction, and the same for the second; plug: its size and place at the first end */
  constructor(len, rot, ends, plug) {
    this.len = len;
    this.swarm = new Swarm(LINKS + 1);
    this.turn = new T.Quaternion().setFromEuler(new T.Euler(...rot));
    this.unturn = this.turn.clone().invert();
    this.v = ends.map(q => q.clone());
    this.pt = new Float32Array((FINE + 1) * 4); // x, y, z and the way so far
    this.hang(...ends);
    const k = new Kit(),
      z = this.level;
    for (let i = 0; i < LINKS; i++)
      k.add(new T.CylinderGeometry(0.062, 0.062, len / LINKS + 0.04, 6, 1, true), S.black, {
        id: i,
        rot: [0, -Math.asin(((z[i + 1] - z[i]) * LINKS) / len), -H],
        noEdges: true,
      });
    k.add(P.slab(...plug[0], 0.05, { curve: 2 }), S.black, { at: plug[1], id: LINKS });
    this.o = this.swarm.dress(k.build({ lift: true }));
    this.o.quaternion.copy(this.turn);
  }
  #walk(h) {
    const q = this.pt,
      A = this.v[0],
      a = this.v[1],
      B = this.v[2],
      b = this.v[3];
    let way = 0;
    for (let i = 0; i <= FINE; i++) {
      const t = i / FINE,
        u = 1 - t,
        c0 = u * u * u + 3 * u * u * t,
        c1 = 3 * u * u * t * h,
        c2 = 3 * u * t * t * h,
        c3 = 3 * u * t * t + t * t * t,
        j = i * 4;
      q[j] = c0 * A.x + c1 * a.x + c2 * b.x + c3 * B.x;
      q[j + 1] = c0 * A.y + c1 * a.y + c2 * b.y + c3 * B.y;
      q[j + 2] = c0 * A.z + c1 * a.z + c2 * b.z + c3 * B.z;
      if (i) way += Math.hypot(q[j] - q[j - 4], q[j + 1] - q[j - 3], q[j + 2] - q[j - 2]);
      q[j + 3] = way;
    }
    return way;
  }
  hang(A, a, B, b) {
    const { v, pt, len, level } = this,
      rest = level || (this.level = []);
    v[0].copy(A).applyQuaternion(this.unturn);
    v[1].copy(a).normalize().applyQuaternion(this.unturn);
    v[2].copy(B).applyQuaternion(this.unturn);
    v[3].copy(b).normalize().applyQuaternion(this.unturn);
    /* the further the curve swings out at its ends, the longer it gets */
    let lo = 0,
      hi = len;
    for (let i = 0; i < 12; i++) {
      const h = (lo + hi) / 2;
      if (this.#walk(h) < len) lo = h;
      else hi = h;
    }
    const all = pt[FINE * 4 + 3];
    let x = pt[0],
      y = pt[1],
      z = pt[2],
      j = 0;
    if (!level) rest[0] = z;
    for (let i = 0; i < LINKS; i++) {
      const s = ((i + 1) / LINKS) * all;
      while (j < FINE - 1 && pt[j * 4 + 7] < s) j++;
      const f = (s - pt[j * 4 + 3]) / (pt[j * 4 + 7] - pt[j * 4 + 3]),
        X = pt[j * 4] + (pt[j * 4 + 4] - pt[j * 4]) * f,
        Y = pt[j * 4 + 1] + (pt[j * 4 + 5] - pt[j * 4 + 1]) * f,
        t = (i + 1) / LINKS;
      if (!level) rest[i + 1] = pt[j * 4 + 2] + (pt[j * 4 + 6] - pt[j * 4 + 2]) * f;
      const Z = rest[i + 1] + (v[0].z - rest[0]) * (1 - t) + (level ? (v[2].z - rest[LINKS]) * t : 0);
      this.swarm.move[i].set((x + X) / 2, (y + Y) / 2, (z + Z) / 2, Math.atan2(Y - y, X - x));
      x = X;
      y = Y;
      z = Z;
    }
    this.swarm.move[LINKS].set(v[0].x, v[0].y, v[0].z, 0);
  }
}

export default function robot() {
  const rig = new Rig({
    paint,
    views: {
      main: { az: -0.44, el: 0.17, span: [12.2, 13.2], at: [0.1, 6.2, 0] },
      s1: { az: -0.62, el: 0.24, span: [9.6, 8], at: [0.9, 1.7, 0] },
      s2: { az: -0.36, el: 0.2, span: [10.4, 10.4], at: [0.6, 3.4, 0] },
      s3: { az: -0.3, el: 0.18, span: [11.2, 11.2], at: [0.5, 4.3, 0] },
      s4: { az: -0.4, el: 0.17, span: [12.4, 12], at: [0.3, 4.7, 0] },
    },
  });

  /* every part belongs to a step, and to the legs, which stand still, or to the body, which sways.
     from: where it comes from, outside the window. Not straight from the front or the back: there it would hardly move, and pop up;
     push: the last bit, along its pins or its axle; after: what it sits on */
  const parts = [];
  const put = (o, step, { from = [0, 6, 0], at = 0, pos = [0, 0, 0], body = step > 1, push, after } = {}) => {
    const g = new T.Group(),
      part = {
        g,
        from: [...from],
        side: Math.abs(from[0]) > Math.abs(from[1]) ? from[0] : 0, // it comes from the left or the right
        step,
        at,
        body,
        push: push || from.map(v => v * NEAR),
        after: after?.userData.part,
        q: -EARLY,
        on: false,
        f: 1,
      };
    g.add(o);
    rig.root.add(g);
    o.position.set(...pos);
    o.userData.part = part;
    parts.push(part);
    return o;
  };

  /* ---------- 1: feet, and motors for legs ---------- */
  const hubs = both(s => {
    const x = s * LEG,
      f = new Kit();
    for (const i of [-1, 0, 1])
      f.beam(7, i ? S.dark : S.steel, [x + i * p, 0.25, 1.75], { face: 'y', a: H, full: i ? [0, 2, 5, 6] : [0, 2, 3, 4, 5, 6] });
    f.beam(3, S.a, [x - p, 0.75, 1.75], { face: 'y', pins: 'all' }).beam(3, S.white, [x - p, 0.75, -1.25], {
      face: 'y',
      pins: 'all',
    });
    /* the motor stands on a plate between two beams, the lower one leaves room for its plug */
    f.beam(3, S.dark, [x - p, 0.695, 0.75], { face: 'y', d: 0.36, full: [1] })
      .beam(3, S.dark, [x - p, 0.75, -0.75], { face: 'y' })
      .add(P.slab(0.9, 1, 0.17, 0.05, { curve: 2 }), S.steel, { at: [x, 0.573, 0], rot: [H, 0, 0] });
    /* the post for the second crank: it stands on the heel, and its highest hole is level with the hub */
    f.bent(
      [
        [4.26, 0],
        [0, 0],
        [0, 1],
      ],
      S.dark,
      [s * 1.62, HIP - 4.26 * p, REAR],
      { face: 'x', a: H },
    );
    put(f.build(), 1, { from: [s * 3, -8, 4.5], push: [s * 0.11, -0.29, 0.17], at: 0 });
    const way = { from: [0, 13, 0], push: [0, 0.46, 0], at: 0.3, pos: [x, HIP, 0] };
    put(new Kit().motor([0, 0, 0], { face: 'x', a: H, tail: false }).build(), 1, way);
    return put(new Kit().hub(S.a, [0, 0, 0], { face: '-x' }).hub(S.a, [0, 0, 0], { face: 'x' }).build(), 1, way);
  });

  /* ---------- 2: hips, and the controller ---------- */
  const cranks = both(s => {
    const h = new Kit();
    /* one pin sits in the hub of the motor, the other in the crank behind it */
    h.bent(
      [
        [5, 0],
        [0, 0],
        [0, -3],
      ],
      S.white,
      [s * 2.3, HIP, 0],
      { face: 'x', a: H, pins: [0, 2, 5, 8] },
    );
    h.beam(6, S.steel, [s * 1.77, HIP + 3 * p, 0], { face: 'x', a: H, full: [0, 1, 2] });
    h.beam(3, S.dark, [s * 1.75, HIP + 3 * p, p], { face: 'x', a: H, d: 0.5, pins: [0, 2] });
    const way = { from: [s * 16, 0, 0], push: [s * 0.46, 0, 0], at: 0 };
    put(h.build(), 2, way);
    return put(
      new Kit()
        .hub(S.a, [0, 0, 0], { face: s < 0 ? '-x' : 'x' })
        .axle(0.7, [s * 0.21, 0, 0], { face: 'x' })
        .build(),
      2,
      { ...way, pos: [s * LEG, HIP, REAR], body: false },
    );
  });
  /* one beam holds the hips together, the controller stands on the other */
  const belt = put(
    new Kit()
      .beam(8, S.dark, [-3.5 * p, HIP + 3 * p, -0.47], { pins: [0, 7] })
      .beam(6, S.dark, [-2.5 * p, 4.74, 0], { face: 'y', d: 0.25, full: [0, 1, 2, 3, 4, 5] })
      .build(),
    2,
    { from: [0, 11, -5], push: [0, 0, -0.52], at: 0.2 },
  );
  const chest = new T.Group(),
    br = new Kit().brain(),
    e = br.screenAt,
    lcd = screen(e[3], e[4], TEXT.off);
  lcd.position.set(e[0], e[1], e[2]);
  chest.add(br.build(), lcd);
  put(chest, 2, { from: [0, 11, 5], push: [0, 0, 0.57], at: 0.45, pos: [0, 6.32, 0.45] });
  /* from the controller to the motors in the legs. One end sways, the other stands still */
  const wires = both(s => {
    const cable = new Cable(
      4.44,
      [0, H, 0],
      [V(s * 0.62, 4.66, 0.37), V(s * 0.1, -1, 1), V(s * LEG, 1.03, 0.8), V(s * 0.39, 1.18, 1)],
      [
        [0.26, 0.4, 0.3],
        [0, 0.2, 0],
      ],
    );
    put(cable.o, 2, { from: [0, 0, 0], at: 1, body: false, after: chest });
    return { s, cable, part: cable.o.userData.part };
  });

  /* ---------- 3: shoulders and neck ---------- */
  const behind = { from: [0, 11, -5], push: [0, 0, -0.52], at: 0, after: belt };
  const caps = both(s => {
    const pos = [s * SHOULDER[0], SHOULDER[1], SHOULDER[2]],
      way = { from: [s * 21, 0, 0], push: [s * 0.57, 0, 0], at: 0.1, pos };
    put(new Kit().motor([0, 0, 0], { a: s < 0 ? Math.PI : 0, tail: false }).build(), 3, way);
    return put(
      new Kit()
        .hub()
        .add(P.cyl(0.57, 0.1, 28), S.a, { at: [0, 0, -0.45], rot: [H, 0, 0] })
        .axle(0.04, [0, 0, -0.51])
        .build(),
      3,
      way,
    );
  });
  const spine = new Kit()
    .beam(8, S.white, [0, HIP + 2 * p, -1.97], { a: H, pins: [1, 5, 7] })
    .beam(7, S.steel, [-3 * p, HIP + 7 * p, -1.47], { pins: [0], full: [3, 6] })
    /* the motor on the right has its cover on the other side: the pin is longer there, and a ring fills the gap */
    .pin([3 * p, HIP + 7 * p, -1.41], { d: 0.59 })
    .add(P.cyl(0.21, 0.09, 18), S.dark, { at: [3 * p, HIP + 7 * p, -1.182], rot: [H, 0, 0] })
    .add(P.cyl(0.2, 1.03, 16), S.steel, { at: [0, HIP + 3 * p, -1.22], rot: [H, 0, 0] });
  small(spine, 1, 0.86, 0.5, [0, 7.6, -1.48], '-z', H, []); // the spine would cover its slots
  put(spine.build(), 3, behind);
  const sill = put(new Kit().beam(5, S.dark, [-2 * p, 8.02, NECK[2]], { face: 'y', full: [1, 3] }).build(), 3, {
    from: [0, 9, 0],
    at: 0.45,
  });
  /* the wheel under the head, and the small one that turns it */
  const collar = put(
      new Kit().gear(40, S.steel, [0, 0, 0], { face: 'y', d: 0.34 }).axle(1.28, [0, 0.01, 0], { face: 'y' }).build(),
      3,
      { from: [0, 9, 0], at: 0.8, pos: [0, 8.43, NECK[2]], after: sill },
    ),
    pinion = put(
      new Kit().gear(8, S.white, [0, 0, 0], { face: 'y', d: 0.3 }).axle(0.52, [0, -0.08, 0], { face: 'y' }).build(),
      3,
      { ...behind, pos: [0, 8.43, NECK[2] - 3 * p] },
    );

  /* ---------- 4: arms and hands. Built pointing to the right, then turned ---------- */
  const arms = both(s => {
    const up = new Kit();
    for (const z of [0, 1]) up.beam(5, S.white, [0, 0, z], { plus: [0], pins: z ? [2, 4] : [2] });
    up.axle(1.7, [0, 0, 0.45])
      .bush([0, 0, p], {})
      .bush([1, 0, p], { slot: S.dark })
      .bush([0, 0, 1.36], { half: true, slot: S.dark });
    small(up, 1.3, 0.54, 0.46, [1.69, 0, -0.47], '-z', Math.PI); // turns the elbow
    const low = new Kit();
    low
      .beam(6, S.steel, [0, 0, p], { plus: [0], pins: [3, 4] })
      .axle(0.98, [0, 0, 0.26])
      .beam(5, S.dark, [2, -2 * p, 1], { a: H, pins: [2], full: [0, 1, 3, 4] })
      .beam(2, S.dark, [1, 0, 1], { pins: [1], full: [0] })
      .beam(2, S.dark, [1, -0.25, 1.5], { a: H, d: 0.3 });
    small(low, 0.48, 0.56, 1.04, [0.52, 0, 1.27], 'z', 0); // turns the worm
    /* the wheels stand on both sides of the worm: where one has a tooth the other needs a gap */
    const worm = new Kit()
        .worm(S.black, [0, 0, 0], { face: 'x', l: 0.98 })
        .axle(1.31, [-0.105, 0, 0], { face: 'x', slot: S.steel }),
      claws = [1, -1].map(q => {
        const c = new Kit().gear(16, S.white, [0, 0, 0], { d: 0.3, a: q > 0 ? 0 : Math.PI / 16 });
        c.claw(S.a, [0, 0, 0.3], { s: 1.05, d: 0.3, ...(q > 0 ? { face: '-z', a: Math.PI } : {}) })
          .axle(1.41, [0, 0, -0.325])
          .bush([0, 0, -0.905], { half: true });
        return c.build();
      });
    const A = new T.Group(),
      B = new T.Group(),
      W = worm.build();
    B.add(low.build(), W, ...claws);
    W.position.set(2, 0, 1.55);
    claws[0].position.set(2, 0.75, 1.55);
    claws[1].position.set(2, -0.75, 1.55);
    B.position.x = UPPER;
    A.add(up.build(), B);
    put(A, 4, {
      from: [s * 24, 2.7, 5.3],
      push: [0, 0, 0.5],
      at: s < 0 ? 0 : 0.5,
      pos: [s * SHOULDER[0], SHOULDER[1], SHOULDER[2] + 0.8],
      after: caps[s < 0 ? 0 : 1],
    });
    return { A, B, W, claws, s, part: A.userData.part, a: [0, 0], b: [0, 0], c: 0, free: 0 };
  });

  /* ---------- 5: head ---------- */
  const neck = new T.Group(), // turns
    head = new T.Group(), // and nods
    face = new T.Group(),
    bar = new Kit().beam(5, S.dark, [-2 * p, 0, 0], { face: 'y', plus: [2], full: [1, 3] });
  for (const s of [-1, 1]) bar.add(P.cyl(0.2, 0.07, 20), S.steel, { at: [s * 1.268, 0, 0], rot: [0, 0, H] });
  for (const i of [-1, 0, 1]) bar.add(P.box(0.5, 0.05, 0.03), S.black, { at: [0.55, i * 0.12, -0.235] });
  neck.add(bar.build(), head);
  face.position.y = FACE;
  head.add(face);
  const hk = new Kit();
  hk.eyes({ gap: 1.44, r: 0.62 }).beam(5, S.dark, [-1, 0.98, -0.2], { face: 'y', pins: [1, 3] });
  /* two brackets carry the head on the ends of the bar */
  for (const s of [-1, 1])
    hk.bent(
      [
        [0, 0],
        [0, -1.34],
        [2.2, -1.34],
      ],
      S.white,
      [s * 1.375, -FACE, 0],
      { face: 'x', a: H, d: 0.14, pins: [0, 3], full: [1, 2] },
    );
  for (const i of [-1, 0, 1]) hk.add(P.box(0.9, 0.07, 0.03), S.black, { at: [-0.55, i * 0.2 + 0.1, -0.7] });
  hk.add(P.slab(0.34, 0.3, 0.16, 0.05, { curve: 2 }), S.black, { at: [0.88, -0.4, -0.76] });
  face.add(hk.build());
  /* both ears sit on one axle, so they turn the same way */
  const ears = new Kit();
  for (const s of [-1, 1])
    ears.gear(16, S.white, [s * 1.82, 0, 0], { face: 'x', d: 0.34 }).axle(0.7, [s * 1.65, 0, 0], { face: 'x' });
  /* the lids hang on two arms that swing about the axle of the ears. So they pass in front of the eyes and touch nothing.
     Behind the outer hole of each lid sits a very small motor that tilts it */
  const visor = new T.Group(),
    frame = new Kit(),
    rim = [0.95, 0.5];
  for (const s of [-1, 1])
    frame
      .put([s * 1.55, 0, 0], 'x', Math.PI - Math.atan2(...rim), k =>
        k.add(P.slab(Math.hypot(...rim) + 0.3, 0.3, 0.13, 0.14, { curve: 4 }), S.white, { at: [Math.hypot(...rim) / 2, 0, 0] }),
      )
      .add(P.slab(0.46, 0.4, 0.13, 0.08, { curve: 3 }), S.dark, { at: [s * 1.25, 0.97, 0.47] })
      .add(P.cyl(0.13, 0.26, 14), S.black, { at: [s * 1.24, 0.97, 0.28], rot: [H, 0, 0] });
  const ear = ears.build();
  visor.position.z = ear.position.z = -0.1;
  visor.add(frame.build());
  const lids = both(s => {
      const g = new Kit().beam(3, S.a, [s > 0 ? -2 * p : 0, 0, 0], { pins: [s > 0 ? 2 : 0], d: 0.3 }).build();
      g.position.set(s * 1.24, 0.97, 0.7);
      g.rotation.z = s * 0.1;
      visor.add(g);
      return g;
    }),
    aerial = new Kit().axle(1.24, [0, 0.4, 0], { face: 'y' }).ball(S.b, [0, 1.14, 0], 0.22).build();
  aerial.position.set(0, 0.98, -0.2);
  face.add(ear, visor, aerial);
  put(neck, 5, { from: [0, 9, 0], at: 0, pos: NECK, after: collar });
  /* from the controller round the wheel to the back of the head, long enough for every turn of it */
  const plug = V(0.77, 8, 0.36), // where it leaves the plug
    plugWay = V(1, 0, 0.8),
    A = V(),
    a = V(),
    B = V(),
    b = V();
  const last = new Cable(
    4.5,
    [-H, 0, 0],
    [plug, plugWay, V(1, 9.48, -0.74), V(0.97, 0.1, -0.86)],
    [
      [0.3, 0.26, 0.34],
      [-0.15, 0.04, -0.06],
    ],
  );
  put(last.o, 5, { from: [0, 0, 0], at: 0.8, body: false, after: neck });
  rig.anchor('screen', chest, [0, 0.6, 0.6]);

  /* ---------- steps ---------- */
  let goal = STEPS,
    born = parts.map(() => 0),
    clock = 0,
    all = 1,
    word = '';
  const say = w => w !== word && lcd.show(TEXT[(word = w)]);
  rig.step = (n, now) => {
    const from = goal;
    goal = clamp(Math.round(n), 1, STEPS);
    parts.forEach((q, i) => {
      if (now) {
        q.on = q.step <= goal;
        q.q = q.on ? 1 : -EARLY;
      }
      const wait = q.step > from ? q.step - from - 1 : 0;
      /* what came last leaves first, or the wheel of the neck would fly through the head */
      born[i] =
        clock +
        (now ? 0 : q.step <= goal ? wait * 0.42 + q.at * SPAN : goal < from ? (from - q.step) * 0.16 + (1 - q.at) * 0.25 : 0);
    });
  };
  rig.assemble = k => {
    rig.k = all = k;
  };
  rig.open = () => {};
  let wave = 9,
    blink = 9, // seconds since the lids began to fall
    turned = 0, // how far the shaft has turned in all
    next = 2.4;
  rig.wave = () => {
    wave = 0;
  };
  rig.blink = () => {
    if (blink > 0.3) blink = 0;
  };
  const REST = [
      { a: Math.PI + 1.05, b: 0.72, c: 0.18 }, // his right hand hangs beside the hip
      { a: -1.05, b: -0.42, c: 0.18 },
    ],
    look = { x: 0, y: 0 };
  /* a motor picks up speed and slows down again. q: angle and speed */
  const glide = (q, to, k, dt) => {
    const d = q[0] - to,
      v = (q[1] + k * d) * dt,
      f = Math.exp(-k * dt);
    q[0] = to + (d + v) * f;
    q[1] = (q[1] - k * v) * f;
  };
  arms.forEach((m, i) => {
    m.a[0] = REST[i].a;
    m.b[0] = REST[i].b;
    m.c = REST[i].c;
  });
  rig.step(STEPS, true);

  rig.update = ({ th, w, dt, ptr, still, reach = 12 }) => {
    clock += dt;
    wave += dt;
    blink += dt;
    turned += Math.abs(w) * dt;
    /* parts come and go */
    const sway = still ? H : th,
      dy = HOP * Math.sin(sway),
      dz = HOP * Math.cos(sway);
    parts.forEach((q, i) => {
      const comes = q.step <= goal,
        away = q.q <= -EARLY,
        due = (clock - born[i]) / TIME;
      if (due > (comes && away ? -EARLY : 0) || still) q.on = comes;
      /* a way from the side begins right outside the window, however wide that is. 1.2: in its first picture a part has a sixth of it behind it */
      if (away && q.side) q.from[0] = Math.sign(q.side) * Math.max(Math.abs(q.side), 1.2 * (reach - 1.3));
      if (still) q.q = q.on ? 1 : -EARLY;
      else if (!away) q.q = clamp(q.q + ((q.on ? 1 : -1.6) * dt) / TIME, -EARLY);
      else if (q.on) q.q = due;
      const here = all >= 1 ? 1 : clamp((all - ((q.step - 1 + q.at) / STEPS) * 0.55) / 0.45),
        k = Math.min(q.q, here),
        way = 1 - back(k);
      /* f: how much of its way is left. Never less than nothing, or it would go through what is there, and never less than for the part it sits on */
      const f = (q.f = Math.max(k < 0.63 ? Math.max(NEAR, way) : -way, q.after?.f || 0)),
        far = Math.max(0, f - NEAR),
        close = Math.min(1, f / NEAR);
      q.g.visible = q.q > -EARLY && here > 0;
      q.g.position.set(
        q.from[0] * far + q.push[0] * close,
        q.from[1] * far + q.push[1] * close + (q.body ? dy : 0),
        q.from[2] * far + q.push[2] * close + (q.body ? dz : 0),
      );
    });
    for (const h of hubs) h.rotation.x = -sway; // the pin of the hip stays in the hole of the hub
    for (const h of cranks) h.rotation.x = -sway;
    for (const { s, cable, part } of wires) {
      const f = part.f,
        high = 15.5 * Math.max(0, f - 0.24), // it comes down in front of him before it goes in
        wide = Math.min(1, 8 * f); // in the air it opens up, a cable has no sharp bends
      if (part.g.visible)
        cable.hang(
          A.set(s * 0.62, 4.66 + dy - Math.min(0.5, 3.6 * f) + high, 0.37 + dz + 7 * Math.max(0, f - NEAR)), // its plug goes in from below
          a.set(s * 0.1, 0.8 * wide - 1, 1),
          B.set(s * LEG, 1.03 + f + high, 0.8 + 7 * f), // the other end from the front
          b.set(s * 0.39, 1.18 - wide, 1),
        );
    }
    /* arms: rest, or a wave with the arm on the right of the picture */
    const hi = wave < 3.4 && goal === STEPS && !still,
      beat = Math.sin(wave * 9);
    arms.forEach((m, i) => {
      const r = REST[i],
        up = hi && i === 1,
        s = still ? 0 : 1,
        to = up ? 0.36 : r.a + s * (i ? 1 : -1) * 0.1 * Math.sin(th + i),
        bend = up ? 1.0 + 0.7 * beat : r.b + s * 0.14 * Math.sin(th * 1.0 + 1.3 + i * 2),
        c = up ? 0.42 : r.c + s * 0.16 * Math.max(0, Math.sin(th * 2 + i * 2.2));
      if (still) {
        m.a[0] = to;
        m.b[0] = bend;
      } else {
        glide(m.a, to, 7, dt);
        glide(m.b, bend, 7, dt);
      }
      m.c = still ? c : damp(m.c, c, 9, dt);
      m.A.rotation.z = m.a[0];
      m.B.rotation.z = m.b[0];
      /* without an arm the hub just turns. When the arm comes, one of its four holes is brought to where the axle needs it */
      if (goal >= 4 || m.part.q > 0) m.free = still ? 0 : damp(m.free, Math.round(m.free / H) * H, 12, dt);
      else m.free += m.s * w * dt;
      caps[i].rotation.z = m.a[0] + m.free;
      m.claws[0].rotation.z = m.c;
      m.claws[1].rotation.z = -m.c;
      m.W.rotation.x = 3 * H - m.c * 16; // one turn of the worm is one tooth of a wheel
    });
    /* head: follows the pointer, nods while it waves, blinks now and then */
    const yaw = -0.16 + ptr.x * 0.55,
      pitch = ptr.y * 0.2 + (hi ? 0.05 * beat : 0);
    look.x = still ? -0.16 : damp(look.x, yaw, 6, dt);
    look.y = still ? 0 : damp(look.y, pitch, 6, dt);
    neck.rotation.y = collar.rotation.y = look.x;
    pinion.rotation.y = P.mesh(H, look.x, 40, 8); // it stands behind the large wheel
    head.rotation.x = look.y;
    aerial.rotation.z = still
      ? 0
      : damp(aerial.rotation.z, (look.x - yaw) * 0.5 + 0.05 * Math.min(1, Math.abs(w)) * Math.sin(th * 5), 8, dt);
    ear.rotation.x = th * 0.5;
    if (!still && turned > next) {
      rig.blink();
      next = turned + 2.2 + 2.6 * Math.abs(Math.sin(turned * 7.3));
    }
    visor.rotation.x = still ? 0 : SHUT * smooth(clamp(blink < 0.15 ? blink / 0.08 : 1 - (blink - 0.15) / 0.12));
    lids.forEach((g, i) => {
      g.rotation.z = damp(g.rotation.z, (i ? 1 : -1) * (hi ? -0.16 : 0.1), 9, dt); // glad while it waves
    });
    /* the cable: one end goes with the head, the other hangs beside it until it is plugged in */
    neck.updateMatrix();
    head.updateMatrix();
    B.set(0.88, FACE - 0.4, -0.84)
      .applyMatrix4(head.matrix)
      .applyMatrix4(neck.matrix)
      .add(neck.userData.part.g.position);
    b.set(0.82, 0.1, -1).transformDirection(head.matrix).transformDirection(neck.matrix);
    const loose = Math.min(1, last.o.userData.part.f);
    A.set(plug.x, plug.y + dy, plug.z + dz).lerp(a.set(B.x + 1.5, B.y - 1.5, B.z + 1.6), loose);
    a.set(-0.5, 1.2, 0.2).lerp(plugWay, 1 - loose);
    if ((last.o.parent.visible = neck.parent.visible)) last.hang(A, a, B, b);
    say(
      goal < 2
        ? 'off'
        : goal === 2
          ? 'cursor'
          : goal === 3
            ? 'bar'
            : goal === 4
              ? 'hands'
              : hi || still || wave < 6
                ? 'hola'
                : 'heart',
    );
  };
  return rig;
}
