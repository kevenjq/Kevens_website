/* Side to Side: a rolling road, and a car from the kit that weaves between the cones on it.
   A motor turns the road, and the road turns the wheels. A small motor under the car steers the front wheels along a line past the cones,
   the rear axle runs after them, and no wheel ever slides sideways. An arm on a rail holds the car by its rear axle, or the road would
   carry it off.
   A visitor may take the wheel. The cones are rubber: a wheel presses them flat and climbs over them, and behind it they stand up again. */
import * as T from 'three';
import { SLOT as S } from '../ink.js';
import * as P from '../parts.js';
import { Kit, MINI, Swarm, p } from '../kit.js';
import { Rig, clamp, damp } from '../rig.js';
export { paint } from './emotion.js';
import { paint } from './emotion.js';

const H = Math.PI / 2;
/* the road: a belt round two axles, so high that the cones pass over the base. The car drives to the left, so the top runs to the right */
const BY = 1.74,
  RB = 0.5,
  BX = 2.5,
  WIDE = 2.9,
  FACE = 0.08, // from the middle of a link to where the wheels run
  SIDE = 1.75; // the frames on both sides of it
const RW = 0.62,
  RE = 0.66, // the same wheel, measured to the tips of its tread: that is what rolls
  LONG = 2, // from axle to axle
  TURN = 0.62, // the pins the front wheels turn about, and the levers on them
  LEVER = 0.2;
const RAIL = 3.24, // how high the arm hangs that holds the car, and its length
  ARM = 1.5;
/* a cone: height, and how wide it is at the foot, above the foot and at the tip */
const TALL = 0.6,
  FOOT = 0.24,
  WAIST = 0.19,
  TIP = 0.06,
  FLAT = 0.2, // pressed down to this
  AT = WIDE / 2 - FOOT + 0.02;
/* frames, road and rail share their axles, so they come and go in one piece. Taken apart, the car hangs so high above them */
const WHOLE = { from: [0, 7, 0], at: 0.2, out: [0, 0.5, 0] },
  ABOVE = 1.2;
const LINKS = 32,
  CONES = [2, 10, 18, 26]; // the links they stand on, in turn on the near and the far side

const straight = 2 * BX,
  round = Math.PI * RB,
  len = 2 * (straight + round);
/* a place on the belt, r from the axles: s runs from the left end along the top */
const way = (s, r, v) => {
  s = ((s % len) + len) % len;
  if (s < straight) return v.set(s - BX, r, 0, 0);
  s -= straight;
  if (s < round) return v.set(BX + r * Math.sin(s / RB), r * Math.cos(s / RB), 0, -s / RB);
  s -= round;
  if (s < straight) return v.set(BX - s, -r, 0, Math.PI);
  s -= straight;
  return v.set(-BX - r * Math.sin(s / RB), -r * Math.cos(s / RB), 0, Math.PI - s / RB);
};

export default function car() {
  const rig = new Rig({
    paint,
    views: {
      main: { az: -0.5, el: 0.42, span: [5.9, 5.4], at: [0, 1.6, 0] },
      open: { az: -0.5, el: 0.42, span: [7.3, 6.7], at: [0, 2.15, 0] },
    },
  });
  rig.root.scale.setScalar(MINI);
  rig.add(new Kit().base({ d: 8 }).build(), { from: [0, -7, 0], at: 0 });

  /* ---------- the road: two frames beside it, a drum at each end, and a motor on the axle behind ---------- */
  const legs = new Kit();
  for (const s of [-1, 1]) {
    legs.beam(10, S.white, [-BX, BY, s * SIDE], { pins: [4], full: [2, 6, 9] });
    for (const x of [-1.5, 0.5])
      legs
        .beam(2, S.dark, [x, 0.74, s * SIDE], { a: H, full: [1] })
        .beam(2, S.dark, [x, 1.24, s * (SIDE + 0.32)], { a: H, d: 0.16, pins: 'all' });
  }
  legs
    .beam(2, S.dark, [2, BY, SIDE + 0.32], { d: 0.16, pins: [0] })
    .beam(3, S.dark, [1.5, BY, -SIDE - 0.36], { d: 0.24, pins: [0, 1] });
  rig.add(legs.build(), WHOLE);
  const chain = new Swarm(LINKS),
    links = new Kit(),
    long = len / LINKS;
  for (let id = 0; id < LINKS; id++) {
    /* a link: a plate, the road on it, and a kerb stone at each end */
    links
      .add(P.box(long - 0.05, 0.075, WIDE), S.black, { at: [0, -0.0275, 0], id })
      .add(P.box(long - 0.05, 0.055, WIDE - 0.32), S.black, { at: [0, 0.0375, 0], id, noEdges: true });
    if (id % 4 < 2) links.add(P.box(long - 0.06, 0.02, 0.14), S.white, { at: [0, 0.075, 0], id, noEdges: true });
    for (const s of [-1, 1])
      links.add(P.box(long - 0.05, 0.07, 0.16), id % 2 ? S.a : S.white, { at: [0, FACE - 0.035, s * (WIDE / 2 - 0.08)], id });
  }
  const road = rig.add(new T.Group(), WHOLE);
  road.position.y = BY;
  const motor = new Kit()
    .add(P.slab(1, 1, 0.24, 0.12, { curve: 4 }), S.steel, { at: [BX, 0, -SIDE - 0.61] })
    .add(P.slab(0.9, 0.9, 0.62, 0.2, { bevel: 0.03, curve: 5 }), S.white, { at: [BX, 0, -SIDE - 1.04] })
    .add(P.slab(0.78, 0.78, 0.16, 0.16, { curve: 4 }), S.dark, { at: [BX, 0, -SIDE - 1.43] });
  road.add(chain.dress(links.build({ lift: true })), motor.build());
  rig.anchor('road', road, [0.9, RB + 0.1, WIDE / 2]);
  const cone = new Kit()
      .add(P.cyl(FOOT, 0.1, 20), S.dark, { at: [0, 0.05, 0] })
      .add(P.cyl(WAIST, TALL - 0.1, 20, TIP), S.a, { at: [0, TALL / 2 + 0.05, 0] })
      .add(P.cyl(0.149, 0.12, 20, 0.118), S.white, { at: [0, 0.34, 0] })
      .build(),
    cones = CONES.map((_, i) => {
      const o = i ? cone.clone() : cone;
      road.add(o);
      return o;
    });
  const ends = [-1, 1].map(s => {
    const k = new Kit().gear(12, S.steel, [0, 0, 0], { d: WIDE - 0.3 });
    if (s < 0) k.axle(4.5).bush([0, 0, -SIDE - 0.36], { half: true, slot: S.dark });
    else k.axle(5.8, [0, 0, -0.5]).bush([0, 0, -SIDE - 1.6], { half: true, slot: S.a });
    const o = k.bush([0, 0, SIDE + (s < 0 ? 0.36 : 0.52)], { half: true, slot: S.dark }).build();
    o.position.x = s * BX;
    road.add(o);
    return o;
  });

  /* ---------- the car: nose to the left. Two beams from end to end, everything else stands on them ---------- */
  const frame = new T.Group(),
    chassis = new Kit();
  frame.rotation.order = 'YXZ';
  for (const s of [-1, 1]) {
    chassis
      .beam(7, S.dark, [-1.5, 0, s * 0.4], { d: 0.24, pins: [0, 2, 6] })
      .beam(3, S.a, [-0.7, 0.385, s * 0.285], { face: 'y', pins: [0], d: 0.3 })
      .beam(2, S.dark, [1.5, 0.505, s * 0.4], { a: H, d: 0.24 })
      .add(P.cyl(0.13, 0.1, 16), S.b, { at: [-2.13, 0.14, s * 0.34], rot: [0, 0, H] });
  }
  chassis
    .beam(3, S.dark, [-1.82, 0, p], { face: 'x', pins: [0, 2], d: 0.16 })
    .panel(2.27, 2.0, S.white, [-1.49, 0.33, 0], { face: 'y', d: 0.18, pins: false })
    .add(P.slab(0.2, 1.1, 0.24, 0.08), S.a, { at: [-2.01, 0.14, 0], rot: [H, 0, 0] })
    .axle(2 * TURN, [-1, 0, 0])
    .add(P.slab(0.48, 0.23, 0.335, 0.06, { curve: 3 }), S.steel, { at: [1.01, 0.4075, 0.405], rot: [H, 0, 0] })
    .add(P.slab(0.48, 0.32, 0.335, 0.06, { curve: 3 }), S.steel, { at: [1.01, 0.4075, -0.36], rot: [H, 0, 0] })
    .beam(5, S.a, [1.5, 1.365, 1], { face: 'y', a: H, d: 0.24, pins: [1, 3] })
    .beam(2, S.steel, [0.28, 0.77, 0], { a: 1.2, d: 0.7 })
    .ball(S.d, [-0.33, 0.912, 0], 0.38)
    .add(P.slab(0.5, 0.35, 0.55, 0.05, { curve: 3 }), S.white, { at: [-0.58, 0.025, 0] }) // the motor that steers, and its gearbox under the axle
    .add(P.slab(0.62, 0.36, 0.05, 0.1, { curve: 3 }), S.dark, { at: [-0.86, -0.17, 0], rot: [H, 0, 0] })
    .add(P.slab(0.34, 0.2, 0.44, 0.08), S.black, { at: [-0.6, 0.952, 0] });
  rig.add(frame, { from: [0, 8, 0], at: 0.6, out: [0, WHOLE.out[1] + ABOVE, 0] });
  frame.add(chassis.build());
  rig.anchor('car', frame, [-0.3, 1.1, 0.2]);
  /* the rear axle turns as one: wheels, the ball the arm holds it by, and a gear that drives the engine */
  const rear = new Kit()
    .axle(1.86)
    .add(P.ball(0.17, 14, 8), S.steel, { noEdges: true })
    .gear(14, S.steel, [0, 0, 0.225], { d: 0.08 });
  for (const s of [-1, 1]) rear.wheel([0, 0, s * 0.78], { r: RW, w: 0.44 });
  const back = rear.build();
  back.position.x = 1;
  const MESH = Math.acos(0.03 / 0.8125), // where the gear of the engine sits on it
    crank = new Kit().gear(12, S.white, [0, 0, 0.14], { d: 0.24 }).axle(1.1);
  for (const s of [-1, 1]) crank.bush([0, 0, s * 0.4], { half: true });
  const turning = crank.build();
  turning.position.set(1.03, 0.8125 * Math.sin(MESH), 0);
  frame.add(back, turning);
  /* the front wheels: each turns about an upright pin at the end of the axle */
  const steered = [-1, 1].map(s => {
    const g = new T.Group(),
      o = new Kit()
        .wheel([0, 0, s * 0.32], { r: RW, w: 0.38 })
        .axle(0.38, [0, 0, s * 0.26])
        .build();
    g.add(o);
    g.position.set(-1, 0, s * TURN);
    frame.add(g);
    return { g, o };
  });
  /* What turns them: each pin has a lever, a rod under the beams joins the two, and the lever of the motor moves the rod.
     All three are equally long, so the rod only slides. Here z looks up: every part turns about its own */
  const linkage = new Swarm(4),
    levers = new Kit();
  for (let id = 0; id < 3; id++) {
    const up = id < 2 ? 0.1 : -0.235; // the lever of the motor is low, between the beams
    levers
      .add(P.slab(LEVER + 0.12, 0.08, 0.08, 0.04, { curve: 3 }), S.a, { at: [-LEVER / 2 - 0.02, 0, up], id })
      .add(P.cyl(0.033, up + 0.42, 8), S.steel, { at: [-LEVER, 0, (up - 0.34) / 2], rot: [H, 0, 0], id, noEdges: true });
    if (id < 2) levers.add(P.cyl(0.09, 0.44, 16), S.steel, { rot: [H, 0, 0], id });
    else levers.add(P.cyl(0.06, 0.1, 10), S.steel, { at: [0, 0, -0.23], rot: [H, 0, 0], id });
    levers.add(P.cyl(0.075, 0.07, 10), S.steel, { at: [0, (id - 1) * TURN, -0.33], rot: [H, 0, 0], id: 3 });
  }
  levers.add(P.cyl(0.04, 2 * TURN, 8), S.steel, { at: [0, 0, -0.33], id: 3, noEdges: true });
  const steering = linkage.dress(levers.build({ lift: true }));
  steering.rotation.x = -H;
  frame.add(steering);
  linkage.move[0].set(-1, -TURN, 0, 0);
  linkage.move[1].set(-1, TURN, 0, 0);
  linkage.move[2].set(-1, 0, 0, 0);

  /* ---------- what holds the car: a rail across the road, and an arm that slides on it ---------- */
  const rail = new Kit();
  for (const s of [-1, 1]) rail.beam(6, S.dark, [BX, 0.74, s * SIDE], { a: H, pins: [0] });
  rail.axle(4.1, [BX, RAIL, 0], { slot: S.steel }).beam(8, S.white, [BX, 3.73, SIDE], { face: 'y', a: H, pins: [0, 7] });
  rig.add(rail.build(), WHOLE);
  /* The arm ends in a hook round the ball. One lip lies on the ball, on the side of the rail: that carries the arm. The other one is
     low, and between them it is just open enough: when the car is lifted, the ball leaves to the upper left and the arm stays on its rail */
  const hook = new T.Shape(),
    LIPS = [Math.PI / 4, 1.11 * Math.PI],
    lip = (a, from, to) => hook.absarc(0.215 * Math.cos(a), 0.215 * Math.sin(a), 0.035, from, to, false);
  hook.moveTo(0.33, -0.19);
  hook.lineTo(0.33, 0.187);
  lip(LIPS[0], H, LIPS[0] + Math.PI);
  hook.absarc(0, 0, 0.18, LIPS[0], LIPS[1] - P.TAU, true);
  lip(LIPS[1], LIPS[1] - Math.PI, LIPS[1]);
  hook.absarc(0, 0, 0.25, LIPS[1], 1.6 * Math.PI, false);
  hook.closePath();
  const tow = rig.add(
    new Kit()
      .bush([0, 0, 0.36])
      .bush([0, 0, -0.36])
      .beam(3, S.a, [0, 0, 0], { a: Math.PI, d: 0.24 })
      .add(P.extrude(hook, 0.13), S.a, { at: [-ARM, 0, 0], rot: [0, 0, -0.17] })
      .build(),
    WHOLE,
  );
  rig.anchor('arm', tow, [-0.1, 0.15, 0.2]);

  /* ---------- the line: the front axle swings away from every cone. One swing takes two cones ---------- */
  const SPEED = 0.85, // of the road, for each turn of the shaft
    EDGE = 0.34, // so far out, and the wheels still run on the road
    WAVE = (4 * Math.PI) / len,
    LATE = BX - 0.95 + 0.35 - (CONES[0] * len) / LINKS, // the line swings a little late, because the rear axle cuts the corner
    LOCK = 0.3, // the front wheels turn no further
    EAGER = 2.2;
  let run = 0,
    zf = -EDGE * Math.cos(WAVE * LATE), // the front axle, how steeply it moves, and the rear axle
    slope = 0,
    zr = 0,
    steer = null,
    gas = 0,
    turned = 0,
    idle = 0,
    rollF = 0,
    rollR = 0;
  const heading = () => Math.asin(clamp((zf - zr) / LONG, -0.3, 0.3)),
    /* a wheel meets a cone: 1 it passes beside it, 2 it runs over it. Two for each cone, front and rear */
    met = new Uint8Array(CONES.length * 2),
    ROOM = [AT - FOOT - 1.14, AT - FOOT - 1.01], // how far out an axle may be without touching a cone
    MEET = RE + TIP + 0.01,
    REAR = BX - ARM + 0.02, // where the rear axle stands on the road
    spot = new T.Vector4();
  let fore = REAR - LONG; // and the front axle
  rig.hits = 0;
  rig.steer = v => {
    steer = v == null ? null : clamp(v, -1, 1);
  };
  const cross = i => ((((CONES[i] * long + run) % len) + len) % len) - BX; // where on the road a cone is; beyond the right end it is on its way back
  const drive = ds => {
    run += ds;
    if (ds < 0) return; // only for a moment, while the pages change
    const a = WAVE * (run - LATE),
      mine = steer !== null,
      z = mine ? steer * EDGE : -EDGE * Math.cos(a),
      v = mine ? 0 : EDGE * WAVE * Math.sin(a),
      bend = mine ? 0 : EDGE * WAVE * WAVE * Math.cos(a),
      yaw = heading();
    slope += (bend + 2 * EAGER * (v - slope) + EAGER * EAGER * (z - zf)) * ds;
    slope = clamp(slope, Math.tan(yaw - LOCK), Math.tan(yaw + LOCK));
    zf += slope * ds;
    zr += Math.tan(yaw) * ds;
    rollF += (ds * Math.hypot(1, slope)) / RE;
    rollR += ds / Math.cos(yaw) / RE;
    fore = REAR - LONG * Math.cos(yaw);
    for (let i = 0; i < met.length; i++) {
      const side = i & 2 ? -1 : 1,
        n = i & 1,
        out = side * (n ? zr : zf);
      if (Math.abs(cross(i >> 1) - (n ? REAR : fore)) > MEET) met[i] = 0;
      else if (!met[i]) {
        met[i] = out > ROOM[n] ? 2 : 1;
        if (met[i] > 1) rig.hits++;
      }
      if (met[i] === 1 && out > ROOM[n]) {
        // a wheel cannot be pushed sideways into a cone that stands beside it
        if (n) zr = side * ROOM[n];
        else {
          zf = side * ROOM[n];
          slope = 0;
        }
      }
    }
  };
  for (let i = 0; i < 900; i++) drive(len / 450); // two rounds, so that the car is on its line when it is first seen
  run = rollF = rollR = rig.hits = 0;

  /* the tread of a wheel is this high above the road, d in front of its middle or behind it */
  const under = d => (d >= RE ? 9 : d > 0 ? RE - Math.sqrt(RE * RE - d * d) : 0),
    /* the outline of a cone, how far out and how high, with a little to spare */
    OUT = [TIP + 0.02, 0.145, WAIST + 0.02, FOOT + 0.02],
    HIGH = [TALL, 0.35, 0.1, 0.1],
    /* a wheel at distance d: how far a cone lifts it that is as flat as it gets, and how much is left of the cone */
    lifted = d => {
      let m = 0;
      for (let i = 0; i < 4; i++) m = Math.max(m, HIGH[i] * FLAT - under(d - OUT[i]));
      return m;
    },
    squeezed = (d, up) => {
      let m = 1;
      for (let i = 0; i < 4; i++) m = Math.min(m, (under(d - OUT[i]) + up) / HIGH[i]);
      return m;
    };

  rig.update = ({ w = 0, dt, still }) => {
    /* whoever steers steps on the gas as well, unless the road is fast already */
    gas = damp(gas, steer === null ? 0 : 1, 4, dt);
    const down = clamp(1 - rig.o * 6), // taken apart, the car is lifted off the road, and nothing is driven any more
      go = w * down,
      ds = go * dt * SPEED * (1 + 1.4 * gas * Math.min(1, 1 / Math.abs(go || 1))),
      n = Math.ceil(Math.abs(ds) / 0.04);
    for (let i = 0; i < n; i++) drive(ds / n);
    for (let i = 0; i < LINKS; i++) way(i * long + run, RB, chain.move[i]);
    for (const o of ends) o.rotation.z = -run / RB;

    /* a wheel on a cone lifts its whole side of the car */
    let up = 0,
      side = 0;
    for (let i = 0; i < met.length; i++)
      if (met[i] > 1) {
        const h = lifted(Math.abs(cross(i >> 1) - (i & 1 ? REAR : fore)));
        if (h > up) {
          up = h;
          side = i & 2 ? -1 : 1;
        }
      }
    up *= down;
    /* when it is lifted off, the ball has to get out of the hook: the car goes a little to the left first, and ends right above its place */
    const high = frame.parent.position.y - tow.parent.position.y,
      aside = -0.64 * high * clamp(1 - high / ABOVE) ** 2;
    for (let i = 0; i < cones.length; i++) {
      let k = 1;
      for (let n = 0; n < 2; n++)
        if (met[i * 2 + n] > 1)
          k = Math.min(k, squeezed(Math.abs(cross(i) - (n ? REAR : fore) - aside), ((i & 1 ? -1 : 1) === side ? up : 0) + high));
      const o = cones[i];
      way(CONES[i] * long + run, RB + FACE, spot);
      o.position.set(spot.x, spot.y, i & 1 ? -AT : AT);
      o.rotation.z = spot.w;
      o.scale.y = Math.max(FLAT, k);
    }

    const yaw = heading(),
      y = BY + RB + FACE + RE + up / 2,
      a = Math.asin((RAIL - y) / ARM),
      x = BX - ARM * Math.cos(a);
    tow.position.set(BX, RAIL, zr);
    tow.rotation.z = a;
    frame.position.set(x + aside - Math.cos(yaw), y, zr + Math.sin(yaw));
    frame.rotation.set((-side * up) / 1.72, yaw, 0);
    back.rotation.z = rollR;
    turning.rotation.z = P.mesh(MESH, rollR, 14, 12);
    /* on a road that stands still the wheels turn to where somebody steers, and wait */
    idle = still ? 1 : damp(idle, Math.abs(go) < 0.05 && steer !== null ? 1 : 0, 8, dt);
    const want = Math.atan(slope) - yaw,
      aim = steer === null ? want : want + (steer * 0.9 * LOCK - want) * idle;
    turned = still ? aim : damp(turned, aim, 16, dt);
    for (const { g, o } of steered) {
      g.rotation.y = turned;
      o.rotation.z = rollF;
    }
    for (let i = 0; i < 3; i++) linkage.move[i].w = turned;
    linkage.move[3].set(-1 - LEVER * Math.cos(turned), -LEVER * Math.sin(turned), 0, 0);
  };
  return rig;
}
