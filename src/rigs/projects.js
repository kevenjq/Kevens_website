/* First gear: the robots of my projects on one conveyor, each the emblem of a project.
   A motor behind the belt turns one of its rollers. The robots stand on the belt and go exactly as far as it runs;
   the robot in front can be taken apart. */
import * as T from 'three';
import { SLOT as S } from '../ink.js';
import * as P from '../parts.js';
import { Kit, MINI as K, Swarm, M, p, pose } from '../kit.js';
import { Rig, damp, clamp } from '../rig.js';

const H = Math.PI / 2,
  NEAR = 6.1, // the least distance from robot to robot
  END = 30, // so far out nothing is in the picture any more, from whichever side one looks
  TOP = -0.36,
  WIDE = 2.75, // the belt
  R = 0.172, // its rollers
  LINK = 0.5,
  PIECE = 15 * p * K, // one length of rail
  DRIVE = 1; // the roller that the motor turns
/* the robots in the order of the belt, each fetched when it is needed */
const LOAD = [
  () => import('./tailor.js'),
  () => import('./archive.js'),
  () => import('./emotion.js'),
  () => import('./queens.js'),
  () => import('./recorder.js'),
  () => import('./scraper.js'),
  () => import('./camera.js'),
  () => import('./houses.js'),
  () => import('./car.js'),
];
/* whole numbers whose distance from zero is a to b */
const span = (a, b) => Array.from({ length: 2 * b + 1 }, (_, i) => i - b).filter(i => Math.abs(i) >= a);

export default async function projects(parts) {
  const minis = [];
  const first = await LOAD[0]();
  const rig = new Rig({
    paint: first.paint,
    views: () => {
      const v = minis[rig.i]?.views;
      return v ? (rig.isOpen && v.open) || v.main : { az: -0.46, el: 0.36, span: [5.6, 5.2], at: [0, 1.6, 0] };
    },
  });
  rig.i = 0;
  rig.pos = 0;
  rig.isOpen = false;
  rig.minis = minis;
  rig.cut = true; // only seen beside the words

  /* ---------- the conveyor: rails of beams end to end. Bent beams join them and are their legs ---------- */
  const at = (TOP - 0.24) / K,
    z = (WIDE / 2 + 0.19) / K,
    under = { from: [0, -6, 0], at: 0 },
    /* one length, as it is drawn for somebody in front of it or behind it: on the other side, which he cannot see, the rail is a plain bar */
    length = front => {
      const k = new Kit();
      for (const s of [-1, 1]) {
        const face = s > 0 ? 'z' : '-z',
          seen = front === s > 0;
        k.beam(15, S.white, [-7 * p * s, at, s * z], { face, ...(seen ? { pins: [0, 14] } : { full: [...Array(15).keys()] }) })
          .bent(
            [
              [0, 0],
              [2 * s, 0],
              [2 * s, -5],
            ],
            S.dark,
            [-9 * p, at, s * (z - p)],
            { face, full: [0, 1, 2] },
          )
          .beam(5, S.steel, [-7 * p, at - 5 * p - 0.475, s * (z + 0.08)], { face: 'y', a: s * H, pins: [1] });
      }
      return k.build();
    },
    lengths = [length(true), length(false)],
    rails = span(0, 6).map((i, k) => {
      const g = new T.Group();
      g.add(...lengths.map(o => (k ? o.clone() : o)));
      g.scale.setScalar(K);
      g.position.x = i * PIECE;
      return rig.add(g, under);
    });
  /* rollers on axles in every fifth hole, and a belt of links that lies on them. What is far out is a body of its own:
     it is only drawn when somebody looks along the belt */
  const long = 2 * z + 0.96,
    lying = g => g.rotateX(H).toNonIndexed(),
    rollers = [span(0, 9), span(10, 18)].map(list => {
      const swarm = new Swarm(list.length),
        k = new Kit();
      list.forEach((i, id) => {
        k.set('roller', () => lying(P.cyl(R / K, (WIDE - 0.3) / K, 14)), S.steel, pose(), { id })
          .set('axle' + long, () => P.axle(long, 0.128), S.black, pose([0, 0, 0.08]), { id })
          .set('ring', () => lying(P.ring(0.22, 0.1, 0.2, 14)), S.a, pose([0, 0, z + 0.36]), { id });
        /* behind they are flat, so that nobody in front sees them over the belt */
        if (i !== DRIVE) k.set('ring-', () => lying(P.ring(0.22, 0.1, 0.1, 14)), S.a, pose([0, 0, -z - 0.29]), { id });
        else k.add(P.gear(8, M, 0.3), S.black, { id, at: [0, 0, -z - 0.42] });
      });
      const o = new T.Group();
      o.add(swarm.dress(k.build({ lift: true })));
      o.scale.setScalar(K);
      return Object.assign(rig.add(o, under), { list, swarm });
    });
  const bands = [span(0, 32), span(33, 66)].map(list => {
    const k = new Kit();
    for (const i of list)
      k.add(P.box(LINK - 0.05, 0.055, WIDE), S.black, { at: [i * LINK, TOP - 0.0375, 0] }).add(
        P.box(0.08, 0.06, WIDE - 0.2),
        S.dark,
        { at: [i * LINK, TOP - 0.02, 0], noEdges: true },
      );
    return rig.add(k.build(), { from: [-30, 0, 0], at: 0.15 });
  });

  /* ---------- the motor behind it: twenty teeth to the eight on the axle of a roller, held by a beam on the rail ---------- */
  const drive = new T.Group(),
    dx = DRIVE * 5 * p,
    big = new Kit().gear(20, S.a, [0, 0, 0], { d: 0.3 }).axle(0.9, [0, 0, -0.2]).build();
  drive.add(
    new Kit()
      .motor([dx, at - 14 * M, -z - 1.24], { tail: false, plug: false })
      .beam(3, S.dark, [dx - 3 * p, at, -z - p], { face: '-z', a: -H, pins: 'all' })
      .build(),
    big,
  );
  big.position.set(dx, at - 14 * M, -z - 0.42);
  drive.scale.setScalar(K);
  rig.add(drive, under);

  /* ---------- the robots ---------- */
  const holder = LOAD.map(() => {
      const g = new T.Group();
      return rig.add(g, { from: [0, 7, 0], at: 0.3 });
    }),
    wide = [], // how far each of them reaches to the side, for the camera
    spot = LOAD.map(() => null); // where it stands, from the middle of the picture; null: it is not on the belt
  rig.fetch = async i => {
    if (minis[i]) return minis[i];
    const m = await (await LOAD[i]()).default(parts);
    if (minis[i]) return minis[i];
    m.assemble(1);
    const box = new T.Box3();
    m.root.updateMatrixWorld(true);
    m.root.traverse(g => g.fill && box.expandByObject(g.fill));
    wide[i] = Math.max(2.2, 0.9 * Math.max(-box.min.x, box.max.x) + 0.5 * Math.max(-box.min.z, box.max.z)) + 0.2; // some parts reach out
    minis[i] = m;
    holder[i].add(m.root);
    return m;
  };
  await rig.fetch(0);
  spot[0] = 0;

  let want = 0, // who was asked for last
    was = 0, // who was in front before
    call = false,
    belt = 0, // how far it has run
    gap = NEAR, // from robot to robot
    v = 0,
    half = 0, // half the width of the picture
    cos = 1; // and how much of the way along the belt goes across it
  /* how far out something that reaches w to the side has left the picture */
  const out = w => Math.min(END, (half + w) / cos);
  /* bring robot i. The belt starts as soon as it is there */
  rig.go = async i => {
    want = i;
    rig.isOpen = false;
    if (!minis[i]) await rig.fetch(i);
    if (want !== i) return;
    rig.i = i;
    call = true;
  };
  rig.take = open => {
    rig.isOpen = open;
  };
  /* the robot that is asked for is put on the belt where nobody sees it, behind those that are in the picture. Those in between go by */
  const line = (a, b) => {
    const j = rig.i,
      dir = j > was ? 1 : -1,
      now = half;
    half *= Math.max(1, b.span[0] / a.span[0], b.span[1] / a.span[1]); // the picture may grow on the way
    spot.forEach((x, k) => {
      if (k !== j && x !== null && Math.abs(x) >= out(wide[k])) spot[k] = null;
    });
    gap = Math.max(NEAR, out(wide[j]));
    for (let k = j === was ? j : was + dir; spot[j] === null; k += dir)
      if (minis[k] && spot[k] === null)
        spot[k] =
          dir * spot.reduce((q, x, i) => (x === null ? q : Math.max(q, dir * x + Math.max(NEAR, out(wide[i])))), out(wide[k]));
    half = now;
  };
  const o = LOAD.map(() => 0),
    aside = {}, // what the robots get that are not in front: nobody points at them
    nobody = { x: 0, y: 0 };
  let seen = rig.views();
  rig.update = s => {
    const view = rig.views();
    half = ((s.reach ?? 12) - 2) * Math.cos(view.az);
    cos = Math.max(0.01, Math.abs(Math.cos(s.az ?? view.az)));
    if (call) {
      if (s.still || !rig.k) {
        spot.fill(null);
        spot[rig.i] = v = 0;
      } else line(seen, view);
      was = rig.i;
      call = false;
    }
    seen = view;
    /* the belt; everything that stands on it goes along */
    const j = rig.i,
      d = spot[j] / gap,
      max = (2.1 + Math.abs(d) * 0.8) * Math.min(1, Math.sqrt(14 / gap));
    v = damp(v, clamp(d * 5, -max, max), 7, s.dt);
    let run = -v * gap * s.dt;
    if (s.still || (Math.abs(d) < 0.0006 && Math.abs(v) < 0.01)) {
      run = -spot[j];
      v = 0;
    }
    belt += run;
    for (let i = 0; i < spot.length; i++) {
      if (spot[i] === null) continue;
      const gone = i !== j && spot[i] * run > 0 && Math.abs(spot[i]) >= out(wide[i]);
      spot[i] = gone ? null : spot[i] + run;
    }
    rig.pos = j - spot[j] / gap;
    rig.moving = Math.abs(rig.i - rig.pos) > 0.02;
    /* when the machine comes together the belt lies on the rails while these still rise, and a robot jumps off it, not through it */
    const rise = rails[0].parent.position.y;
    for (const g of bands) g.position.set(belt % LINK, rise, 0);
    for (const { list, swarm } of rollers)
      for (let i = 0; i < list.length; i++) swarm.move[i].set(list[i] * 5 * p, at, 0, -belt / R);
    big.rotation.z = P.mesh(-H, -belt / R, 8, 20);
    const far = out(1.7);
    rollers[1].visible = bands[1].visible = far > 15.5;
    const front = Math.cos(s.az ?? view.az) > 0;
    for (const g of rails) {
      g.visible = Math.abs(g.position.x) < far + 3.5;
      g.children[0].visible = front; // they change when one looks along the belt, and then the outside of neither rail can be seen
      g.children[1].visible = !front;
    }
    Object.assign(aside, s).ptr = nobody;
    for (let i = 0; i < spot.length; i++) {
      const m = minis[i],
        w = i === j && rig.isOpen && !rig.moving ? 1 : 0;
      if (!m) continue;
      holder[i].visible = spot[i] !== null && Math.abs(spot[i]) < out(wide[i]);
      if (spot[i] !== null) holder[i].position.x = spot[i];
      holder[i].position.y = TOP + 0.01 + Math.max(0, 1.5 * (rise - holder[i].parent.position.y));
      o[i] = s.still ? w : clamp(damp(o[i], w, 5, s.dt));
      if (Math.abs(o[i] - m.o) > 0.0005 || (w === 0 && m.o > 0 && o[i] < 0.001)) m.open(o[i] < 0.001 ? 0 : o[i]);
      if (holder[i].visible) m.update(i === j ? s : aside);
    }
  };
  rig.anchorsOf = i => minis[i]?.anchors || {};
  return rig;
}
