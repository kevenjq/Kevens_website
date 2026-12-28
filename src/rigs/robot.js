/* Second gear, experience: a robot from the kit, put together in five steps.
     1 two motors for legs   2 the controller   3 shoulders and neck   4 arms and hands   5 head and eyes
   The two hips turn with the shaft of the site and carry the body round in a small circle: it sways from foot to foot.
   Arms, hands and head are moved by motors of their own. The ground is y = 0, the robot looks towards +z. */
import * as T from 'three';
import { SLOT as S } from '../ink.js';
import { Kit, p, screen } from '../kit.js';
import { Rig, back, clamp, damp } from '../rig.js';

const H = Math.PI / 2,
  STEPS = 5,
  TIME = 0.62, // seconds a part is in the air
  SPAN = 0.62, // seconds from the first part of a step to the last
  HIP = 3.35,
  LEG = 1.5,
  HOP = 0.34; // the hole of the hub that carries the body
const SHOULDER = [2.75, 7.5, -0.75],
  UPPER = 4 * p,
  NECK = 8.55;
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

export default function robot() {
  const rig = new Rig({
    paint,
    views: {
      main: { az: -0.44, el: 0.17, span: [12.2, 13.2], at: [0.1, 6.2, 0] },
      s1: { az: -0.62, el: 0.24, span: [8.2, 6.4], at: [0, 2.3, 0] },
      s2: { az: -0.36, el: 0.2, span: [9.4, 9.2], at: [0, 4, 0] },
      s3: { az: -0.3, el: 0.18, span: [10.4, 10.2], at: [0, 4.7, 0] },
      s4: { az: -0.4, el: 0.17, span: [12.2, 11], at: [0, 5, 0] },
    },
  });

  /* every part belongs to a step, and to the legs, which stand still, or to the body, which sways */
  const parts = [];
  const put = (o, step, { from = [0, 6, 0], at = 0, pos = [0, 0, 0], body = step > 1 } = {}) => {
    const g = new T.Group();
    g.add(o);
    rig.root.add(g);
    o.position.set(...pos);
    parts.push({ g, from, step, at, body, q: 0 });
    return o;
  };

  /* ---------- 1: feet, and motors for legs ---------- */
  const hubs = [];
  for (const s of [-1, 1]) {
    const x = s * LEG,
      f = new Kit();
    for (const i of [-1, 0, 1]) f.beam(7, i ? S.dark : S.steel, [x + i * p, 0.25, 1.75], { face: 'y', a: H, full: [0, 6] });
    f.beam(3, S.a, [x - p, 0.75, 1.75], { face: 'y', pins: 'all' }).beam(3, S.white, [x - p, 0.75, -1.25], {
      face: 'y',
      pins: 'all',
    });
    f.beam(3, S.dark, [x - p, 0.75, 0.75], { face: 'y' }).beam(3, S.dark, [x - p, 0.75, -0.75], { face: 'y' });
    put(f.build(), 1, { from: [s * 2, -5, 3], at: 0 });
    put(new Kit().motor([0, 0, 0], { face: 'x', a: H, tail: false }).build(), 1, { from: [0, 8, 0], at: 0.3, pos: [x, HIP, 0] });
    hubs.push(
      put(new Kit().hub(S.a, [0, 0, 0], { face: '-x' }).hub(S.a, [0, 0, 0], { face: 'x' }).build(), 1, {
        from: [s * 9, 0, 0],
        at: 0.75,
        pos: [x, HIP, 0],
      }),
    );
  }

  /* ---------- 2: hips, and the controller ---------- */
  for (const s of [-1, 1]) {
    const h = new Kit();
    h.beam(6, S.white, [s * 2.3, HIP, 0], { face: 'x', a: H, pins: [0, 3, 5] });
    h.beam(6, S.steel, [s * 1.77, HIP + 3 * p, 0], { face: 'x', a: H });
    h.beam(3, S.dark, [s * 1.77, HIP + 3 * p, p], { face: 'x', a: H, d: 0.4 });
    put(h.build(), 2, { from: [s * 8, 0, 0], at: 0 });
  }
  const belt = new Kit();
  for (const z of [-p, 0]) belt.beam(7, S.dark, [-1.5, HIP + 3 * p, z], { face: z ? 'z' : 'y' });
  put(belt.build(), 2, { from: [0, 0, -8], at: 0.2 });
  const chest = new T.Group(),
    br = new Kit().brain(),
    e = br.screenAt,
    lcd = screen(e[3], e[4], TEXT.off);
  lcd.position.set(e[0], e[1], e[2]);
  chest.add(br.build(), lcd);
  put(chest, 2, { from: [0, 0, 10], at: 0.45, pos: [0, 6.32, 0.45] });
  const wires = new Kit();
  for (const s of [-1, 1])
    wires
      .cable(
        [
          [s * 0.62, 4.95, 0.25],
          [s * 0.66, 4.45, 0.7],
          [s * 0.95, 3.9, 1.55],
          [s * 1.45, 2.6, 1.55],
          [s * 1.5, 1.35, 0.95],
        ],
        { n: 26 },
      )
      .plug([s * 0.62, 4.86, 0.25], { face: 'y' });
  put(wires.build(), 2, { from: [0, 0, 8], at: 1 });

  /* ---------- 3: shoulders and neck ---------- */
  const caps = [];
  for (const s of [-1, 1]) {
    put(new Kit().motor([0, 0, 0], { a: s < 0 ? Math.PI : 0, tail: false }).build(), 3, {
      from: [s * 10, 0, 0],
      at: 0.1,
      pos: [s * SHOULDER[0], SHOULDER[1], SHOULDER[2]],
    });
    caps.push(put(new Kit().hub().build(), 3, { from: [0, 0, 9], at: 0.55, pos: [s * SHOULDER[0], SHOULDER[1], SHOULDER[2]] }));
  }
  const spine = new Kit();
  spine.beam(9, S.white, [0, 4.35, -1.5], { a: H }).beam(7, S.steel, [-1.5, 6.85, -1.5], { pins: [0, 3, 6] });
  spine
    .beam(5, S.dark, [-1, 8.02, 0.25], { face: 'y', pins: [0, 4] })
    .beam(5, S.dark, [-1, 8.02, -0.75], { face: 'y', pins: [0, 4] });
  put(spine.build(), 3, { from: [0, 0, -9], at: 0 });
  const collar = put(
    new Kit()
      .gear(40, S.steel, [0, 0, 0], { face: 'y', d: 0.34 })
      .axle(1.3, [0, 0.2, 0], { face: 'y' })
      .bush([0, 0.4, 0], { face: 'y', slot: S.white })
      .build(),
    3,
    { from: [0, 8, 0], at: 0.8, pos: [0, NECK - 0.12, -0.25] },
  );

  /* ---------- 4: arms and hands. Built pointing to the right, then turned ---------- */
  const arms = [-1, 1].map(s => {
    const up = new Kit();
    for (const z of [0, 1]) up.beam(5, S.white, [0, 0, z], { plus: [0], pins: z ? [2, 4] : [] });
    up.axle(1.5, [0, 0, 0.55])
      .bush([0, 0, p], {})
      .bush([1, 0, p], { slot: S.dark })
      .bush([0, 0, 1.36], { half: true, slot: S.dark });
    const low = new Kit();
    low.beam(6, S.steel, [0, 0, p], {}).beam(5, S.dark, [2, -2 * p, 1], { a: H, pins: [2], full: [0, 4] });
    low
      .axle(1.1, [2, 0.75, 1.3])
      .axle(1.1, [2, -0.75, 1.3])
      .beam(2, S.dark, [1, 0, 1], { pins: [0, 1] })
      .beam(2, S.dark, [1, -0.25, 1.5], { a: H, d: 0.3 });
    const worm = new Kit()
        .worm(S.black, [0, 0, 0], { face: 'x', l: 0.98 })
        .axle(1.7, [-0.35, 0, 0], { face: 'x', slot: S.steel }),
      claws = [1, -1].map(q => {
        const c = new Kit().gear(16, S.white, [0, 0, 0], { d: 0.3 });
        c.claw(S.a, [0, 0, 0.3], { s: 1.05, d: 0.3, ...(q > 0 ? { face: '-z', a: Math.PI } : {}) });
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
    put(A, 4, { from: [s * 9, 1, 2], at: s < 0 ? 0 : 0.5, pos: [s * SHOULDER[0], SHOULDER[1], SHOULDER[2] + 0.8] });
    return { A, B, W, claws, s, a: 0, b: 0, c: 0 };
  });

  /* ---------- 5: head ---------- */
  const head = new T.Group(),
    hk = new Kit();
  hk.eyes({ gap: 1.44, r: 0.62 });
  hk.beam(5, S.dark, [-1, -0.98, 0], { face: 'y', pins: [0, 4], full: [2] }).beam(5, S.dark, [-1, 0.98, -0.2], {
    face: 'y',
    pins: [1, 3],
  });
  for (const s of [-1, 1]) hk.axle(0.7, [s * 1.62, 0, -0.1], { face: 'x' });
  head.add(hk.build());
  const ears = [-1, 1].map(s => {
      const g = new Kit().gear(16, S.white, [0, 0, 0], { face: 'x', d: 0.34 }).build();
      g.position.set(s * 1.78, 0, -0.1);
      head.add(g);
      return g;
    }),
    lids = [-1, 1].map(s => {
      const g = new Kit().beam(3, S.a, [-p, 0, 0.1], { pins: [1] }).build();
      g.position.set(s * 0.72, 0.92, 0.36);
      head.add(g);
      return g;
    }),
    aerial = new Kit().axle(0.8, [0, 0.4, 0], { face: 'y' }).ball(S.b, [0, 0.92, 0], 0.22).build();
  aerial.position.set(0, 1.2, -0.2);
  head.add(aerial);
  put(head, 5, { from: [0, 9, 0], at: 0, pos: [0, NECK + 1.28, -0.05] });
  const last = new Kit();
  last
    .cable(
      [
        [0.62, 7.72, 0.25],
        [0.75, 8.3, 0.75],
        [1.5, 8.7, 0.5],
        [1.6, 9.2, -0.5],
        [0.9, 9.6, -0.75],
      ],
      { n: 24 },
    )
    .plug([0.62, 7.86, 0.25], { face: 'y' });
  put(last.build(), 5, { from: [0, 5, 6], at: 0.8 });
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
      if (now) q.q = q.step <= goal ? 1 : 0;
      const wait = q.step > from ? q.step - from - 1 : 0;
      born[i] = clock + (now ? 0 : q.step <= goal ? wait * 0.42 + q.at * SPAN : (goal < from ? 1 - q.at : 0) * 0.25);
    });
  };
  rig.assemble = k => {
    rig.k = all = k;
  };
  rig.open = () => {};
  let wave = 9,
    blink = 0,
    next = 2.4;
  rig.wave = () => {
    wave = 0;
  };
  rig.blink = () => {
    blink = 0.16;
  };
  const REST = [
      { a: Math.PI + 1.05, b: 0.72, c: 0.18 }, // his right hand hangs beside the hip
      { a: -1.05, b: -0.42, c: 0.18 },
    ],
    look = { x: 0, y: 0 };
  rig.step(STEPS, true);

  rig.update = ({ th, dt, t, ptr, still }) => {
    clock += dt;
    wave += dt;
    /* parts come and go */
    const sway = still ? H : th,
      dy = HOP * Math.sin(sway),
      dz = HOP * Math.cos(sway);
    parts.forEach((q, i) => {
      const want = q.step <= goal ? 1 : 0;
      if (clock >= born[i] || still) q.q = still ? want : clamp(q.q + ((want ? 1 : -1.6) * dt) / TIME);
      const k = Math.min(q.q, all >= 1 ? 1 : clamp((all - ((q.step - 1 + q.at) / STEPS) * 0.55) / 0.45)),
        f = 1 - back(k);
      q.g.visible = k > 0;
      q.g.position.set(q.from[0] * f, q.from[1] * f + (q.body ? dy : 0), q.from[2] * f + (q.body ? dz : 0));
    });
    for (const h of hubs) h.rotation.x = -sway; // the pin of the hip stays in the hole of the hub
    /* arms: rest, or a wave with the arm on the right of the picture */
    const on = goal >= 4,
      hi = wave < 3.4 && goal === STEPS && !still,
      beat = Math.sin(wave * 9);
    arms.forEach((m, i) => {
      const r = REST[i],
        up = hi && i === 1,
        s = still ? 0 : 1,
        a = up ? 0.36 : r.a + s * (i ? 1 : -1) * 0.1 * Math.sin(th + i),
        b = up ? 1.0 + 0.34 * beat : r.b + s * 0.14 * Math.sin(th * 1.0 + 1.3 + i * 2),
        c = up ? 0.42 : r.c + s * 0.16 * Math.max(0, Math.sin(th * 2 + i * 2.2));
      m.a = still ? a : damp(m.a || r.a, a, 7, dt);
      m.b = still ? b : damp(m.b || r.b, b, 11, dt);
      m.c = still ? c : damp(m.c, c, 9, dt);
      m.A.rotation.z = m.a;
      m.B.rotation.z = m.b;
      caps[i].rotation.z = on ? m.a : th * (i ? 1 : -1);
      m.claws[0].rotation.z = m.c;
      m.claws[1].rotation.z = -m.c;
      m.W.rotation.x = m.c * 16;
    });
    /* head: follows the pointer, nods while it waves, blinks now and then */
    const yaw = -0.16 + ptr.x * 0.55,
      pitch = ptr.y * 0.2 + (hi ? 0.05 * beat : 0);
    look.x = still ? -0.16 : damp(look.x, yaw, 6, dt);
    look.y = still ? 0 : damp(look.y, pitch, 6, dt);
    head.rotation.set(look.y, look.x, 0);
    collar.rotation.y = look.x;
    aerial.rotation.z = still ? 0 : damp(aerial.rotation.z, (look.x - yaw) * 0.5 + 0.05 * Math.sin(t * 5), 8, dt);
    ears.forEach((g, i) => {
      g.rotation.x = (i ? 1 : -1) * th * 0.5;
    });
    if (!still && clock > next) {
      blink = 0.15;
      next = clock + 2.2 + 2.6 * Math.abs(Math.sin(clock * 7.3));
    }
    blink = Math.max(0, blink - dt);
    lids.forEach((g, i) => {
      const s = i ? 1 : -1,
        glad = hi ? 0.2 : 0;
      g.position.y = damp(g.position.y, blink > 0 ? 0.12 : 0.92 + glad, 38, dt);
      g.rotation.z = damp(g.rotation.z, s * (hi ? -0.16 : 0.1), 9, dt);
    });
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
