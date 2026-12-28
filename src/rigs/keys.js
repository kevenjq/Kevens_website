/* Fourth gear, contact: press something.
   One big controller with four keys; the screen shows whose key it is, and when nobody presses it tries them itself.
   Behind it a radar goes round, beside it two pairs of tyres hold the CV and push it out. */
import * as T from 'three';
import { SLOT as S, print } from '../ink.js';
import * as P from '../parts.js';
import { Kit, p, screen } from '../kit.js';
import { Rig, damp, clamp, lerp } from '../rig.js';

const { TAU } = P,
  H = Math.PI / 2,
  ICONS = ['mail', 'github', 'linkedin', 'instagram'];
export const paint = { ground: '#c5adff' };

/* ---------- the housing leans back: everything on it is built upright and then tilted ---------- */
const LEAN = 0.5,
  W = 6.7,
  HH = 4.7, // the front
  D = 1.3,
  X = i => -2.31 + i * 1.54, // keys
  KY = -1.2,
  TRAVEL = 0.2,
  LIFT = 0.09;
/* what the screen shows: one drawing for each key */
const ART = {
  idle: [
    '.##...##......##...##.',
    '#..#.#..#....#..#.#..#',
    '......................',
    '...#..............#...',
    '....##############....',
    '......................',
  ],
  0: ['###########', '##.......##', '#.#.....#.#', '#..#...#..#', '#...###...#', '#.........#', '###########'],
  1: [
    '..#.....#..',
    '.#########.',
    '.#########.',
    '.##.###.##.',
    '.#########.',
    '..#######..',
    '....###....',
    '.#..###....',
    '..#####....',
  ],
  2: ['##.........', '##.........', '...........', '##.#.###...', '##.##..##..', '##.##..##..', '##.##..##..', '##.##..##..'],
  3: ['.#########.', '#.......#.#', '#...###...#', '#..#...#..#', '#..#...#..#', '#...###...#', '#.........#', '.#########.'],
};

/* the kit's letters have one outline each; an icon is a set of islands, so hand them over one at a time */
function islands(icon) {
  const parts = [];
  for (const c of icon.d) {
    if (c[0] === 'M') parts.push({ d: [], x: [], y: [] });
    const q = parts.at(-1);
    q.d.push(c);
    if (c.length > 2) {
      q.x.push(c.at(-2));
      q.y.push(c.at(-1));
    }
  }
  const inside = (a, b) =>
    a !== b &&
    Math.min(...a.x) > Math.min(...b.x) &&
    Math.max(...a.x) < Math.max(...b.x) &&
    Math.min(...a.y) > Math.min(...b.y) &&
    Math.max(...a.y) < Math.max(...b.y);
  for (const q of parts) q.depth = parts.filter(r => inside(q, r)).length;
  return parts
    .filter(q => q.depth % 2 === 0)
    .map(q => ({ w: icon.w, d: [q, ...parts.filter(r => r.depth === q.depth + 1 && inside(r, q))].flatMap(r => r.d) }));
}
/* keycap: a block that narrows towards the top, facing +z */
const cap = () => {
  const h = 0.5,
    g = P.slab(1.24, 1.24, h, 0.22, { bevel: 0.03, curve: 5 }),
    q = g.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const k = lerp(1, 0.82, q.getZ(i) / h + 0.5);
    q.setX(i, q.getX(i) * k);
    q.setY(i, q.getY(i) * k);
  }
  g.computeVertexNormals();
  return g;
};
/* the CV as a layout: a name, a portrait, two columns, rules. Nothing to read. */
const cv = (c, w) => {
  const m = 0.14,
    bar = (x, y, l, t, a = 1) => {
      c.globalAlpha = a;
      c.fillRect(x, y, l, t);
      c.globalAlpha = 1;
    };
  bar(m, m, 0.8, 0.14);
  bar(m, m + 0.21, 0.52, 0.06, 0.55);
  bar(w - m - 0.32, m, 0.32, 0.32, 0.85);
  bar(m, 0.58, w - 2 * m, 0.022);
  for (let i = 0; i < 5; i++) {
    const y = 0.7 + i * 0.42;
    bar(m, y, 0.32, 0.055);
    bar(m, y + 0.09, 0.22, 0.035, 0.45);
    bar(0.62, y, 0.62, 0.055);
    [1.05, 0.98, 0.74].forEach((l, k) => bar(0.62, y + 0.11 + k * 0.08, l, 0.034, 0.45));
  }
};

export default function keys({ icons }) {
  const rig = new Rig({ paint, views: { main: { az: -0.38, el: 0.27, span: [12.9, 9.9], at: [1.2, 3.45, -0.4] } } }),
    body = new T.Group();
  const lean = o => {
    const g = new T.Group();
    g.rotation.x = -LEAN;
    g.position.set(-0.9, 2.95, 0);
    g.add(o);
    return g;
  };

  /* ---------- a stand of beams ---------- */
  const stand = new Kit();
  for (const z of [1.5, -2.5])
    stand.beam(15, S.steel, [-4.5, 0, z], { face: 'y', pins: [0, 14] }).beam(9, S.steel, [3, 0, z], { face: 'y', pins: [8] });
  for (const x of [-4.5, -1, 2.5, 7]) stand.beam(10, S.dark, [x, -p, 2], { face: 'y', a: H, full: [1, 8] });
  for (const x of [-4.5, 7]) for (const z of [2, -2.5]) stand.add(P.cyl(0.2, 0.16, 18), S.black, { at: [x, -0.8, z] });
  for (const x of [-4, 2]) {
    stand.beam(10, S.white, [x, 0.5, 1.0], { face: 'x', a: Math.atan2(4, 3) - 0.0, pins: [0, 9] });
    stand
      .beam(9, S.dark, [x, 0.5, -2.0], { face: 'x', a: H, pins: [0, 7] })
      .beam(7, S.dark, [x, 0.5, 1.0], { face: 'x', pins: [0, 6] });
  }
  rig.add(stand.build(), { from: [0, -7, 0], at: 0 });

  /* ---------- the controller ---------- */
  const f = D / 2,
    shell = new Kit();
  shell
    .add(P.slab(W, HH, D * 0.6, 0.42, { bevel: 0.05, curve: 7 }), S.steel, { at: [0, 0, -D * 0.2] })
    .add(P.slab(W - 0.14, HH - 0.14, D * 0.42, 0.4, { bevel: 0.05, curve: 7 }), S.white, { at: [0, 0, f - D * 0.21] })
    .add(P.slab(W - 1.5, 1.94, 0.1, 0.26, { curve: 6 }), S.dark, { at: [0.35, 1.02, f + 0.02] })
    .add(P.slab(W - 1.84, 1.6, 0.03, 0.1, { curve: 4 }), S.lcd, { at: [0.35, 1.02, f + 0.075] });
  for (let i = 0; i < 4; i++)
    shell
      .add(P.slab(1.4, 1.4, 0.08, 0.26, { curve: 6 }), S.dark, { at: [X(i), KY, f + 0.02] })
      .add(P.slab(0.09, 0.34, 0.04, 0.04, { curve: 3 }), S.dark, { at: [-2.86 + (i % 2) * 0.2, 1.4 - (i >> 1) * 0.5, f + 0.01] });
  for (const s of [-1, 1]) {
    for (const y of [-1.5, 0, 1.5]) shell.pin([s * (W / 2 - 0.03), y, -D * 0.2], { face: 'x', d: 0.12 });
    for (let i = 0; i < 5; i++)
      shell.add(P.box(0.42, 0.06, 0.36), S.black, { at: [(i - 2) * 1.05, s * (HH / 2 - 0.005), -D * 0.2] });
  }
  shell.add(P.cyl(0.13, 0.06, 18), S.a, { at: [-2.76, 0.36, f + 0.02], rot: [H, 0, 0] });
  const lcd = screen(W - 1.96, 1.52);
  lcd.position.set(0.35, 1.02, f + 0.098);
  body.add(shell.build(), lcd);
  rig.add(lean(body), { from: [0, 8, 3], at: 0.2 });

  /* ---------- the keys ---------- */
  const key = [];
  for (let i = 0; i < 4; i++) {
    const b = new Kit();
    b.add(cap(), S.c, { at: [0, 0, 0.36] });
    for (const g of islands(icons[ICONS[i]])) b.add(P.letter(g, 0.66, 0.08, 0), S.white, { at: [0, -0.33, 0.64] });
    b.axle(0.5, [0, 0, 0]);
    const k = b.build(),
      g = new T.Group();
    g.position.set(X(i), KY, f);
    g.add(k);
    rig.add(lean(g), { from: [0, 6, 9], at: 0.46 + i * 0.08 });
    rig.anchor('k' + i, k, [0, 0, 0.7]);
    key.push(k);
  }

  /* ---------- a radar: a motor behind the controller turns a wheel with a curved panel on it, all day ---------- */
  const RX = -2.75,
    RY = 5.75,
    RZ = -2.45,
    mast = new Kit().motor([0, 0, 0], { face: 'y', a: Math.PI, tail: false });
  mast.beam(5, S.dark, [-0.98, -1.4, 0.62], { a: H, pins: [0, 4] }).beam(5, S.dark, [0.98, -1.4, 0.62], { a: H, pins: [0, 4] });
  mast.beam(5, S.white, [-1, -1.4, 0.12], { pins: [0, 4] });
  rig.add(mast.build(), { from: [0, 9, -2], at: 0.34 }).position.set(RX, RY - 1.05, RZ);
  const radar = new Kit();
  radar.hub(S.a, [0, -1.05, 0], { face: 'y' }).axle(0.9, [0, -0.3, 0], { face: 'y' }).gear(24, S.steel, [0, 0, 0], { face: 'y' });
  radar.beam(5, S.dark, [-1, 0.5, 0], { face: 'y', pins: [1, 3] });
  for (const s_ of [-1, 1]) radar.beam(3, S.dark, [s_ * p, 0.62, -0.32], { a: H, pins: [0, 2] });
  radar
    .shell(2.9, 1.5, S.white, [0, 1.42, -0.72], { bow: -0.75, t: 0.12 })
    .beam(3, S.a, [0, 1.42, 0.18], { face: 'x', a: Math.PI, pins: [0] })
    .ball(S.b, [0, 1.42, 0.95], 0.24);
  const dish = rig.add(radar.build(), { from: [0, 9, 0], at: 0.72 });
  dish.position.set(RX, RY, RZ);
  /* ---------- the paper: two pairs of tyres hold the sheet and push it up ---------- */
  const PX = 4.75,
    SW = 2.0,
    SH = 2.72,
    RR = 0.62,
    PY = 2.2,
    RISE = 1.7,
    feed = new Kit();
  for (const x of [PX - 1.52, PX + 1.52]) {
    feed
      .beam(7, S.white, [x, 0.5, 0.75], { face: 'x', a: H, pins: [0] })
      .beam(7, S.white, [x, 0.5, -0.75], { face: 'x', a: H, pins: [0] });
    feed.beam(5, S.dark, [x, 0.5, 1], { face: 'x', pins: [] }).beam(4, S.dark, [x, 3.5, 0.75], { face: 'x', pins: [0, 3] });
  }
  feed.beam(6, S.steel, [PX - 1.25, 0.5, 1.02], { pins: [0, 5] }).beam(6, S.steel, [PX - 1.25, 3.5, -1.02], { pins: [0, 5] });
  rig.add(feed.build(), { from: [8, 0, 0], at: 0.4 });
  const roll = z => {
    const k = new Kit();
    for (const s of [-1, 1]) k.wheel([s * 0.62, 0, 0], { face: 'x', r: RR, w: 0.62 });
    k.axle(3.7, [0, 0, 0], { face: 'x' });
    if (z > 0)
      k.gear(16, S.white, [1.95, 0, 0], { face: 'x' }).add(P.ball(0.24, 20, 12), S.c, { at: [-2.02, 0, 0], noEdges: true });
    const o = rig.add(k.build(), { from: [8, 0, z * 4], at: 0.55 });
    o.position.set(PX, PY, z * (RR + 0.05));
    return o;
  };
  const rolls = [roll(1), roll(-1)];
  const sheet = new T.Group(),
    ink = print(SW, SH, cv);
  ink.position.z = 0.016;
  sheet.add(new Kit().add(P.box(SW, SH, 0.03), S.white).build(), ink);
  rig.add(sheet, { from: [0, 7, 0], at: 0.78 });
  rig.anchor('paper', sheet, [0, SH / 2, 0]);

  /* ---------- running ---------- */
  const down = [0, 0, 0, 0],
    q = [0, 0, 0, 0],
    v = [0, 0, 0, 0];
  let over = -1,
    want = 0,
    out = 0,
    word = '';
  rig.press = (i, on = true) => {
    if (i in down) down[i] = on ? 1 : 0;
  };
  rig.hover = i => {
    over = i;
  };
  rig.paper = k => {
    want = clamp(k);
  };
  rig.update = ({ th, dt, still }) => {
    dish.rotation.y = still ? 0.5 : th * 0.8;
    /* when nobody presses, the controller tries its keys itself, one after the other */
    const turn = (((th / TAU) % 4) + 4) % 4,
      due = Math.floor(turn),
      f_ = turn - due;
    for (let i = 0; i < 4; i++) {
      const cam = !still && over < 0 && i === due && f_ > 0.55 && f_ < 0.75 ? Math.sin(((f_ - 0.55) / 0.2) * Math.PI) * 0.13 : 0;
      if (down[i]) {
        q[i] = damp(q[i], TRAVEL, 45, dt);
        v[i] = 0;
      } else {
        const goal = over === i ? -LIFT : 0;
        for (let k = 0; k < 4; k++) {
          v[i] += (((goal - q[i]) * 900 - v[i] * 24) * dt) / 4;
          q[i] = clamp(q[i] + (v[i] * dt) / 4, -0.14, TRAVEL);
        }
        if (cam > q[i]) {
          q[i] = cam;
          v[i] = 0;
        }
      }
      key[i].position.z = -q[i];
    }
    const pressed = down.indexOf(1),
      s = pressed >= 0 ? pressed : over >= 0 ? over : still ? 'idle' : f_ > 0.5 ? due : 'idle';
    if (s !== word) lcd.show(ART[(word = s)]);
    out = still ? want : damp(out, want, 5, dt);
    const y = out * RISE;
    sheet.position.set(PX, PY + 0.1 + y, 0);
    rolls[0].rotation.x = y / RR;
    rolls[1].rotation.x = -y / RR;
  };
  return rig;
}
