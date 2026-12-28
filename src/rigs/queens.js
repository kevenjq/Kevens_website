/* N-Queens: a robot board. Every row has a steel tape that runs under the queen, round a toothed wheel at the right-hand
   edge and back below. A queen can slide along her own row and nowhere else, and her wheel turns by exactly the distance
   she travels. A motor under the board keeps the common axle turning; each wheel slips on it until its queen has to move. */
import * as T from 'three';
import { Body, SLOT as S, Trace, print } from '../ink.js';
import * as P from '../parts.js';
import { Kit, MINI as K, p } from '../kit.js';
import { Rig, clamp, lerp, smooth } from '../rig.js';
export { paint } from './emotion.js';
import { paint } from './emotion.js';

const H = Math.PI / 2,
  MAX = 10,
  RING = 18,
  LOW = { curve: 3 };

/* ---------- where things are ---------- */
const FIELD = 2.02,
  BX = -0.36,
  TOP = 2.2; // side of the board, its centre, its surface
const X0 = BX - FIELD / 2,
  Z0 = -FIELD / 2; // the board's left and back edges
const AXLE = { x: 1.1, r: 0.235 }; // wheel axle; r is where the tape runs
AXLE.y = TOP + 0.012 - AXLE.r;
const FRONT = 1.05,
  GZ = FRONT + 0.42; // the plane the three wheels in front run in
/* what stands on the board before the page says anything: solutions whose queens hide each other least from the camera */
const FIRST = {
  4: [2, 0, 3, 1],
  5: [1, 4, 2, 0, 3],
  6: [4, 2, 0, 5, 3, 1],
  7: [0, 5, 3, 1, 6, 4, 2],
  8: [3, 1, 4, 7, 5, 0, 2, 6],
  9: [5, 2, 0, 7, 4, 1, 8, 6, 3],
  10: [3, 7, 0, 4, 8, 1, 5, 9, 2, 6],
};

/* Many small parts that move alike share one Body: part i is shifted by (x, y) and turned by z about its own axis.
   The shift happens on the graphics card, so ten queens cost as much as one. */
class Row {
  constructor() {
    this.move = Array.from({ length: MAX }, () => new T.Vector3());
    this.mats = null;
  }
  dress(group) {
    const parts = [group.fill, group.hull, group.edges];
    if (!this.mats)
      this.mats = parts.map(({ material: m }) => {
        m.uniforms.uMove = { value: this.move };
        m.vertexShader = m.vertexShader
          .replace(
            'void main',
            `
uniform vec3 uMove[${MAX}];
vec3 turned(vec3 p){ float a=uMove[int(aId+.5)].z; return vec3(cos(a)*p.x-sin(a)*p.y, sin(a)*p.x+cos(a)*p.y, p.z); }
#undef MOVED
#define MOVED(p) (turned(p)+vec3(uMove[int(aId+.5)].xy,0.))
void main`,
          )
          .replace('normalMatrix*normal', 'normalMatrix*turned(normal)')
          .replace('normalMatrix*aSmooth', 'normalMatrix*turned(aSmooth)');
        return m;
      });
    parts.forEach((o, i) => {
      o.material = this.mats[i];
    });
    return group;
  }
}

/* a steel tape: along the board, round the wheel and back under it */
function tape(w) {
  const t = 0.014,
    r = AXLE.r,
    s = new T.Shape(),
    x = X0 - AXLE.x - 0.02,
    n = 9;
  s.moveTo(x, r + t);
  for (let i = 0; i <= n; i++) {
    const a = H - (i / n) * Math.PI;
    s.lineTo((r + t) * Math.cos(a), (r + t) * Math.sin(a));
  }
  s.lineTo(-0.4, -r - t);
  s.lineTo(-0.4, -r);
  for (let i = n; i >= 0; i--) {
    const a = H - (i / n) * Math.PI;
    s.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  s.lineTo(x, r);
  s.closePath();
  return P.extrude(s, w);
}

export default function queens() {
  const rig = new Rig({
    paint,
    views: {
      main: { az: -0.46, el: 0.5, span: [5.4, 5.0], at: [0, 1.1, 0] },
      open: { az: -0.46, el: 0.5, span: [6.8, 6.4], at: [0.1, 1.6, 0] },
    },
  });

  /* ---------- a frame of beams; everything from the kit is built at its own size and made smaller ---------- */
  const small = (k, o, at = [0, 0, 0]) => {
    const g = new T.Group(),
      b = k.build();
    g.add(b);
    g.scale.setScalar(K);
    rig.add(g, o);
    g.position.set(...at);
    return b;
  };
  small(new Kit().base(), { from: [0, -7, 0], at: 0 });
  const frame = new Kit(),
    F = FRONT / K, // the kit counts in its own units
    fy = (TOP - 0.62) / K;
  for (const x of [-1.95, 1.05])
    for (const z of [-1, 1]) frame.beam(5, S.dark, [x, 0.72, z * (F - 0.42)], { a: H, pins: [0, 4] });
  for (const z of [-1, 1]) frame.beam(9, S.white, [-2.5, fy, z * (F - 0.42) + z * p], { pins: [1, 7] });
  small(frame, { from: [0, -6, 0], at: 0.12, out: [0, 0.05, 0] });

  /* ---------- three wheels in front, from the motor's hub up to the axle of the board ---------- */
  const A1 = -2.35,
    A2 = -2.95,
    D = 3 * p * K; // 24 teeth and 24 teeth: three holes apart
  const mid0 = [AXLE.x + D * Math.cos(A1), AXLE.y + D * Math.sin(A1)],
    drive0 = [mid0[0] + D * Math.cos(A2), mid0[1] + D * Math.sin(A2)];
  small(new Kit().motor([0, 0, 0], { a: Math.PI, tail: false }), { from: [-7, 0, 0], at: 0.3, out: [-0.7, 0, 0.3] }, [
    ...drive0,
    GZ - 0.78,
  ]);
  const gear = (slot, at, o) =>
    small(
      new Kit().gear(24, slot, [0, 0, 0], { d: 0.34 }).axle(1.0, [0, 0, -0.25]).bush([0, 0, 0.28], { half: true, slot: S.dark }),
      { from: [0, 0, 9], ...o },
      [...at, GZ],
    );
  const drive = gear(S.white, drive0, { at: 0.36, out: [-0.5, -0.1, 1.1] }),
    mid = gear(S.a, mid0, { at: 0.42, out: [-0.1, -0.1, 1.3] }),
    hub = small(new Kit().hub(S.a), { from: [0, 0, 9], at: 0.33, out: [-0.7, 0, 0.55] }, [...drive0, GZ - 0.86]);

  /* ---------- everything that depends on n ---------- */
  const holder = o => rig.add(new T.Group(), o);
  const board = holder({ from: [0, 8, 0], at: 0.5, out: [0, 0.55, 0] }),
    men = holder({ from: [0, 7, 0], at: 0.8, out: [0, 1.4, 0] }),
    wheels = holder({ from: [9, 0, 0], at: 0.66, out: [0.65, 0.55, 0] });
  const ladies = new Row(),
    cogs = new Row(),
    lines = new Trace((MAX * (MAX - 1)) / 2 + MAX * RING, S.c, 5);
  board.add(lines.o);
  lines.o.position.y = TOP + 0.04;
  const plate = print(1.0, 0.24, null, { slot: S.lcd });
  plate.position.set(BX - 0.44, TOP - 0.33, FRONT + 0.125);
  const queenAt = rig.anchor('queen', rig.root);
  rig.anchor('wheels', rig.root, [AXLE.x, TOP + 0.1, FRONT - 0.1]);
  rig.anchor('cabinet', rig.root, [drive0[0], drive0[1], GZ + 0.15]);

  let n = 0,
    pitch = 0,
    from = [],
    to = [],
    now = [],
    t = 1,
    len = 1,
    pairs = [],
    cheer = 9;
  const xOf = c => X0 + (c + 0.5) * pitch,
    zOf = r => Z0 + (r + 0.5) * pitch;
  const empty = g => {
    for (const o of [...g.children])
      if (o.tris !== undefined) {
        g.remove(o);
        for (const m of o.children) {
          for (const k of ['position']) if (m.geometry.isInstancedBufferGeometry) m.geometry.deleteAttribute(k); // the line quad is shared by everybody
          m.geometry.dispose();
        }
      }
  };

  rig.size = (count, cols) => {
    n = clamp(Math.round(count), 4, MAX);
    pitch = FIELD / n;
    [board, men, wheels].forEach(empty);

    /* board: a tray, a raised frame, the squares, one tape for each row */
    const b = new Body(),
      tw = Math.min(0.07, pitch * 0.22);
    b.add(P.box(FIELD + 0.2, 0.5, FIELD + 0.16), S.steel, { at: [BX, TOP - 0.26, 0] });
    for (const s of [-1, 1]) b.add(P.box(FIELD + 0.24, 0.16, 0.1), S.white, { at: [BX, TOP - 0.02, s * (FIELD / 2 + 0.05)] });
    b.add(P.box(0.1, 0.16, FIELD), S.white, { at: [X0 - 0.07, TOP - 0.02, 0] });
    b.add(P.box(0.1, 0.1, FIELD), S.white, { at: [X0 + FIELD + 0.05, TOP - 0.05, 0] });
    b.add(P.box(FIELD, 0.02, FIELD), S.white, { at: [BX, TOP - 0.01, 0] });
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++)
        if ((r + c) % 2 === 0) b.add(P.box(pitch, 0.012, pitch), S.dark, { at: [xOf(c), TOP + 0.002, zOf(r)] });
      b.add(tape(tw), S.steel, { at: [AXLE.x, AXLE.y, zOf(r)], noEdges: true });
    }
    b.add(P.slab(1.24, 0.4, 0.1, 0.07, LOW), S.white, { at: [BX - 0.44, TOP - 0.33, FRONT + 0.03] })
      .add(P.slab(1.12, 0.3, 0.03, 0.05, LOW), S.dark, { at: [BX - 0.44, TOP - 0.33, FRONT + 0.09] })
      .add(P.slab(1.0, 0.22, 0.02, 0.03, LOW), S.lcd, { at: [BX - 0.44, TOP - 0.33, FRONT + 0.112] });
    board.add(b.build());

    /* queens, all on the centre line; the card moves them */
    const q = new Body(),
      k = Math.min(0.44, pitch * 1.12),
      tall = 0.36 + k * 0.75,
      y0 = TOP + 0.026;
    /* a queen from the kit: a bush, a cone, a wheel with eight teeth for a crown and a ball on top */
    const figure = P.lathe(
        [
          [0, 0],
          [0.42, 0],
          [0.42, 0.14],
          [0.3, 0.18],
          [0.3, 0.26],
          [0.2, 0.34],
          [0.13, 0.66],
          [0, 0.66],
        ].map(([x, y]) => [x * k, y * tall]),
        12,
      ),
      cog = P.up(P.gear(8, (0.62 * k) / 8, 0.15 * tall, { bore: 0.04 }));
    for (let r = 0; r < n; r++)
      q.add(figure, S.a, { at: [0, y0, zOf(r)], id: r, crease: 31 })
        .add(cog, S.white, { at: [0, y0 + 0.73 * tall, zOf(r)], id: r })
        .add(P.ball(0.17 * k, 9, 6), S.a, { at: [0, y0 + 0.9 * tall, zOf(r)], id: r, noEdges: true });
    men.add(ladies.dress(q.build({ lift: true })));

    /* wheels: a drum for the tape, a toothed rim beside it */
    const w = new Body(),
      z = 12,
      rim = P.gear(z, ((AXLE.r * 2) / z) * 1.06, pitch * 0.26, { bore: 0.07 });
    for (let r = 0; r < n; r++)
      w.add(rim, r % 2 ? S.white : S.d, { at: [0, 0, zOf(r) + pitch * 0.31], id: r }).add(
        P.cyl(AXLE.r - 0.004, tw * 1.05, 14),
        S.dark,
        { at: [0, 0, zOf(r)], rot: [H, 0, 0], id: r },
      );
    const row = cogs.dress(w.build({ lift: true }));
    row.position.set(AXLE.x, AXLE.y, 0);
    wheels.add(row);

    plate.redraw((x, a, h) => {
      x.font = `800 ${h * 0.92}px "Anybody", "Instrument Sans", sans-serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(`${n} × ${n}`, a / 2, h * 0.54);
    });
    to = (cols || FIRST[n]).slice();
    from = to.slice();
    now = to.slice();
    t = 1;
    pairs = [];
    cheer = 9;
    queenAt.position.set(xOf(to[n - 1]), TOP + tall, zOf(n - 1));
  };
  board.add(plate);

  /* the axle of the board, with the third wheel on its front end */
  const axle = small(
    new Kit()
      .axle((FIELD + 0.9) / K, [0, 0, 0.12])
      .gear(24, S.steel, [0, 0, GZ / K], { d: 0.34 })
      .bush([0, 0, GZ / K + 0.28], { half: true, slot: S.dark }),
    { from: [0, 0, 9], at: 0.6, out: [0.65, 0.55, 0.4] },
    [AXLE.x, AXLE.y, 0],
  );

  /* ---------- what the page calls ---------- */
  rig.place = (cols, seconds = 0.5) => {
    from = now.slice();
    to = Array.from(cols);
    len = Math.max(0.001, seconds);
    t = 0;
  };
  rig.clash = list => {
    pairs = list || [];
  };
  rig.win = () => {
    cheer = 0;
  };

  rig.size(8);
  rig.update = ({ th, dt }) => {
    hub.rotation.z = drive.rotation.z = th * 0.7;
    mid.rotation.z = P.mesh(A2 + Math.PI, drive.rotation.z, 24, 24);
    axle.rotation.z = P.mesh(A1 + Math.PI, mid.rotation.z, 24, 24);
    t = Math.min(1, t + dt / len);
    cheer += dt;
    for (let r = 0; r < n; r++) {
      now[r] = lerp(from[r], to[r] ?? from[r], smooth(t));
      const x = xOf(now[r]),
        h = clamp((cheer - r * 0.07) / 0.42);
      ladies.move[r].set(x, 0.34 * 4 * h * (1 - h), 0);
      cogs.move[r].set(0, 0, -(x - X0) / AXLE.r);
    }
    /* a line between two queens that attack each other, and a ring round the foot of each, so that neighbours show too */
    const ink = pairs.flatMap(([a, b]) => [
      [xOf(now[a]), 0, zOf(a)],
      [xOf(now[b]), 0, zOf(b)],
    ]);
    for (const q of new Set(pairs.flat()))
      for (let i = 0; i < RING * 2; i++) {
        const a = (Math.ceil(i / 2) / RING) * P.TAU;
        ink.push([xOf(now[q]) + pitch * 0.56 * Math.cos(a), 0, zOf(q) + pitch * 0.56 * Math.sin(a)]);
      }
    lines.set(ink, true);
    queenAt.position.x = xOf(now[n - 1]);
  };
  return rig;
}
