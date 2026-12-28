/* The facts about Keven, held up by a robot that is a good deal smaller than its sign, with the help of a very small friend.
   The robot stands behind the white panel: two motors for legs in big shoes, a claw at each edge, and only its eyes look over the top.
   Dot is one big eye with arms and legs. It arrives hanging from the sign, and then pushes from below with all it has.
   The robot rocks from foot to foot with the shaft of the site; its arms work against that, so the words stay level and almost still.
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
  SHIN = 3.9, // from the ankle up to the pin in the belt
  HIP = ANKLE[1] + SHIN,
  W = 4.6, // the panel: half its width, half its height, its middle, how far in front
  HH = 3.55,
  MID = 5.2,
  ZS = 1.05,
  TOP = MID + HH,
  SHOULDER = [4 * p, HIP + 2 * p, -0.95],
  UPPER = 6 * p,
  FORE = 4 * p,
  GRIP = [4.97, 1.82], // a wrist, seen from the middle of the panel
  EYE = [0.86, TOP + 0.42],
  NECK = HIP + 3.32,
  FACE_Z = -0.35,
  AERIAL = [-2.05, 0.1, -1.01]; // its foot, seen from between the eyes
const INK = { deep: true, noEdges: true }, // black marks on a part need no contour of their own
  HEART = ['..##.##..', '.#######.', '.#######.', '..#####..', '...###...', '....#....'],
  OPEN = -2.45, // how far the lids are turned back
  RISE = 0.55, // seconds the arm takes to go up
  STAY = 1.9, // seconds until it comes down again
  HOP = 0.4, // seconds the robot is off the ground when it starts
  SAG = -0.3; // how far the sign goes down in the hands that catch it

const both = make => [-1, 1].map(make),
  flat = (x, y, z) => ({ at: [x, y, z], rot: [H, 0, 0] }), // a disc that looks at the visitor
  put = (q, x, y, a = 0) => Object.assign(q, { x, y, a });

/* Limbs only turn about axles that look at the visitor, so all of them can be drawn in one go.
   Each part still has its own way in: an empty seat in the rig flies for it. Without one it comes along with whatever carries it */
const HERE = { position: new T.Vector3(), visible: true, userData: { from: [0, 0, 0] } };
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
    const q = { x: 0, y: 0, a: 0, seat: way ? this.rig.add(new T.Object3D(), way).parent : HERE };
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
  /* stop: these parts do not swing past their place when they land, that would be in front of the words */
  lay(stop) {
    this.parts.forEach(({ x, y, a, seat }, i) => {
      const o = seat.position,
        s = Math.sign(seat.userData.from[0]);
      this.swarm.move[i].set(x + (stop ? s * Math.max(0, s * o.x) : o.x), seat.visible ? y + o.y : 1e4, o.z, a);
    });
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
  s.lineTo(0.5, 1.3);
  s.lineTo(-0.5, 1.3);
  s.closePath();
  return P.extrude(s, 0.84, { bevel: 0.04, curve: 12 });
}
/* an eye that is shut because its owner is glad */
function smile() {
  const s = new T.Shape(),
    a = 0.35,
    [r, d] = [0.32, 0.08],
    end = b => [r * Math.cos(b), r * Math.sin(b), d];
  s.absarc(0, 0, r + d, a, Math.PI - a, false);
  s.absarc(...end(Math.PI - a), Math.PI - a, 2 * Math.PI - a, false);
  s.absarc(0, 0, r - d, Math.PI - a, a, true);
  s.absarc(...end(a), Math.PI + a, 2 * Math.PI + a, false);
  return P.extrude(s, 0.12, { curve: 9 });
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
    shell = new Kit().add(skin(R, 0.06, 2.65, 5.79), S.b),
    ball = new Kit()
      .ball(S.white, [0, 0, 0], 0.55)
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
      leg: limbs.part(null, k => k.add(P.cyl(0.11, 0.5, 14), S.dark, { at: [0, -0.2, 0] })),
      shoe: limbs.part(null, k => {
        k.beam(2, S.b, [0, 0.08, 0.36], { face: 'y', a: H, d: 0.14, full: [0, 1] });
        k.add(P.cyl(0.17, 0.05, 18), S.dark, { at: [0, 0.16, 0] });
      }),
    })),
    arms = both(s => ({
      s,
      arm: [
        limbs.part(null, k => k.beam(2, S.dark, [0, 0, 0.24], { d: 0.25, pins: [0] })),
        limbs.part(null, k => k.beam(2, S.dark, [0, 0, 0], { d: 0.2, full: [1] })),
      ],
      mitt: limbs.part(null, k => {
        for (const [z, o] of [
          [front + 0.19, {}],
          [front - 0.42, { deep: true }], // behind the sign: no contour that could shine through it
        ]) {
          k.add(P.slab(0.62, 0.45, 0.16, 0.17, { curve: 5 }), S.b, { at: [0, 0.235, z], ...o });
          k.add(P.slab(0.2, 0.34, 0.16, 0.1, { curve: 4 }), S.b, { at: [-s * 0.34, 0.12, z - 0.07], rot: [0, 0, s * 0.5], ...o });
        }
        for (const x of [-0.1, 0.1]) k.line([x, 0.455, front + 0.275], [x, 0.32, front + 0.275]);
        k.add(P.cyl(0.08, 0.06, 14), S.black, flat(0, 0.08, front + 0.29));
      }),
    }));
  limbs.finish();

  const see = { x: 0, y: 0, lid: 0.6 };
  /* x, y: where the sign has moved to; down: how far its weight presses; push: 0..1; hang: 0 stands, 1 has lost the ground */
  return ({ x, y, down, push, hang, look, wide, shut, a, t, dt, still }) => {
    const on = still ? 0 : 1,
      soft = (k, v, f) => (see[k] = still ? v : damp(see[k], v, f, dt)),
      low = down / K, // the ground, as the sign sees it
      h =
        lerp(
          DOT.up + on * (0.185 * push - 0.085 + 0.007 * push * Math.sin(46 * t)),
          DOT.up + 0.15 + 0.02 * Math.sin(20 * t),
          hang,
        ) +
        0.7 * low,
      lean = on * lerp(0.05 * Math.sin(a + 1.4), 0.07 * Math.sin(9 * t), hang),
      bx = 0.6 * (x / K);
    trunk.position.set(bx, h, 0);
    trunk.rotation.z = lean;
    for (const { s, leg, shoe } of legs) {
      const lx = bx + s * 0.28,
        ly = Math.max(h - 0.4, lerp(low + 0.46, -9, hang)), // pressed down, the leg ends in its shoe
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
    hood.rotation.x = -soft('lid', shut || (on && (t + 1.3) % 4.6 < 0.15) ? -0.42 : open, 26);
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
    const o = rig.add(k instanceof Kit ? k.build() : k, way);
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

  /* ---------- legs: a shoe that turns on the ankle, the motor above it, and a thigh ---------- */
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
        .axle(0.1, [0, 0, -0.88])
        .add(P.cyl(0.36, 0.14, 28), S.a, flat(0, 0, 0.52))
        .add(P.axle(0.03, 0.128), S.black, { at: [0, 0, 0.59], ...INK });
      for (let i = 0; i < 4; i++)
        k.add(P.cyl(0.06, 0.02, 12), S.black, { ...flat(0.235 * Math.cos(i * H), 0.235 * Math.sin(i * H), 0.592), ...INK });
    }),
  );
  const shins = both(s =>
    limbs.part({ from: [0, 9, 0], at: s < 0 ? 0.1 : 0.14 }, k => {
      const y = -SHIN; // it hangs from the hip
      k.add(housing(), S.white, { at: [0, y, 0] })
        .add(P.cyl(0.42, 0.03, 28), S.dark, flat(0, y, 0.43))
        .add(P.slab(0.94, 0.9, 0.74, 0.06), S.steel, { at: [0, y + 1.75, 0] })
        .add(P.slab(1.06, 0.6, 0.86, 0.14, { bevel: 0.03, curve: 5 }), S.dark, { at: [0, y + 2.45, 0] });
      for (const z of [-0.2, 0.2]) k.beam(4, S.white, [0, -3 * p, z], { a: H, d: 0.36, full: [0, 3] });
      for (let i = 0; i < 3; i++) k.add(P.box(0.56, 0.06, 0.03), S.black, { at: [0, y + 0.86 + i * 0.14, 0.42], ...INK });
      k.plug([s * 0.6, y + 0.26, 0], { face: s > 0 ? 'x' : '-x' }).cable(
        [
          [0.7, 0.26, 0],
          [0.92, 0.36, 0.02],
          [0.98, 0.75, 0.05],
          [0.72, 1.35, 0.1],
          [0.62, 2.1, 0.1],
          [0.5, 2.45, 0.1],
        ].map(q => [s * q[0], y + q[1], q[2]]),
        { n: 26 },
      );
    }),
  );

  /* ---------- body: a belt, a frame that carries the shoulders, the controller for a chest, a neck ---------- */
  const belt = new Kit().add(P.slab(1.7, 0.42, 0.86, 0.08), S.dark, { at: [0, HIP, 0] });
  for (const z of [-0.615, 0.615]) belt.beam(9, S.white, [-4 * p, HIP, z], { d: 0.34, pins: [1, 7] });
  ride(belt, { from: [-9, 0, 0], at: 0.18 });
  const frame = new Kit().beam(9, S.steel, [-4 * p, HIP + 5 * p, -1.185], { pins: [0, 8] });
  for (const s of [-1, 1])
    frame
      .beam(6, S.white, [s * 4 * p, HIP, -1.68], { a: H, pins: [0, 2, 5] })
      .add(P.cyl(0.2, 0.62, 20), S.steel, flat(s * 4 * p, HIP, -1.12));
  ride(frame, { from: [0, 9, 0], at: 0.22 });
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
      from: [s * 9, 2, 0],
      at: 0.28 + s * 0.02,
    });
  const chest = new T.Group(),
    core = new T.Group(),
    br = new Kit().brain({ w: 2.9, h: 2.5, d: 0.8 }),
    e = br.screenAt,
    lcd = screen(e[3], e[4], HEART);
  lcd.position.set(e[0], e[1], e[2]);
  core.add(shy(br.build()), lcd);
  core.position.set(0, HIP + 1.505, 0.02);
  chest.add(core);
  ride(chest, { from: [0, 9, 0], at: 0.28 });
  const collar = new Kit();
  for (const s of [-1, 1]) collar.beam(4, S.dark, [s * p, HIP + 3.02, 0.32], { face: 'y', a: H, pins: [3] });
  ride(collar, { from: [0, 6, 0], at: 0.34 });
  /* the head turns on a gear with 24 teeth, driven by one with 8 */
  const neck = hidden(new Kit().gear(24, S.steel, [0, 0, 0], { face: 'y', d: 0.12 }).axle(0.95, [0, -0.2, 0], { face: 'y' }), {
      from: [0, 6, 0],
      at: 0.38,
    }),
    pinion = hidden(new Kit().gear(8, S.a, [0, 0, 0], { face: 'y', d: 0.24 }).axle(0.4, [0, 0, 0], { face: 'y' }), {
      from: [0, 6, 0],
      at: 0.4,
    });

  /* ---------- arms: every part points to the right and is turned from there ---------- */
  const uppers = both(s =>
    limbs.part({ from: [s * 8, -2, 0], at: 0.36 + s * 0.02 }, k =>
      k
        .hub(S.a, [0, 0, SHOULDER[2]])
        .beam(7, S.white, [0, 0, -0.05], { plus: [0], pins: [2, 4] })
        .axle(0.8, [0, 0, -0.15]),
    ),
  );
  const fores = both(s =>
    limbs.part({ from: [s * 8, 0, 0], at: 0.42 + s * 0.02 }, k =>
      k
        .bent(
          [
            [0, 0],
            [4, 0],
            [4, s], // a thumb behind the panel
          ],
          S.steel,
          [0, 0, 0.59],
          { d: 0.36, plus: [0, 4], pins: [2] },
        )
        .add(P.cyl(0.17, 0.08, 18), S.black, flat(FORE, s * p, 0.815))
        .axle(1.15, [0, 0, 0.27])
        .add(P.cyl(0.27, 0.055, 26), S.b, flat(0, 0, 0.805))
        .axle(1.05, [FORE, 0, 0.875])
        .bush([FORE, 0, 0.95], { slot: S.dark }),
    ),
  );
  shy(limbs.finish());
  /* the claws: a palm, and three fingers in front of the panel with rubber under their tips */
  const claws = new Flock(rig),
    palms = both(s =>
      claws.part({ from: [s * 8, 0, 0], at: 0.48 + s * 0.02 }, k =>
        k.add(P.slab(0.46, 1.5, 0.22, 0.22, { bevel: 0.09, curve: 6 }), S.dark, { at: [0, 0, 1.285] }),
      ),
    ),
    fingers = both(s =>
      [-1, 0, 1].map(q =>
        claws.part({ from: [s * 8, 0, 0], at: 0.54 + s * 0.02 + q * 0.015 }, k =>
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
    for (const y of [-1, 1]) sign.add(P.cyl(0.09, 0.06, 14), S.black, flat(x * (W - 0.17), y * (HH - 0.17), ZS + 0.11));
  const board = add(sign, { from: [0, 10, 0], at: 0.88 }),
    seat = board.parent,
    dot = friend(rig, seat);
  for (const [k, x, y] of [
    ['tl', -4.3, 1],
    ['tr', 4.3, 1],
    ['br', 4.3, -1],
  ])
    rig.anchor(k, board, [x, y * (HH - 0.3), ZS + 0.1]);

  /* ---------- head: it comes up from behind the sign ---------- */
  const rise = { from: [0, -3.2, 0], at: 0.98 },
    skull = new Kit()
      .add(P.slab(3.44, 1.86, 0.8, 0.72, { bevel: 0.05, curve: 9 }), S.white, { at: [0, 0.14, -0.14] })
      .add(P.slab(3, 1.6, 0.3, 0.6, { curve: 7 }), S.dark, { at: [0, 0.14, -0.7] })
      .beam(3, S.dark, [AERIAL[0] + 2 * p, AERIAL[1], AERIAL[2]], { a: Math.PI, d: 0.3, pins: [1] }),
    socket = P.lathe(
      [
        [0.52, 0.18],
        [0.7, 0.18],
        [0.7, 0.4],
        [0.64, 0.47],
        [0.52, 0.47],
        [0.52, 0.18],
      ],
      32,
    );
  for (const s of [-1, 1]) skull.add(socket, S.a, flat(s * EYE[0], 0, 0));
  const head = shy(add(skull, rise));
  const aerial = shy(
    add(
      new Kit()
        .ball(S.steel, [0, 0, 0], 0.2)
        .add(P.cyl(0.065, 0.7, 12), S.black, { at: [0, 0.37, 0] })
        .ball(S.a, [0, 0.77, 0], 0.19),
      rise,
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
        rise,
      ),
    ),
  );
  /* lids: half a shell over each ball. Ears: gears on the shaft of the site */
  const shells = new Kit(),
    cogs = new Kit();
  for (const s of [-1, 1]) {
    shells
      .add(lid(0.6), S.white, { at: [s * EYE[0], 0, 0] })
      .add(smile(), S.black, { at: [s * EYE[0], -0.12, 0.53], noEdges: true });
    cogs.gear(16, S.b, [s * 1.89, 0, 0], { face: 'x', d: 0.26 }).axle(0.46, [s * 1.92, 0, 0], { face: 'x' });
  }
  const lids = shy(add(shells, rise)),
    ears = shy(add(cogs, rise)),
    brows = both(s =>
      add(new Kit().beam(3, S.black, [-p, 0, 0], { pins: [1], pin: S.steel, d: 0.26 }).axle(0.5, [0, -0.06, -0.3], { r: 0.09 }), {
        from: [s * 3, 5, 0],
        at: 1,
      }),
    );

  /* ---------- moving ---------- */
  const look = { x: 0, y: 0 },
    last = { x: 0, y: 0 },
    ball = { x: null, v: 0 };
  let clock = 0,
    wave = 9, // seconds since it was asked to
    quiet = 0, // seconds since the pointer moved
    blink = 0,
    next = 2.2,
    reach = 0,
    glee = 0,
    bow = 0,
    shut = 0,
    lift = 0;
  rig.wave = () => {
    if (wave > HOP) wave = 0;
  };
  /* tapped on the head it ducks behind its sign, and comes up again brows first */
  let low = 0,
    hides = 9;
  rig.duck = () => {
    hides = 0;
  };
  /* parts of the flocks have to follow when the rig is put together or taken apart */
  const lay = () => {
    limbs.lay();
    claws.lay(true);
  };
  const assemble = rig.assemble.bind(rig);
  rig.assemble = k => {
    assemble(k);
    seat.position.y = Math.max(SAG, seat.position.y);
    lay();
  };

  /* it rocks: the foot with the weight on it stays where it is, the other one comes up with its hip */
  const stand = (lean, hop) => {
    const heavy = lean < 0 ? -1 : 1;
    set(body, null, heavy * ANKLE[0] * (1 - Math.cos(lean)), HIP + ANKLE[0] * Math.abs(Math.sin(lean)) + hop, 0, 0, 0, -lean);
    body.matrix.multiply(X.makeTranslation(0, -HIP, 0));
    for (const o of riders) set(o, body);
    both((s, i) => {
      V.set(s * ANKLE[0], HIP, 0).applyMatrix4(body.matrix);
      const a = s === heavy ? 0 : 0.6 * lean;
      put(shins[i], V.x, V.y, a);
      put(feet[i], V.x + SHIN * Math.sin(a), V.y - SHIN * Math.cos(a), 2.4 * a);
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
  rig.groove = 0; // the sign must stay readable: with music on only the head nods
  rig.update = ({ th, dt, t, ptr, still, az = 0, dip = 0, reach: space = 12 }) => {
    clock += dt;
    wave += dt;
    const soft = (from, to, k) => (still ? to : damp(from, to, k, dt)),
      step = still ? 0 : Math.sin(1.4 * th),
      lean = 0.06 * step,
      glad = wave < STAY && !still,
      beat = Math.sin(14 * clock),
      seen = rig.k < 1 || Math.abs(az) > 0.12;
    for (const o of covered) o.visible = seen;
    stand(lean, still ? 0 : 0.08 * Math.max(0, 1 - ((2 * wave) / HOP - 1) ** 2));

    /* the sign goes up a little with every step; when it lands in the claws, its weight pulls them down */
    const x = 0.03 * step,
      y = MID + 0.06 * step * step,
      fall = seat.position.y,
      sag = Math.min(0, fall);
    set(board, null, x, y, 0);
    const wy = y + GRIP[1] + sag,
      tap = !still && (t + 3) % 7.3 < 0.9 ? 0.2 * Math.abs(Math.sin(10.5 * t)) : 0;
    bend(0, -1, x - GRIP[0], wy);
    hold(0, x - GRIP[0], wy, 0, 0, tap);
    /* The arm on the right waves the way an arm does: the hand opens and leaves the edge outwards, the shoulder lifts the elbow
       on its circle, the wrist straightens, and then the forearm swings about the elbow. Where the window is narrow it leans inwards */
    reach = still ? 0 : clamp(reach + (glad ? dt : -dt) / RISE);
    bend(1, 1, x + GRIP[0], wy);
    const [upper, fore] = [uppers[1], fores[1]],
      room = clamp((space - 2 - 5.7) / 0.8),
      open = smooth(clamp(reach / 0.4)),
      up = smooth(clamp((reach - 0.12) / 0.88)),
      swing = beat * smooth(clamp(5 * reach - 4)),
      a = lerp(upper.a, lerp(0.5, 0.3, room), up) + 0.03 * swing,
      f = lerp(fore.a, H + lerp(0.12, -0.24, room), up) - lerp(0.2, 0.34, room) * Math.sin(Math.PI * reach) - 0.27 * swing;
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

    /* It looks at the pointer. When that has been quiet for a while it reads its own sign and looks up to see if you did;
       a little later it looks down to Dot, and Dot looks up */
    if (Math.abs(ptr.x - last.x) + Math.abs(ptr.y - last.y) > 0.02) {
      last.x = ptr.x;
      last.y = ptr.y;
      quiet = 0;
    }
    quiet += dt;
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
    const yaw = 0.25 * look.x;
    set(neck, body, 0, NECK, FACE_Z, 0, yaw, 0);
    set(pinion, body, 0, NECK, FACE_Z - 2 * p, 0, P.mesh(H, yaw, 24, 8), 0);
    hides += dt;
    low = soft(low, !still && hides < 0.9 && !seen ? 1 : 0, hides < 0.9 ? 18 : 4);
    set(
      face,
      body,
      0,
      EYE[1] - 1.6 * low - 0.13 * dip + look.y * lerp(0.05, -0.06, bow),
      FACE_Z,
      0.12 * look.y + 0.05 * dip,
      yaw,
      0.03 * glee * beat - 0.3 * lean,
    );
    set(head, face);
    both((s, i) => {
      const drift = still ? 0 : 0.015 * Math.sin(0.9 * t + 2 * i);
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
    if (!still && clock > next) {
      blink = 0.13;
      next = clock + (Math.sin(5.1 * clock) > 0.7 ? 0.32 : 1.8 + 3 * Math.abs(Math.sin(7.3 * clock)));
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
      t: clock,
      dt,
      still,
    });
  };
  return rig;
}
