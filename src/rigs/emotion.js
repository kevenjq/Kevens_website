/* Emotion recognition from face and voice: a robot head that pulls faces. Every movement has a servo of its own behind the mask.
   One turns the left wheel of the mouth; the right one meshes with it, so the corners always go up and down together. One lets the
   lower lip down on a rack. Each brow sits on the axle of its own servo, and a fifth servo lifts these two on a second rack.
   The head stands on the wheel of the neck, which another servo turns to whoever moves the mouse.
   The eyes look, the microphone listens, and the small screen says what it makes of it. */
import * as T from 'three';
import { SLOT as S, print } from '../ink.js';
import * as P from '../parts.js';
import { Kit, MINI, M, Swarm, p } from '../kit.js';
import { Rig, clamp, damp } from '../rig.js';

const H = Math.PI / 2;
/* the world of the projects: marigold ground, and light blue in place of the kit's yellow */
export const paint = { ground: '#ffc62e', b: '#8fd0ff', a: '#ff6a1a' };

/* angry, sad, calm, happy, surprised: corners of the mouth, how far it opens, tilt and height of the brows */
const MOODS = [
  { word: 'ANGRY', corner: -0.42, open: 0.1, tilt: 0.42, lift: -0.2 },
  { word: 'SAD', corner: -0.78, open: 0, tilt: -0.4, lift: 0.02 },
  { word: 'CALM', corner: 0, open: 0, tilt: 0, lift: 0 },
  { word: 'HAPPY', corner: 0.8, open: 0.34, tilt: -0.1, lift: 0.14 },
  { word: 'WOW', corner: -0.1, open: 0.72, tilt: -0.14, lift: 0.36 },
];
const ORDER = [3, 2, 4, 1, 0],
  EYE = [1.06, 4.72],
  BROW = EYE[1] + 1.06,
  MOUTH = [0.75, 2.98],
  NECK = -p, // the axle of the neck stands so far behind the middle
  JAW = [p, 2.015], // the two small wheels that move the racks of the lower lip and of the brows
  LIFT = [0.45, 4.1],
  BACK = -0.7, // here the servos begin, behind the posts
  PIN = 0.065, // half as thick as an axle
  ROLL = 0.225, // a roller at the back of a rack
  IDLE = 0.95; // the shaft when nobody holds the machine

/* a flat bar with teeth along its right-hand edge, for a small wheel to the right of it. x: where the two roll on each other,
   low, high: where the teeth are, gap: a height at which there is none. rest: the other corners, from the top round to the bottom */
function rack(x, low, high, gap, rest, d) {
  const step = Math.PI * M,
    s = new T.Shape(rest.map(q => new T.Vector2(...q)));
  for (let y = gap + step * (Math.ceil((low - gap) / step) + 0.5); y < high; y += step)
    for (const [u, v] of [
      [-1.15, -0.31],
      [0, -0.24],
      [0.95, -0.115],
      [0.95, 0.115],
      [0, 0.24],
      [-1.15, 0.31],
    ])
      s.lineTo(x + u * M, y + v * step);
  s.lineTo(x - 1.15 * M, rest[0][1]);
  s.closePath();
  return P.extrude(s, d);
}
/* a servo: a box whose axle, near one end, looks forward. z: its front; way: 1 if the box reaches up from there, -1 down */
const servo = (k, x, y, z, way, o) =>
  k
    .add(P.slab(0.8, 1.2, 0.5, 0.08, { curve: 2 }), S.white, { at: [x, y + way * 0.39, z - 0.25], ...o })
    .add(P.slab(0.74, 1.14, 0.2, 0.08, { curve: 2 }), S.dark, { at: [x, y + way * 0.39, z - 0.6], ...o })
    .add(P.box(0.34, 0.16, 0.12), S.black, { at: [x, y + way * 0.8, z - 0.76], ...o })
    .add(P.cyl(0.2, 0.04, 14), S.steel, { at: [x, y, z + 0.02], rot: [H, 0, 0], ...o });

/* cables with two ends that may go different ways. The first part of each, up to hold, goes with its first end and turns as the head
   does; from there on every point follows both, by how near they are */
function cables(paths, hold) {
  const k = new Kit(),
    n = 120, // so finely each line is divided, or the cable would get kinks where it is pulled
    ends = paths.flatMap(() => [new T.Vector3(), new T.Vector3()]),
    spin = new T.Vector2(); // sine of the head's angle, and its cosine less 1
  paths.forEach((q, i) => k.add(P.tube(q, 0.062, 30, 7), S.black, { noEdges: true, id: 2 * i }));
  const o = k.build({ lift: true }),
    { position, aId } = o.fill.geometry.attributes,
    lines = paths.map(q => new T.CatmullRomCurve3(q.map(a => new T.Vector3(...a))).getSpacedPoints(n)),
    v = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    const j = aId.getX(i) / 2,
      far = lines[j].map(c => c.distanceToSquared(v.fromBufferAttribute(position, i)));
    aId.setX(i, 2 * j + clamp((far.indexOf(Math.min(...far)) / n - hold[j]) / (1 - hold[j])));
  }
  for (const { material: m } of [o.fill, o.hull]) {
    m.uniforms.uEnds = { value: ends };
    m.uniforms.uSpin = { value: spin };
    m.vertexShader = m.vertexShader.replace(
      'void main',
      `
uniform vec3 uEnds[${ends.length}]; uniform vec2 uSpin;
vec3 spun(vec3 q){ return vec3(uSpin.y*q.x+uSpin.x*q.z,0.,uSpin.y*q.z-uSpin.x*q.x); }
#undef MOVED
#define MOVED(q) ((q)+mix(uEnds[2*int(aId*.5)]+spun(q),uEnds[2*int(aId*.5)+1],aId-2.*floor(aId*.5)))
void main`,
    );
  }
  return { o, ends, spin };
}

export default function emotion() {
  const rig = new Rig({
    paint,
    views: {
      main: { az: -0.42, el: 0.28, span: [6.0, 5.75], at: [0.3, 2.2, 0] },
      open: { az: -0.42, el: 0.28, span: [7.4, 7.1], at: [0.3, 2.75, 0] },
    },
  });
  rig.root.scale.setScalar(MINI);
  rig.add(new Kit().base().build(), { from: [0, -7, 0], at: 0 });

  /* ---------- the neck: two posts carry a wheel, a servo turns it. In front two short posts for the screen to lean on ---------- */
  const neck = new Kit().beam(7, S.steel, [-3 * p, 0.72, -0.02], { full: [3], pins: [2, 4] });
  for (const s of [-1, 1])
    neck
      .beam(2, S.dark, [s * p, 0.72, NECK], { face: '-z', a: H, pins: [0] })
      .beam(2, S.dark, [s * 1.25, 0.72, 0.72], { face: 'x', a: H, full: [0, 1] });
  neck
    .add(P.slab(0.9, 0.9, 0.56, 0.08, { curve: 2 }), S.white, { at: [0, 0.98, NECK - 1], rot: [H, 0, 0] })
    .add(P.slab(0.84, 0.84, 0.22, 0.08, { curve: 2 }), S.dark, { at: [0, 0.59, NECK - 1], rot: [H, 0, 0] })
    .add(P.cyl(0.2, 0.1, 14), S.steel, { at: [0, 1.31, NECK - 1] });
  rig.add(neck.build(), { from: [0, 7, 0], at: 0.08 });
  const pinion = new T.Group();
  pinion.add(new Kit().gear(8, S.black, [0, 0, 0], { face: 'y', d: 0.3 }).axle(0.6, [0, -0.1, 0], { face: 'y' }).build());
  rig.add(pinion, { from: [0, 7, 0], at: 0.12 });
  pinion.position.set(0, 1.62, NECK - 1);

  /* ---------- the head: when the machine is taken apart it goes straight up, or its axle would cut through the base ---------- */
  const away = (z, x = 0) => [x, 0.6, z],
    turning = [],
    head = (o, how) => {
      turning.push(o);
      return rig.add(o, how);
    };
  /* the mask has two slots for the axles of the brows; the beam on top closes them */
  const [w, r, g] = [2.25, 0.9, 0.145],
    outline = new T.Shape();
  outline.absarc(w - r, r - w, r, -H, 0, false);
  outline.absarc(w - r, w - r, r, 0, H, false);
  for (const x of [EYE[0], -EYE[0]]) {
    outline.lineTo(x + g, w);
    outline.absarc(x, BROW - 4.1 - 0.23, g, 0, -Math.PI, true);
    outline.lineTo(x - g, w);
  }
  outline.absarc(r - w, w - r, r, H, Math.PI, false);
  outline.absarc(r - w, r - w, r, Math.PI, 3 * H, false);
  outline.closePath();
  const mask = new Kit();
  mask.add(P.extrude(outline, 0.34, { bevel: 0.05, curve: 8 }), S.white, { at: [0, 4.1, 0] });
  for (const x of [-2.4, -1.9]) mask.pin([x, 4.6, -0.3], { face: '-z', d: 0.12 });
  for (const s of [-1, 1]) {
    mask.beam(7, S.dark, [s * 5 * p, 2.6, 0], { a: H, pins: [0, 3, 6] });
    mask.beam(2, S.steel, [s * 1.75, 5.98, 0.3], { d: 0.24, pins: 'all', a: s > 0 ? 0.6 : Math.PI - 0.6 });
  }
  mask
    .bush([0, 3.98, 0.41], { slot: S.steel })
    .beam(5, S.steel, [-1, 6.59, 0], { face: 'y', pins: [0, 4] })
    .add(P.slab(0.94, 0.47, 0.12, 0.2, { curve: 4 }), S.dark, { at: [-2.15, 4.6, -0.3] });
  /* it stands on the wheel of the neck: two posts between that and the mask, and the servos on the back of the posts */
  mask
    .gear(24, S.steel, [0, 1.62, NECK], { face: 'y', d: 0.3 })
    .axle(1.7, [0, 1.0, NECK], { face: 'y' })
    .add(P.cyl(0.24, 0.96, 14), S.steel, { at: [0, 0.97, NECK] })
    .beam(2, S.dark, [-p, JAW[1], -0.42], { a: H, full: [0, 1] })
    .beam(4, S.dark, [p, JAW[1], -0.42], { a: H, full: [0, 1, 2, 3] });
  servo(mask, -MOUTH[0], MOUTH[1], BACK, -1);
  servo(mask, ...JAW, BACK, 1);
  servo(mask, ...LIFT, BACK, -1);
  mask
    .add(P.cyl(0.19, 0.46, 14), S.steel, { at: [-MOUTH[0], MOUTH[1], -0.42], rot: [H, 0, 0] }) // round the axle of the mouth
    .add(P.box(0.3, 0.4, 0.2), S.black, { at: [-1.75, 3.9, -0.27] }); // the plug of the eyes
  const face = head(mask.build(), { from: [0, 8, 0], at: 0.25, out: away(0) });

  /* what moves behind the mask: 0 the slide with the servos of the brows, 1 and 2 the wheels that drive the racks,
     3 and 4 a roller opposite each of these, which keeps the rack in place */
  const works = new Swarm(5),
    k = new Kit();
  k.add(
    rack(
      LIFT[0] - 4 * M,
      3.5,
      4.95,
      LIFT[1],
      [
        [0.66, 5],
        [0.66, 5.4],
        [-0.66, 5.4],
        [-0.66, 5],
        [-0.2, 5],
        [-0.2, 3.48],
      ],
      0.2,
    ),
    S.steel,
    { at: [0, 0, -0.42], id: 0 },
  );
  for (const s of [-1, 1]) servo(k, s * EYE[0], BROW, -0.24, -1, { id: 0 });
  [0.605, -0.42].forEach((z, i) => {
    const l = z - BACK + 0.15;
    k.add(P.gear(8, M, 0.2), S.black, { at: [0, 0, z], id: i + 1 }).add(P.axle(l, 0.128), S.black, {
      at: [0, 0, z + 0.15 - l / 2],
      id: i + 1,
    });
  });
  for (const [id, z, front, l] of [
    [3, 0.605, 0.76, 1.42],
    [4, -0.42, -0.16, 0.4],
  ])
    k.add(P.ring(ROLL, 0.1, 0.23, 18), S.steel, { at: [0, 0, z], rot: [H, 0, 0], crease: 40, id }).add(
      P.axle(l, 0.128),
      S.black,
      { at: [0, 0, front - l / 2], id },
    );
  const inside = new T.Group();
  inside.add(works.dress(k.build({ lift: true })));
  head(inside, { from: [0, 8, 0], at: 0.25, out: away(0) });

  const look = new Kit();
  for (const s of [-1, 1]) look.eye([s * EYE[0], EYE[1], 0.3], { r: 0.72 });
  const eyes = head(look.build(), { from: [0, 0, 9], at: 0.5, out: away(1.5) });
  rig.anchor('eye', eyes, [-EYE[0], EYE[1], 0.5]);
  /* a part on an axle of its own: it turns there while the whole head turns */
  const own = (kit, how) => {
      const at = new T.Group(),
        o = kit.build();
      at.add(o);
      head(at, how);
      return o;
    },
    brows = [-1, 1].map(s => {
      const o = own(new Kit().beam(3, S.a, [-p, 0, 0.66], { pins: [1], d: 0.3 }).axle(0.9, [0, 0, 0.13]), {
        from: [0, 0, 9],
        at: 0.72,
        out: away(1.65),
      });
      o.position.x = s * EYE[0];
      return o;
    });

  /* ---------- the mouth: two wheels, two corners, two lips ---------- */
  const cheeks = [-1, 1].map(s => {
    const back = s < 0 ? BACK - 0.05 : -0.1, // the left wheel sits on the axle of the servo
      o = own(
        new Kit()
          .gear(24, S.steel, [0, 0, 0.36], { d: 0.26, a: s > 0 ? 0 : -P.TAU / 48 })
          .beam(2, S.d, [0, 0, 0.6], { d: 0.19, a: s > 0 ? 0 : Math.PI, plus: [0] })
          .axle(0.72 - back, [0, 0, (0.72 + back) / 2])
          .add(P.cyl(PIN, 0.36, 8), S.black, { at: [0, 0, 0.88], rot: [H, 0, 0], noEdges: true }), // the upper lip hangs on these
        { from: [0, 0, 9], at: 0.56, out: away(1.2) },
      );
    o.position.set(s * MOUTH[0], MOUTH[1], 0);
    return o;
  });
  const upper = own(new Kit().beam(4, S.d, [-MOUTH[0], 0, 1.1], { d: 0.26, pins: [0, 3] }), {
    from: [0, 0, 9],
    at: 0.68,
    out: away(2.3),
  });
  upper.position.y = MOUTH[1];
  /* the lower lip hangs behind the upper one. Its outer holes have a slit at the top: through that it leaves the pins of the upper lip */
  const lip = new T.Shape(),
    [e, R, hole, slit] = [MOUTH[0], 0.235, 0.168, PIN + 0.015],
    [q, u] = [Math.acos(slit / R), Math.acos(slit / hole)];
  lip.absarc(e, 0, R, -H, q, false);
  lip.absarc(e, 0, hole, u, Math.PI - u, true);
  lip.lineTo(e - slit, R);
  lip.lineTo(slit - e, R);
  lip.absarc(-e, 0, hole, u, Math.PI - u, true);
  lip.absarc(-e, 0, R, Math.PI - q, 3 * H, false);
  lip.closePath();
  for (const x of [-p / 2, p / 2]) lip.holes.push(P.circlePath(hole, x, 0));
  const jaw = new Kit().add(P.extrude(lip, 0.22, { curve: 7 }), S.d, { at: [0, MOUTH[1], 0.835] }).add(
    rack(
      JAW[0] - 4 * M,
      1.75,
      3.1,
      JAW[1],
      [
        [0.17, 3.18],
        [-0.27, 3.18],
        [-0.27, 1.73],
      ],
      0.2,
    ),
    S.steel,
    { at: [0, 0, 0.605] },
  );
  for (const x of [-p / 2, p / 2])
    jaw.add(P.ring(hole + 0.002, 0.12, 0.165, 14), S.d, { at: [x, MOUTH[1], 0.8075], rot: [H, 0, 0], noEdges: true });
  const lower = own(jaw, { from: [0, 0, 9], at: 0.62, out: away(1.7) });

  /* ---------- the ear, and what it is wired to ---------- */
  const ear = new Kit();
  ear.beam(5, S.dark, [4 * p, 4.6, -p], { pins: [0, 1, 3] }).mic([3.55, 4.6, 0.35], { r: 0.66 });
  const mic = head(ear.build(), { from: [9, 0, 0], at: 0.6, out: away(0, 0.9) });
  rig.anchor('ear', mic, [3.55, 4.6, 0.55]);
  const box = new T.Group();
  box.add(new Kit().panelScreen([0, 0, 0], 3.3, 1.3).build());
  const lcd = print(2.86, 0.86, null, { slot: S.lcd });
  lcd.position.z = 0.118;
  box.add(lcd);
  rig.add(box, { from: [0, 0, 9], at: 0.62, out: [-1.6, 0.2, 2.4] });
  box.position.set(0, 1.22, 1.42);
  box.rotation.x = -0.2;
  rig.anchor('dial', box, [1.0, 0, 0.2]);
  rig.anchor('fusion', box, [-1.3, 0.6, 0]);
  const wires = cables(
    [
      [
        [3.55, 3.86, 0.05],
        [3.5, 2.8, 0.45],
        [2.9, 1.7, 1.2],
        [2.2, 1.25, 1.35],
        [1.6, 1.2, 1.22],
      ],
      [
        [-1.75, 3.74, -0.27],
        [-1.72, 3.1, -0.5],
        [-1.76, 2.4, -0.5],
        [-2.1, 1.7, 0.3],
        [-2.2, 1.25, 1.1],
        [-1.6, 1.2, 1.22],
      ],
    ],
    [0, 0.56], // the second one goes with the head until it is below the mask
  );
  const plugged = [mic, face]; // what their first ends are plugged into
  rig.add(wires.o, { from: [0, 6, 0], at: 0.85 });

  /* ---------- running ---------- */
  const say = i =>
    lcd.redraw((c, w, h) => {
      c.scale(0.01, 0.01);
      c.textBaseline = 'middle';
      c.font = '900 46px Anybody, sans-serif';
      c.textAlign = 'left';
      c.fillText(MOODS[i].word, 12, h * 32, w * 92);
      c.font = '900 27px Anybody, sans-serif';
      c.textAlign = 'right';
      c.fillText('53%', w * 100 - 10, h * 77);
      const n = 15,
        l = w * 100 - 100;
      for (let k = 0; k < n; k++) {
        const x = 12 + (k * l) / n;
        k < 8 ? c.fillRect(x, h * 65, l / n - 3, 22) : c.fillRect(x, h * 65 + 9, l / n - 3, 4);
      }
    });
  let now = ORDER[0],
    clock = 0,
    turn = 0,
    yaw = 0;
  const x = { corner: 0, open: 0, tilt: 0, lift: 0 },
    v = { corner: 0, open: 0, tilt: 0, lift: 0 };
  rig.mood = now;
  rig.feel = i => {
    now = rig.mood = clamp(Math.round(i), 0, 4);
    turn = ORDER.indexOf(now);
    clock = 0;
    say(now);
  };
  rig.feel(ORDER[0]);
  Object.assign(x, MOODS[now]);
  rig.update = ({ dt, w, ptr, still }) => {
    const whole = clamp(1 - rig.o * 6); // taken apart it rests: nothing is connected any more
    if (!still && (clock += (Math.abs(w) / IDLE) * dt * whole) > 2.7) rig.feel(ORDER[(turn + 1) % ORDER.length]);
    const m = MOODS[now],
      h = Math.min(dt, 0.03);
    for (const k in v) {
      if (still) {
        x[k] = m[k];
        continue;
      }
      v[k] += ((m[k] - x[k]) * 210 - v[k] * 17) * h; // a servo: quick, with a little overshoot
      x[k] += v[k] * h;
    }
    const open = Math.max(PIN - 0.168, x.open); // then the pins stop the lip
    works.move[0].set(0, x.lift, 0, 0);
    works.move[1].set(JAW[0], JAW[1], 0, open / (4 * M));
    works.move[2].set(LIFT[0], LIFT[1], 0, -x.lift / (4 * M));
    works.move[3].set(-p, JAW[1], 0, -open / ROLL);
    works.move[4].set(-0.425, LIFT[1], 0, x.lift / ROLL);
    lower.position.y = -open;
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      brows[i].position.y = BROW + x.lift;
      brows[i].rotation.z = s * x.tilt;
      cheeks[i].rotation.z = s * x.corner; // the left wheel is fitted half a tooth on, so that they mesh
    }

    /* the head turns on its neck, and the cables give. Taken apart, its parts go the way it looks */
    yaw = still ? 0 : damp(yaw, ptr.x * 0.22, 5, dt * whole);
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw);
    for (const o of turning) {
      const [a, , b] = o.parent.userData.out;
      o.rotation.y = yaw;
      o.position.set(rig.o * (a * (cos - 1) + b * sin) - NECK * sin, 0, rig.o * (b * (cos - 1) - a * sin) + NECK * (1 - cos));
    }
    pinion.rotation.y = P.mesh(H, yaw, 24, 8);
    const here = wires.o.parent.position;
    wires.spin.set(sin, cos - 1);
    plugged.forEach((o, i) => {
      wires.ends[2 * i].copy(o.position).add(o.parent.position).sub(here);
      wires.ends[2 * i + 1].copy(box.parent.position).sub(here);
    });
  };
  return rig;
}
