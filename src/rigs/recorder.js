/* Stock market web app: a robot that draws. Its paper is one long loop. A motor pulls it down over a sloping board, where an arm
   with a pen writes on it; behind the machine a sponge wipes the line off, and the clean paper runs up over the drum and back to
   the pen. What it writes is a wandering function of the paper's position. It is not market data; the controller only shows
   which way the pen is going. */
import * as T from 'three';
import { Body, SLOT as S, Trace } from '../ink.js';
import * as P from '../parts.js';
import { Kit, MINI, p, screen } from '../kit.js';
import { Rig, clamp } from '../rig.js';
export { paint } from './emotion.js';
import { paint } from './emotion.js';

const H = Math.PI / 2,
  { TAU } = P;
/* ---------- where things are; the side view is (z, y) ---------- */
const PX = -0.75,
  PW = 2.4, // the paper: its middle and its width
  IN = 1.5, // the white beams and, one layer further out, the posts: how far from the middle
  OUT = 2;
/* the white beams stand on the base and lean like the long side of a triangle of 3, 4 and 5 holes. This is where their holes are */
const LEAN = Math.PI - Math.atan2(4, 3),
  hole = i => ({ z: 1.7 - 0.3 * i, y: 0.72 + 0.4 * i }),
  FOOT = hole(0),
  LO = hole(2),
  UP = hole(8),
  JOIN = { z: UP.z - Math.sqrt(1 - 0.2 ** 2), y: UP.y - 0.2 }, // behind the upper roller they bend, and two holes on they meet the post
  DRUM = { z: JOIN.z, y: JOIN.y + 3 * p },
  LOW = { z: FOOT.z - p, y: FOOT.y };
/* the wheels the paper runs round: where, how large, and if they stand inside the loop (1) or press on it from outside (-1) */
const WHEELS = [
  [UP, 0.26, -1],
  [LO, 0.3, 1],
  [LOW, 0.2, 1],
  [DRUM, 0.62, 1],
];
/* its way, from where it leaves the upper roller: straight and round by turns. a: the angle of travel; r: 0 where it is straight */
const WAY = [];
let LOOP = 0;
{
  const four = WHEELS.map(([c, r, k], i) => {
    const [e, q, m] = WHEELS[(i + 1) % 4],
      d = Math.hypot(e.z - c.z, e.y - c.y),
      h = k * r - m * q;
    return { a: Math.atan2(e.y - c.y, e.z - c.z) - Math.asin(h / d), l: Math.sqrt(d * d - h * h) };
  });
  four.forEach(({ a, l }, i) => {
    const [c, r, k] = WHEELS[i],
      [e, q, m] = WHEELS[(i + 1) % 4],
      bend = (((m * (a - four[(i + 1) % 4].a)) % TAU) + TAU) % TAU;
    WAY.push({ s: LOOP, a, r: 0, z: c.z - k * r * Math.sin(a), y: c.y + k * r * Math.cos(a) });
    LOOP += l;
    WAY.push({ s: LOOP, a, r: m * q, z: e.z, y: e.y });
    LOOP += bend * q;
  });
}
const Q = { z: 0, y: 0, a: 0 }; // always the same one, so that nothing new is made in a frame
/* a point of the way, lifted off the paper on the side that is written on */
function way(s, lift = 0) {
  s = ((s % LOOP) + LOOP) % LOOP;
  let i = 7;
  while (WAY[i].s > s) i--;
  const { s: s0, a, r, z, y } = WAY[i],
    d = r ? 0 : s - s0,
    e = r ? a - (s - s0) / r : a;
  Q.a = e;
  Q.z = z + d * Math.cos(e) - (r + lift) * Math.sin(e);
  Q.y = y + d * Math.sin(e) + (r + lift) * Math.cos(e);
  return Q;
}
/* where a point of the side view lies along a straight piece, and how far off the paper */
const beside = (i, { z, y }) => {
  const { s, a, z: z0, y: y0 } = WAY[i],
    [c, n] = [Math.cos(a), Math.sin(a)];
  return [s + (z - z0) * c + (y - y0) * n, (y - y0) * c - (z - z0) * n];
};
const BED = WAY[1].s,
  SLOPE = WAY[0].a,
  [WIPE, THICK] = beside(4, JOIN); // the sponge sits on the axle that holds beams and posts together
/* the line: smooth, bounded, always the same at the same place on the paper */
const wander = s =>
  0.42 * Math.sin(s * 1.3 + 0.6) +
  0.3 * Math.sin(s * 2.9 + 2) +
  0.2 * Math.sin(s * 6.1 + 0.3 * Math.sin(s * 1.8)) +
  0.12 * Math.sin(s * 14.5 + 1);
const REACH = 2 * p; // from the axis of the arm to the pen
const GO = [
  ['...#####', '......##', '.....#.#', '....#..#', '...#...#', '..#.....', '.#......', '#.......'],
  ['#.......', '.#......', '..#.....', '...#...#', '....#..#', '.....#.#', '......##', '...#####'],
];

/* the plug at the end of a cable */
const plug = (k, at, face) =>
  k.put(at, face, 0, o =>
    o.add(P.slab(0.3, 0.26, 0.4, 0.05, { curve: 4 }), S.black).add(P.box(0.12, 0.05, 0.3), S.dark, { at: [0, 0.155, 0.03] }),
  );

export default function recorder() {
  const rig = new Rig({
    paint,
    views: {
      main: { az: -0.46, el: 0.32, span: [5.9, 5.6], at: [0, 2.0, 0] },
      open: { az: -0.46, el: 0.32, span: [7.4, 7], at: [0, 2.4, 0] },
    },
  });
  rig.root.scale.setScalar(MINI);
  rig.add(new Kit().base({ w: 13 }).build(), { from: [0, -7, 0], at: 0 });

  /* ---------- two side frames: they slide onto the ends of the axles ---------- */
  const [c, n] = [Math.cos(LEAN) / p, Math.sin(LEAN) / p],
    [dz, dy] = [JOIN.z - FOOT.z, JOIN.y - FOOT.y],
    bent = [
      [0, 0],
      [8, 0],
      [dz * c + dy * n, dy * c - dz * n],
    ];
  for (const s of [-1, 1]) {
    const [a, b] = [PX + s * IN, PX + s * OUT],
      k = new Kit()
        .bent(bent, S.white, [a, FOOT.y, FOOT.z], { face: '-x', a: LEAN, pins: [0, 4, 6] })
        .beam(10, S.dark, [b, FOOT.y, JOIN.z], { face: 'x', a: H })
        .beam(6, S.dark, [b, FOOT.y, FOOT.z], { face: 'x', pins: [0] })
        .beam(2, S.dark, [b, UP.y, UP.z], { face: '-x', a: LEAN - H, pins: [1] })
        .bush([b + s * 0.36, UP.y, UP.z], { face: 'x', half: true })
        .bush([s < 0 ? b : a + 0.36, LO.y, LO.z], { face: 'x', half: s > 0 });
    if (s < 0) k.beam(2, S.dark, [b - p, FOOT.y, JOIN.z], { face: 'x', a: Math.PI, pins: [0] }); // the motor's tail lies on this
    rig.add(k.build(), { from: [s * 6, 0, 0], at: 0.36, out: [s * 0.8, 0, 0], stay: true });
  }

  /* ---------- between them: the board under the paper, and the sponge ---------- */
  const mid = new Kit(),
    board = P.slab(2 * IN - 0.5, BED - 0.24, 0.14, 0.08, { curve: 4 }),
    { z: bz, y: by } = way(BED / 2, -0.12);
  const q = board.attributes.position; // its lower end is cut slanting, so that the roller below it can turn
  for (let i = 0; i < q.count; i++) if (q.getY(i) < 0 && q.getZ(i) < 0) q.setY(i, q.getY(i) + 0.18);
  board.computeVertexNormals();
  mid.add(board, S.steel, { at: [PX, by, bz], rot: [-H - SLOPE, 0, 0] });
  const { z: wz, y: wy, a: wa } = way(WIPE, THICK / 2 + 0.01);
  mid
    .add(P.slab(PW + 0.1, 0.62, THICK - 0.03, 0.12, { bevel: 0.03, curve: 4 }), S.b, { at: [PX, wy, wz], rot: [-H - wa, 0, 0] })
    .axle(2 * OUT + 0.8, [PX, JOIN.y, JOIN.z], { face: 'x' });
  const inside = { from: [0, 0, -9], at: 0.12 }; // what the paper holds together arrives in one piece
  rig.add(mid.build(), inside);

  /* ---------- rollers, and the drum ---------- */
  const roller = (r, l, x = 0) => {
      const k = new Kit().axle(l, [x, 0, 0], { face: 'x' });
      for (const s of [-1, 0, 1]) k.add(P.cyl(r, 0.62, 22), s ? S.dark : S.black, { at: [s * 0.86, 0, 0], rot: [0, 0, H] });
      return k.build();
    },
    drum = new Kit().add(P.cyl(0.6, PW - 0.04, 34), S.white, { rot: [0, 0, H] }).axle(2 * OUT + 0.8, [0, 0, 0], { face: 'x' });
  for (const s of [-1, 1]) drum.gear(24, S.a, [s * (PW / 2 + 0.1), 0, 0], { face: 'x', d: 0.16 });
  const turning = [
    roller(0.23, 2 * OUT + 1),
    roller(0.24, 4.6, -0.3), // its axle goes into the motor
    new Kit()
      .axle(2 * OUT + 0.8, [0, 0, 0], { face: 'x' })
      .add(P.cyl(0.16, PW - 0.1, 16), S.dark, { rot: [0, 0, H] })
      .build(),
    drum.build(),
  ].map((o, i) => {
    const [{ z, y }, r, k] = WHEELS[i];
    rig.add(o, inside).position.set(PX, y, z);
    return { o, r: k * r };
  });

  /* ---------- the motor on the lower roller, beside the frame ---------- */
  const MX = PX - OUT - 0.715,
    motor = rig.add(new Kit().motor([0, 0, 0], { face: '-x', a: 0, tail: false }).build(), {
      from: [-9, 0, 0],
      at: 0.56,
      out: [-1.3, 0, 0],
    });
  motor.position.set(MX, LO.y, LO.z);
  const hub = rig.add(new Kit().hub(S.a, [0, 0, 0], { face: '-x' }).build(), { from: [-9, 0, 0], at: 0.56, out: [-1.6, 0, 0] });
  hub.position.set(MX, LO.y, LO.z);

  /* ---------- paper ---------- */
  const along = [];
  WAY.forEach(({ s, r }, i) => {
    const l = (WAY[i + 1]?.s ?? LOOP) - s,
      m = r ? Math.ceil(l / Math.abs(r) / 0.19) : 1;
    for (let j = 0; j < m; j++) along.push(s + (l * j) / m);
  });
  const edge = lift =>
      along.map(s => {
        const { z, y } = way(s, lift);
        return new T.Vector2(-z, y);
      }),
    web = new T.Shape(edge(0.01));
  web.holes.push(new T.Path(edge(-0.01)));
  const paper = rig.add(new Body().add(P.right(P.extrude(web, PW)), S.white, { at: [PX, 0, 0], crease: 50 }).build(), inside),
    ROWS = Math.round(LOOP / 0.42),
    STEP = LOOP / ROWS, // so that the last row meets the first
    rows = new Trace(ROWS, S.b, 1.6),
    columns = new Trace(7 * along.length, S.b, 1.6), // the lines along the paper never seem to move
    line = new Trace(700, S.d, 4.2);
  for (const { o } of [rows, columns, line]) {
    o.material.uniforms.uBias.value = 0.0004; // less than usual, or what is on the far side of the paper shines through
    paper.add(o);
  }
  const put = ({ A, B }, i, x, s, lift, x1, s1) => {
      const a = way(s, lift);
      A[i * 3] = x;
      A[i * 3 + 1] = a.y;
      A[i * 3 + 2] = a.z;
      const b = way(s1, lift);
      B[i * 3] = x1;
      B[i * 3 + 1] = b.y;
      B[i * 3 + 2] = b.z;
    },
    done = ({ g }, i) => {
      g.instanceCount = i;
      g.attributes.iA.needsUpdate = g.attributes.iB.needsUpdate = true;
    };
  for (let k = 0; k < 7; k++)
    along.forEach((s, i) => {
      const x = PX + ((k - 3) * (PW - 0.2)) / 6;
      put(columns, k * along.length + i, x, s, 0.014, x, along[i + 1] ?? 0);
    });
  done(columns, 7 * along.length);

  /* ---------- the pen: a bridge over the paper, a small motor, an arm ---------- */
  const over = { z: UP.z + 0.8 * p, y: UP.y + 0.6 * p }, // the upper hole of the two links that hold it
    [MID, HIGH] = beside(0, over),
    pen = new T.Group();
  pen.position.set(PX, over.y, over.z);
  pen.rotation.x = -SLOPE; // y stands on the paper, z runs down the board
  rig.add(pen, { from: [0, 7, 5], at: 0.74, out: [0, 1.3, 1.1] });
  const bridge = new Kit()
    .beam(7, S.steel, [-1.5, 0, 0], { face: 'y', d: 0.44, pins: [0, 6] })
    .add(P.cyl(0.42, 0.36, 26), S.white, { at: [0, 0.4, 0] });
  pen.add(plug(bridge, [0.56, 0.4, 0], 'x').build());
  const TIP = 0.02 - HIGH,
    arm = new Kit()
      .add(P.cyl(0.34, 0.1, 24), S.a, { at: [0, 0.635, 0] })
      .beam(3, S.a, [0, 0.81, 0], { face: 'y', a: -H, pins: [0, 1], d: 0.24 })
      .add(P.cyl(0.115, 0.7 - TIP, 16), S.dark, { at: [0, (1.24 + TIP) / 2, REACH] })
      .add(P.cyl(0.03, 0.28, 14, 0.115), S.d, { at: [0, TIP + 0.13, REACH] })
      .build();
  pen.add(arm);
  rig.anchor('pen', arm, [0, 0.8, REACH]);
  const { y: fy, z: fz } = way(WAY[2].s + 0.3);
  rig.anchor('paper', rig.root, [PX + 0.6, fy, fz]);

  /* ---------- the controller, and its cables to both motors ---------- */
  const box = new T.Group(),
    br = new Kit().brain({ w: 2.0, h: 2.4, d: 0.95 }),
    e = br.screenAt,
    lcd = screen(e[3], e[4]);
  br.beam(4, S.dark, [-0.5, -1.45, 0], { pins: [0, 3] });
  lcd.position.set(e[0], e[1], e[2]);
  box.add(br.build(), lcd);
  rig.add(box, { from: [9, 0, 0], at: 0.5, out: [0.9, 0.1, 0.3] });
  box.position.set(2.32, 2.17, 0.45);
  rig.anchor('dials', box, [0.3, 0.9, 0.5]);
  const at = new T.Vector3(0.76, 0.4, 0).applyEuler(pen.rotation).add(pen.position).toArray();
  const wire = (pts, n, face, o) => rig.add(plug(new Kit().cable(pts, { n }), pts[0], face).build(), o);
  wire([[2.32, 3.42, 0.2], [2.25, 4.15, 0.12], [1.7, 4.62, 0.02], [0.9, 4.66, -0.02], at], 24, 'y', {
    from: [0, 6, 0],
    at: 0.86,
    out: [0.6, 1.3, 0.6],
  });
  wire(
    [
      [2.32, 1.5, -0.1],
      [2.3, 1.1, -1.0],
      [1.5, 0.66, -1.95],
      [-0.8, 0.62, -2.0],
      [MX + 0.5, 0.85, -2.05],
      [MX + 0.05, 1.7, -1.9],
      [MX, 2.45, -1.74],
      [MX, 2.62, -1.45],
      [MX, LO.y + 0.78, LO.z - 2.32],
    ],
    34,
    'z',
    { from: [0, 0, -8], at: 0.8, out: [0, 0, -2.2] }, // so far that the posts, which go aside, pass in front of it
  );

  /* ---------- running ---------- */
  let travel = 0,
    before = null,
    kick = 0,
    kv = 0,
    word = -1;
  rig.jolt = () => {
    kv = 9;
  };
  const wish = t => Math.asin(clamp(wander(t), -1, 1) * 0.68); // the arm swings so far
  /* what the pen has written: how far the paper was, and how the arm stood. Older than the sponge there is nothing */
  const N = 640,
    when = new Float64Array(N),
    how = new Float32Array(N),
    MARK = 0.03;
  let head = 0;
  const note = (t, f) => {
    head = (head + 1) % N;
    when[head] = t;
    how[head] = f;
  };
  for (let i = Math.ceil(WIPE / MARK); i > 0; i--) note(-i * MARK, wish(-i * MARK));
  /* the pen moves in an arc over paper that runs: that is what the line is made of. It begins at the pen and ends under the sponge */
  const write = f => {
    let i = 0,
      t0 = travel,
      f0 = f,
      s0 = MID + REACH * Math.cos(f);
    for (let k = 0, j = head; k < N && s0 < WIPE; k++, j = (j + N - 1) % N) {
      const m = Math.max(1, Math.ceil(Math.abs(how[j] - f0) / 0.12)),
        dt = (when[j] - t0) / m,
        df = (how[j] - f0) / m;
      for (let q = 0; q < m && i < line.max; q++) {
        const f1 = f0 + df,
          s1 = travel - t0 - dt + MID + REACH * Math.cos(f1);
        put(line, i++, PX + REACH * Math.sin(f0), s0, 0.022, PX + REACH * Math.sin(f1), s1);
        t0 += dt;
        f0 = f1;
        s0 = s1;
      }
    }
    done(line, i);
  };
  /* how the arm stands when so much paper has gone by, and somebody may have poked it */
  const angle = t => clamp(wish(t) + clamp(kick, -0.5, 0.5), -0.95, 0.95);
  let nib = wish(0); // how it stood when the pen last touched the paper
  rig.update = ({ th, dt, still }) => {
    /* taken apart, the motor turns nothing; and a machine that leaves backwards does not swallow its line */
    travel += clamp(before === null ? 0 : th - before, 0, 0.6) * 0.33 * clamp(1 - rig.o * 6);
    before = th;
    for (const { o, r } of turning) o.rotation.x = travel / r;
    hub.rotation.x = travel / turning[1].r;
    kv = still ? 0 : kv + (-kick * 420 - kv * 11) * dt;
    kick = still ? 0 : kick + kv * dt;
    const f = (arm.rotation.y = angle(travel));
    if (rig.o < 0.01) {
      nib = f;
      for (let t = when[head] + MARK; t < travel; t += MARK) note(t, angle(t));
      const i = (head + N - 1) % N,
        far = Math.abs(f - how[head]) > 0.06;
      if (far && when[i] !== travel) note(travel, f);
      /* over paper that stands still it draws one scratch, not many */
      if (far && when[i] === travel && (f - how[i]) * (f - how[head]) > 0)
        how[Math.abs(f - how[i]) < Math.abs(f - how[head]) ? i : head] = f;
    }
    write(nib);
    const off = travel % STEP;
    for (let i = 0; i < ROWS; i++) put(rows, i, PX - PW / 2 + 0.1, off + i * STEP, 0.014, PX + PW / 2 - 0.1, off + i * STEP);
    done(rows, ROWS);
    const up = wander(travel) > wander(travel - 0.5) ? 0 : 1;
    if (up !== word) lcd.show(GO[(word = up)]);
  };
  return rig;
}
