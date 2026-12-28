/* Reverse: a robot on tracks backs up and carries a screen in a frame of beams. My first homepage runs inside the frame,
   so the frame is seen straight from the front; the tracks run backwards with the shaft. */
import * as T from 'three';
import { SLOT as S, print } from '../ink.js';
import * as P from '../parts.js';
import { Kit, Swarm, p } from '../kit.js';
import { Rig, damp } from '../rig.js';

const H = Math.PI / 2,
  W = 9,
  HH = W * 0.625, // the opening, 16:10
  Y = 1.05; // its middle
export const paint = { ground: '#d0f04a' };

export default function monitor() {
  const rig = new Rig({ paint, views: { main: { az: 0, el: 0.13, span: [12.2, 10.6], at: [0.3, 1.05, 0] } } }),
    x = W / 2,
    y0 = Y - HH / 2,
    y1 = Y + HH / 2,
    z = 0.6;

  /* ---------- the frame: two layers of beams round the opening, corners joined with pins ---------- */
  const f = new Kit(),
    X = x + 0.25,
    NV = 13,
    yb = y0 - 0.25,
    yt = yb + (NV - 1) * p;
  f.beam(11, S.white, [-X, yt, z], { pins: [0, 1, 10] }).beam(10, S.white, [-X + 5.5 - 0.5 + 0.5, yt, z], { pins: [0, 8, 9] });
  f.beam(11, S.white, [-X, yb, z], { pins: [0, 1, 10] }).beam(10, S.white, [-X + 5.5, yb, z], { pins: [0, 8, 9] });
  for (const s of [-1, 1]) {
    f.beam(NV - 2, S.steel, [s * X, yb + p, z], { a: H, pins: [0, 5, NV - 3] });
    f.beam(NV, S.dark, [s * (X + p), yb, z - p], { a: H, pins: [0, 1, 11, 12] }).beam(NV, S.dark, [s * X, yb, z - p], { a: H });
    f.beam(3, S.a, [s * (X + p), yb + 2.5, z], { a: H, pins: 'all' });
  }
  f.add(P.slab(W + 0.6, HH + 0.6, 0.3, 0.1), S.black, { at: [0, Y, -0.2] });
  rig.add(f.build(), { from: [0, 9, 0], at: 0.2 });

  /* ---------- eyes on top, that look where the pointer is ---------- */
  const eyes = new Kit().eyes({ gap: 1.56, r: 0.58 });
  const head = rig.add(eyes.build(), { from: [0, 8, 0], at: 0.75 });
  rig.add(new Kit().gear(24, S.steel, [0, yt + 0.42, 0.1], { face: 'y', d: 0.3 }).build(), { from: [0, 8, 0], at: 0.62 });
  const lids = [-1, 1].map(s =>
    rig.add(new Kit().beam(3, S.a, [-p, 0, 0], { pins: [1], d: 0.3 }).build(), { from: [s * 5, 7, 0], at: 0.85 }),
  );

  /* ---------- lamps left and right: they blink while it backs up ---------- */
  const lamp = [-1, 1].map(s => {
    const g = rig.add(new Kit().lens([0, 0, 0]).build(), { from: [s * 9, 0, 0], at: 0.8 });
    g.position.set(s * 3.6, yt + 0.75, z + 0.1);
    return g;
  });

  /* ---------- the undercarriage: a hull, two tracks seen from the front, two motors ---------- */
  const TY = y0 - 1.42,
    RT = 0.8, // radius of the track where it goes round
    LONG = 3.4, // from one end wheel to the other, along z
    hull = new Kit();
  hull.panel(13, 1.9, S.white, [0, TY + 0.02, 1.5], { d: 0.3, r: 0.22 });
  for (const q of [0.8, 0.3]) hull.beam(13, S.dark, [-3, TY + 0.74, q], { face: 'y', pins: [0, 12] });
  for (const s of [-1, 1])
    hull
      .add(P.cyl(0.3, 0.1, 22), S.a, { at: [s * 2.2, TY + 0.02, 1.68], rot: [H, 0, 0] })
      .add(P.cyl(0.19, 0.14, 18), S.b, { at: [s * 2.2, TY + 0.02, 1.7], rot: [H, 0, 0] });
  hull.panel(5.4, 1.2, S.white, [0, TY + 0.02, 1.72], { d: 0.1, r: 0.1, pins: false });
  rig.add(hull.build(), { from: [0, -6, 0], at: 0 });
  const plate = print(2.5, 0.48, (c, w, h) => {
    c.scale(0.01, 0.01);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 40px Anybody, sans-serif';
    c.fillText('KQ 2025', w * 50, h * 50 + 2, w * 96);
  });
  plate.position.set(0, TY + 0.02, 1.776);
  rig.add(plate, { from: [0, -6, 0], at: 0 });

  /* a track is a chain of links; link i sits at a place along the loop and is turned with it */
  const L = 26,
    straight = LONG,
    len = 2 * straight + Math.PI * 2 * RT,
    at = u => {
      // a point on the loop in the plane (forward, up), and the direction of travel
      let s = (((u % 1) + 1) % 1) * len;
      if (s < straight) return [straight / 2 - s, -RT, Math.PI];
      s -= straight;
      if (s < Math.PI * RT) {
        const a = -H - s / RT;
        return [-straight / 2 + RT * Math.cos(a), RT * Math.sin(a), a - H];
      }
      s -= Math.PI * RT;
      if (s < straight) return [-straight / 2 + s, RT, 0];
      s -= straight;
      const a = H - s / RT;
      return [straight / 2 + RT * Math.cos(a), RT * Math.sin(a), a - H];
    };
  const tracks = [-1, 1].map(s => {
    const swarm = new Swarm(L),
      k = new Kit(),
      w = 1.3;
    for (let i = 0; i < L; i++)
      k.add(P.box(len / L - 0.05, 0.14, w), S.black, { id: i })
        .add(P.box(0.1, 0.16, w - 0.12), S.black, { at: [0, 0.13, 0], id: i })
        .add(P.box(0.2, 0.05, 0.16), S.dark, { at: [0.0, 0.1, -w * 0.36], id: i });
    const o = swarm.dress(k.build({ lift: true })),
      g = new T.Group(),
      wheels = new Kit();
    o.rotation.y = -H; // the loop lies in the plane (z, y), forward is +z
    for (const q of [-1, 1]) wheels.wheel([0, 0, (q * LONG) / 2], { face: 'x', r: RT - 0.08, w: 0.9, slot: S.a, tyre: S.dark });
    g.add(o);
    rig.add(g, { from: [s * 9, 0, 0], at: 0.1 });
    g.position.set(s * 4.25, TY - 0.06, -0.35);
    const ends = [-1, 1].map(q => {
      const b = new Kit().gear(24, S.steel, [s * 0.1, 0, 0], { face: 'x', d: 1 }).build();
      b.position.z = (q * LONG) / 2;
      g.add(b);
      return b;
    });
    return { swarm, ends };
  });

  rig.anchor('tl', rig.root, [-x, y1, z - 0.02]);
  rig.anchor('br', rig.root, [x, y0, z - 0.02]);
  /* for the page that lies on the screen: its size, how deep it lies behind the front of the beams, and how far their edges are from its own */
  rig.screen = { x: -x, y: y1, w: W, h: HH, deep: 0.255, gap: { side: X - 0.235 - x, top: yt - 0.235 - y1, low: y0 - yb - 0.235 } };
  let a = 0,
    b = 0;
  rig.groove = 0; // a real page stands on its screen
  rig.update = ({ th, w, t, dt, ptr, still }) => {
    a = still ? 0 : damp(a, ptr.x * 0.5, 5, dt);
    b = still ? 0 : damp(b, ptr.y * 0.22, 5, dt);
    head.position.set(0, yt + 1.22, 0.1);
    head.rotation.set(b, a, 0);
    const shut = !still && t % 3.7 < 0.14;
    lids.forEach((g, i) => {
      const s = i ? 1 : -1,
        up = shut ? 0.1 : 0.86;
      g.position.set(
        s * 0.78 * Math.cos(a) + 0.42 * Math.sin(a),
        yt + 1.22 + up,
        0.1 + 0.44 * Math.cos(a) - s * 0.78 * Math.sin(a),
      );
      g.rotation.set(0, a, s * 0.12);
    });
    const go = th / 6.2;
    for (const { swarm, ends } of tracks) {
      for (let i = 0; i < L; i++) {
        const [q, y, d] = at(i / L - go);
        swarm.move[i].set(q, y, 0, d);
      }
      for (const e of ends) e.rotation.x = (go * len) / RT;
    }
    const blink = w < -0.05 && Math.sin(t * 7) > 0 ? 1.12 : 1;
    for (const g of lamp) g.scale.setScalar(blink);
  };
  return rig;
}
