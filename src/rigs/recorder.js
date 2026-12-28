/* Stock market web app: a robot that draws. A motor pulls paper off the roll and down over a sloping board, and an arm with
   a pen writes on it. What it writes is a wandering function of the paper's position, so the line belongs to the paper
   and travels with it. It is not market data; the controller only shows how far the pen has moved. */
import * as T from 'three';
import { Body, SLOT as S, Trace } from '../ink.js';
import * as P from '../parts.js';
import { Kit, MINI, p, screen } from '../kit.js';
import { Rig, clamp } from '../rig.js';
export { paint } from './emotion.js';
import { paint } from './emotion.js';

const H = Math.PI / 2;
/* ---------- where things are; the side view is (z, y) ---------- */
const PX = -0.85,
  PW = 2.4; // the paper: its middle and its width
const R = 0.3; // both rollers
const UP = { z: -0.75, y: 4.0 },
  LO = { z: 1.05, y: 1.45 },
  ROLL = { r: 0.62, z: 0, y: 5.05 },
  TAIL = 0.75;
ROLL.z = UP.z - R - ROLL.r;
const SPAN = Math.hypot(LO.z - UP.z, LO.y - UP.y),
  LINE = Math.atan2(LO.y - UP.y, LO.z - UP.z),
  SLOPE = LINE + Math.asin((2 * R) / SPAN),
  BED = Math.sqrt(SPAN * SPAN - 4 * R * R),
  WRAP = R * (SLOPE + H),
  DROP = ROLL.y - UP.y;
/* the way of the paper, measured from the point where it leaves the upper roller: s -> { z, y } and the angle of travel */
function way(s, lift = 0) {
  let z, y, a;
  if (s < -WRAP) {
    a = -H;
    z = UP.z - R;
    y = UP.y - (s + WRAP);
  } else if (s < 0) {
    a = SLOPE + s / R;
    z = UP.z + R * Math.sin(a);
    y = UP.y - R * Math.cos(a);
  } else if (s < BED) {
    a = SLOPE;
    z = UP.z + R * Math.sin(a) + s * Math.cos(a);
    y = UP.y - R * Math.cos(a) + s * Math.sin(a);
  } else if (s < BED + WRAP) {
    a = SLOPE - (s - BED) / R;
    z = LO.z - R * Math.sin(a);
    y = LO.y + R * Math.cos(a);
  } else {
    a = -H;
    z = LO.z + R;
    y = LO.y - (s - BED - WRAP);
  }
  return { z: z - Math.sin(a) * lift, y: y + Math.cos(a) * lift, a };
}
const END = BED + WRAP + TAIL,
  START = -WRAP - DROP;
/* the line: smooth, bounded, always the same at the same place on the paper */
const wander = s =>
  0.42 * Math.sin(s * 1.3 + 0.6) +
  0.3 * Math.sin(s * 2.9 + 2) +
  0.2 * Math.sin(s * 6.1 + 0.3 * Math.sin(s * 1.8)) +
  0.12 * Math.sin(s * 14.5 + 1);
const PEN = 0.95; // where the pen stands, along the paper
const GO = [
  ['...#####', '......##', '.....#.#', '....#..#', '...#...#', '..#.....', '.#......', '#.......'],
  ['#.......', '.#......', '..#.....', '...#...#', '....#..#', '.....#.#', '......##', '...#####'],
];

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

  /* ---------- two side frames and a board between them ---------- */
  const lean = Math.atan2(UP.y - LO.y, UP.z - LO.z), // from the lower axle up to the upper one, in the plane (z, y)
    sides = new Kit();
  for (const s of [-1, 1]) {
    const x = PX + s * (PW / 2 + 0.36);
    sides
      .beam(8, S.white, [x, LO.y - 0.72 * Math.sin(lean), LO.z - 0.72 * Math.cos(lean)], {
        face: '-x',
        a: Math.PI - (Math.PI - lean),
        pins: [0, 7],
      })
      .beam(9, S.dark, [x + s * p, 0.75, UP.z - 0.9], { face: 'x', a: H, pins: [0, 6, 8] })
      .beam(5, S.dark, [x + s * p, 0.75, UP.z - 0.9], { face: '-x', pins: [4] })
      .bush([x + s * 0.36, LO.y, LO.z], { face: 'x', half: true })
      .bush([x + s * 0.36, UP.y, UP.z], { face: 'x', half: true });
  }
  rig.add(sides.build(), { from: [0, -7, 0], at: 0.1, out: [0, 0.05, 0] });
  const a0 = way(0.12, -0.12),
    a1 = way(BED - 0.12, -0.12),
    board = new Kit().add(P.slab(PW + 0.1, Math.hypot(a1.z - a0.z, a1.y - a0.y), 0.14, 0.08), S.steel, {
      at: [PX, (a0.y + a1.y) / 2, (a0.z + a1.z) / 2],
      rot: [-H - SLOPE + 0.0, 0, 0],
    });
  rig.add(board.build(), { from: [0, 8, 0], at: 0.24, out: [0, 0.3, -0.2] });

  /* ---------- rollers, and the roll of paper ---------- */
  const roller = () => {
      const k = new Kit().axle(PW + 1.2, [0, 0, 0], { face: 'x' });
      for (const s of [-1, 0, 1])
        k.add(P.cyl(R - 0.03, 0.62, 22), s ? S.dark : S.black, { at: [s * 0.86, 0, 0], rot: [0, 0, H] });
      return k.build();
    },
    upper = rig.add(roller(), { from: [-9, 0, 0], at: 0.34, out: [0, 0.75, 0] }),
    lower = rig.add(roller(), { from: [-9, 0, 0], at: 0.3, out: [0, 0, 0.6] });
  upper.position.set(PX, UP.y, UP.z);
  lower.position.set(PX, LO.y, LO.z);
  const spool = new Kit().add(P.cyl(ROLL.r, PW - 0.04, 34), S.white, { rot: [0, 0, H] }).axle(PW + 1.6, [0, 0, 0], { face: 'x' });
  for (const s of [-1, 1]) spool.gear(24, S.a, [s * (PW / 2 + 0.1), 0, 0], { face: 'x', d: 0.16 });
  const roll = rig.add(spool.build(), { from: [0, 8, -3], at: 0.45, out: [0, 1.1, -0.2] });
  roll.position.set(PX, ROLL.y, ROLL.z);

  /* ---------- the motor on the lower roller ---------- */
  const MX = PX - PW / 2 - 1.24,
    motor = rig.add(new Kit().motor([0, 0, 0], { face: '-x', a: 0, tail: false }).build(), {
      from: [-9, 0, 0],
      at: 0.52,
      out: [-0.8, 0, 0.3],
    });
  motor.position.set(MX, LO.y, LO.z);
  const hub = rig.add(new Kit().hub(S.a, [0, 0, 0], { face: '-x' }).build(), { from: [-9, 0, 0], at: 0.6, out: [-1.1, 0, 0.3] });
  hub.position.set(MX, LO.y, LO.z);

  /* ---------- paper ---------- */
  const n = 9,
    along = [START, -WRAP];
  for (let i = 1; i < n; i++) along.push(-WRAP + (WRAP * i) / n);
  along.push(0, BED);
  for (let i = 1; i < n; i++) along.push(BED + (WRAP * i) / n);
  along.push(BED + WRAP, END);
  const web = new T.Shape();
  along.forEach((s, i) => {
    const q = way(s, 0.01);
    i ? web.lineTo(-q.z, q.y) : web.moveTo(-q.z, q.y);
  });
  [...along].reverse().forEach(s => {
    const q = way(s, -0.01);
    web.lineTo(-q.z, q.y);
  });
  web.closePath();
  const paper = rig.add(new Body().add(P.right(P.extrude(web, PW)), S.white, { at: [PX, 0, 0], crease: 50 }).build(), {
      from: [0, 6, 9],
      at: 0.64,
      out: [0, 0.35, 1.1],
    }),
    STEP = 0.42,
    ROWS = Math.ceil((END - START) / STEP),
    grid = new Trace(ROWS + 170, S.b, 1.6),
    line = new Trace(240, S.d, 4.2);
  for (const o of [grid, line]) paper.add(o.o);
  const columns = []; // the lines along the paper never seem to move
  for (let k = 0; k < 7; k++)
    for (let i = 1; i < along.length; i++)
      for (const u of [along[i - 1], along[i]]) {
        const q = way(u, 0.014);
        columns.push([PX + ((k - 3) * (PW - 0.2)) / 6, q.y, q.z]);
      }

  /* ---------- the pen: a bridge over the paper, a small motor, an arm ---------- */
  const at = way(PEN - 1.1, 0.42),
    pen = new T.Group(),
    pivot = new T.Group();
  pivot.position.set(PX, at.y, at.z);
  pivot.rotation.x = -SLOPE - Math.PI * 0; // y stands on the paper, z runs down the board
  pen.add(pivot);
  rig.add(pen, { from: [0, 7, 5], at: 0.74, out: [0, 1.5, 0.9] });
  pivot.add(
    new Kit()
      .beam(8, S.steel, [-1.75, 0.02, -0.3], { face: 'y', pins: [0, 7] })
      .add(P.cyl(0.42, 0.5, 26), S.white, { at: [0, 0.36, -0.05] })
      .build(),
  );
  const arm = new Kit()
    .add(P.cyl(0.34, 0.12, 24), S.a, { at: [0, 0.66, 0] })
    .beam(3, S.a, [0, 0.42 + 0.42, 0], { face: 'y', a: -H, pins: [0, 1], d: 0.24 })
    .add(P.cyl(0.12, 0.9, 16), S.dark, { at: [0, 0.36, 1.1] })
    .add(P.cyl(0.115, 0.26, 14, 0.02), S.d, { at: [0, -0.22, 1.1] })
    .build();
  arm.position.z = -0.05;
  pivot.add(arm);
  rig.anchor('pen', arm, [0, 0.8, 1.1]);
  const front = way(BED + WRAP + 0.35);
  rig.anchor('paper', rig.root, [PX + 0.6, front.y, front.z]);

  /* ---------- the controller ---------- */
  const box = new T.Group(),
    br = new Kit().brain({ w: 2.0, h: 2.4, d: 0.95 }),
    e = br.screenAt,
    lcd = screen(e[3], e[4]);
  br.beam(5, S.dark, [-1, -1.5, 0], { pins: [0, 4] });
  lcd.position.set(e[0], e[1], e[2]);
  box.add(br.build(), lcd);
  rig.add(box, { from: [9, 0, 0], at: 0.5, out: [0.9, 0.1, 0.3] });
  box.position.set(2.32, 2.18, 0.45);
  rig.anchor('dials', box, [0.3, 0.9, 0.5]);
  const wires = new Kit()
    .cable(
      [
        [2.32, 3.42, 0.2],
        [2.25, 4.1, 0.05],
        [1.6, 4.4, -0.4],
        [0.8, 4.05, -0.5],
        [0.1, 3.62, -0.35],
      ],
      { n: 28 },
    )
    .plug([2.32, 3.42, 0.2], { face: 'y' });
  rig.add(wires.build(), { from: [0, 6, 0], at: 0.86, out: [0.5, 0.9, 0.3] });

  /* ---------- running ---------- */
  let travel = 0,
    before = null,
    kick = 0,
    kv = 0,
    swing = 0,
    word = -1;
  const REACH = 1.1;
  rig.jolt = () => {
    kv = 9;
  };
  const height = s => clamp(wander(s), -1, 1) * 0.72;
  const bumps = []; // where somebody poked the pen: the line keeps it
  rig.update = ({ th, dt }) => {
    travel += Math.max(-0.2, before === null ? 0 : th - before) * R * 1.1;
    before = th;
    lower.rotation.x = travel / R;
    upper.rotation.x = -travel / R;
    roll.rotation.x = travel / ROLL.r;
    hub.rotation.x = travel / R;
    kv += (-kick * 420 - kv * 11) * dt;
    kick += kv * dt;
    if (Math.abs(kick) > 0.01) bumps.push([travel - PEN, kick]);
    while (bumps.length > 500 || (bumps.length && bumps[0][0] < travel - END - 1)) bumps.shift();
    const x = height(travel - PEN) + clamp(kick, -0.5, 0.5);
    swing = Math.asin(clamp(x / REACH, -0.95, 0.95));
    arm.rotation.y = swing;
    const tip = PEN - 1.1 + REACH * Math.cos(swing);
    /* grid and line move with the paper */
    const seg = [...columns],
      off = ((travel % STEP) + STEP) % STEP;
    for (let s = START + off; s < END; s += STEP) {
      const q = way(s, 0.014);
      seg.push([PX - PW / 2 + 0.1, q.y, q.z], [PX + PW / 2 - 0.1, q.y, q.z]);
    }
    grid.set(seg, true);
    const pts = [];
    let b = bumps.length - 1;
    for (let s = Math.max(0, tip); s < END; s += 0.035) {
      const at = travel - s;
      while (b >= 0 && bumps[b][0] > at + 0.04) b--;
      const extra = b >= 0 && Math.abs(bumps[b][0] - at) < 0.05 ? clamp(bumps[b][1], -0.5, 0.5) : 0,
        q = way(s, 0.022);
      pts.push([PX + height(at) + extra, q.y, q.z]);
      if (pts.length > 238) break;
    }
    line.set(pts);
    const up = height(travel - PEN) > height(travel - PEN - 0.5) ? 0 : 1;
    if (up !== word) lcd.show(GO[(word = up)]);
  };
  return rig;
}
