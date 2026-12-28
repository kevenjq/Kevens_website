/* First gear: six robots on one conveyor, each the emblem of a project.
   The belt is geared to the shift from one to the next; the robot in front can be taken apart. */
import * as T from 'three';
import { SLOT as S } from '../ink.js';
import * as P from '../parts.js';
import { Kit, MINI as K, Swarm, p } from '../kit.js';
import { Rig, damp, clamp } from '../rig.js';

const NEAR = 6.1, // the least distance from robot to robot
  TOP = -0.36,
  WIDE = 2.75, // the belt
  R = 0.26,
  LINK = 0.5,
  PIECE = 15 * p * K; // one length of rail
/* the six in the order of the belt, each fetched when it is needed */
const LOAD = [
  () => import('./emotion.js'),
  () => import('./queens.js'),
  () => import('./recorder.js'),
  () => import('./scraper.js'),
  () => import('./camera.js'),
  () => import('./car.js'),
];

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

  /* ---------- the conveyor: rails of beams end to end, legs, axles in every fifth hole, a belt of links ---------- */
  const at = (TOP - 0.24) / K,
    z = (WIDE / 2 + 0.19) / K,
    piece = new Kit();
  piece
    .beam(15, S.white, [-7 * p, at, z], { pins: [0, 14] })
    .beam(15, S.white, [-7 * p, at, -z], { full: [...Array(15).keys()] })
    .beam(5, S.dark, [-2 * p - 7.5 * p, at, z - p], { pins: [] })
    .beam(6, S.dark, [-7.5 * p, at, z - p], { a: -Math.PI / 2, full: [0, 1] })
    .beam(6, S.dark, [-7.5 * p, at, p - z], { a: -Math.PI / 2, full: [0, 1, 2] })
    .beam(5, S.steel, [-7.5 * p, at - 5 * p - 0.24, z - 0.02], { face: 'y', a: Math.PI / 2, pins: [1] });
  const piece0 = piece.build(),
    rails = [];
  for (let i = -5; i <= 5; i++) {
    const g = new T.Group();
    g.add(i === -5 ? piece0 : piece0.clone());
    g.scale.setScalar(K);
    g.position.x = i * PIECE;
    rig.add(g, { from: [0, -6, 0], at: 0.02 * Math.abs(i) });
    rails.push(g);
  }
  const N = 33,
    axles = new Swarm(N),
    k = new Kit();
  for (let i = 0; i < N; i++) {
    const id = { id: i };
    k.add(P.cyl(0.19, (WIDE - 0.3) / K, 14), S.steel, { ...id, rot: [Math.PI / 2, 0, 0] })
      .add(P.axle(0.4, 0.128), S.black, { ...id, at: [0, 0, z + 0.36] })
      .add(P.ring(0.22, 0.1, 0.2, 14), S.a, { ...id, at: [0, 0, z + 0.36], rot: [Math.PI / 2, 0, 0] });
  }
  const spin = new T.Group();
  spin.add(axles.dress(k.build({ lift: true })));
  spin.scale.setScalar(K);
  rig.add(spin, { from: [0, -6, 0], at: 0.12 });
  const belt = new Kit(),
    links = 100;
  for (let i = 0; i < links; i++) {
    const x = (i - links / 2) * LINK;
    belt
      .add(P.box(LINK - 0.05, 0.08, WIDE), S.black, { at: [x, TOP - 0.05, 0] })
      .add(P.box(0.08, 0.05, WIDE - 0.2), S.dark, { at: [x, TOP - 0.015, 0], noEdges: true });
  }
  const band = rig.add(belt.build(), { from: [-30, 0, 0], at: 0.15 });

  /* ---------- the robots ---------- */
  const holder = LOAD.map(() => {
    const g = new T.Group();
    rig.add(g, { from: [0, 7, 0], at: 0.3 });
    g.position.y = TOP + 0.01;
    return g;
  });
  rig.fetch = async i => {
    if (minis[i]) return minis[i];
    const m = await (await LOAD[i]()).default(parts);
    if (minis[i]) return minis[i];
    minis[i] = m;
    holder[i].add(m.root);
    m.assemble(1);
    return m;
  };
  await rig.fetch(0);

  /* go to robot i; the belt carries everything along */
  rig.go = async i => {
    rig.i = i;
    rig.isOpen = false;
    await rig.fetch(i);
  };
  rig.take = open => {
    rig.isOpen = open;
  };
  let v = 0;
  const o = new Array(LOAD.length).fill(0);
  rig.update = s => {
    const d = rig.i - rig.pos,
      max = 2.1 + Math.abs(d) * 0.8,
      reach = s.reach || 12,
      gap = Math.max(NEAR, reach + 0.4); // the next robot waits just outside the picture
    v = damp(v, clamp(d * 5, -max, max), 7, s.dt);
    if (s.still || (Math.abs(d) < 0.0006 && Math.abs(v) < 0.01)) {
      rig.pos = rig.i;
      v = 0;
    } else rig.pos += v * s.dt;
    rig.moving = Math.abs(rig.i - rig.pos) > 0.02;
    const x = -rig.pos * gap;
    band.position.x = x % LINK;
    for (let i = 0; i < N; i++) axles.move[i].set((i - 16) * 5 * p, at, 0, -x / R);
    rails.forEach(g => {
      g.visible = Math.abs(g.position.x) < reach + PIECE;
    });
    LOAD.forEach((_, i) => {
      const m = minis[i],
        X = (i - rig.pos) * gap;
      holder[i].position.x = X;
      holder[i].visible = Math.abs(X) < reach;
      if (!m) return;
      const w = i === rig.i && rig.isOpen && !rig.moving ? 1 : 0;
      o[i] = s.still ? w : clamp(damp(o[i], w, 5, s.dt));
      if (Math.abs(o[i] - m.o) > 0.0005 || (w === 0 && m.o > 0 && o[i] < 0.001)) m.open(o[i] < 0.001 ? 0 : o[i]);
      if (holder[i].visible) m.update(i === rig.i ? s : { ...s, ptr: { x: 0, y: 0 } });
    });
  };
  rig.anchorsOf = i => minis[i]?.anchors || {};
  return rig;
}
