/* N-Queens: a robot board. Every row has a steel tape that runs under the queen, round a wheel at the right-hand edge, back below
   and round a bar at the left-hand edge. A queen can slide along her own row and nowhere else, and her wheel turns by exactly the
   distance she travels. All wheels sit on one axle, and a motor under the board turns it: while nobody has to move they slip on it,
   and to move a queen her wheel is coupled to the axle and the motor turns that way and that far. Those who go left go first, then
   those who go right, because there is only one axle. */
import * as T from 'three';
import { Body, SLOT as S, Trace, print } from '../ink.js';
import * as P from '../parts.js';
import { Kit, MINI as K, Swarm, p } from '../kit.js';
import { Rig, clamp, smooth } from '../rig.js';
export { paint } from './emotion.js';
import { paint } from './emotion.js';

const H = Math.PI / 2,
  MAX = 10,
  RING = 18,
  LOW = { curve: 3 };

/* ---------- where things are ---------- */
const FIELD = 2.02,
  BX = -0.36,
  TOP = 2.245, // side of the board, its centre, its surface
  X0 = BX - FIELD / 2,
  Z0 = -FIELD / 2; // the board's left and back edges
const POST = { y: 0.235, z: 1.02 }, // in the units of the kit: the lowest hole of a post, and how far the posts stand apart
  BEAM = POST.z + p, // the plane of the white beams
  GZ = 1.47; // the plane the three wheels in front run in
/* three wheels of 24 teeth, three holes from one to the next: on the motor, in the second hole of a post, on the axle of the board */
const D = 3 * p * K,
  MID = [p * K, (POST.y + 3 * p) * K],
  A2 = -2.93,
  DRIVE = [MID[0] + D * Math.cos(A2), MID[1] + D * Math.sin(A2)];
const AXLE = { r: 0.23 }; // r is where the tape runs
AXLE.y = TOP + 0.012 - AXLE.r;
AXLE.x = MID[0] + Math.sqrt(D * D - (AXLE.y - MID[1]) ** 2);
const BAR = { x: X0 - 0.067, y: TOP - 0.042, r: 0.054 }; // the bar at the left; queens who are not on the board yet wait above it
const HOP = 0.34, // how far a glad queen shoots up,
  AIR = 0.42, // how long that takes,
  NEXT = 0.07, // and how much later the queen in the next row does it
  HIGH = 4.8; // how far a board is lifted to change it for another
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

/* a swarm that comes in several sizes: its shader is made once, another board only brings new parts */
class Flock extends Swarm {
  dress(group) {
    super.dress(group);
    const parts = [group.fill, group.hull, group.edges];
    this.mats ??= parts.map(o => o.material);
    parts.forEach((o, i) => {
      o.material = this.mats[i];
    });
    return group;
  }
}

/* a steel tape: over the board, round the wheel and back into the tray, and on the other side round the bar */
function tape(w) {
  const t = 0.014,
    s = new T.Shape(),
    x = BAR.x - AXLE.x,
    y = BAR.y - AXLE.y,
    turn = (cx, cy, r, a, b, n) => {
      for (let i = 0; i <= n; i++) {
        const q = a + ((b - a) * i) / n;
        s.lineTo(cx + r * Math.cos(q), cy + r * Math.sin(q));
      }
    };
  s.moveTo(X0 - 0.01 - AXLE.x, y - BAR.r - t);
  turn(x, y, BAR.r + t, -H, -3 * H, 6);
  turn(0, 0, AXLE.r + t, H, -H, 9);
  s.lineTo(-0.4, -AXLE.r - t);
  s.lineTo(-0.4, -AXLE.r);
  turn(0, 0, AXLE.r, -H, H, 9);
  turn(x, y, BAR.r, -3 * H, -H, 6);
  s.lineTo(X0 - 0.01 - AXLE.x, y - BAR.r);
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
  /* four posts on the ground, between the beams of the base; the board lies on the white beams */
  const frame = new Kit();
  for (const s of [-1, 1]) {
    const face = s > 0 ? 'z' : '-z';
    for (const x of [-4 * p, p])
      frame.beam(5, S.dark, [x, POST.y, s * POST.z], { face, a: H, full: [0, 4], pins: s > 0 && x > 0 ? [2] : [] });
    frame.beam(8, S.white, [s > 0 ? -5 * p : 2 * p, POST.y + 4 * p, s * BEAM], { face, pins: [1, 6] });
  }
  small(frame, { from: [0, 7, 0], at: 0.12 });

  /* ---------- the motor, pinned to a post, and three wheels in front, from its hub up to the axle of the board ---------- */
  const MZ = (POST.z - 0.715) * K;
  small(
    new Kit().motor([0, 0, 0], { a: Math.PI, tail: false, plug: false }),
    { from: [-7, 0, 0], at: 0.3, out: [-0.9, 0, 0], stay: true },
    [...DRIVE, MZ],
  );
  const hub = small(new Kit().hub(S.a), { from: [0, 0, 9], at: 0.33, out: [0, 0, 0.28], stay: true }, [...DRIVE, MZ]);
  /* a beam across the axles of the first two keeps them three holes apart */
  small(new Kit().beam(4, S.dark, [0, 0, 0], { a: A2 }), { from: [0, 0, 9], at: 0.36, out: [0, 0, 0.6], stay: true }, [
    ...MID,
    BEAM * K,
  ]);
  /* back: where the axle of the wheel ends */
  const gear = (slot, at, back, o) => {
    const l = GZ / K + 0.25 - back;
    return small(
      new Kit()
        .gear(24, slot, [0, 0, 0], { d: 0.34 })
        .axle(l, [0, 0, 0.25 - l / 2])
        .bush([0, 0, 0.28], { half: true, slot: S.dark }),
      { from: [0, 0, 9], ...o },
      [...at, GZ],
    );
  };
  const drive = gear(S.white, DRIVE, 0.6, { at: 0.38, out: [0, 0, 1.1] }),
    mid = gear(S.a, MID, 0.8, { at: 0.42, out: [0, 0, 1.3] });

  /* ---------- everything that depends on n ---------- */
  const holder = o => rig.add(new T.Group(), o);
  const board = holder({ from: [0, 8, 0], at: 0.5, out: [0, 0.55, 0] }),
    men = holder({ from: [0, 7, 0], at: 0.8, out: [0, 1.4, 0] }),
    wheels = holder({ from: [0, 8, 0], at: 0.5, out: [0, 0.55, 0] }); // they lie in the loops of the tapes
  const ladies = new Flock(2 * MAX), // first the feet, then what shoots up from them
    cogs = new Flock(2 * MAX), // first the wheels, then the sleeves they sit on
    lines = new Trace((MAX * (MAX - 1)) / 2 + MAX * RING, S.c, 5);
  board.add(lines.o);
  lines.o.position.y = TOP + 0.04;
  const plate = print(1.0, 0.22, null, { slot: S.lcd });
  plate.position.set(BX - 0.44, 1.955, 1.235);
  board.add(plate);
  const queenAt = rig.anchor('queen', men);
  rig.anchor('wheels', wheels, [AXLE.x, TOP + 0.1, 0.95]);
  rig.anchor('cabinet', drive, [0, 0, 0.21]);

  let n = 0,
    pitch = 0,
    from = [], // where the queens stand, go to, and are now
    to = [],
    now = [],
    t = 1,
    len = 1,
    left = 0, // how far the axle has to run for those who go left, and right
    right = 0,
    gone = 0,
    turn = 0, // the angle of the motor
    pairs = [],
    fresh = true, // the lines have to be drawn again
    cheer = false, // the queens have to hop
    later = null, // a board of another size that has to be put on
    lift = 0;
  const waves = [9, 9, 9]; // how long ago the last hops began in the first row: up to three run through the rows, one behind the other
  const xOf = c => (c < 0 ? BAR.x : X0 + (c + 0.5) * pitch),
    zOf = r => Z0 + (r + 0.5) * pitch;
  const empty = g => {
    for (const o of [...g.children])
      if (o.tris !== undefined) {
        g.remove(o);
        for (const m of o.children) {
          if (m.geometry.isInstancedBufferGeometry) m.geometry.deleteAttribute('position'); // the line quad is shared by everybody
          m.geometry.dispose();
        }
      }
  };

  const build = (count, cols) => {
    n = count;
    pitch = FIELD / n;
    [board, men, wheels].forEach(empty);

    /* board: a tray, the squares, a raised rim in front and behind, the bar at the left, one tape for each row */
    const b = new Body(),
      tw = Math.min(0.07, pitch * 0.22),
      low = TOP - 0.115; // here the tray ends and the board begins
    b.add(P.box(2.21, 0.35, FIELD + 0.16), S.steel, { at: [BX - 0.005, low - 0.175, 0] })
      .add(P.box(FIELD + 0.015, 0.115, FIELD), S.white, { at: [BX - 0.0075, TOP - 0.0575, 0] })
      .add(P.box(0.1, 0.115, FIELD), S.white, { at: [X0 + FIELD + 0.052, TOP - 0.0575, 0] })
      .add(P.cyl(BAR.r - 0.002, FIELD, 16), S.white, { at: [BAR.x, BAR.y, 0], rot: [H, 0, 0] });
    for (const s of [-1, 1]) b.add(P.box(FIELD + 0.24, 0.175, 0.1), S.white, { at: [BX, TOP - 0.0275, s * (FIELD / 2 + 0.05)] });
    /* two arms carry the axle of the wheels */
    const arm = new T.Shape();
    arm.absarc(AXLE.x, AXLE.y, 0.1, -H, H, false);
    arm.lineTo(0.72, AXLE.y + 0.1);
    arm.lineTo(0.72, AXLE.y - 0.1);
    arm.closePath();
    for (const s of [-1, 1]) b.add(P.extrude(arm, 0.055), S.steel, { at: [0, 0, s * 1.04] });
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++)
        if ((r + c) % 2 === 0) b.add(P.box(pitch, 0.012, pitch), S.dark, { at: [xOf(c), TOP + 0.002, zOf(r)] });
      b.add(tape(tw), S.steel, { at: [AXLE.x, AXLE.y, zOf(r)], noEdges: true });
    }
    b.add(P.slab(1.24, 0.335, 0.1, 0.07, LOW), S.white, { at: [BX - 0.44, 1.955, 1.142] })
      .add(P.slab(1.12, 0.265, 0.03, 0.05, LOW), S.dark, { at: [BX - 0.44, 1.955, 1.202] })
      .add(P.slab(1.0, 0.2, 0.02, 0.03, LOW), S.lcd, { at: [BX - 0.44, 1.955, 1.223] });
    board.add(b.build());

    /* a queen: a foot that is fixed on her tape with a rod standing in it, and on the rod a cone, a wheel with eight teeth for a crown
       and a ball. A spring in the foot can shoot them up the rod */
    const q = new Body(),
      k = Math.min(0.44, pitch * 1.12),
      tall = 0.36 + k * 0.75,
      y0 = TOP + 0.026,
      turned = l =>
        P.lathe(
          l.map(([x, y]) => [x * k, y * tall]),
          12,
        ),
      foot = turned([
        [0, 0],
        [0.42, 0],
        [0.42, 0.14],
        [0.3, 0.175],
        [0, 0.175],
      ]),
      rod = P.cyl(0.075 * k, HOP + 0.03, 6),
      gown = turned([
        [0, 0.18],
        [0.3, 0.18],
        [0.3, 0.26],
        [0.2, 0.34],
        [0.13, 0.66],
        [0, 0.66],
      ]),
      cog = P.up(P.gear(8, (0.62 * k) / 8, 0.15 * tall, { bore: 0.04 }));
    for (let r = 0; r < n; r++) {
      const id = MAX + r,
        at = y => [0, y0 + y, zOf(r)];
      q.add(foot, S.a, { at: at(0), id: r, crease: 31 })
        .add(rod, S.steel, { at: at(0.17 * tall + (HOP + 0.03) / 2), id: r, noEdges: true })
        .add(gown, S.a, { at: at(0), id, crease: 31 })
        .add(cog, S.white, { at: at(0.73 * tall), id })
        .add(P.ball(0.17 * k, 9, 6), S.a, { at: at(0.9 * tall), id, noEdges: true });
    }
    men.add(ladies.dress(q.build({ lift: true })));

    /* wheels: a drum for the tape, and a toothed rim on its neck. Each sits on a round sleeve that turns with the axle, and the collar
       of the sleeve rubs against the drum: so it can take the wheel along, or slip */
    const w = new Body(),
      z = 12,
      bore = 0.115,
      side = tw * 0.525,
      rim = P.gear(z, ((AXLE.r * 2) / z) * 1.06, pitch * 0.26, { bore }),
      round = l => P.lathe([...l, l[0]], 14),
      drum = round([
        [bore, -side],
        [AXLE.r - 0.004, -side],
        [AXLE.r - 0.004, side],
        [0.15, side],
        [0.15, pitch * 0.2],
        [bore, pitch * 0.2],
      ]),
      sleeve = round([
        [0.07, -side - 0.04],
        [0.17, -side - 0.04],
        [0.17, -side],
        [bore - 0.004, -side],
        [bore - 0.004, pitch * 0.44 - 0.01],
        [0.07, pitch * 0.44 - 0.01],
      ]);
    for (let r = 0; r < n; r++)
      w.add(rim, r % 2 ? S.white : S.d, { at: [0, 0, zOf(r) + pitch * 0.31], id: r })
        .add(drum, S.dark, { at: [0, 0, zOf(r)], rot: [H, 0, 0], id: r })
        .add(sleeve, S.steel, { at: [0, 0, zOf(r)], rot: [H, 0, 0], id: MAX + r });
    const row = cogs.dress(w.build({ lift: true }));
    row.position.set(AXLE.x, AXLE.y, 0);
    wheels.add(row);

    plate.redraw((x, a, h) => {
      x.font = `800 ${h * 0.92}px "Anybody", "Instrument Sans", sans-serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(`${n} × ${n}`, a / 2, h * 0.54);
    });
    now = cols.map(xOf);
    t = 1;
    fresh = true;
    queenAt.position.set(now[n - 1], TOP + tall, zOf(n - 1));
  };

  /* the axle of the board, with the third wheel on its front end */
  const back = 1.8,
    long = GZ / K + 0.25 + back;
  const axle = small(
    new Kit()
      .axle(long, [0, 0, long / 2 - back])
      .gear(24, S.steel, [0, 0, GZ / K], { d: 0.34 })
      .bush([0, 0, GZ / K + 0.28], { half: true, slot: S.dark })
      .bush([0, 0, 1.61], { half: true }),
    { from: [0, 0, 9], at: 0.62, out: [0, 0.55, 1.2] },
    [AXLE.x, AXLE.y, 0],
  );
  /* the ring on its other end comes off to the back, or the axle could not be pulled out of the wheels */
  const stop = small(new Kit().bush([0, 0, 0], { half: true }), { from: [0, 0, -9], at: 0.7, out: [0, 0.55, -0.2] }, [
    AXLE.x,
    AXLE.y,
    -1.61 * K,
  ]);

  /* ---------- what the page calls ---------- */
  rig.size = (count, cols) => {
    const c = clamp(Math.round(count), 4, MAX),
      first = (cols || FIRST[c]).slice();
    if (!n) build(c, first);
    else if (later || c !== n) later = { n: c, cols: first, pairs: [], glad: false };
    else {
      rig.place(first, 0.4);
      rig.clash([]);
    }
    cheer = false;
  };
  /* one column for every row; -1: this queen waits at the edge */
  rig.place = (cols, seconds = 0.5) => {
    if (later) {
      later.cols = Array.from(cols);
      return;
    }
    from = now.slice();
    to = from.map((x, r) => (cols[r] === undefined ? x : xOf(cols[r])));
    left = Math.max(0, ...from.map((x, r) => x - to[r]));
    right = Math.max(0, ...from.map((x, r) => to[r] - x));
    len = Math.max(0.001, seconds);
    gone = 0;
    t = left + right > 0 ? 0 : 1;
  };
  rig.clash = list => {
    if (later) later.pairs = list || [];
    else pairs = list || [];
    fresh = true;
  };
  rig.win = () => {
    if (later) later.glad = true;
    else cheer = true;
  };

  /* lines between two queens that attack each other, and a ring round the foot of each, so that neighbours show too */
  const draw = () => {
    const ink = pairs.flatMap(([a, b]) => [
      [now[a], 0, zOf(a)],
      [now[b], 0, zOf(b)],
    ]);
    for (const q of new Set(pairs.flat()))
      for (let i = 0; i < RING * 2; i++) {
        const a = (Math.ceil(i / 2) / RING) * P.TAU;
        ink.push([now[q] + pitch * 0.56 * Math.cos(a), 0, zOf(q) + pitch * 0.56 * Math.sin(a)]);
      }
    lines.set(ink, true);
  };

  rig.size(8);
  rig.update = ({ w, dt, still }) => {
    /* another board: the old one is lifted off with its wheels and its axle, the new one is put on */
    lift = still ? 0 : later ? Math.min(1, lift + dt / 0.26) : Math.max(0, lift - dt / 0.36);
    if (later && (still || lift === 1)) {
      const { n: count, cols, pairs: list, glad } = later;
      later = null;
      build(count, cols);
      pairs = list;
      waves.fill(9); // nobody sees the board just now
      cheer = glad;
    }
    const up = HIGH * lift * lift;
    board.position.y = men.position.y = wheels.position.y = up;
    axle.parent.position.y = stop.parent.position.y = AXLE.y + up;

    /* the motor turns idly, or as far as the queens have to go. Taken apart, no wheel reaches the next one, and they all rest */
    let run = 0.7 * w * dt;
    if (t < 1) {
      t = Math.min(1, t + dt / len);
      const a = left / (left + right),
        l = a > 0 ? left * smooth(clamp(t / a)) : 0,
        r = a < 1 ? right * smooth(clamp((t - a) / (1 - a))) : 0;
      for (let i = 0; i < n; i++) now[i] = from[i] + clamp(to[i] - from[i], -l, r);
      run = (l - r - gone) / AXLE.r;
      gone = l - r;
      fresh = true;
    }
    turn += run * clamp(1 - rig.o * 6);
    hub.rotation.z = drive.rotation.z = turn;
    mid.rotation.z = P.mesh(A2 + Math.PI, turn, 24, 24);
    axle.rotation.z = P.mesh(Math.atan2(AXLE.y + up - MID[1], AXLE.x - MID[0]), mid.rotation.z, 24, 24); // lifted off, it rolls out of the teeth
    stop.rotation.z = axle.rotation.z;

    /* the next hops begin as soon as the first queen is down again, so that none is called back out of the air */
    if (cheer && waves[0] >= AIR) {
      waves.copyWithin(1, 0);
      waves[0] = 0;
      cheer = false;
    }
    for (let i = 0; i < waves.length; i++) waves[i] = still ? 9 : waves[i] + dt;
    for (let r = 0; r < n; r++) {
      let y = 0;
      for (const since of waves) {
        const h = clamp((since - r * NEXT) / AIR);
        y += HOP * 4 * h * (1 - h);
      }
      ladies.move[r].set(now[r], 0, 0, 0);
      ladies.move[MAX + r].set(now[r], y, 0, 0);
      cogs.move[r].set(0, 0, 0, (X0 - now[r]) / AXLE.r);
      cogs.move[MAX + r].set(0, 0, 0, axle.rotation.z);
    }
    if (fresh) draw();
    fresh = false;
    queenAt.position.x = now[n - 1];
  };
  return rig;
}
