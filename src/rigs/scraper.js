/* Job scraper: a robot that sorts balls. Every ball is a job ad. They roll off the ramp onto a belt, pass under a lamp
   that reads them, and an arm pushes every match into the tray in front; the rest drop into the bin and come round again.
   Where a ball is follows from the belt alone, so nothing can get out of step. */
import * as T from 'three';
import { SLOT as S } from '../ink.js';
import * as P from '../parts.js';
import { Kit, MINI, Swarm, p, screen } from '../kit.js';
import { Rig, clamp, damp, lerp } from '../rig.js';
export { paint } from './emotion.js';
import { paint } from './emotion.js';

const H = Math.PI / 2;
const BY = 2.05, // middle of the belt, and its end wheels
  RB = 0.5,
  BX = 1.75,
  BZ = -0.35,
  TOP = BY + RB + 0.1,
  BR = 0.4, // a ball
  NEAR = 1.3; // from ball to ball
const EYE = -0.25, // where they are read and where they are pushed
  PUSH = 1.0;
const KIND = [0, 1, 0, 2, 1, 2, 0, 1],
  N = KIND.length,
  INTO = [S.d, S.b, S.white];

export default function scraper() {
  const rig = new Rig({
    paint,
    views: {
      main: { az: -0.42, el: 0.36, span: [6.3, 5.9], at: [-0.1, 1.85, 0] },
      open: { az: -0.42, el: 0.36, span: [7.8, 7.3], at: [-0.05, 2.35, 0] },
    },
  });
  rig.root.scale.setScalar(MINI);
  rig.add(new Kit().base().build(), { from: [0, -7, 0], at: 0 });

  /* ---------- the belt: a chain of links round two wheels ---------- */
  const legs = new Kit();
  for (const z of [BZ - 0.95, BZ + 0.95])
    legs
      .beam(9, S.white, [-2, BY, z], { pins: [0, 8], full: [4] })
      .beam(4, S.dark, [-1.5, BY, z - 0.5 * Math.sign(z)], { a: -H, pins: [0] })
      .beam(4, S.dark, [1.5, BY, z - 0.5 * Math.sign(z)], { a: -H, pins: [0] });
  rig.add(legs.build(), { from: [0, -6, 0], at: 0.12, out: [0, 0.15, 0] });
  const L = 26,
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
    chain = new Swarm(L),
    links = new Kit();
  for (let i = 0; i < L; i++)
    links
      .add(P.box(len / L - 0.05, 0.12, 1.3), S.black, { id: i })
      .add(P.box(0.09, 0.1, 1.2), S.dark, { at: [0, 0.09, 0], id: i });
  const belt = rig.add(chain.dress(links.build({ lift: true })), { from: [0, 6, 0], at: 0.3, out: [0, 0.45, 0] });
  belt.position.set(0, BY, BZ);
  const ends = [-1, 1].map(s => {
    const o = rig.add(
      new Kit().gear(16, S.steel, [0, 0, 0], { d: 1.1 }).axle(2.5).bush([0, 0, 1.18], { half: true, slot: S.dark }).build(),
      { from: [s * 7, 0, 0], at: 0.24, out: [s * 0.4, 0.15, 0] },
    );
    o.position.set(s * BX, BY, BZ);
    return o;
  });

  /* ---------- the ramp and the balls waiting on it ---------- */
  const RA = -0.42,
    ramp = new Kit(),
    rx = -BX - 0.35,
    ry = TOP + 0.45;
  ramp.put([rx, ry, BZ], 'z', RA, k => {
    k.add(P.box(3.0, 0.1, 1.1), S.steel, { at: [-1.35, -0.12, 0] });
    for (const z of [-0.66, 0.66]) k.beam(7, S.white, [0, 0.1, z], { a: Math.PI, pins: [0, 6] });
  });
  for (const z of [BZ - 0.66, BZ + 0.66]) ramp.beam(8, S.dark, [-2.5, 0.75, z - 0.5 * (z > BZ ? -1 : 1)], { a: H, pins: [0] });
  rig.add(ramp.build(), { from: [-8, 4, 0], at: 0.4, out: [-0.7, 0.7, 0] });

  /* ---------- the lamp that reads ---------- */
  const arch = new Kit();
  arch
    .beam(9, S.steel, [EYE + p, 1.2, BZ - 1.45], { a: H, pins: [0, 8] })
    .beam(5, S.steel, [EYE, 5.2, BZ - 1.45], { face: 'x', a: Math.PI, pins: [0, 3] })
    .lens([EYE, 4.0, BZ], { face: '-y' });
  const head = rig.add(arch.build(), { from: [0, 8, 0], at: 0.55, out: [0, 1.5, 0] });
  rig.anchor('head', head, [EYE, 4.4, BZ + 0.45]);
  const beam = new Kit().add(P.cyl(0.18, 0.85, 20, 0.42), S.lcd, { at: [0, -0.42, 0], noEdges: true }).build(),
    ray = rig.add(beam, { from: [0, 8, 0], at: 0.8, out: [0, 1.5, 0] });
  ray.position.set(EYE, 3.98, BZ);

  /* ---------- the arm that pushes: a motor turns a wheel, the wheel moves a slide ---------- */
  const mo = new Kit().motor([0, 0, 0], { face: 'x', a: 0, tail: false });
  const motor = rig.add(mo.build(), { from: [0, 3, -9], at: 0.46, out: [0.3, 0.6, -1.4] });
  motor.position.set(PUSH + 0.98, TOP + 0.5, -2.1);
  const hub = rig.add(new Kit().hub(S.a, [0, 0, 0], { face: '-x' }).build(), {
    from: [0, 3, -9],
    at: 0.5,
    out: [0.3, 0.6, -1.4],
  });
  hub.position.set(PUSH + 0.98, TOP + 0.5, -2.1);
  const slide = rig.add(
    new Kit()
      .beam(5, S.steel, [0, 0, -0.35], { face: 'x', a: 0, pins: [4] })
      .beam(3, S.a, [-p, 0, 0], { pins: [1] })
      .build(),
    { from: [0, 3, -9], at: 0.6, out: [0, 0.6, -0.7] },
  );

  /* ---------- the tray for matches, the bin for the rest ---------- */
  const tray = new Kit(),
    TX = PUSH,
    TZ = 1.62;
  tray.put([TX, 0.92, TZ], 'z', 0, k => {
    k.panel(5, 3.4, S.white, [0, -0.12, 0], { face: 'y', d: 0.14, pins: false });
    for (const s of [-1, 1]) k.beam(4, S.a, [s * 1.2, 0.16, 0.75], { face: 'x' });
    k.beam(6, S.a, [-1.25, 0.16, 0.9], { pins: [0, 5] });
  });
  const land = rig.add(tray.build(), { from: [0, -3, 9], at: 0.5, out: [0.3, -0.25, 1.4] });
  rig.anchor('tray', land, [TX + 0.6, 1.1, TZ + 0.9]);
  const bin = new Kit(),
    QX = BX + 1.25;
  bin.add(P.slab(1.1, 1.3, 0.1, 0.06), S.dark, { at: [QX, 0.55, BZ], rot: [H, 0, 0] });
  for (const s of [-1, 1]) bin.panel(2.2, 2.4, S.dark, [QX, 1.05, BZ + s * 0.68], { d: 0.1, pins: true, r: 0.1 });
  bin.panel(2.6, 2.4, S.dark, [QX + 0.58, 1.05, BZ], { face: 'x', d: 0.1, pins: false, r: 0.1 });
  rig.add(bin.build(), { from: [8, 0, 0], at: 0.36, out: [0.7, 0, 0] });

  /* ---------- balls ---------- */
  const herd = new Swarm(N),
    kit = new Kit();
  KIND.forEach((c, i) => {
    kit.ball(INTO[c], [0, 0, 0], BR);
    const id = new Float32Array(kit.id.at(-1).length).fill(i);
    kit.id[kit.id.length - 1] = id;
  });
  const balls = rig.add(herd.dress(kit.build({ lift: true })), { from: [-6, 6, 0], at: 0.75, out: [0, 0.6, 0] });
  rig.anchor('belt', balls, [-1.5, TOP + BR, BZ + 0.3]);
  const pile = INTO.map(slot => {
    const g = new Kit();
    for (const [x, z] of [
      [-0.72, 0.1],
      [0.12, -0.1],
      [0.62, 0.42],
    ])
      g.ball(slot, [TX + x, 0.88 + BR, TZ + z], BR);
    return rig.add(g.build(), { from: [0, 6, 3], at: 0.85, out: [0.3, -0.25, 1.4] });
  });

  /* ---------- the controller counts ---------- */
  const box = new T.Group();
  box.add(new Kit().panelScreen([0, 0, 0], 2.1, 1.5).build());
  const lcd = screen(1.68, 1.08);
  lcd.position.z = 0.118;
  box.add(lcd);
  rig.add(box, { from: [0, -2, 9], at: 0.62, out: [-0.4, -0.1, 1.2] });
  box.position.set(-1.55, 1.12, 1.42);
  box.rotation.x = -0.2;
  const LOOK = ['.####....', '#....#...', '#....#...', '#....#...', '.####....', '....##...', '.....##..'],
    YES = ['........#', '.......##', '......##.', '#....##..', '##..##...', '.####....', '..##.....'];

  /* ---------- running ---------- */
  let wish = 0,
    word = null,
    glow = 0,
    drive = null,
    run = 0;
  const match = KIND.map(k => k === wish),
    TOUR = N * NEAR,
    START = -BX - 0.1;
  rig.want = i => {
    wish = ((i % 3) + 3) % 3;
  };
  const show = w => w !== word && lcd.show((word = w));
  rig.update = ({ th, dt }) => {
    run += ((drive === null ? 0 : th - drive) * RB * 24) / 16 / 1.5;
    drive = th;
    for (let i = 0; i < L; i++) {
      const [x, y, a] = way(i / L + run / len);
      chain.move[i].set(x, y, 0, a);
    }
    for (const o of ends) o.rotation.z = -run / RB;
    let push = 0,
      read = 0;
    KIND.forEach((c, i) => {
      const s = (((i * NEAR + run) % TOUR) + TOUR) % TOUR, // how far this ball has come since the foot of the ramp
        x = START + s,
        m = herd.move[i];
      if (x < EYE - 0.2) match[i] = c === wish;
      read = Math.max(read, 1 - Math.abs(x - EYE) / 0.42);
      if (x < START + 0.001 || s > TOUR - 2.6) {
        const back = TOUR - s; // still on the ramp
        m.set(START - back * Math.cos(RA) + 0.1, TOP + BR - back * Math.sin(RA) * 1.0, BZ, 0);
      } else if (match[i] && x > PUSH - 0.35) {
        const t = clamp((x - PUSH + 0.35) / 1.5), // pushed over the edge, a drop, and into the tray
          e = clamp(t / 0.32),
          f = clamp((t - 0.32) / 0.4);
        m.set(lerp(x, PUSH, 1), TOP + BR - (TOP - 0.85) * f * f, BZ + e * 0.95 + f * 1.1, 0);
        if (t >= 0.99) m.y = -40;
        push = Math.max(push, t < 0.5 ? Math.sin(clamp(t / 0.5) * Math.PI) : 0);
      } else if (x > BX + 0.2) {
        const d = x - BX - 0.2,
          fall = Math.max(0, d - 0.1);
        m.set(BX + 0.2 + Math.min(1.0, d * 0.95), Math.max(0.55 + BR, TOP + BR - fall * fall * 3.2), BZ, 0);
        if (d > 1.7) m.y = -40;
      } else m.set(x, TOP + BR, BZ, 0);
      m.w = -s / BR;
    });
    slide.position.set(PUSH, TOP + BR, BZ - 1.25 + push * 1.05);
    hub.rotation.x = -push * 1.4;
    glow = damp(glow, clamp(read * 2), 18, dt);
    ray.scale.set(0.35 + 0.65 * glow, 1, 0.35 + 0.65 * glow);
    ray.visible = glow > 0.06;
    pile.forEach((o, i) => {
      o.visible = i === wish;
    });
    show(push > 0.05 ? YES : LOOK);
  };
  return rig;
}
