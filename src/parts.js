/* The parts bin: every shape is generated, nothing is loaded. Units are arbitrary; 1 is about a thumb's width. */
import * as T from 'three';
const TAU = Math.PI * 2;
/* one dial for how round things are: small screens turn it down before anything is built */
export const detail = { k: 1 };
const seg = (n, min = 8) => Math.max(min, Math.round(n * detail.k));

export const extrude = (shape, depth, { bevel = 0, curve = 14, steps = 1 } = {}) => {
  const g = new T.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 1,
    curveSegments: seg(curve, 4),
    steps,
  });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  g.clearGroups();
  g.deleteAttribute('uv');
  return g;
};
const strip = g => {
  g.deleteAttribute('uv');
  g.clearGroups();
  return g;
};
export const circlePath = (r, x = 0, y = 0) => {
  const p = new T.Path();
  p.absarc(x, y, r, 0, TAU, true);
  return p;
};
export const roundRect = (w, h, r) => {
  const s = new T.Shape(),
    x = w / 2,
    y = h / 2;
  r = Math.min(r, x, y);
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  s.lineTo(x, y - r);
  s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y);
  s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  s.lineTo(-x, -y + r);
  s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
};
export const slab = (w, h, d, r = 0.08, o) => extrude(roundRect(w, h, r), d, o);
export const box = (w, h, d) => strip(new T.BoxGeometry(w, h, d));
export const cyl = (r, h, n = 24, r2 = r) => strip(new T.CylinderGeometry(r2, r, h, seg(n)));
export const ball = (r, a = 22, b = 14) => strip(new T.SphereGeometry(r, seg(a), seg(b, 6)));
export const lathe = (pts, n = 28) =>
  strip(
    new T.LatheGeometry(
      pts.map(p => new T.Vector2(...p)),
      seg(n),
    ),
  );
export const ring = (R, r, h, n = 26) =>
  lathe(
    [
      [r, -h / 2],
      [R, -h / 2],
      [R, h / 2],
      [r, h / 2],
      [r, -h / 2],
    ],
    n,
  );
export const torus = (R, r, a = 32, b = 9) => strip(new T.TorusGeometry(R, r, seg(b, 6), seg(a)));
export const tube = (pts, r, n = 40, sides = 7, closed = false) =>
  strip(
    new T.TubeGeometry(
      new T.CatmullRomCurve3(
        pts.map(p => new T.Vector3(...p)),
        closed,
      ),
      seg(n),
      r,
      sides,
      closed,
    ),
  );
export class Helix extends T.Curve {
  constructor(R, h, n) {
    super();
    Object.assign(this, { R, h, n });
  }
  getPoint(t) {
    const a = t * this.n * TAU;
    return new T.Vector3(this.R * Math.cos(a), (t - 0.5) * this.h, this.R * Math.sin(a));
  }
}
export const spring = (R, h, n, r = 0.035) => strip(new T.TubeGeometry(new Helix(R, h, n), seg(n * 16, 24), r, 6));

/* spur gear: pitch radius = m*z/2, trapezoid teeth with rounded crowns */
export function gear(z, m, depth, { bore = 0.1, spokes = 0, hub = 0, holes = 0, bevel = 0, phase = 0 } = {}) {
  const R = (m * z) / 2,
    ro = R + m * 0.92,
    ri = R - m * 1.12,
    s = new T.Shape(),
    st = TAU / z;
  const pt = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  for (let i = 0; i < z; i++) {
    const a = i * st + phase;
    const p = [
      [ri, a - st * 0.3],
      [R, a - st * 0.235],
      [ro, a - st * 0.125],
      [ro, a + st * 0.125],
      [R, a + st * 0.235],
      [ri, a + st * 0.3],
    ].map(q => pt(...q));
    if (!i) s.moveTo(...p[0]);
    else s.lineTo(...p[0]);
    for (const q of p.slice(1)) s.lineTo(...q);
  }
  s.closePath();
  s.holes.push(circlePath(bore));
  const rim = ri - m * 1.1,
    h = hub || Math.max(bore * 2.1, R * 0.24);
  if (spokes)
    for (let i = 0; i < spokes; i++) {
      const a0 = (i * TAU) / spokes,
        w = TAU / spokes,
        k = new T.Path(),
        gi = 0.11 / h,
        go = 0.11 / rim;
      k.absarc(0, 0, rim, a0 + go, a0 + w - go, false);
      k.absarc(0, 0, h, a0 + w - gi, a0 + gi, true);
      k.closePath();
      s.holes.push(k);
    }
  if (holes)
    for (let i = 0; i < holes; i++) {
      const a = ((i + 0.5) * TAU) / holes,
        r = (rim + h) / 2;
      s.holes.push(circlePath((rim - h) * 0.36, r * Math.cos(a), r * Math.sin(a)));
    }
  return extrude(s, depth, { bevel, curve: 10 });
}
/* beam with round ends and holes, along x */
export function beam(n, { pitch = 0.5, w = 0.46, d = 0.3, hole = 0.13, bevel = 0 } = {}) {
  const L = (n - 1) * pitch,
    s = new T.Shape();
  s.absarc(L / 2, 0, w / 2, -Math.PI / 2, Math.PI / 2, false);
  s.absarc(-L / 2, 0, w / 2, Math.PI / 2, Math.PI * 1.5, false);
  s.closePath();
  for (let i = 0; i < n; i++) s.holes.push(circlePath(hole, -L / 2 + i * pitch, 0));
  return extrude(s, d, { bevel });
}
export function axle(len, r = 0.1) {
  const s = new T.Shape(),
    a = r,
    b = r * 0.36;
  [
    [-b, a],
    [b, a],
    [b, b],
    [a, b],
    [a, -b],
    [b, -b],
    [b, -a],
    [-b, -a],
    [-b, -b],
    [-a, -b],
    [-a, b],
    [-b, b],
  ].forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p)));
  s.closePath();
  return extrude(s, len);
}
export const bolt = (r = 0.09, h = 0.07) => {
  const s = new T.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    i ? s.lineTo(r * Math.cos(a), r * Math.sin(a)) : s.moveTo(r, 0);
  }
  s.closePath();
  return extrude(s, h);
};
/* letters from outlines: { w, d:[[cmd,...]] } in em units */
export function letter(gl, size, depth, bevel = 0.03) {
  const all = [];
  let c = null;
  const f = size;
  for (const [op, ...a] of gl.d) {
    if (op === 'M') {
      c = new T.Path();
      all.push(c);
      c.moveTo(a[0] * f, a[1] * f);
    } else if (op === 'L') c.lineTo(a[0] * f, a[1] * f);
    else if (op === 'Q') c.quadraticCurveTo(...a.map(v => v * f));
    else if (op === 'C') c.bezierCurveTo(...a.map(v => v * f));
  }
  const area = p => {
    const q = p.getPoints(6);
    let s = 0;
    for (let i = 0; i < q.length; i++) {
      const a = q[i],
        b = q[(i + 1) % q.length];
      s += a.x * b.y - b.x * a.y;
    }
    return s / 2;
  };
  const sg = all.map(area),
    big = sg.reduce((m, v) => (Math.abs(v) > Math.abs(m) ? v : m), 0),
    shapes = [];
  all.forEach((p, i) => {
    if (sg[i] * big > 0) {
      const s = new T.Shape();
      s.curves = p.curves;
      s.currentPoint = p.currentPoint;
      shapes.push(s);
    }
  });
  /* a counter belongs to the largest outline: the tail of a Q is an outline of its own and has none */
  const main = shapes[all.filter((_, i) => sg[i] * big > 0).indexOf(all[sg.indexOf(big)])];
  all.forEach((p, i) => {
    if (sg[i] * big <= 0) main.holes.push(p);
  });
  const g = extrude(shapes, depth, { bevel, curve: 8 });
  g.translate((-gl.w * f) / 2, 0, 0);
  return g;
}

/* ---------- gearing ---------- */
/* angle of gear 2 so that its gaps receive gear 1's teeth. a: direction from gear 1 to gear 2; both seen from the same side */
export const mesh = (a, phi1, z1, z2) => {
  const s1 = TAU / z1,
    s2 = TAU / z2;
  return a + Math.PI - s2 / 2 + (s2 * (a - phi1)) / s1;
};
/* straight bevel gear: the outline shrinks towards the apex */
export function bevelGear(z, m, depth, { taper = 0.68, bore = 0.1 } = {}) {
  const g = gear(z, m, depth, { bore });
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 1 - (1 - taper) * (p.getZ(i) / depth + 0.5),
      x = p.getX(i),
      y = p.getY(i),
      r = Math.hypot(x, y);
    if (r > bore * 1.05) {
      p.setX(i, x * k);
      p.setY(i, y * k);
    }
  }
  g.computeVertexNormals();
  return g;
}
/* a belt or chain around two pulleys lying in the xy plane; returns { geo, len, at(u) } with at(u) a point on it */
export function loop(ax, ay, ra, bx, by, rb, w = 0.3, t = 0.05) {
  const d = Math.hypot(bx - ax, by - ay),
    a = Math.atan2(by - ay, bx - ax),
    k = Math.acos((ra - rb) / d),
    pts = [],
    arc = (x, y, r, s, e, n) => {
      for (let i = 0; i <= n; i++) {
        const q = s + ((e - s) * i) / n;
        pts.push([x + r * Math.cos(q), y + r * Math.sin(q)]);
      }
    };
  arc(ax, ay, ra, a + k, a + TAU - k, 26);
  arc(bx, by, rb, a - k, a + k, 18);
  const out = new T.Shape(),
    n = pts.length;
  const off = (i, q) => {
    const p = pts[i],
      c = i <= 26 ? [ax, ay] : [bx, by],
      l = Math.hypot(p[0] - c[0], p[1] - c[1]);
    return [p[0] + ((p[0] - c[0]) / l) * q, p[1] + ((p[1] - c[1]) / l) * q];
  };
  pts.forEach((_, i) => {
    const q = off(i, t);
    i ? out.lineTo(...q) : out.moveTo(...q);
  });
  out.closePath();
  const h = new T.Path();
  for (let i = n - 1; i >= 0; i--) {
    const q = pts[i];
    i === n - 1 ? h.moveTo(...q) : h.lineTo(...q);
  }
  h.closePath();
  out.holes.push(h);
  const L = [0];
  for (let i = 1; i <= n; i++) L.push(L[i - 1] + Math.hypot(pts[i % n][0] - pts[i - 1][0], pts[i % n][1] - pts[i - 1][1]));
  return {
    geo: extrude(out, w),
    len: L[n],
    at(u) {
      let s = (((u % 1) + 1) % 1) * L[n],
        i = 1;
      while (L[i] < s) i++;
      const f = (s - L[i - 1]) / (L[i] - L[i - 1]),
        p = pts[i - 1],
        q = pts[i % n];
      return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
    },
  };
}
/* lie flat (axis up) or face right (axis along x) */
export const up = g => {
  g.rotateX(-Math.PI / 2);
  return g;
};
export const right = g => {
  g.rotateY(Math.PI / 2);
  return g;
};
export { TAU };
