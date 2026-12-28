/* Fourth gear, contact: press something.
   One big controller with four keys; the screen shows whose key it is, and when nobody presses it tries them itself: every key has a stem
   that goes right through the controller, and on its back a shaft with four fingers pulls them in, one after the other.
   Behind it a motor turns a radar, beside it a motor and a belt turn two tyres that push the CV out between them and a second pair.
   It is put together the way it could be: the controller brings its beams, its shaft and the stems along, then the keys are pushed on. */
import * as T from 'three';
import { SLOT as S, print } from '../ink.js';
import * as P from '../parts.js';
import { Kit, Swarm, p, pose, screen } from '../kit.js';
import { Rig, damp, clamp, lerp } from '../rig.js';

const H = Math.PI / 2,
  ICONS = ['mail', 'github', 'linkedin', 'instagram'];
export const paint = { ground: '#c5adff' };

/* ---------- the housing leans back: everything on it is built upright and then tilted ---------- */
const LEAN = 0.519, // four holes back on seven up: the beams behind it meet in their holes
  W = 6.7,
  HH = 4.7, // the front
  D = 1.3,
  X = i => -2.31 + i * 1.54, // keys
  KY = -1.2,
  TRAVEL = 0.2,
  LIFT = 0.09,
  FALL = 12, // how high above their places the keys come in
  PUSH = 0.6, // how far in front of it they are pushed on
  HOP = 0.0572, // so much of its way a part goes back when it lands
  FOOT = -0.25, // where the beams that lean stand, along z
  BACK = -1.25, // how far behind the middle of the controller they run, and with them the shaft
  SHAFT = (0.5 - 2.95 - BACK * Math.sin(LEAN)) / Math.cos(LEAN) + 3 * p, // it turns in their fourth holes
  FINGER = 0.44, // from the shaft to the round tip of a finger
  TIP = 0.1, // radius of that tip, and of the peg it pushes
  PEG = 0.51; // from the shaft to the peg of a key that is up
const MID = [-0.9, 2.95, FOOT + (SHAFT - 3 * p) * Math.sin(LEAN) - BACK * Math.cos(LEAN)], // of the controller
  SOCKETS = [
    [1.8, 0.43],
    [0.47, 0.9],
  ],
  /* where a cable meets a plug on the back of the controller */
  behind = (x, y, z = -D / 2 - 0.13) => [
    MID[0] + x,
    MID[1] + y * Math.cos(LEAN) + z * Math.sin(LEAN),
    MID[2] - y * Math.sin(LEAN) + z * Math.cos(LEAN),
  ];
/* how far finger i has pulled its key in when the shaft has turned by a */
const pull = a => {
  const x = FINGER * Math.sin(a),
    r = 4 * TIP * TIP - x * x;
  return Math.cos(a) > 0 && r > 0 ? FINGER * Math.cos(a) + Math.sqrt(r) - PEG : 0;
};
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

/* a frame round a key */
const collar = (out, inn, d) => {
  const g = P.roundRect(out, out, 0.26);
  g.holes.push(P.roundRect(inn, inn, 0.2));
  return P.extrude(g, d, { curve: 5 });
};

export default function keys({ icons }) {
  const rig = new Rig({ paint, views: { main: { az: -0.38, el: 0.27, span: [12.9, 9.9], at: [1.2, 3.45, -0.4] } } }),
    body = new T.Group();
  const lean = o => {
    const g = new T.Group();
    g.rotation.x = -LEAN;
    g.position.set(...MID);
    g.add(o);
    return g;
  };

  /* ---------- a stand of beams ---------- */
  const stand = new Kit();
  for (const z of [1.5, -2.5])
    stand
      .beam(14, S.steel, [-4.5, 0, z], { face: 'y', pins: [0, 7] })
      .beam(10, S.steel, [2.5, 0, z], { face: 'y', pins: [0, 9] });
  for (const x of [-4.5, -1, 2.5, 7]) stand.beam(10, S.dark, [x, -p, 2], { face: 'y', a: H, full: [1, 9] });
  for (const x of [-4.5, 7]) for (const z of [2, -2.5]) stand.add(P.cyl(0.2, 0.16, 18), S.black, { at: [x, -0.8, z] });
  /* on each side a corner that lies on both. The beam that carries the controller leans against it */
  for (const x of [-4.5, 2.5])
    stand.bent(
      [
        [0, 0],
        [7, 0],
        [7, 8],
      ],
      S.dark,
      [x, 0.5, FOOT + 1.5],
      { face: 'x', pins: [3, 14] },
    );
  rig.add(stand.build(), { from: [0, -7, 0], at: 0, stay: true });

  /* ---------- the controller ---------- */
  const f = D / 2,
    shell = new Kit();
  /* the keys sink into wells */
  const front = P.roundRect(W - 0.14, HH - 0.14, 0.4);
  for (let i = 0; i < 4; i++) {
    const hole = P.roundRect(1.3, 1.3, 0.21).getPoints(5);
    front.holes.push(new T.Path(hole.map(q => q.add(new T.Vector2(X(i), KY)))));
  }
  shell
    .add(P.slab(W, HH, D * 0.6, 0.42, { bevel: 0.05, curve: 7 }), S.steel, { at: [0, 0, -D * 0.2] })
    .add(P.extrude(front, D * 0.42, { bevel: 0.05, curve: 7 }), S.white, { at: [0, 0, f - D * 0.21] })
    .add(P.slab(W - 1.5, 1.94, 0.1, 0.26, { curve: 6 }), S.dark, { at: [0.35, 1.02, f + 0.02] })
    .add(P.slab(W - 1.84, 1.6, 0.03, 0.1, { curve: 4 }), S.lcd, { at: [0.35, 1.02, f + 0.075] });
  for (let i = 0; i < 4; i++)
    shell
      .add(collar(1.43, 1.26, 0.08), S.dark, { at: [X(i), KY, f + 0.02] })
      .add(P.box(1.26, 1.26, 0.04), S.dark, { at: [X(i), KY, f - 0.32] })
      .add(P.slab(0.09, 0.34, 0.04, 0.04, { curve: 3 }), S.dark, { at: [-2.86 + (i % 2) * 0.2, 1.4 - (i >> 1) * 0.5, f + 0.01] });
  for (const s of [-1, 1]) {
    for (const y of [-1.5, 0, 1.5]) shell.pin([s * (W / 2 - 0.03), y, -D * 0.2], { face: 'x', d: 0.12 });
    for (let i = 0; i < 5; i++)
      shell.add(P.box(0.42, 0.06, 0.36), S.black, { at: [(i - 2) * 1.05, s * (HH / 2 - 0.005), -D * 0.2] });
  }
  shell.add(P.cyl(0.13, 0.06, 18), S.a, { at: [-2.76, 0.36, f + 0.02], rot: [H, 0, 0] });
  /* behind: two beams, blocks they are pinned to, and a small motor on the shaft */
  for (const x of [-3.1, 2.9]) shell.beam(9, S.white, [x, SHAFT - 3 * p, BACK], { face: 'x', a: H, pins: [0, 1, 7, 8] });
  for (const x of [-2.6, 2.4])
    for (const k of [-2, 4]) shell.add(P.box(0.47, 0.44, 0.83), S.dark, { at: [x, SHAFT + k * p, BACK + 0.185] });
  shell
    .add(P.slab(0.94, 0.94, 0.62, 0.12, { curve: 4 }), S.steel, { at: [0, SHAFT, BACK + 0.29] })
    .add(P.slab(1, 1, 0.42, 0.14, { bevel: 0.03, curve: 4 }), S.white, { at: [0, SHAFT, BACK - 0.23] });
  for (const x of [-0.52, 0.52]) shell.add(P.cyl(0.21, 0.06, 14), S.steel, { at: [x, SHAFT, BACK], rot: [0, 0, H] });
  for (const q of SOCKETS) shell.add(P.box(0.3, 0.26, 0.18), S.black, { at: [...q, -f - 0.08] }); // the plugs of the other motors
  for (let i = -1; i <= 1; i++) shell.add(P.box(0.6, 0.06, 0.03), S.dark, { at: [0, SHAFT + 0.2 * i, BACK - 0.445] });
  const lcd = screen(W - 1.96, 1.52);
  lcd.position.set(0.35, 1.02, f + 0.098);
  /* the stem of every key, and at its other end a block with a peg beside it, for the finger */
  const stems = new Swarm(4),
    stem = new Kit(),
    far = BACK - PEG;
  for (let i = 0; i < 4; i++)
    stem
      .add(P.axle(f + 0.2 - far, 0.1), S.black, { at: [X(i), KY, (f + 0.2 + far) / 2], id: i })
      .add(P.box(0.2, SHAFT - KY + 0.26, 0.16), S.dark, { at: [X(i), (SHAFT + KY) / 2, far], id: i })
      .add(P.cyl(TIP, 0.4, 12), S.black, { at: [X(i) + (i < 2 ? -0.15 : 0.15), SHAFT, far], rot: [0, 0, H], id: i });
  body.add(shell.build(), lcd, stems.dress(stem.build({ lift: true })));
  const unit = rig.add(lean(body), { from: [0, 8, 3], at: 0.2 });

  /* ---------- the keys: they fall in from above and are pushed onto their stems, and they hop along with the controller ---------- */
  const key = [],
    caps = [];
  for (let i = 0; i < 4; i++) {
    const b = new Kit();
    b.add(cap(), S.c, { at: [0, 0, 0.36] });
    for (const g of islands(icons[ICONS[i]])) b.add(P.letter(g, 0.66, 0.08, 0), S.white, { at: [0, -0.33, 0.64] });
    const k = b.build(),
      g = new T.Group();
    g.position.set(X(i), KY, f);
    g.add(k);
    caps.push(rig.add(lean(g), { from: [0, FALL, 0], at: 0.46 + i * 0.08 }).parent);
    unit.parent.add(caps[i]);
    rig.anchor('k' + i, k, [0, 0, 0.7]);
    key.push(k);
  }

  /* ---------- the shaft that tries the keys: a finger for each, a quarter of a turn apart ---------- */
  const s_ = new Kit().axle(6.7, [-0.1, 0, 0], { face: 'x' });
  for (let i = 0; i < 4; i++) {
    const x = X(i) + (i < 2 ? -0.24 : 0.24),
      a = (i + 0.75) * H;
    s_.add(P.slab(FINGER + 2 * TIP + 0.12, 2 * TIP, 0.16, TIP, { curve: 5 }), S.a, {
      m: pose([x, (-Math.sin(a) * (FINGER - 0.12)) / 2, (-Math.cos(a) * (FINGER - 0.12)) / 2], 'x', -a),
    });
  }
  const shaft = new T.Group();
  shaft.position.set(0, SHAFT, BACK);
  shaft.add(s_.build());
  body.add(shaft);

  /* ---------- a radar: a motor behind the controller turns a wheel with a curved panel on it, all day ---------- */
  const RX = -2.75,
    RY = 5.75,
    RZ = FOOT - 2.5,
    mast = new Kit()
      .motor([0, 0, 0], { face: 'y', a: Math.PI, tail: false, plug: false })
      .plug([2.32, 0, -0.62], { face: '-z' }) // at the back, where there is room for a cable
      .beam(15, S.dark, [-4.5 - RX, 5.05 - RY, 0], { pins: [0, 14] }); // it lies across both corners of the stand
  /* two bands hold the motor down on this beam */
  for (const x of [1.05, 1.75])
    for (const [y, z, h, d] of [
      [0.48, 0.03, 0.05, 1.5],
      [-0.97, 0.03, 0.05, 1.5],
      [-0.245, 0.76, 1.5, 0.05],
      [-0.245, -0.7, 1.5, 0.05],
    ])
      mast.add(P.box(0.1, h, d), S.black, { at: [x, y, z] });
  rig.add(mast.build(), { from: [0, 9, -2], at: 0.34 }).position.set(RX, RY - 1.05, RZ);
  const radar = new Kit();
  radar.hub(S.a, [0, -1.05, 0], { face: 'y' }).axle(0.9, [0, -0.3, 0], { face: 'y' }).gear(24, S.steel, [0, 0, 0], { face: 'y' });
  radar.beam(5, S.dark, [-1, 0.5, 0], { face: 'y', pins: [1, 3] });
  for (const s of [-1, 1]) radar.beam(3, S.dark, [s * p, 0.5, -p], { a: H, pins: [0, 2] });
  /* its hollow side faces the ball that sends and listens */
  radar
    .shell(2.9, 1.5, S.white, [0, 1.5, 0.5], { bow: 0.75, t: 0.12 })
    .beam(3, S.a, [0, 1.5, 0.12], { face: 'x', a: Math.PI, pins: [0] })
    .add(P.ball(0.24, 16, 10), S.b, { at: [0, 1.5, 1.55], noEdges: true });
  const dish = rig.add(radar.build(), { from: [0, 9, 0], at: 0.72 });
  dish.position.set(RX, RY, RZ);
  /* ---------- the paper: two pairs of tyres hold the sheet. A motor turns the pair in front, and that pushes it up; the pair behind runs along with it ---------- */
  const PX = 4.75,
    SW = 2.0,
    SH = 3.0,
    RR = 0.7,
    PY = 2.0,
    PZ = 0.75, // the axles run in the fourth holes of the frame
    NIP = PZ - 0.015, // from an axle to the paper
    RISE = 1.7,
    MY = 1.05, // the motor stands on the last beam of the stand and is pinned to the one at the top of the frame
    MZ = -2.5,
    BELT = 2.34,
    feed = new Kit();
  for (const x of [PX - 1.5, PX + 1.5]) {
    for (const z of [PZ, -PZ]) {
      feed.beam(7, S.white, [x, 0.5, z], { face: 'x', a: H, full: [0, 6] });
      /* pins that go through the thin beams as well */
      feed.pin([x + (x < PX ? -0.12 : 0.12), 0.5, z], { face: 'x', d: 0.72 }).pin([x - 0.12, 3.5, z], { face: 'x', d: 0.72 });
    }
    feed
      .beam(9, S.dark, [x + (x < PX ? -0.355 : 0.355), 0.5, PZ + p], {
        face: 'x',
        d: 0.22,
        full: x < PX ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [1, 4],
      })
      .beam(4, S.dark, [x - 0.355, 3.5, PZ], { face: 'x', d: 0.22, full: [0, 3] });
  }
  feed
    .beam(7, S.steel, [PX - 1.5, 0.5, PZ + p], { pins: [0, 6] })
    .beam(7, S.steel, [PX - 1.5, 3.5, -PZ - p], { pins: [0, 4, 5, 6] });
  feed
    .motor([PX + 0.85, MY, MZ], { face: 'x', a: -H, tail: false })
    .beam(2, S.dark, [PX + p, 3.5, -1.7175], { d: 0.44, full: [0, 1] });
  /* the belt runs from its wheel to the one on the axle in front */
  feed.add(P.loop(-MZ, MY, 0.3, -PZ, PY, 0.3, 0.16, 0.05).geo, S.black, { m: pose([PX + BELT, 0, 0], 'x') });
  rig.add(feed.build(), { from: [8, 0, 0], at: 0.4, stay: true });
  const pulley = (k, x) => {
    k.add(P.cyl(0.29, 0.18, 18), S.steel, { at: [x, 0, 0], rot: [0, 0, H] });
    for (const s of [-1, 1]) k.add(P.cyl(0.38, 0.04, 18), S.steel, { at: [x + s * 0.11, 0, 0], rot: [0, 0, H] });
  };
  const roll = z => {
    const k = new Kit();
    for (const s of [-1, 1]) k.wheel([s * 0.62, 0, 0], { face: 'x', r: RR, w: 0.62 });
    k.axle(z > 0 ? 4.35 : 3.7, [z > 0 ? 0.32 : 0, 0, 0], { face: 'x' });
    if (z > 0) {
      k.gear(16, S.white, [1.985, 0, 0], { face: 'x' }).add(P.ball(0.24, 20, 12), S.c, { at: [-2.02, 0, 0], noEdges: true });
      pulley(k, BELT);
    }
    const o = rig.add(k.build(), { from: [8, 0, 0], at: 0.4, stay: true }); // it runs in the frame, so it comes with it
    o.position.set(PX, PY, z * PZ);
    return o;
  };
  const rolls = [roll(1), roll(-1)],
    drive = new Kit().hub(S.a, [0.85, 0, 0], { face: 'x' }).axle(1.3, [1.85, 0, 0], { face: 'x' });
  pulley(drive, BELT);
  rolls.push(rig.add(drive.build(), { from: [8, 0, 0], at: 0.4, stay: true }));
  rolls[2].position.set(PX, MY, MZ);
  /* both motors are plugged into the back of the controller. A cable leaves its plug straight and turns in a wide bow */
  const wires = new Kit()
    .cable(
      [
        [RX + 2.32, 4.7, RZ - 0.8],
        [RX + 2.32, 4.65, RZ - 1.06],
        [RX + 2.32, 4.5, RZ - 1.21],
        [RX + 2.32, 4.3, RZ - 1.26],
        [RX + 2.36, 3.45, RZ - 0.9],
        [RX + 2.34, 2.95, RZ - 0.05],
        [RX + 2.32, 3, RZ + 0.75],
        behind(...SOCKETS[1]),
      ],
      { n: 28 },
    )
    .cable(
      [
        [PX + 0.85, MY + 2.32, MZ - 0.8],
        [PX + 0.81, MY + 2.28, MZ - 1.02],
        [PX + 0.71, MY + 2.18, MZ - 1.17],
        [PX + 0.57, MY + 2.04, MZ - 1.22],
        [PX - 0.5, 2.55, -3.4],
        [2.6, 2.35, -2.79],
        [1.3, 2.5, -1.8],
        behind(...SOCKETS[0]),
      ],
      { n: 36 },
    );
  rig.add(wires.build(), { from: [0, -29, -18], at: 0.7, stay: true });
  const sheet = new T.Group(),
    ink = print(SW, SH, cv);
  ink.position.z = 0.016;
  sheet.add(new Kit().add(P.box(SW, SH, 0.03), S.white).build(), ink);
  rig.add(sheet, { from: [0, 12, 0], at: 0.78 });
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
    want = clamp(k, 0, 0.7); // further up the tyres would let go of it
  };
  /* taken apart, nobody sees the paper: the next time it starts from below again */
  const lay = rig.assemble.bind(rig);
  rig.assemble = k => {
    if (k <= 0) out = want;
    lay(k);
    /* the last bit of the way of a key, and with it every hop, is along its stem */
    for (const { position: o } of caps) {
      const left = o.y / FALL,
        push = PUSH * Math.min(1, left / HOP);
      o.set(0, FALL * Math.max(0, left - HOP) + push * Math.sin(LEAN), push * Math.cos(LEAN));
    }
  };
  rig.update = ({ th, w, dt, still }) => {
    dish.rotation.y = still ? 0.5 : th * 0.8;
    /* when nobody presses, the controller tries its keys itself, one after the other */
    const turn = th / 4;
    let due = -1;
    shaft.rotation.x = turn;
    for (let i = 0; i < 4; i++) {
      const cam = pull(turn - (i + 0.75) * H);
      if (cam > 0.04) due = i;
      if (down[i]) {
        q[i] = damp(q[i], TRAVEL, 45, dt);
        v[i] = 0;
      } else {
        const goal = over === i ? -LIFT : 0;
        for (let k = 0; k < 4; k++) {
          v[i] += (((goal - q[i]) * 900 - v[i] * 24) * dt) / 4;
          q[i] = clamp(q[i] + (v[i] * dt) / 4, -0.14, TRAVEL);
        }
      }
      if (cam > q[i]) {
        q[i] = cam;
        v[i] = 0;
      }
      key[i].position.z = -q[i];
      stems.move[i].set(0, 0, -q[i], 0);
    }
    const pressed = down.indexOf(1),
      s = pressed >= 0 ? pressed : over >= 0 ? over : still || due < 0 ? 'idle' : due;
    if (s !== word) lcd.show(ART[(word = s)]);
    /* the motor pushes the paper, slower towards the end */
    const left = want - out;
    out = still
      ? want
      : out + Math.sign(left) * Math.min(Math.abs(left), Math.abs(w) * dt * Math.min(0.75, 4 * Math.abs(left) + 0.03));
    const y = out * RISE;
    sheet.position.set(PX, 3.66 - SH / 2 + y, 0);
    rolls[0].rotation.x = rolls[2].rotation.x = y / NIP;
    rolls[1].rotation.x = -y / NIP;
  };
  return rig;
}
