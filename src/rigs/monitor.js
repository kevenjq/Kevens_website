/* Reverse: a robot on tracks backs up and carries a screen in a frame of beams. My first homepage runs inside the frame,
   so the frame is seen straight from the front. A motor behind the screen turns the axle at the back, two wheels on it pull the tracks,
   and because the shaft turns backwards, so does all of that. A small motor on the back of the screen turns its head,
   and the lids over its eyes turn on an axle through that. */
import { SLOT as S, print } from '../ink.js';
import * as P from '../parts.js';
import { Kit, Swarm, p, pose } from '../kit.js';
import { Rig, damp } from '../rig.js';

const { TAU } = P,
  H = Math.PI / 2,
  W = 9,
  HH = W * 0.625, // the opening, 16:10
  Y = 1.05; // its middle
const ALL = Array.from({ length: 13 }, (_, i) => i); // no holes where nobody can see them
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
    f.beam(NV, S.dark, [s * (X + p), yb, z - p], { a: H, pins: [0, 1, 11, 12] }).beam(NV, S.dark, [s * X, yb, z - p], {
      a: H,
      full: ALL,
    });
    f.beam(3, S.a, [s * (X + p), yb + 2.5, z], { a: H, pins: 'all' });
    f.add(P.box(0.36, NV * p, 0.01), S.black, { at: [s * X, (yb + yt) / 2, z - p / 2], noEdges: true }); // between the two: so its holes look deep
  }
  f.add(P.slab(2 * X + 0.47, HH + 0.6, 0.3, 0.1), S.black, { at: [0, Y, -0.3] });
  for (const s of [-1, 1])
    for (const y of [yb + p, yt - p]) f.add(P.cyl(0.15, 0.04, 16), S.dark, { at: [s * X, y, -0.46], rot: [H, 0, 0] });
  /* behind the top: what joins its two halves and carries the head, and what the lamps stand on */
  f.beam(5, S.black, [-1, yt, z - p], { face: 'y', full: [0, 1, 3, 4] });
  for (const s of [-1, 1]) f.beam(3, S.black, [s * 3.6 - p, yt, z - p], { face: 'y', full: ALL });
  /* on the back of the screen a small motor for the wheel under the head */
  f.add(P.slab(0.84, 0.6, 0.88, 0.1, { curve: 3 }), S.steel, { at: [0, yt - 0.29, -0.9] });
  f.add(P.slab(0.76, 0.3, 0.8, 0.08, { curve: 3 }), S.dark, { at: [0, yt - 0.745, -0.86] });
  for (const i of [-1, 0, 1]) f.add(P.box(0.05, 0.34, 0.03), S.black, { at: [i * 0.17, yt - 0.29, -1.345] });
  rig.add(f.build(), { from: [0, 9, 0], at: 0.2 });

  /* ---------- eyes on top, that look where the pointer is: the wheel turns them, the ball on it lets them nod.
     The head sits on the wheel and the lids on the head: whatever one of them does, the next goes along with it ---------- */
  const NECK = yt + 0.573,
    EYE = 0.697; // from the ball to the middle of the eyes
  const wheel = rig.add(
    new Kit()
      .gear(24, S.steel, [0, yt + 0.36, 0], { face: 'y', d: 0.22 })
      .axle(0.9, [0, yt + 0.15, 0], { face: 'y' })
      .add(P.ball(0.16, 14, 8), S.dark, { at: [0, NECK, 0], noEdges: true })
      .build(),
    { from: [0, 8, 0], at: 0.62 },
  );
  wheel.position.z = z - p;
  const pinion = rig.add(
    new Kit().gear(8, S.white, [0, 0, 0], { face: 'y', d: 0.2 }).axle(0.46, [0, -0.13, 0], { face: 'y' }).build(),
    { from: [0, 8, 0], at: 0.62 }, // together with the wheel, or their teeth would clash
  );
  pinion.position.set(0, yt + 0.36, z - 3 * p);
  const head = rig.add(new Kit().put([0, EYE, 0], 'z', 0, k => k.eyes({ gap: 1.56, r: 0.58 })).build(), {
    from: [0, 8, 0],
    at: 0.75,
  });
  head.position.y = NECK;
  wheel.add(head.parent);
  /* the axle of the lids goes through the middle of the eyes, so they swing down in front of them. Each lid brings its half of it
     and is pushed into the head from its side */
  const UP = [0.86, 0.51], // a lid that is open: above the axle, and in front of it
    end = [UP[0] + p * Math.sin(0.12), UP[1]],
    arm = Math.hypot(...end),
    lids = [-1, 1].map(s => {
      const lid = rig.add(
        new Kit()
          .put([s * 0.78, ...UP], 'z', s * 0.12, k => k.beam(3, S.a, [-p, 0, 0], { pins: [1], d: 0.3 }))
          .add(P.slab(arm + 0.3, 0.3, 0.1, 0.15, { curve: 5 }), S.white, {
            m: pose([s * 1.555, end[0] / 2, end[1] / 2], 'x', Math.PI - Math.atan2(...end)),
          })
          .axle(0.34, [s * 1.47, 0, 0], { face: 'x', r: 0.09 })
          .axle(0.2, [s * 1.56, ...end], { face: 'x', r: 0.09 }) // thin and short, or it would show in the hole of the lid
          .build(),
        { from: [s * 10, 1, 0], at: 0.85 }, // over the lamps
      );
      lid.position.y = EYE;
      head.add(lid.parent);
      return lid;
    });

  /* ---------- lamps left and right: they blink while it backs up ---------- */
  const lamp = [-1, 1].map(s => {
    const g = rig.add(new Kit().lens([0, 0, 0]).build(), { from: [s * 14, 0, 0], at: 0.8 });
    g.position.set(s * 3.6, yt + 0.72, z + 0.1);
    const { aSlot } = g.fill.geometry.attributes;
    return { aSlot, bulb: [...aSlot.array.keys()].filter(i => aSlot.array[i] === S.a) };
  });
  let lit = false;
  const light = on => {
    if (on === lit) return;
    lit = on;
    for (const { aSlot, bulb } of lamp) {
      for (const i of bulb) aSlot.array[i] = on ? S.b : S.a;
      aSlot.needsUpdate = true;
    }
  };

  /* ---------- the undercarriage: from below two axles, beams they run in, thin beams on those, and three beams across that carry the screen ---------- */
  const TY = y0 - 1.42,
    LONG = 3.5, // from one axle to the other
    FRONT = 1.1,
    BACK = FRONT - LONG,
    CY = yb - 0.485, // the beams across: right under the frame
    AY = CY - 0.77, // the axles
    hull = new Kit();
  hull.panel(13, 1.9, S.white, [0, TY + 0.02, 1.5], { d: 0.3, r: 0.22 });
  for (const q of [0.8, 0.3, BACK + 0.925])
    hull.beam(13, S.dark, [-3, CY, q], { face: 'y', full: ALL, pins: q < 0 ? [0, 12] : [] });
  hull
    .motor([0, AY, BACK], { face: 'x', a: -H, tail: false })
    .add(P.box(0.3, 0.3, 0.16), S.black, { at: [0, 0.2, -0.53] })
    .cable(
      [
        [0, AY + 2.32, BACK - 0.7],
        [0, AY + 2.38, BACK - 0.9],
        [0, AY + 2.53, BACK - 1.02],
        [0, AY + 2.73, BACK - 1.03],
        [0, AY + 3.2, BACK - 0.5],
        [0, AY + 3.35, BACK + 0.4],
        [0, 0.2, -0.6],
      ],
      { n: 24 },
    );
  hull.beam(7, S.white, [-1.5, 0.835, -0.695], { pins: [0, 3, 6] });
  for (const s of [-1, 1])
    hull
      .beam(8, S.dark, [s * 3, AY, FRONT], { face: 'x', full: [1, 6] })
      .beam(7, S.steel, [s * 3, CY - 0.385, FRONT], { face: 'y', a: H, d: 0.29, full: ALL })
      /* two props from the last beam across to the back of the screen: they keep it upright */
      .beam(6, S.steel, [s * 1.5, CY + 0.475, BACK + 0.925], { face: 'x', a: H + 0.3173, pins: [0] })
      .add(P.cyl(0.3, 0.1, 22), S.a, { at: [s * 2.2, TY + 0.02, 1.68], rot: [H, 0, 0] })
      .add(P.cyl(0.19, 0.14, 18), S.b, { at: [s * 2.2, TY + 0.02, 1.7], rot: [H, 0, 0] });
  hull.panel(5.4, 1.2, S.white, [0, TY + 0.02, 1.72], { d: 0.1, r: 0.1, pins: false });
  rig.add(hull.build(), { from: [0, -6, 0], at: 0, stay: true });
  const plate = print(2.5, 0.48, (c, w, h) => {
    c.scale(0.01, 0.01);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 40px Anybody, sans-serif';
    c.fillText('KQ 2025', w * 50, h * 50 + 2, w * 96);
  });
  plate.position.set(0, TY + 0.02, 1.776);
  rig.add(plate, { from: [0, -6, 0], at: 0, stay: true });

  const axles = [FRONT, BACK].map(q => {
    const k = new Kit().axle(9.8, [0, 0, 0], { face: 'x' });
    for (const s of [-1, 1]) k.gear(24, S.steel, [s * 4.35, 0, 0], { face: 'x', d: 1 });
    if (q === BACK) k.hub(S.a, [0, 0, 0], { face: 'x' }).bush([-0.52, 0, 0], { face: 'x', half: true });
    const o = rig.add(k.build(), { from: [0, -6, 0], at: 0, stay: true }); // it runs in the beams, so it comes with them
    o.position.set(0, AY, q);
    return o;
  });
  /* a track is a chain of links. Each takes two teeth of a wheel with 24, so twelve of them go round it,
     and a nose on its inside sits in the gap between the two. Link i sits at a place along the loop and is turned with it */
  const L = 28,
    LINK = LONG / 8,
    RT = (12 * LINK) / TAU,
    len = L * LINK,
    lay = (v, s) => {
      // a point on the loop in the plane (forward, up), and the direction of travel
      s = ((s % len) + len) % len;
      if (s < LONG) return v.set(LONG / 2 - s, -RT, 0, Math.PI);
      s -= LONG;
      if (s < Math.PI * RT) {
        const a = -H - s / RT;
        return v.set(-LONG / 2 + RT * Math.cos(a), RT * Math.sin(a), 0, a - H);
      }
      s -= Math.PI * RT;
      if (s < LONG) return v.set(-LONG / 2 + s, RT, 0, 0);
      s -= LONG;
      const a = H - s / RT;
      return v.set(LONG / 2 + RT * Math.cos(a), RT * Math.sin(a), 0, a - H);
    };
  const tracks = [-1, 1].map(s => {
    const swarm = new Swarm(L),
      k = new Kit(),
      w = 1.3;
    for (let i = 0; i < L; i++)
      k.add(P.box(LINK - 0.05, 0.12, w), S.black, { at: [0, 0.04, 0], id: i })
        .add(P.box(0.1, 0.1, w - 0.12), S.black, { at: [0, 0.11, 0], id: i })
        .add(P.box(0.2, 0.05, 0.16), S.dark, { at: [0, 0.115, -w * 0.36], id: i })
        .add(P.box(0.07, 0.1, 0.8), S.black, { at: [0, -0.07, -s * 0.1], id: i });
    const o = swarm.dress(k.build({ lift: true }));
    o.rotation.y = -H; // the loop lies in the plane (z, y), forward is +z
    rig.add(o, { from: [s * 9, 0, 0], at: 0.1 });
    o.position.set(s * 4.25, AY, (FRONT + BACK) / 2);
    return swarm.move;
  });

  rig.anchor('tl', rig.root, [-x, y1, z - 0.02]);
  rig.anchor('br', rig.root, [x, y0, z - 0.02]);
  /* for the page that lies on the screen: its size, how deep it lies behind the front of the beams, and how far their edges are from its own */
  rig.screen = {
    x: -x,
    y: y1,
    w: W,
    h: HH,
    deep: 0.255,
    gap: { side: X - 0.235 - x, top: yt - 0.235 - y1, low: y0 - yb - 0.235 },
  };
  const BLINK = 0.75;
  let a = 0,
    b = 0;
  rig.groove = 0; // a real page stands on its screen
  rig.update = ({ th, w, dt, ptr, still }) => {
    a = still ? 0 : damp(a, ptr.x * 0.5, 5, dt);
    b = still ? 0 : damp(b, ptr.y * 0.22, 5, dt);
    wheel.rotation.y = a;
    pinion.rotation.y = P.mesh(H, a, 24, 8); // it stands behind the wheel
    head.rotation.x = b;
    /* twice in a turn of the shaft the lids go down and up again */
    const u = ((th % Math.PI) + Math.PI) % Math.PI;
    lids[0].rotation.x = lids[1].rotation.x = still || u > BLINK ? 0 : 0.93 * Math.sin((u / BLINK) * Math.PI) ** 2;
    const go = th * 1.9;
    for (const move of tracks) for (let i = 0; i < L; i++) lay(move[i], i * LINK + go);
    for (const o of axles) o.rotation.x = go / RT + TAU / 48; // half a tooth on, so that the noses meet gaps
    light(w < -0.05 && Math.sin(th * 5) > 0);
  };
  return rig;
}
