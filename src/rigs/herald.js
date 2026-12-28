/* The facts about Keven, held up by a robot that is a good deal smaller than its sign, with the help of a very small friend.
   The robot stands behind the white panel: two motors for legs in big shoes, a claw at each edge, and only its eyes look over the top.
   Dot is one big eye with arms and legs. It arrives hanging from the sign, and then pushes from below with all it has.
   The robot rocks from foot to foot with the shaft of the site; its arms work against that, so the words stay level and almost still.
   What moves has a motor: one at each hip leans the body over, those at the shoulders, elbows and wrists keep the sign where it is.
   The legs are cylinders. To duck, to nod to the music and to get up they pull their rods in or push them out, with all that stands on them.
   The ground is y = 0, the robot looks towards +z. Left and right are those of the picture. */
import * as T from 'three';
import { SLOT as S, shy } from '../ink.js';
import * as P from '../parts.js';
import { Kit, Swarm, p, screen } from '../kit.js';
import { Rig, clamp, damp, lerp, smooth } from '../rig.js';

const H = Math.PI / 2;
export const paint = { ground: '#ff5a36', a: '#ffc62e', b: '#8fd0ff', d: '#2c2c33' };

/* ---------- measures ---------- */
const ANKLE = [3 * p, 0.97],
  SHIN = 3.9, // from the ankle up to the axle in the belt
  HIP = ANKLE[1] + SHIN,
  DUCK = 1.6, // how far a leg can pull its rod in
  W = 4.6, // the panel: half its width, half its height, its middle, how far in front
  HH = 3.55,
  MID = 5.2,
  ZS = 1.05,
  TOP = MID + HH,
  SHOULDER = [4 * p, HIP + 2 * p, -0.95],
  UPPER = 6 * p,
  FORE = 4 * p,
  GRIP = [4.97, 1.82], // a wrist, seen from the middle of the panel
  EYE = [0.86, TOP + 0.36],
  FACE_Z = -0.85, // the head stands over the shoulders
  NECK = HIP + 2.835, // the gear it turns on
  NOD = HIP + 3.17, // the axle it nods about
  AERIAL = [-2.05, 0.1, -1.24]; // the ball it stands on, seen from between the eyes: at the back of a hole, so that it can swing past the beam
const INK = { deep: true, noEdges: true }, // black marks on a part need no contour of their own
  HEART = ['..##.##..', '.#######.', '.#######.', '..#####..', '...###...', '....#....'],
  OPEN = -2.45, // how far the lids are turned back
  RISE = 0.55, // seconds the arm takes to go up
  STAY = 1.9, // seconds until it comes down again
  HOP = 0.4, // seconds the robot is off the ground when it starts
  IDLE = 0.95, // the shaft of the site when nobody holds the machine, in radians per second
  SAG = -0.2; // how far the sign goes down in the hands that catch it

const both = make => [-1, 1].map(make),
  flat = (x, y, z) => ({ at: [x, y, z], rot: [H, 0, 0] }), // a disc that looks at the visitor
  put = (q, x, y, a = 0) => Object.assign(q, { x, y, a });

/* Limbs only turn about axles that look at the visitor, so all of them can be drawn in one go.
   Each part still has its own way in: an empty seat in the rig flies for it. Without one it comes along with whatever carries it */
const HERE = { position: new T.Vector3(), visible: true };
/* push: how far in front of its place a part waits until it can be pushed on along its axle; heavy: the legs give when it lands */
const land = (rig, o, way) => {
    const seat = rig.add(o, way).parent;
    Object.assign(seat.userData, { push: way.push || 0, heavy: !!way.heavy });
    return seat;
  },
  above = at => ({ from: [0, 9, 0], at, heavy: true });
class Flock extends Kit {
  parts = [];
  constructor(rig, root = rig.root) {
    super();
    Object.assign(this, { rig, root });
  }
  add(geo, slot, o) {
    return super.add(geo, slot, { ...o, id: this.parts.length - 1 });
  }
  line(a, b) {
    super.line(a, b);
    this.ie.at(-1)[0] = this.parts.length - 1;
    return this;
  }
  /* build something turned about the upright axis */
  turned(a, make) {
    this.at.unshift(this.at[0].clone().multiply(new T.Matrix4().makeRotationY(a)));
    make();
    this.at.shift();
  }
  part(way, make) {
    const q = { x: 0, y: 0, a: 0, seat: way ? land(this.rig, new T.Object3D(), way) : HERE };
    this.parts.push(q);
    make(this);
    return q;
  }
  finish() {
    this.swarm = new Swarm(this.parts.length);
    const g = this.swarm.dress(this.build({ lift: true }));
    this.root.add(g);
    return g;
  }
  lay() {
    this.parts.forEach(({ x, y, a, seat: { position: o, visible } }, i) =>
      this.swarm.move[i].set(x + o.x, visible ? y + o.y : 1e4, o.z, a),
    );
  }
}
/* two bones from one point to another; s: the side to which the joint between them bends */
function bones(A, B, x0, y0, x1, y1, l0, l1, s) {
  const dx = x1 - x0,
    dy = y1 - y0,
    d = clamp(Math.hypot(dx, dy), Math.abs(l0 - l1) + 0.001, l0 + l1 - 0.001),
    a = Math.atan2(dy, dx) + s * Math.acos(clamp((l0 * l0 + d * d - l1 * l1) / (2 * l0 * d), -1, 1)),
    x = x0 + l0 * Math.cos(a),
    y = y0 + l0 * Math.sin(a);
  put(A, x0, y0, a);
  put(B, x, y, Math.atan2(y1 - y, x1 - x));
}

/* ---------- shapes that are not in the kit ---------- */
/* the sole of a shoe seen from below: four round toes in front */
function sole() {
  const s = new T.Shape();
  s.moveTo(-1, 1.6);
  for (const i of [-1.5, -0.5, 0.5, 1.5]) s.absarc(i * p, Math.abs(i) > 1 ? -1.36 : -1.54, p / 2, Math.PI, 2 * Math.PI, false);
  s.lineTo(1, 1.6);
  s.quadraticCurveTo(1, 1.9, 0.7, 1.9);
  s.lineTo(-0.7, 1.9);
  s.quadraticCurveTo(-1, 1.9, -1, 1.6);
  return P.extrude(s, 0.26, { curve: 9 });
}
/* the lower end of a leg motor, round where the ankle is */
function housing() {
  const s = new T.Shape();
  s.absarc(0, 0, 0.5, Math.PI, 2 * Math.PI, false);
  s.lineTo(0.5, 1);
  s.lineTo(-0.5, 1);
  s.closePath();
  return P.extrude(s, 0.84, { bevel: 0.04, curve: 12 });
}
/* an eye that is shut because its owner is glad: a band with round ends that lies on a lid of this radius.
   A flat one would scrape past the socket when the lid goes up */
function smile(R) {
  const n = 18,
    [r, d] = [0.32, 0.08],
    l = r * 1.22 + d, // half its length
    v = [],
    cut = i => {
      const s = l * Math.sin((i / n - 0.5) * Math.PI),
        w = Math.sqrt(Math.max(0, d * d - Math.max(0, Math.abs(s) - l + d) ** 2));
      return [
        [r - w, 0.025],
        [r + w, 0.025],
        [r + w, -0.03],
        [r - w, -0.03],
      ].map(([q, h]) => {
        const x = q * Math.cos(H + s / r),
          y = q * Math.sin(H + s / r) - 0.12;
        return [x, y, Math.sqrt(R * R - x * x - y * y) + h];
      });
    };
  for (let i = 0; i < n; i++) {
    const [p, q] = [cut(i), cut(i + 1)];
    for (let k = 0; k < 4; k++) {
      const m = (k + 1) % 4;
      for (const c of [p[k], p[m], q[m], p[k], q[m], q[k]]) v.push(...c);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      v.map((_, i) => +(i % 3 === 2)),
      3,
    ),
  ); // lit like a flat one
  return g;
}
/* a round patch on a ball, looking towards +z */
function cap(r, a) {
  const g = new T.SphereGeometry(r, 22, 6, 0, P.TAU, 0, a);
  g.rotateX(H);
  return g;
}
/* the front half of a shell */
function lid(r) {
  const g = new T.SphereGeometry(r, 20, 14, 0, Math.PI);
  g.rotateZ(H);
  return g;
}
/* a piece of a ball's skin, d thick, between two angles round the x axis: 0 is the front, a quarter turn is the top */
function skin(r, d, b0, b1) {
  const n = Math.max(12, Math.round(24 * P.detail.k)),
    m = Math.max(4, Math.round((b1 - b0) / 0.22)),
    v = [],
    w = [],
    at = (q, i, b) => {
      const a = (i / n) * Math.PI;
      return [q * Math.cos(a), q * Math.sin(a) * Math.sin(b), q * Math.sin(a) * Math.cos(b)];
    },
    tri = (normal, ...l) => {
      for (const q of l) {
        v.push(...q);
        w.push(...normal(q));
      }
    },
    out = q => q.map(c => c / r);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const s = b0 + ((b1 - b0) * j) / m,
        e = b0 + ((b1 - b0) * (j + 1)) / m;
      tri(out, at(r, i, s), at(r, i, e), at(r, i + 1, e));
      tri(out, at(r, i, s), at(r, i + 1, e), at(r, i + 1, s));
    }
    /* the two rims */
    for (const [b, s] of [
      [b0, -1],
      [b1, 1],
    ]) {
      const rim = () => [0, s * Math.cos(b), -s * Math.sin(b)],
        [a, c, e, g] = [at(r, i, b), at(r, i + 1, b), at(r - d, i + 1, b), at(r - d, i, b)];
      tri(rim, a, ...(s < 0 ? [c, e] : [e, c]));
      tri(rim, a, ...(s < 0 ? [e, g] : [g, e]));
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(w, 3));
  return g;
}

/* ---------- Dot: an eye in a shell, on two short legs, with mittens that never let go of the sign ----------
   Everything in here is measured from the ground under its feet, before it is made smaller. seat: what the sign flies in on */
const DOT = { x: -3.62, y: 0.03, z: 1.06, k: 0.9, r: 0.64, up: 0.9, gap: 0.8, arm: 0.87 };
function friend(rig, seat) {
  const g = new T.Group(),
    trunk = new T.Group(),
    { k: K, r: R } = DOT,
    EDGE = (MID - HH - 0.05 - DOT.y) / K, // the lower edge of the sign
    front = (ZS + 0.1 - DOT.z) / K,
    arc = (r, a, b, n) =>
      [...Array(n + 1).keys()].map(i => [r * Math.sin(a + ((b - a) * i) / n), r * Math.cos(a + ((b - a) * i) / n)]),
    turned = (pts, n) => P.lathe(pts, n).rotateX(H),
    shell = new Kit()
      .add(skin(R, 0.06, 2.65, 5.79), S.b)
      .add(new T.SphereGeometry(0.55, 22, 10, 0, P.TAU, 0, 2), S.white, { rot: [0.33, 0, 0], noEdges: true }), // open below, where the legs slide in
    ball = new Kit()
      .add(turned([...arc(0.575, 0.68, 0.33, 4), ...arc(0.53, 0.33, 0.68, 4)], 30), S.a)
      .add(turned(arc(0.567, 0.35, 0, 4), 26), S.black, { noEdges: true });
  g.position.set(DOT.x, DOT.y, DOT.z);
  g.scale.setScalar(K);
  seat.add(g);
  g.add(trunk);
  for (const s of [-1, 1])
    shell
      .add(P.cyl(0.19, 0.1, 20), S.a, { at: [s * (R + 0.01), 0, 0], rot: [0, 0, H] })
      .add(P.cyl(0.11, 0.3, 14), S.black, { at: [s * (R + 0.12), 0, 0], rot: [0, 0, H] });
  for (const [x, y, r] of [
    [-0.09, 0.1, 0.062],
    [0.07, -0.08, 0.03],
  ])
    ball.add(P.cyl(r, 0.03, 12), S.white, { at: [x, y, 0.556], rot: [H - y * 1.7, 0, 0], noEdges: true });
  const eye = ball.build(),
    hood = new Kit().add(skin(R, 0.06, 0, 1.65), S.b).build();
  trunk.add(shell.build(), eye, hood);
  const limbs = new Flock(rig, g),
    legs = both(s => ({
      s,
      leg: limbs.part(null, k => k.add(P.cyl(0.11, 0.54, 14), S.dark, { at: [0, -0.18, 0] })),
      shoe: limbs.part(null, k => {
        k.beam(2, S.b, [0, 0.08, 0.36], { face: 'y', a: H, d: 0.14, full: [0, 1] });
        k.add(P.cyl(0.17, 0.05, 18), S.dark, { at: [0, 0.16, 0] });
      }),
    })),
    arms = both(s => ({
      s,
      arm: [
        limbs.part(null, k => k.beam(2, S.dark, [0, 0, 0.24], { d: 0.25, pins: [0] }).pin([p, 0, 0.133], { d: 0.465 })),
        limbs.part(null, k => k.beam(2, S.dark, [0, 0, 0], { d: 0.2, full: [1] })),
      ],
      mitt: limbs.part(null, k => {
        for (const [z, o] of [
          [front + 0.19, {}],
          [front - 0.44, { deep: true }], // behind the sign: no contour that could shine through it
        ]) {
          k.add(P.slab(0.62, 0.45, 0.16, 0.17, { curve: 5 }), S.b, { at: [0, 0.235, z], ...o });
          k.add(P.slab(0.2, 0.34, 0.16, 0.1, { curve: 4 }), S.b, { at: [-s * 0.34, 0.12, z - 0.07], rot: [0, 0, s * 0.5], ...o });
        }
        for (const x of [-0.1, 0.1]) k.line([x, 0.455, front + 0.275], [x, 0.32, front + 0.275]);
        k.add(P.cyl(0.08, 0.86, 14), S.black, flat(0, 0.08, front - 0.11)); // through both halves and the end of the arm
      }),
    }));
  limbs.finish();

  const see = { x: 0, y: 0, lid: 0.6 };
  /* x, y: where the sign has moved to; down: how far its weight presses; push: 0..1; hang: 0 stands, 1 has lost the ground.
     a: the shaft; own: the time that only passes while the shaft turns; t: seconds */
  return ({ x, y, down, push, hang, look, wide, shut, a, own, t, dt, still }) => {
    const on = still ? 0 : 1,
      soft = (k, v, f) => (see[k] = still ? v : damp(see[k], v, f, dt)),
      low = down / K, // the ground, as the sign sees it
      h = lerp(
        Math.min(
          low + DOT.up + on * (0.185 * push - 0.085 + 0.007 * push * Math.sin(46 * own)),
          EDGE + y / K - R - 0.05, // the sign lies on its head: higher it cannot get
        ),
        DOT.up + 0.15 + 0.02 * Math.sin(20 * t),
        hang,
      ),
      lean = on * lerp(0.05 * Math.sin(a + 1.4), 0.07 * Math.sin(9 * t), hang) + 0.4 * low, // pressed down, it keeps its elbow off the big shoe
      bx = 0.6 * (x / K);
    trunk.position.set(bx, h, 0);
    trunk.rotation.z = lean;
    for (const { s, leg, shoe } of legs) {
      const lx = bx + s * 0.28,
        ly = lerp(low + 0.46, h - 0.4, hang), // it stands in its shoe and slides in the shell; off the ground it is all the way out
        kick = Math.sin(20 * t + s);
      put(shoe, lerp(s * 0.29, lx + s * 0.05 + 0.12 * kick, hang), lerp(low, ly - 0.47 + 0.05 * s * kick, hang));
      put(leg, lx, ly, Math.atan2(shoe.x - lx, ly - shoe.y));
      shoe.a = leg.a * hang;
    }
    for (const { s, arm, mitt } of arms) {
      put(mitt, s * DOT.gap + x / K, EDGE - 0.25 + y / K);
      bones(...arm, bx + s * DOT.arm * Math.cos(lean), h + s * DOT.arm * Math.sin(lean), mitt.x, mitt.y, p, p, -s);
    }
    eye.rotation.set(soft('y', look[1] - 0.1 * push * on * (1 - hang), 9), soft('x', look[0], 9), 0);
    const open = still ? 0.6 : wide ? 0.96 : Math.min(0.96, 0.8 - 0.36 * push - 0.75 * see.y); // the lid follows the eye
    hood.rotation.x = -soft('lid', shut || (on && (own + 1.3) % 4.6 < 0.15) ? -0.42 : open, 26);
    limbs.lay();
  };
}

export default function herald() {
  const at = [0, MID + 0.139, ZS + 0.1], // the camera turns about the middle of the words, so that they hardly move
    rig = new Rig({
      paint,
      views: {
        main: { az: 0, el: 0.12, span: [10.68, 11], at },
        low: { az: 0, el: 0.12, span: [10.68, 9.5], at: [0, at[1] + 0.55, at[2]] }, // a flat screen: the shoes are below its edge
      },
    });

  /* what is not in a flock is placed by a matrix: in the world, on the body or on the face */
  const X = new T.Matrix4(),
    V = new T.Vector3(),
    Q = new T.Quaternion(),
    E = new T.Euler(),
    ONE = new T.Vector3(1, 1, 1);
  const set = (o, on, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    X.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE);
    if (on) o.matrix.multiplyMatrices(on.matrix, X);
    else o.matrix.copy(X);
    o.matrixWorldNeedsUpdate = true;
  };
  const add = (k, way) => {
    const o = k instanceof Kit ? k.build() : k;
    land(rig, o, way);
    o.matrixAutoUpdate = false;
    return o;
  };
  const body = new T.Object3D(),
    face = new T.Object3D(),
    covered = [], // what the sign hides, once it is there
    riders = [], // parts that never move against the body
    hidden = (k, way) => {
      const o = shy(add(k, way));
      covered.push(o);
      return o;
    },
    ride = (k, way) => riders.push(hidden(k, way));

  /* ---------- legs: a shoe that turns on the ankle, the motor above it, and a cylinder whose rod carries the belt ---------- */
  const limbs = new Flock(rig);
  const feet = both(s =>
    limbs.part({ from: [s * 5, -4, 0], at: s < 0 ? 0 : 0.04 }, k => {
      const y = -ANKLE[1],
        lies = (h, z) => ({ at: [0, y + h, z], rot: [H, 0, 0] });
      /* the toes of the left shoe leave room for Dot */
      k.turned(s < 0 ? -0.05 : 0.12, () => {
        k.add(sole(), S.dark, { at: [0, y + 0.13, 0], rot: [-H, 0, 0] })
          .add(P.slab(2.06, 1.06, 0.1, 0.52, { curve: 8 }), S.white, lies(0.32, 1.16))
          .add(P.slab(2, 1, 0.4, 0.5, { bevel: 0.05, curve: 8 }), S.b, lies(0.58, 1.16));
        for (const x of [-1, 1]) k.beam(4, S.b, [x * 0.785, y + 0.51, 0.36], { face: 'x', full: [0], pins: [3] });
      });
      k.add(P.slab(0.9, 1, 0.36, 0.18, { curve: 5 }), S.steel, { at: [0, y + 0.77, -0.72] })
        .axle(0.5, [0, 0, -0.68]) // from the heel into the motor
        .add(P.cyl(0.36, 0.14, 28), S.a, flat(0, 0, 0.52))
        .add(P.axle(0.03, 0.128), S.black, { at: [0, 0, 0.59], ...INK });
      for (let i = 0; i < 4; i++)
        k.add(P.cyl(0.06, 0.02, 12), S.black, { ...flat(0.235 * Math.cos(i * H), 0.235 * Math.sin(i * H), 0.592), ...INK });
    }),
  );
  const shins = both(s =>
    limbs.part({ from: [0, 12, 0], at: s < 0 ? 0.1 : 0.14 }, k => {
      k.add(housing(), S.white)
        .add(P.cyl(0.42, 0.03, 28), S.dark, flat(0, 0, 0.43))
        .add(P.slab(0.94, 0.55, 0.74, 0.06), S.steel, { at: [0, 1.25, 0] })
        .add(P.slab(1.06, 0.5, 0.86, 0.14, { bevel: 0.03, curve: 5 }), S.dark, { at: [0, 1.75, 0] })
        .add(P.cyl(0.29, 0.06, 20), S.steel, { at: [0, 2.02, 0] });
      for (let i = 0; i < 3; i++) k.add(P.box(0.56, 0.05, 0.03), S.black, { at: [0, 0.75 + i * 0.1, 0.42], ...INK });
      k.plug([s * 0.6, 0.26, 0], { face: s > 0 ? 'x' : '-x' }).cable(
        [
          [0.7, 0.26, 0],
          [0.92, 0.36, 0.02],
          [0.98, 0.75, 0.05],
          [0.85, 1.2, 0.08],
          [0.68, 1.6, 0.1],
          [0.5, 1.75, 0.1],
        ].map(q => [s * q[0], q[1], q[2]]),
        { n: 26 },
      );
    }),
  );
  const rods = both(s =>
    limbs.part({ from: [0, 12, 0], at: s < 0 ? 0.1 : 0.14 }, k =>
      k.beam(1, S.white, [0, 0, 0], { d: 0.66, plus: [0] }).add(P.cyl(0.2, 1.95, 20), S.steel, { at: [0, -1.175, 0] }),
    ),
  );
  /* what the motor behind the belt turns: it goes through the belt and through the eye of the rod, and its other end looks out at the back.
     It comes from the side, passes in front of the belt and is pushed in there */
  const hips = both(s =>
    limbs.part({ from: [s * 12, 0, 0], at: 0.24, push: 2.2 }, k => k.axle(1.62, [0, 0, -0.01]).axle(0.05, [0, 0, -1.34])),
  );

  /* ---------- body: a belt, a frame that carries the shoulders, the controller for a chest, a neck ---------- */
  const belt = new Kit().add(P.slab(1.7, 0.42, 0.86, 0.08), S.dark, { at: [0, HIP, 0] });
  for (const z of [-0.615, 0.615]) belt.beam(9, S.white, [-4 * p, HIP, z], { d: 0.34 });
  for (const s of [-1, 1])
    belt
      .add(P.cyl(0.33, 0.48, 24), S.white, flat(s * ANKLE[0], HIP, -1.04))
      .add(P.cyl(0.24, 0.06, 20), S.a, flat(s * ANKLE[0], HIP, -1.3));
  ride(belt, above(0.18));
  const frame = new Kit().beam(9, S.steel, [-4 * p, HIP + 4 * p, -1.185], { pins: [0, 8] });
  for (const s of [-1, 1])
    frame
      .beam(5, S.white, [s * 4 * p, HIP, -1.68], { a: H, pins: [0, 2, 4] })
      .add(P.cyl(0.13, 0.64, 16), S.steel, flat(s * 4 * p, HIP, -1.11));
  /* the controller drives the motors: cables from its back to the hips, to the shoulders and to the neck */
  const cable = (...l) =>
    frame.cable(
      l.map(q => [q[0], HIP + q[1], q[2]]),
      { n: 12 },
    );
  for (const s of [-1, 1]) {
    cable([s * 0.5, 1.02, -0.44], [s * 0.53, 0.94, -0.76], [s * 0.78, 0.45, -1.02], [s * 1.21, 0.1, -1.04]);
    cable([s * 0.27, 1.26, -0.44], [s * 0.32, 1.37, -0.74], [s * 0.78, 1.54, -0.88], [s * 1.35, 1.33, -0.9]);
  }
  cable([0, 1.2, -0.44], [0, 1.17, -0.9], [0, 1.2, -1.5], [0, 1.6, -1.77]);
  ride(frame, above(0.22));
  const drum = P.lathe(
    [
      [0, -0.47],
      [0.69, -0.47],
      [0.75, -0.41],
      [0.75, 0.41],
      [0.69, 0.47],
      [0.62, 0.47],
      [0.62, 0.36],
      [0, 0.36],
    ],
    34,
  );
  for (const s of [-1, 1])
    ride(new Kit().add(drum, S.white, flat(s * SHOULDER[0], SHOULDER[1], SHOULDER[2])), {
      from: [s * 9, 0, 0],
      at: 0.28 + s * 0.02,
    });
  const chest = new T.Group(),
    core = new T.Group(),
    br = new Kit().brain({ w: 2.9, h: 2.5, d: 0.8 }),
    e = br.screenAt,
    lcd = screen(e[3], e[4], HEART);
  lcd.position.set(e[0], e[1], e[2]);
  br.add(P.slab(1.3, 0.4, 0.1, 0.1, { curve: 4 }), S.dark, { at: [0, -0.36, -0.45] });
  core.add(shy(br.build()), lcd);
  core.position.set(0, HIP + 1.505, 0.02);
  chest.add(core);
  ride(chest, above(0.28));
  /* The head turns on a gear with 24 teeth, driven by one with 8, and that by a motor behind the frame.
     Another motor lies across the gear. The head hangs on its axle and nods; the rubber at both ends lets it shake a little */
  const collar = new Kit()
    .beam(3, S.dark, [0, NECK - 0.33, FACE_Z], { face: 'y', a: H, pins: [1] })
    .add(P.slab(0.58, 0.56, 0.66, 0.1, { bevel: 0.03, curve: 4 }), S.white, { at: [0, NECK - 0.86, FACE_Z - 2 * p + 0.08] })
    .add(P.slab(0.5, 0.2, 0.56, 0.08), S.dark, { at: [0, NECK - 1.2, FACE_Z - 2 * p + 0.08] });
  ride(collar, above(0.34));
  const neck = hidden(
      new Kit()
        .gear(24, S.steel, [0, 0, 0], { face: 'y', d: 0.12 })
        .axle(0.6, [0, -0.25, 0], { face: 'y' })
        .add(P.box(0.6, 0.12, 0.36), S.dark, { at: [0, 0.11, 0] })
        .add(P.cyl(0.21, 0.76, 22), S.white, { at: [0, NOD - NECK, 0], rot: [0, 0, H] }),
      above(0.38),
    ),
    pinion = hidden(
      new Kit().gear(8, S.a, [0, 0, 0], { face: 'y', d: 0.14 }).axle(0.76, [0, -0.28, 0], { face: 'y' }),
      above(0.4),
    );

  /* ---------- arms: every part points to the right and is turned from there. The motors of its joints sit behind the beams ---------- */
  const motor = (k, x, z, l) =>
    k
      .add(P.slab(l, 0.42, 0.34, 0.2, { bevel: 0.03, curve: 5 }), S.dark, { at: [x + 0.21 - l / 2, 0, z] })
      .add(P.cyl(0.14, 0.05, 16), S.a, flat(x, 0, z - 0.185));
  const uppers = both(s =>
    limbs.part({ from: [s * 8, -2, 0], at: 0.36 + s * 0.02, push: 0.5 }, k => {
      k.hub(S.a, [0, 0, SHOULDER[2]])
        .beam(7, S.white, [0, 0, -0.05], { plus: [0], pins: [2, 4] })
        .axle(0.8, [0, 0, -0.15]);
      motor(k, UPPER, -0.475, 1.3);
    }),
  );
  const fores = both(s =>
    limbs.part({ from: [s * 8, 0, 0], at: 0.42 + s * 0.02, push: 0.5, stay: true }, k => {
      k.bent(
        [
          [0, 0],
          [4, 0],
          [4, s], // a thumb behind the panel
        ],
        S.steel,
        [0, 0, 0.59],
        { d: 0.36, plus: [0, 4], pins: [2] },
      )
        .add(P.cyl(0.17, 0.07, 18), S.black, flat(FORE, s * p, 0.81))
        .axle(1.3, [0, 0, 0.195])
        .add(P.cyl(0.27, 0.055, 26), S.b, flat(0, 0, 0.805))
        .axle(1.18, [FORE, 0, 0.79])
        .add(P.cyl(0.155, 0.39, 16), S.dark, flat(FORE, 0, 0.975)); // slim, because it passes the edge of the sign when the hand waves
      motor(k, FORE, 0.225, 0.58);
    }),
  );
  shy(limbs.finish());
  /* the claws: a palm, which is a flat motor, and on its three shafts the fingers in front of the panel with rubber under their tips */
  const claws = new Flock(rig),
    palms = both(s =>
      claws.part({ from: [s * 8, 0, 0], at: 0.48 + s * 0.02, push: 0.4, stay: true }, k =>
        k.add(P.slab(0.46, 1.5, 0.22, 0.22, { bevel: 0.09, curve: 6 }), S.dark, { at: [0, 0, 1.285] }),
      ),
    ),
    fingers = both(s =>
      [-1, 0, 1].map(q =>
        claws.part({ from: [s * 8, 0, 0], at: 0.54 + s * 0.02 + q * 0.015, push: 0.7 }, k =>
          k
            .bent(
              [
                [0, 0],
                [0.7, 0],
              ],
              S.a,
              [0, 0, 1.555],
              { d: 0.28, pins: [0] },
            )
            .add(P.cyl(0.16, 0.25, 18), S.black, flat(0.35, 0, 1.29)),
        ),
      ),
    );
  claws.finish();

  /* ---------- the sign ---------- */
  const sign = new Kit()
    .add(P.slab(W * 2, HH * 2, 0.2, 0.24, { bevel: 0.03, curve: 7 }), S.white, { at: [0, 0, ZS] })
    .add(P.slab(W * 2 + 0.1, HH * 2 + 0.1, 0.08, 0.28, { curve: 7 }), S.steel, { at: [0, 0, ZS - 0.145] });
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      const [a, b] = [x * (W - 0.17), y * (HH - 0.17)];
      sign.add(P.cyl(0.09, 0.06, 14), S.black, flat(a, b, ZS + 0.11)).add(P.cyl(0.1, 0.012, 14), S.black, flat(a, b, ZS - 0.189));
    }
  const board = add(sign, { from: [0, 10, 0], at: 0.88 }),
    seat = board.parent,
    dot = friend(rig, seat);
  for (const [k, x, y] of [
    ['tl', -4.3, 1],
    ['tr', 4.3, 1],
    ['br', 4.3, -1],
  ])
    rig.anchor(k, board, [x, y * (HH - 0.3), ZS + 0.1]);

  /* ---------- head: it is put on before the sign comes, and appears over it when the robot gets up ---------- */
  const climb = land(rig, new T.Object3D(), { from: [0, -3.2, 0], at: 0.98 }), // how far the robot still has to get up
    onto = above(0.44),
    skull = new Kit()
      .add(P.slab(3.44, 1.86, 0.8, 0.72, { bevel: 0.05, curve: 9 }), S.white, { at: [0, 0.14, -0.14] })
      .add(P.slab(3, 1.6, 0.3, 0.6, { curve: 7 }), S.dark, { at: [0, 0.14, -0.7] })
      .beam(3, S.dark, [AERIAL[0] + 2 * p, AERIAL[1], AERIAL[2] + 0.23], { a: Math.PI, d: 0.3, pins: [1] }),
    socket = P.lathe(
      [
        [0.63, 0.18],
        [0.7, 0.18],
        [0.7, 0.4],
        [0.64, 0.47],
        [0.52, 0.47],
        [0.59, 0.34],
        [0.63, 0.18],
      ],
      32,
    );
  for (const s of [-1, 1])
    skull
      .add(socket, S.a, flat(s * EYE[0], 0, 0))
      .bent(
        [
          [0, 0],
          [0.4, 0],
        ],
        S.dark,
        [s * 0.57, NOD - EYE[1], 0],
        { face: 'x', a: H, d: 0.22, plus: [0] },
      )
      .add(P.cyl(0.15, 0.06, 16), S.black, { at: [s * 0.42, NOD - EYE[1], 0], rot: [0, 0, H] })
      .axle(0.34, [s * 0.6, NOD - EYE[1], 0], { face: 'x' });
  for (let i = 0; i < 3; i++) skull.add(P.box(1.1, 0.07, 0.03), S.black, { at: [0.55, 0.5 - i * 0.2, -0.855], ...INK });
  const head = shy(add(skull, onto));
  const aerial = shy(
    add(
      new Kit()
        .ball(S.steel, [0, 0, 0], 0.2)
        .add(P.cyl(0.065, 0.7, 12), S.black, { at: [0, 0.37, 0] })
        .ball(S.a, [0, 0.77, 0], 0.19),
      onto,
    ),
  );
  /* eyes: balls that turn in their sockets, each with a pupil and two lights on it */
  const eyes = both(() =>
    shy(
      add(
        new Kit()
          .add(P.ball(0.56, 26, 18), S.white, { noEdges: true })
          .add(cap(0.572, 0.72), S.black, { noEdges: true })
          .add(cap(0.58, 0.2), S.white, { rot: [-0.36, -0.3, 0], noEdges: true })
          .add(cap(0.58, 0.09), S.white, { rot: [0.34, 0.26, 0], noEdges: true }),
        onto,
      ),
    ),
  );
  /* lids: half a shell over each ball. Ears: gears on the shaft of the site */
  const shells = new Kit(),
    cogs = new Kit(),
    glad = smile(0.6);
  for (const s of [-1, 1]) {
    shells.add(lid(0.6), S.white, { at: [s * EYE[0], 0, 0] }).add(glad, S.black, { at: [s * EYE[0], 0, 0], noEdges: true });
    cogs.gear(16, S.b, [s * 1.89, 0, 0], { face: 'x', d: 0.26 }).axle(0.46, [s * 1.92, 0, 0], { face: 'x' });
  }
  const lids = shy(add(shells, onto)),
    ears = shy(add(cogs, onto)),
    /* a brow stands on a slide that runs up and down on the forehead */
    brows = both(s =>
      add(
        new Kit()
          .beam(3, S.black, [-p, 0, 0], { pins: [1], pin: S.steel, d: 0.26 })
          .axle(0.24, [0, -0.02, -0.22], { r: 0.09 })
          .add(P.slab(0.34, 0.36, 0.035, 0.1, { curve: 4 }), S.steel, { at: [0, -0.02, -0.335] }),
        { from: [s * 3, 7.5, 0], at: 1, push: 0.4 },
      ),
    );

  /* ---------- moving ---------- */
  const look = { x: 0, y: 0 },
    last = { x: 0, y: 0 },
    ball = { x: null, v: 0 };
  let clock = 0,
    crouch = 0, // how far it is from standing up while it is put together or pulled at
    spring = 0, // how far the legs give because something lands on them
    own = 0, // seconds of its own: what it does by itself goes with the shaft, faster when somebody holds the machine
    wave = 9, // seconds since it was asked to
    hides = 9, // and since it was tapped on the head
    quiet = 0, // seconds since the pointer moved
    blink = 0,
    next = 2.2,
    reach = 0,
    room = 0, // how much room there is beside the sign for the arm that waves
    away = 0, // how far that arm gets out of the way when the sign comes loose
    low = 0,
    glee = 0,
    bow = 0,
    shut = 0,
    lift = 0;
  rig.wave = () => {
    if (wave > HOP) wave = 0;
    hides = Math.max(hides, 0.9); // whoever waves has to get up
  };
  /* tapped on the head it ducks behind its sign, and comes up again brows first */
  rig.duck = () => {
    hides = 0;
    wave = Math.max(wave, STAY); // the hand comes back to the sign before that
  };
  /* Every part comes the way it is fitted, and none swings past its place: it is stopped by what it lands on, or pushed on along
     its axle. Only the sign goes too far, because the hands that catch it give. The parts of the flocks have to follow */
  const lay = () => {
    limbs.lay();
    claws.lay();
  };
  rig.land = e => e; // here it is told from how far a part goes too far how hard it lands
  const assemble = rig.assemble.bind(rig);
  rig.assemble = k => {
    assemble(k);
    spring = 0;
    for (const { position: q, userData: way } of rig.slots) {
      if (q === climb.position || q === seat.position) continue;
      const [x, y, z] = way.from,
        far = (x * q.x + y * q.y + z * q.z) / (x * x + y * y + z * z); // 1: on its way, 0: there, less: too far
      if (far < 0) q.set(0, 0, 0);
      else if (way.push) q.multiplyScalar(Math.max(0, 1 - 0.025 / far)); // first right in front of its hole, then in
      if (way.heavy) spring = Math.max(spring, -4 * far);
      q.z += way.push * Math.min(1, far < 0 ? -2 * far : 40 * far);
    }
    seat.position.y = Math.max(SAG, seat.position.y);
    lay();
  };

  /* It rocks: the foot with the weight on it stays where it is, the other one comes up with its hip.
     down: how far the legs have pulled their rods in. The feet do not notice */
  const stand = (lean, hop, down) => {
    const heavy = lean < 0 ? -1 : 1;
    set(
      body,
      null,
      heavy * ANKLE[0] * (1 - Math.cos(lean)),
      HIP + ANKLE[0] * Math.abs(Math.sin(lean)) + hop - down,
      0,
      0,
      0,
      -lean,
    );
    body.matrix.multiply(X.makeTranslation(0, -HIP, 0));
    for (const o of riders) set(o, body);
    both((s, i) => {
      V.set(s * ANKLE[0], HIP, 0).applyMatrix4(body.matrix);
      const a = s === heavy ? 0 : 0.6 * lean,
        x = V.x + SHIN * Math.sin(a),
        y = V.y + down - SHIN * Math.cos(a),
        leg = Math.atan2(x - V.x, V.y - y);
      put(feet[i], x, y, 2.4 * a);
      put(shins[i], x, y, leg);
      put(rods[i], V.x, V.y, leg);
      put(hips[i], V.x, V.y, leg);
    });
  };
  /* an arm: from the shoulder, which moves with the body, to a wrist at x, y. The elbow points down and out */
  const bend = (i, s, x, y) => {
    V.set(s * SHOULDER[0], SHOULDER[1], 0).applyMatrix4(body.matrix);
    bones(uppers[i], fores[i], V.x, V.y, x, y, UPPER, FORE, -s);
  };
  /* a claw: where the wrist is, which way it points, how far its fingers are spread, and how far the topmost one is off the panel */
  const hold = (i, x, y, a, spread, tap) => {
    put(palms[i], x, y, a);
    fingers[i].forEach((f, j) => {
      const v = (j - 1) * p;
      put(f, x - v * Math.sin(a), y + v * Math.cos(a), a + (j - 1) * spread + (j > 1 ? tap : 0));
    });
  };

  /* az: how far the machine is turned */
  rig.groove = 0; // the sign must stay readable: with music on the robot nods with its legs, and the words stay where they are
  rig.update = ({ th, w = 0, dt, ptr, still, az = 0, dip = 0, reach: space = 12 }) => {
    const mine = Math.min(2.5, Math.abs(w) / IDLE) * dt,
      soft = (from, to, k) => (still ? to : damp(from, to, k, dt)),
      step = still ? 0 : Math.sin(1.4 * th),
      lean = 0.06 * step;
    clock += dt;
    own += mine;
    const stands = Math.max(DUCK * low, crouch) < 0.15;
    if (stands || wave > STAY) wave += dt; // it waves when it stands,
    if (!reach) hides += dt; // and ducks with both hands on the sign
    const glad = wave < STAY && !still,
      beat = Math.sin(14 * clock),
      seen = rig.k < 1 || Math.abs(az) > 0.12;
    for (const o of covered) o.visible = seen;
    reach = still ? 0 : clamp(reach + (glad && stands ? dt : -dt) / RISE);
    low = soft(low, !still && hides < 0.9 && !reach ? 1 : 0, hides < 0.9 ? 18 : 4);
    crouch = soft(crouch, reach ? 0 : -climb.position.y, 20);
    away = soft(away, rig.k < 0.97 ? 1 : 0, 18);
    room = soft(room, clamp((space - 2 - 5.7) / 0.8), 8);

    /* It looks at the pointer. When that has been quiet for a while it reads its own sign and looks up to see if you did;
       a little later it looks down to Dot, and Dot looks up */
    if (Math.abs(ptr.x - last.x) + Math.abs(ptr.y - last.y) > 0.02) {
      last.x = ptr.x;
      last.y = ptr.y;
      quiet = 0;
    }
    quiet += quiet < 0.5 ? dt : mine;
    const idle = still || glad ? -1 : (quiet - 3.5) % 10,
      reads = idle > 0 && idle < 2.4,
      cares = idle > 5.6 && idle < 7.4,
      keen = glad || quiet < 0.5 || (idle > 2.4 && idle < 3.3),
      [ax, ay] =
        still || glad
          ? [0, 0]
          : reads
            ? [(idle % 1.2) * 1.3 - 0.75, 0.9]
            : cares
              ? [-0.95, 0.95]
              : [ptr.x, Math.min(0.55, ptr.y)];
    look.x = soft(look.x, ax, reads ? 12 : 7);
    look.y = soft(look.y, ay, 7);
    bow = soft(bow, reads || cares ? 1 : 0, 7);
    glee = soft(glee, glad ? 1 : 0, 14);
    lift = soft(lift, still ? 0 : keen ? 1 : -0.4 * Math.max(0, look.y), 10);

    /* the arm that is up would touch the sign if the robot went down now */
    const up = smooth(clamp((reach - 0.12) / 0.88));
    stand(
      lean,
      still ? 0 : 0.08 * Math.max(0, 1 - ((2 * wave) / HOP - 1) ** 2),
      clamp(Math.max(DUCK * low, crouch) + 0.13 * dip * (1 - up) - look.y * lerp(0.05, -0.06, bow), -0.2, DUCK - spring),
    );

    /* The sign goes up a little with every step; when it lands in the claws, its weight pulls them down.
       Before that they are wide open, or Dot would not get past them */
    const x = 0.03 * step,
      y = MID + 0.06 * step * step,
      fall = seat.position.y,
      sag = Math.min(0, fall),
      wide = GRIP[0] + 0.65 * smooth(clamp((fall - 0.4) / 3));
    set(board, null, x, y, 0);
    const wy = y + GRIP[1] + sag,
      tap = !still && (own + 3) % 7.3 < 0.9 ? 0.2 * Math.abs(Math.sin(10.5 * own)) : 0;
    bend(0, -1, x - wide, wy);
    hold(0, x - wide, wy, 0, 0, tap);
    /* The arm on the right waves the way an arm does: the hand opens and leaves the edge outwards, the shoulder lifts the elbow
       on its circle, the wrist straightens, and then the forearm swings about the elbow. Where the window is narrow it leans inwards */
    bend(1, 1, x + wide, wy);
    const [upper, fore] = [uppers[1], fores[1]],
      open = smooth(clamp(reach / 0.4)),
      swing = beat * smooth(clamp(5 * reach - 4)),
      a = lerp(upper.a, lerp(0.5, 0.3, room) + 0.4 * room * (1 - room), up) + 0.03 * swing, // in between it has to get over the corner
      f =
        lerp(fore.a, H + lerp(0.12, -0.24, Math.min(1, 1.25 * room)), up) -
        lerp(0.2, 0.34, room) * Math.sin(Math.PI * reach) -
        0.27 * swing -
        1.1 * away * up;
    put(upper, upper.x, upper.y, a);
    put(fore, upper.x + UPPER * Math.cos(a), upper.y + UPPER * Math.sin(a), f);
    hold(
      1,
      fore.x + FORE * Math.cos(f),
      fore.y + FORE * Math.sin(f),
      f + lerp(Math.PI - H, 0, smooth(clamp((reach - 0.2) / 0.6))) + (1 - open) * (H - f),
      0.3 * open,
      0,
    );
    lay();

    /* the head */
    const yaw = 0.25 * look.x;
    set(neck, body, 0, NECK, FACE_Z, 0, yaw, 0);
    set(pinion, body, 0, NECK, FACE_Z - 2 * p, 0, P.mesh(H, yaw, 24, 8), 0);
    set(face, neck, 0, NOD - NECK, 0, 0.12 * look.y + 0.05 * dip, 0, 0.03 * glee * beat - 0.3 * lean);
    face.matrix.multiply(X.makeTranslation(0, EYE[1] - NOD, 0));
    set(head, face);
    both((s, i) => {
      const drift = still ? 0 : 0.015 * Math.sin(0.9 * own + 2 * i);
      set(eyes[i], face, s * EYE[0], 0, 0.1, 0.35 * look.y, 0.4 * look.x, 0);
      set(
        brows[i],
        face,
        s * EYE[0],
        0.95 + 0.05 * lift + 0.08 * glee + drift,
        0.62,
        0,
        0,
        s * (0.02 - 0.12 * Math.max(0, look.y) * bow),
      );
    });
    set(ears, face, 0, 0, 0.1, still ? 0 : th);

    /* the lids: it blinks, it opens its eyes when the last part is on, and it shuts them when it is glad */
    if (!still && own > next) {
      blink = 0.13;
      next = own + (Math.sin(5.1 * own) > 0.7 ? 0.32 : 1.8 + 3 * Math.abs(Math.sin(7.3 * own)));
    }
    blink -= dt;
    shut = soft(shut, !still && (blink > 0 || glad || rig.k < 1) ? 1 : 0, 34);
    set(lids, face, 0, 0, 0.1, (OPEN - 0.2 * Math.max(0, lift)) * (1 - shut));

    /* the aerial is springy: its ball comes after the head, and goes too far */
    V.set(...AERIAL).applyMatrix4(face.matrix);
    if (still || ball.x === null) Object.assign(ball, { x: V.x, v: 0 });
    const h = Math.min(dt, 0.03);
    ball.v += ((V.x - ball.x) * 230 - ball.v * 7) * h;
    ball.x += ball.v * h;
    set(aerial, face, ...AERIAL, 0, 0, 0.6 + clamp(1.8 * (V.x - ball.x), -0.25, 0.5));

    /* Dot hangs from the sign on the way in, and again while the big one has only one hand for it */
    dot({
      x,
      y: y - MID,
      down: -sag,
      push: still ? 0 : step * step,
      hang: still ? 0 : Math.max(clamp(fall / 0.7), smooth(clamp(glee * 1.2 - 0.1))),
      look: still ? [0, 0] : glad ? [0.5, -0.32] : cares ? [0.42, -0.32] : [ptr.x * 0.6, ptr.y * 0.35],
      wide: glad || fall > 0.1,
      shut: fall < -0.08,
      a: th,
      own,
      t: clock,
      dt,
      still,
    });
  };
  return rig;
}
