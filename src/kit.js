/* The robot kit: beams with holes, pins, cross axles, gears, motors, a controller, sensors, tyres, balls.
   The kind of parts I built robots from as a kid, drawn here from scratch: no logos, no names, no copied part.
   Everything sits on one grid: from one hole to the next is p. Layers of beams are p apart too. */
import * as T from 'three';
import { Body, SLOT as S, place, print } from './ink.js';
import * as P from './parts.js';

export const p = 0.5;
export const M = p / 8; // gear module: a wheel with 8 teeth is one hole wide, 24 teeth three holes
const { TAU } = P,
  H = Math.PI / 2,
  W = 0.47,
  R = W / 2,
  HO = 0.168, // a hole: the shallow step round it, and the bore
  HI = 0.12,
  STEP = 0.055;
const seg = (n, min = 8) => Math.max(min, Math.round(n * P.detail.k));

/* ---------- a part is worked out once and then only moved about ---------- */
const bank = new Map();
const keep = (key, make) => {
  if (!bank.has(key)) {
    const l = [].concat(make()).filter(Boolean);
    for (const g of l) g.keep = true;
    bank.set(key, l);
  }
  return bank.get(key);
};
const loose = g => (g.index ? g.toNonIndexed() : g);

/* ---------- outlines ---------- */
const round = (n, r, x = 0, y = 0, a0 = 0) =>
  Array.from({ length: n }, (_, i) => [x + r * Math.cos(a0 + (i / n) * TAU), y + r * Math.sin(a0 + (i / n) * TAU)]);
const cross = (x = 0, y = 0, r = 0.135, b = 0.052) =>
  [
    [b, -r],
    [b, -b],
    [r, -b],
    [r, b],
    [b, b],
    [b, r],
    [-b, r],
    [-b, b],
    [-r, b],
    [-r, -b],
    [-b, -b],
    [-b, -r],
  ].map(q => [x + q[0], y + q[1]]);
/* a line of constant width with round ends and round corners, counter-clockwise */
function band(pts, r) {
  const k = seg(9, 7),
    half = q => {
      const o = [];
      let was = null;
      for (let i = 0; i + 1 < q.length; i++) {
        const dx = q[i + 1][0] - q[i][0],
          dy = q[i + 1][1] - q[i][1],
          l = Math.hypot(dx, dy),
          d = [dx / l, dy / l],
          a = Math.atan2(-d[0], d[1]);
        if (was) {
          const c = was.d[0] * d[1] - was.d[1] * d[0],
            t = was.d[0] * d[0] + was.d[1] * d[1];
          if (c > 0) {
            const turn = Math.atan2(c, t),
              n = Math.max(2, Math.round((turn / Math.PI) * k));
            for (let j = 0; j <= n; j++)
              o.push([q[i][0] + r * Math.cos(was.a + (turn * j) / n), q[i][1] + r * Math.sin(was.a + (turn * j) / n)]);
          } else {
            const f = r / (1 + t);
            o.push([q[i][0] + (was.d[1] + d[1]) * f, q[i][1] - (was.d[0] + d[0]) * f]);
          }
        }
        was = { d, a };
      }
      const e = q.at(-1);
      for (let j = 0; j <= k; j++)
        o.push([e[0] + r * Math.cos(was.a + (Math.PI * j) / k), e[1] + r * Math.sin(was.a + (Math.PI * j) / k)]);
      return o;
    };
  return [...half(pts), ...half([...pts].reverse())];
}

/* ---------- a flat part with holes: [x, y, '+' for a cross]. Gives the part, and the inside of its holes (another colour) ---------- */
function drilled(outline, holes, d, { ho = HO, hi = HI, step = STEP } = {}) {
  const n = seg(14, 12),
    z = d / 2,
    zs = z - step,
    v = [],
    q = [],
    tri = (o, a, b, c) => o.push(...a, ...b, ...c),
    quad = (o, a, b, c, e) => {
      tri(o, a, b, c);
      tri(o, a, c, e);
    },
    face = (h, r, up) => {
      const s = new T.Shape(outline.map(a => new T.Vector2(...a)));
      for (const [x, y, t] of holes)
        s.holes.push(new T.Path((t === '+' ? cross(x, y) : round(n, r, x, y)).map(a => new T.Vector2(...a))));
      const g = new T.ShapeGeometry(s, 1),
        c = g.attributes.position,
        ix = g.index.array;
      for (let i = 0; i < ix.length; i += 3) {
        const [a, b, e] = [0, 1, 2].map(k => [c.getX(ix[i + k]), c.getY(ix[i + k]), h]);
        up ? tri(v, a, b, e) : tri(v, a, e, b);
      }
    };
  face(z, ho, true);
  face(-z, hi, false);
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length];
    quad(v, [...a, -z], [...b, -z], [...b, z], [...a, z]);
  });
  for (const [x, y, t] of holes) {
    if (t === '+') {
      const c = cross(x, y);
      c.forEach((a, i) => {
        const b = c[(i + 1) % 12];
        quad(q, [...b, -z], [...a, -z], [...a, z], [...b, z]);
      });
      continue;
    }
    const o = round(n, ho, x, y),
      e = round(n, hi, x, y);
    for (let k = 0; k < n; k++) {
      const l = (k + 1) % n;
      quad(v, [...o[l], zs], [...o[k], zs], [...o[k], z], [...o[l], z]);
      quad(v, [...o[k], zs], [...o[l], zs], [...e[l], zs], [...e[k], zs]);
      quad(q, [...e[l], -z], [...e[k], -z], [...e[k], zs], [...e[l], zs]);
    }
  }
  return [soup(v), q.length ? soup(q) : null];
}
function soup(v) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}
/* the toothed rim: tooth 0 points along +x, like P.gear, so P.mesh works for both */
function teeth(z, inner) {
  const r = (M * z) / 2,
    ro = r + M * 0.95,
    ri = r - M * 1.15,
    st = TAU / z,
    s = [];
  for (let i = 0; i < z; i++)
    for (const [q, a] of [
      [ri, -0.31],
      [r, -0.24],
      [ro, -0.115],
      [ro, 0.115],
      [r, 0.24],
      [ri, 0.31],
    ])
      s.push([q * Math.cos((i + a) * st), q * Math.sin((i + a) * st)]);
  const shape = new T.Shape(s.map(a => new T.Vector2(...a)));
  if (inner) shape.holes.push(new T.Path(round(seg(Math.round(inner * 34), 14), inner).map(a => new T.Vector2(...a))));
  return shape;
}

/* ---------- where a part goes ----------
   face: the direction its holes look in ('x', 'y' or 'z'); a: the way it points, turned in that plane.
   Seen from the front, 'z' runs right for a = 0 and up for a = H; 'x' runs to the back for a = 0; 'y' runs right for a = 0 and to the back for a = H. */
const RIGHT = { z: [1, 0, 0], x: [0, 0, -1], y: [1, 0, 0], '-z': [-1, 0, 0], '-x': [0, 0, 1], '-y': [1, 0, 0] },
  UP = { z: [0, 1, 0], x: [0, 1, 0], y: [0, 0, -1], '-z': [0, 1, 0], '-x': [0, 1, 0], '-y': [0, 0, 1] },
  OUT = { z: [0, 0, 1], x: [1, 0, 0], y: [0, 1, 0], '-z': [0, 0, -1], '-x': [-1, 0, 0], '-y': [0, -1, 0] };
const V = a => new T.Vector3(...a);
export function pose(at = [0, 0, 0], face = 'z', a = 0) {
  const r = V(RIGHT[face]),
    u = V(UP[face]),
    c = Math.cos(a),
    s = Math.sin(a),
    m = new T.Matrix4().makeBasis(
      r.clone().multiplyScalar(c).addScaledVector(u, s),
      u.clone().multiplyScalar(c).addScaledVector(r, -s),
      V(OUT[face]),
    );
  return m.setPosition(...at);
}
const lathe = (pts, n) => {
  const g = P.lathe(pts, n);
  g.rotateX(H); // turned parts lie along z, like every hole
  return loose(g);
};

export class Kit extends Body {
  constructor() {
    super();
    this.at = [new T.Matrix4()];
  }
  add(geo, slot, o = {}) {
    const m = this.at[0].clone().multiply(o.m || place(o));
    return super.add(geo, slot, { ...o, m });
  }
  line(a, b) {
    return super.line(...[a, b].map(q => V(q).applyMatrix4(this.at[0]).toArray()));
  }
  /* build something in its own coordinates and put it down whole */
  put(at, face, a, make) {
    this.at.unshift(this.at[0].clone().multiply(pose(at, face, a)));
    make(this);
    this.at.shift();
    return this;
  }
  /* several geometries that belong together: [geometry, slot or null for the slot given, z] */
  set(key, make, slot, m, o) {
    for (const g of keep(key, make)) this.add(g, g.own ?? slot, { m, crease: 40, noEdges: g.mute, deep: g.mute, ...o });
    return this;
  }
  /* ---- beams ---- */
  beam(n, slot, at, o) {
    return this.bent(
      [
        [0, 0],
        [Math.max(n - 1, 0.0001), 0],
      ],
      slot,
      at,
      { n, ...o },
    );
  }
  /* a beam along a line of points, counted in holes. pins: holes with a pin in them; plus: cross-shaped holes; full: no hole there */
  bent(pts, slot, at, { face = 'z', a = 0, d = W, pins = [], plus = [], full = [], pin = S.black, n } = {}) {
    const holes = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x, y] = pts[i],
        dx = pts[i + 1][0] - x,
        dy = pts[i + 1][1] - y,
        l = Math.hypot(dx, dy),
        c = Math.floor(l + 0.01);
      for (let k = i ? 1 : 0; k <= c; k++) holes.push([(x + (dx * k) / l) * p || 0, (y + (dy * k) / l) * p || 0]);
    }
    const m = pose(at, face, a),
      all = pins === 'all' ? holes.map((_, i) => i) : pins.map(i => (i < 0 ? holes.length + i : i)),
      cr = plus.map(i => (i < 0 ? holes.length + i : i)),
      no = full.map(i => (i < 0 ? holes.length + i : i));
    this.set(
      'b' + JSON.stringify([pts, all, cr, no, d]),
      () => {
        const line =
            n === 1
              ? round(seg(18, 14), R)
              : band(
                  pts.map(q => [q[0] * p, q[1] * p]),
                  R,
                ),
          [body, bore] = drilled(
            line,
            holes.map((h, i) => [...h, cr.includes(i) ? '+' : 'o']).filter((_, i) => !all.includes(i) && !no.includes(i)),
            d,
            { step: Math.min(STEP, d * 0.25) },
          );
        if (bore) Object.assign(bore, { own: S.black, mute: true });
        return [body, bore];
      },
      slot,
      m,
    );
    for (const i of all) this.pin(new T.Vector3(...holes[i], 0).applyMatrix4(m).toArray(), { face, a, d, slot: pin });
    return this;
  }
  /* ---- pins, axles, bushes ---- */
  /* a pin seen from both ends, for a stack of beams d deep */
  pin(at, { face = 'z', a = 0, d = W, slot = S.black } = {}) {
    const z = d / 2 + 0.014;
    return this.set(
      'pin' + d,
      () =>
        lathe(
          [
            [0, -z + 0.07],
            [0.066, -z + 0.07],
            [0.066, -z],
            [0.158, -z],
            [0.158, z],
            [0.066, z],
            [0.066, z - 0.07],
            [0, z - 0.07],
          ],
          16,
        ),
      slot,
      pose(at, face, a),
    );
  }
  /* a pin that is not in yet, or stands out: length in holes */
  peg(at, { face = 'z', a = 0, l = 2, slot = S.black } = {}) {
    const z = (l * p) / 2;
    return this.set(
      'peg' + l,
      () =>
        lathe(
          [
            [0.066, -z],
            [0.13, -z],
            [0.13, -z + 0.05],
            [0.115, -z + 0.09],
            [0.115, -0.045],
            [0.16, -0.045],
            [0.16, 0.045],
            [0.115, 0.045],
            [0.115, z - 0.09],
            [0.13, z - 0.05],
            [0.13, z],
            [0.066, z],
            [0.066, -z],
          ],
          14,
        ),
      slot,
      pose(at, face, a),
    );
  }
  axle(l, at, { face = 'z', a = 0, slot = S.black, r = 0.128 } = {}) {
    return this.set('ax' + l + '/' + r, () => loose(P.axle(l, r)), slot, pose(at, face, a));
  }
  bush(at, { face = 'z', half = false, slot = S.steel } = {}) {
    return this.set(
      'bush' + half,
      () =>
        half
          ? lathe(
              [
                [0.1, -0.115],
                [0.225, -0.115],
                [0.225, 0.115],
                [0.1, 0.115],
              ],
              18,
            )
          : lathe(
              [
                [0.1, -0.235],
                [0.225, -0.235],
                [0.225, -0.13],
                [0.165, -0.1],
                [0.165, 0.1],
                [0.225, 0.13],
                [0.225, 0.235],
                [0.1, 0.235],
              ],
              18,
            ),
      slot,
      pose(at, face),
    );
  }
  /* a block that joins an axle to a beam at a right angle */
  joint(at, { face = 'z', a = 0, slot = S.dark } = {}) {
    return this.beam(2, slot, at, { face, a, plus: [0] });
  }
  /* ---- gears: 8, 16, 24 and 40 teeth, or any other number ---- */
  gear(z, slot, at = [0, 0, 0], { face = 'z', a = 0, d = W } = {}) {
    const r = (M * z) / 2,
      n = seg(16, 12),
      m = pose(at, face, a);
    return this.set(
      'g' + z + '/' + d,
      () => {
        if (z < 14) {
          const s = teeth(z);
          s.holes.push(new T.Path(cross().map(q => new T.Vector2(...q))));
          return loose(P.extrude(s, d));
        }
        const rim = r - M * (z > 30 ? 3 : z > 22 ? 1.62 : 2.35),
          holes = [[0, 0, '+']];
        if (z >= 36) for (let i = 0; i < 4; i++) holes.push([p * Math.cos(i * H), p * Math.sin(i * H), '+']);
        if (z >= 20)
          for (let i = 0; i < 4; i++) {
            const q = z >= 36 ? p * Math.SQRT2 : p,
              b = i * H + (z >= 36 ? H / 2 : 0);
            if (q + 0.14 < rim) holes.push([q * Math.cos(b), q * Math.sin(b)]);
          }
        const web = round(seg(Math.round(rim * 34), 14), rim + 0.02),
          out = [loose(P.extrude(teeth(z, rim), d, { curve: n }))];
        const [w, bore] = drilled(web, holes, d * 0.56, { ho: 0.138, hi: 0.105, step: 0.045 });
        if (bore) Object.assign(bore, { own: S.black, mute: true });
        out.push(w, bore);
        if (z >= 36) {
          // a wheel this big is spoked: four windows between the holes
          const s = new T.Shape(round(40, rim + 0.02).map(q => new T.Vector2(...q)));
          s.holes.push(new T.Path(round(40, rim - 0.1).map(q => new T.Vector2(...q))));
          out.push(loose(P.extrude(s, d * 0.72)));
        }
        return out;
      },
      slot,
      m,
    );
  }
  /* a worm: one tooth wound round an axle, along z */
  worm(slot, at, { face = 'z', a = 0, l = 1 } = {}) {
    return this.set(
      'worm' + l,
      () => {
        const n = seg(16, 10),
          lead = Math.PI * M,
          turns = Math.floor(l / lead),
          v = [],
          ring = i => {
            const b = (i / n) * TAU,
              z = (i / n) * lead - (turns * lead) / 2,
              q = (r, dz) => [r * Math.cos(b), r * Math.sin(b), z + dz];
            return [q(0.16, -0.075), q(0.27, -0.03), q(0.27, 0.03), q(0.16, 0.075)];
          };
        for (let i = 0; i < turns * n; i++) {
          const e = ring(i),
            f = ring(i + 1);
          for (let k = 0; k < 3; k++) v.push(...e[k], ...f[k], ...f[k + 1], ...e[k], ...f[k + 1], ...e[k + 1]);
        }
        const core = loose(P.cyl(0.165, l, 16));
        core.rotateX(H);
        return [soup(v), core];
      },
      slot,
      pose(at, face, a),
    );
  }
  /* four round lobes that drive each other round a corner */
  knob(slot, at, { face = 'z', a = 0, d = W } = {}) {
    return this.set(
      'knob' + d,
      () => {
        const s = [];
        for (let i = 0; i < 4; i++) {
          const b = i * H,
            c = [0.34 * Math.cos(b), 0.34 * Math.sin(b)];
          for (let j = 0; j <= 7; j++)
            s.push([c[0] + 0.15 * Math.cos(b - 1.75 + j * 0.5), c[1] + 0.15 * Math.sin(b - 1.75 + j * 0.5)]);
          s.push([0.2 * Math.cos(b + H / 2), 0.2 * Math.sin(b + H / 2)]);
        }
        const sh = new T.Shape(s.map(q => new T.Vector2(...q)));
        sh.holes.push(new T.Path(cross().map(q => new T.Vector2(...q))));
        return loose(P.extrude(sh, d));
      },
      slot,
      pose(at, face, a),
    );
  }
  /* ---- white shells ---- */
  /* a flat cover with soft edges and pins in its corners; w and h in holes */
  panel(w, h, slot, at, { face = 'z', a = 0, d = 0.16, r = 0.16, pins = true } = {}) {
    const m = pose(at, face, a),
      x = (w * p) / 2 - 0.02,
      y = (h * p) / 2 - 0.02;
    this.set('pan' + [w, h, d, r], () => loose(P.slab(x * 2, y * 2, d, r, { bevel: Math.min(0.03, d / 4), curve: 6 })), slot, m);
    if (pins)
      for (const i of w > 1 ? [-1, 1] : [0])
        for (const j of h > 1 ? [-1, 1] : [0])
          this.pin(
            V([i * (x - 0.23), j * (y - 0.23), 0])
              .applyMatrix4(m)
              .toArray(),
            { face, a, d },
          );
    return this;
  }
  /* a cover bent round an upright axis, like a shin guard: width, height, depth of the bow */
  shell(w, h, slot, at, { face = 'z', a = 0, bow = 0.3, t = 0.1 } = {}) {
    return this.set(
      'sh' + [w, h, bow, t],
      () => {
        const n = seg(9, 6),
          s = [],
          q = [];
        for (let i = 0; i <= n; i++) {
          const x = (i / n - 0.5) * w,
            y = bow * (1 - (2 * Math.abs(i / n - 0.5)) ** 2.4);
          s.push([x, y]);
          q.unshift([x * (1 - (2 * t) / w), y - t]);
        }
        const g = P.extrude(new T.Shape([...q, ...s].map(c => new T.Vector2(...c))), h);
        g.rotateX(H);
        g.rotateY(Math.PI);
        g.rotateZ(Math.PI);
        return loose(g);
      },
      slot,
      pose(at, face, a),
    );
  }
  /* ---- balls, tyres, cables ---- */
  ball(slot, at, r = 0.42) {
    return this.set('ball' + r, () => loose(P.ball(r, 22, 14)), slot, pose(at), { noEdges: true });
  }
  /* a fat tyre on a spoked rim, axis along z */
  wheel(at, { face = 'z', a = 0, r = 1.1, w = 0.8, slot = S.white, tyre = S.black } = {}) {
    const m = pose(at, face, a),
      q = r - Math.min(0.36, r * 0.42),
      y = w / 2;
    this.set(
      'tyre' + [r, w],
      () => {
        const l = [
            lathe(
              [
                [q, -y + 0.05],
                [q + 0.1, -y],
                [r - 0.14, -y],
                [r - 0.03, -y + 0.12],
                [r - 0.03, y - 0.12],
                [r - 0.14, y],
                [q + 0.1, y],
                [q, y - 0.05],
              ],
              30,
            ),
          ],
          n = seg(Math.round(r * 20), 12);
        for (let i = 0; i < n; i++)
          for (const s of [-1, 1]) {
            const g = P.box(0.12, (TAU * r) / n / 1.9, y - 0.05),
              b = ((i + (s > 0 ? 0.5 : 0)) / n) * TAU;
            g.applyMatrix4(place({ at: [(r - 0.02) * Math.cos(b), (r - 0.02) * Math.sin(b), (s * y) / 2], rot: [0, 0, b] }));
            l.push(loose(g));
          }
        return l;
      },
      tyre,
      m,
    );
    this.set(
      'rim' + [q, w],
      () => {
        const holes = [[0, 0, '+']],
          k = q > 0.62 ? 6 : 4,
          at_ = q * 0.6;
        if (q > 0.45) for (let i = 0; i < k; i++) holes.push([at_ * Math.cos((i / k) * TAU), at_ * Math.sin((i / k) * TAU)]);
        const ho = Math.min(0.168, at_ * 0.42),
          [d, bore] = drilled(round(seg(26, 16), q + 0.01), holes, w * 0.5, { ho, hi: ho * 0.74, step: 0.06 });
        Object.assign(bore, { own: S.black, mute: true });
        const lip = lathe(
          [
            [q - 0.07, -y + 0.02],
            [q + 0.02, -y + 0.02],
            [q + 0.02, y - 0.02],
            [q - 0.07, y - 0.02],
            [q - 0.07, -y + 0.02],
          ],
          26,
        );
        return [d, bore, lip];
      },
      slot,
      m,
    );
    return this;
  }
  cable(pts, { slot = S.black, r = 0.062, n = 30 } = {}) {
    return this.add(P.tube(pts, r, n, 7), slot, { noEdges: true });
  }
  /* the plug at the end of a cable */
  plug(at, { face = 'z', a = 0, slot = S.black } = {}) {
    return this.put(at, face, a, k =>
      k.add(P.slab(0.3, 0.26, 0.4, 0.05), slot, { at: [0, 0, 0] }).add(P.box(0.12, 0.05, 0.3), S.dark, { at: [0, 0.155, 0.03] }),
    );
  }
  /* ---- the motor: axis along z, hub in front, its body running off to the left (towards -x) ---- */
  motor(at, { face = 'z', a = 0, shell = S.white, tail = true, plug = true } = {}) {
    return this.put(at, face, a, k => {
      const side = new T.Shape();
      side.moveTo(-0.1, 0.72);
      side.lineTo(-2.0, 0.6);
      side.lineTo(-2.0, -0.6);
      side.lineTo(-0.1, -0.72);
      side.absarc(0, 0, Math.hypot(0.1, 0.72), Math.atan2(-0.72, -0.1), Math.atan2(0.72, -0.1), true); // it ends under the rim, or its edge would show through the disc
      k.set('mo1', () => loose(P.extrude(side, 0.76)), S.steel, pose())
        .set(
          'mo2',
          () =>
            lathe(
              [
                [0, -0.39],
                [0.62, -0.39],
                [0.62, -0.47],
                [0.74, -0.47],
                [0.8, -0.41],
                [0.8, 0.41],
                [0.74, 0.47],
                [0.62, 0.47],
                [0.62, 0.39],
                [0, 0.39],
              ],
              34,
            ),
          shell,
          pose(),
        )
        .set(
          'mo3',
          () => {
            // the white cover over the gearbox
            const s = new T.Shape();
            s.moveTo(-0.5, 0.76);
            s.lineTo(-1.72, 0.71);
            s.quadraticCurveTo(-1.86, 0.7, -1.86, 0.56);
            s.lineTo(-1.86, 0.12);
            s.lineTo(-0.7, 0.12);
            s.closePath();
            return loose(P.extrude(s, 0.92, { bevel: 0.03, curve: 5 }));
          },
          shell,
          pose(),
        )
        .set('mo4', () => loose(P.slab(0.74, 1.1, 0.9, 0.14, { bevel: 0.03, curve: 5 })), S.dark, pose([-2.32, 0, 0]));
      for (let i = 0; i < 3; i++) {
        for (const z of [-1, 1])
          k.add(P.box(0.06, 0.62, 0.03), S.black, { at: [-2.5 + i * 0.17, -0.05, z * 0.455] }).add(
            P.box(0.62, 0.055, 0.02),
            S.dark,
            { at: [-1.26, 0.26 + i * 0.13, z * 0.465] },
          );
      }
      if (tail) {
        k.beam(3, S.dark, [-3.0, -p, 0], { a: H, d: 0.9 }).add(P.box(0.4, 0.5, 0.5), S.dark, { at: [-2.76, 0, 0] });
      }
      if (plug) k.plug([-2.32, 0.62, 0], { face: 'y', slot: S.black }); // where a cable begins
    });
  }
  /* the turning part of a motor: goes into its own Kit */
  hub(slot = S.a, at = [0, 0, 0], { face = 'z' } = {}) {
    return this.put(at, face, 0, k => {
      k.set(
        'hub',
        () => {
          const [d, bore] = drilled(
            round(seg(28, 18), 0.57),
            [[0, 0, '+'], ...[0, 1, 2, 3].map(i => [0.34 * Math.cos(i * H), 0.34 * Math.sin(i * H)])],
            0.2,
            { ho: 0.135, hi: 0.1, step: 0.04 },
          );
          return [d, Object.assign(bore, { own: S.black, mute: true })];
        },
        slot,
        pose([0, 0, 0.46]),
      );
    });
  }
  /* ---- the controller: front towards +z, middle in the origin. A screen, a dial like a small gear, three keys in a row ---- */
  brain({ w = 2.9, h = 2.9, d = 1.05, slot = S.white } = {}) {
    const f = d / 2,
      top = h * 0.5 - 0.27 - h * 0.25,
      y = -h * 0.27;
    this.add(P.slab(w, h, d * 0.62, 0.3, { bevel: 0.05, curve: 6 }), S.steel, { at: [0, 0, -d * 0.19] })
      .add(P.slab(w - 0.12, h - 0.12, d * 0.42, 0.28, { bevel: 0.05, curve: 6 }), slot, { at: [0, 0, f - d * 0.21] })
      .add(P.slab(w - 0.5, h * 0.5, 0.08, 0.2, { curve: 5 }), S.dark, { at: [0, top, f + 0.02] })
      .add(P.slab(w - 0.76, h * 0.5 - 0.26, 0.03, 0.08, { curve: 3 }), S.lcd, { at: [0, top, f + 0.065] })
      .add(P.cyl(0.36, 0.06, 26), S.dark, { at: [w * 0.27, y, f + 0.01], rot: [H, 0, 0] })
      .gear(8, S.a, [w * 0.27, y, f + 0.12], { d: 0.2 });
    const step = Math.min(0.47, w * 0.17); // on a small one the keys are smaller, clear of each other and of the dial
    for (let i = 0; i < 3; i++)
      this.add(P.slab(Math.min(0.36, step - 0.06), 0.2, 0.12, 0.09, { curve: 4 }), [S.dark, S.steel, S.steel][i], {
        at: [-w * 0.32 + i * step, y, f + 0.03],
      });
    this.screenAt = [0, top, f + 0.085, w - 0.8, h * 0.5 - 0.3];
    for (const s of [-1, 1]) {
      for (const i of [-1, 1]) this.pin([s * (w / 2 - 0.02), i * p * 1.5, -d * 0.19], { face: 'x', d: 0.1 });
      for (let i = 0; i < 3; i++)
        this.add(P.box(0.36, 0.05, 0.3), S.black, { at: [(i - 1) * 0.62, s * (h / 2 - 0.005), -d * 0.19] });
    }
    return this;
  }
  /* ---- a pair of eyes: front towards +z ---- */
  eyes({ gap = 1.24, r = 0.5, slot = S.white, ring = S.a } = {}) {
    this.add(P.slab(gap + r * 2 + 0.26, r * 2 + 0.22, 0.62, r * 0.9, { bevel: 0.05, curve: 9 }), slot, { at: [0, 0, -0.1] }).add(
      P.slab(gap + r * 2 - 0.1, r * 2 - 0.1, 0.4, 0.2, { curve: 5 }),
      S.dark,
      { at: [0, 0, -0.5] },
    );
    for (const s of [-1, 1]) this.eye([(s * gap) / 2, 0, 0.24], { r, ring });
    return this;
  }
  eye(at, { r = 0.5, ring = S.a, face = 'z' } = {}) {
    return this.put(at, face, 0, k =>
      k
        .set(
          'eye' + r,
          () =>
            lathe(
              [
                [r * 0.72, -0.12],
                [r, -0.12],
                [r, 0.14],
                [r * 0.92, 0.2],
                [r * 0.72, 0.2],
                [r * 0.72, -0.12],
              ],
              30,
            ),
          ring,
          pose(),
        )
        .set(
          'glass' + r,
          () =>
            lathe(
              [
                [0, 0.12],
                [r * 0.4, 0.1],
                [r * 0.72, 0.02],
              ].reverse(),
              26,
            ),
          S.black,
          pose(),
        )
        .add(P.cyl(r * 0.17, 0.03, 14), S.white, { at: [-r * 0.24, r * 0.26, 0.13], rot: [H, 0, 0], noEdges: true })
        .add(P.cyl(r * 0.08, 0.03, 10), S.white, { at: [r * 0.14, -r * 0.2, 0.14], rot: [H, 0, 0], noEdges: true }),
    );
  }
  /* a button sensor: the plunger points along +z */
  touch(at, o = {}) {
    return this.put(at, o.face, o.a, k =>
      k
        .add(P.slab(0.94, 0.94, 0.9, 0.12, { bevel: 0.03, curve: 4 }), S.steel, { at: [0, 0, -0.5] })
        .add(P.slab(0.7, 0.7, 0.06, 0.1, { curve: 4 }), S.dark, { at: [0, 0, -0.03] })
        .add(P.cyl(0.2, 0.34, 18), S.a, { at: [0, 0, 0.12], rot: [H, 0, 0] })
        .axle(0.05, [0, 0, 0.3], { slot: S.black, r: 0.12 }),
    );
  }
  /* a lamp sensor: a lens and a light */
  lens(at, o = {}) {
    return this.put(at, o.face, o.a, k =>
      k
        .add(P.slab(0.94, 0.94, 0.9, 0.12, { bevel: 0.03, curve: 4 }), S.white, { at: [0, 0, -0.5] })
        .add(P.cyl(0.36, 0.12, 24), S.dark, { at: [0, 0, 0], rot: [H, 0, 0] })
        .add(P.ball(0.22, 18, 10), S.a, { at: [0, 0, 0.06], noEdges: true }),
    );
  }
  /* a microphone: a round face with a grid over it */
  mic(at, { r = 0.6, ...o } = {}) {
    return this.put(at, o.face, o.a, k => {
      k.add(P.slab(r * 2 + 0.24, r * 2 + 0.24, 0.6, 0.2, { bevel: 0.03, curve: 5 }), S.white, { at: [0, 0, -0.3] })
        .add(P.cyl(r, 0.12, 28), S.a, { at: [0, 0, 0.04], rot: [H, 0, 0] })
        .add(P.cyl(r * 0.78, 0.08, 26), S.black, { at: [0, 0, 0.09], rot: [H, 0, 0] });
      for (let i = -1; i <= 1; i++) {
        const l = 2 * Math.sqrt((r * 0.78) ** 2 - (i * r * 0.36) ** 2);
        k.add(P.box(l, 0.05, 0.05), S.steel, { at: [0, i * r * 0.36, 0.14] }).add(P.box(0.05, l, 0.05), S.steel, {
          at: [i * r * 0.36, 0, 0.15],
        });
      }
    });
  }
  /* a small screen in a box; the screen itself is a print and goes in front of it */
  panelScreen(at, w, h, o = {}) {
    return this.put(at, o.face, o.a, k =>
      k
        .add(P.slab(w, h, 0.5, 0.16, { bevel: 0.03, curve: 5 }), S.white, { at: [0, 0, -0.2] })
        .add(P.slab(w - 0.2, h - 0.2, 0.08, 0.1, { curve: 4 }), S.dark, { at: [0, 0, 0.06] })
        .add(P.slab(w - 0.36, h - 0.36, 0.03, 0.05, { curve: 3 }), S.lcd, { at: [0, 0, 0.1] }),
    );
  }
  /* the frame every robot on the belt stands on: 11 by 7 holes */
  base({ w = 11, d = 7 } = {}) {
    const x = ((w - 1) / 2) * p,
      z = ((d - 1) / 2) * p;
    for (const s of [-1, 1]) this.beam(w, S.steel, [-x, 0.24, s * z], { face: 'y', pins: [0, 2, -3, -1] });
    for (const i of [-x, -x / 2, 0, x / 2, x])
      this.beam(d - 2, S.dark, [i, 0.24, z - p], { face: 'y', a: H, full: i ? [] : [1, 2, 3] });
    return this;
  }
  /* a hook, finger or tooth: a thin curved horn with a cross hole at its root, in the xy plane, pointing along +x */
  claw(slot, at, { face = 'z', a = 0, s = 1, d = 0.24 } = {}) {
    return this.set(
      'claw' + s + '/' + d,
      () => {
        const c = new T.Shape();
        c.absarc(0, 0, 0.23, H * 0.6, H * 3.2, false);
        c.quadraticCurveTo(0.7 * s, -0.28 * s, 1.5 * s, 0.36 * s);
        c.quadraticCurveTo(0.8 * s, 0.1 * s, 0.14, 0.2);
        c.closePath();
        c.holes.push(new T.Path(cross().map(q => new T.Vector2(...q))));
        return loose(P.extrude(c, d, { curve: 8 }));
      },
      slot,
      pose(at, face, a),
    );
  }
}

/* ---------- many small parts that move by themselves but are drawn in one go ----------
   part i is turned about its own z axis by move[i].w and then shifted by move[i].xyz, on the graphics card */
export class Swarm {
  constructor(n) {
    this.move = Array.from({ length: n }, () => new T.Vector4());
  }
  dress(group) {
    for (const o of [group.fill, group.hull, group.edges]) {
      const m = o.material;
      m.uniforms.uMove = { value: this.move };
      m.vertexShader = m.vertexShader
        .replace(
          'void main',
          `
uniform vec4 uMove[${this.move.length}];
vec3 turned(vec3 q){ float a=uMove[int(aId+.5)].w; return vec3(cos(a)*q.x-sin(a)*q.y, sin(a)*q.x+cos(a)*q.y, q.z); }
#undef MOVED
#define MOVED(q) (turned(q)+uMove[int(aId+.5)].xyz)
void main`,
        )
        .replace('normalMatrix*normal', 'normalMatrix*turned(normal)')
        .replace('normalMatrix*aSmooth', 'normalMatrix*turned(aSmooth)');
    }
    return group;
  }
}

/* ---------- the small screen: big square pixels ---------- */
export function screen(w, h, art) {
  const o = print(w, h, null, { slot: S.lcd });
  o.show = rows => {
    const k = Math.max(...rows.map(r => r.length)),
      s = Math.min(w / (k + 2), h / (rows.length + 2));
    o.redraw(c => {
      const x0 = (w - k * s) / 2,
        y0 = (h - rows.length * s) / 2;
      rows.forEach((r, y) => {
        for (let x = 0; x < r.length; x++) if (r[x] !== ' ' && r[x] !== '.') c.fillRect(x0 + x * s, y0 + y * s, s * 0.9, s * 0.9);
      });
    });
    return o;
  };
  if (art) o.show(art);
  return o;
}
export const FACE = {
  happy: [
    '..##.......##..',
    '.####.....####.',
    '.####.....####.',
    '..##.......##..',
    '...............',
    '.#...........#.',
    '..##.......##..',
    '....#######....',
  ],
  wide: [
    '..##.......##..',
    '.####.....####.',
    '.####.....####.',
    '..##.......##..',
    '...............',
    '..###########..',
    '...#########...',
    '.....#####.....',
  ],
  calm: [
    '...............',
    '.####.....####.',
    '.####.....####.',
    '...............',
    '...............',
    '...............',
    '..###########..',
    '...............',
  ],
  sad: [
    '..##.......##..',
    '.####.....####.',
    '.####.....####.',
    '..##.......##..',
    '...............',
    '....#######....',
    '..##.......##..',
    '.#...........#.',
  ],
  cross: [
    '.##.........##.',
    '..###.....###..',
    '.####.....####.',
    '..##.......##..',
    '...............',
    '...............',
    '....#######....',
    '...#.......#...',
  ],
  gasp: [
    '..##.......##..',
    '.####.....####.',
    '.####.....####.',
    '..##.......##..',
    '......###......',
    '.....#...#.....',
    '.....#...#.....',
    '......###......',
  ],
  wink: [
    '..##...........',
    '.####..........',
    '.####.....####.',
    '..##...........',
    '...............',
    '.#...........#.',
    '..##.......##..',
    '....#######....',
  ],
};

/* the robots on the belt are built at the same scale as everything else and then made smaller */
export const MINI = 0.72;
